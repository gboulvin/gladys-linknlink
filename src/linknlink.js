// -----------------------------------------------------------------------------
// Local protocol of the LinkNLink hubs (UDP port 80, AES-128-CBC frames).
//
// LinkNLink hubs speak the same family of frames as the Broadlink RM devices:
// a 0x38-byte clear header, then an AES-CBC encrypted payload. The codec below
// is pure (Buffers in, Buffers out) and the network is an injected `transport`
// function, so everything is tested without a socket.
//
// NOTE: written from the public description of that frame family, without
// access to a real hub. The code isolates every byte offset here: if a model
// answers differently, this file is the only one to adjust.
// -----------------------------------------------------------------------------

import dgram from 'node:dgram';
import { createCipheriv, createDecipheriv } from 'node:crypto';

export const DEFAULT_PORT = 80;
export const DEFAULT_KEY = Buffer.from('097628343fe99e23765c1513accf8b02', 'hex');
export const DEFAULT_IV = Buffer.from('562e17996d093d28ddb3ba695a2e6f58', 'hex');

export const COMMANDS = { HELLO: 0x06, AUTH: 0x65, PACKET: 0x6a };
// Sub-commands carried inside the encrypted payload of a PACKET command.
export const ACTIONS = {
  SENSORS: 0x24,
  SEND_CODE: 0x02,
  ENTER_LEARNING: 0x03,
  CHECK_DATA: 0x04,
};

const HEADER_SIZE = 0x38;
const MAGIC = Buffer.from('5aa5aa555aa5aa55', 'hex');

function checksum(buf) {
  let sum = 0xbeaf;
  for (const byte of buf) {
    sum = (sum + byte) & 0xffff;
  }
  return sum;
}

function aes(mode, key, data) {
  const make = mode === 'encrypt' ? createCipheriv : createDecipheriv;
  const cipher = make('aes-128-cbc', key, DEFAULT_IV);
  cipher.setAutoPadding(false);
  return Buffer.concat([cipher.update(data), cipher.final()]);
}

function pad16(data) {
  const size = Math.ceil(data.length / 16) * 16;
  return Buffer.concat([data, Buffer.alloc(size - data.length)]);
}

/** Discovery packet: any hub at the address answers it with its type and MAC. */
export function buildHello(now = new Date()) {
  const packet = Buffer.alloc(0x30);
  packet.writeInt32LE(0, 0x08); // timezone: unused by the hubs
  packet.writeUInt16LE(now.getFullYear(), 0x0c);
  packet[0x0e] = now.getSeconds();
  packet[0x0f] = now.getMinutes();
  packet[0x10] = now.getHours();
  packet[0x11] = now.getDay();
  packet[0x12] = now.getDate();
  packet[0x13] = now.getMonth() + 1;
  packet[0x26] = COMMANDS.HELLO;
  packet.writeUInt16LE(checksum(packet), 0x20);
  return packet;
}

/** Read the model code and the MAC out of a hello answer. */
export function parseHello(response) {
  if (response.length < 0x40) {
    throw new Error('Hello answer too short');
  }
  const mac = Buffer.from(response.subarray(0x3a, 0x40)).reverse().toString('hex');
  return { model: response.readUInt16LE(0x34), mac };
}

/** Build an encrypted command frame. */
export function buildFrame({ model, mac, count, id = Buffer.alloc(4), key, command, payload }) {
  const header = Buffer.alloc(HEADER_SIZE);
  MAGIC.copy(header, 0);
  header.writeUInt16LE(model, 0x24);
  header.writeUInt16LE(command, 0x26);
  header.writeUInt16LE(count & 0xffff, 0x28);
  Buffer.from(mac, 'hex').reverse().copy(header, 0x2a);
  id.copy(header, 0x30);
  const body = pad16(payload);
  header.writeUInt16LE(checksum(body), 0x34);
  const frame = Buffer.concat([header, aes('encrypt', key, body)]);
  frame.writeUInt16LE(checksum(frame), 0x20);
  return frame;
}

/** Decrypt the payload of an answer, after checking the error code. */
export function parseFrame(response, key) {
  if (response.length < HEADER_SIZE) {
    throw new Error('Answer too short');
  }
  const error = response.readInt16LE(0x22);
  if (error !== 0) {
    throw new Error(`The hub refused the command (error ${error})`);
  }
  const encrypted = response.subarray(HEADER_SIZE);
  return aes('decrypt', key, encrypted.subarray(0, encrypted.length - (encrypted.length % 16)));
}

/** Payload of a PACKET command: 2-byte length, then the action and its data. */
export function buildAction(action, data = Buffer.alloc(0)) {
  const body = Buffer.concat([Buffer.from([action, 0, 0, 0]), data]);
  const length = Buffer.alloc(2);
  length.writeUInt16LE(body.length);
  return Buffer.concat([length, body]);
}

/** Sensors answer: 6 bytes of envelope, then temperature, humidity, motion. */
export function parseSensors(payload) {
  const data = payload.subarray(6);
  const reading = {
    temperature: data[0] + data[1] / 100,
    humidity: data[2] + data[3] / 100,
  };
  // Only the hubs with a motion detector report this byte.
  if (data.length > 4 && data[4] <= 1) {
    reading.motion = data[4] === 1;
  }
  return reading;
}

/** Default transport: one UDP datagram out, the first one back. */
export function udpTransport(host, port = DEFAULT_PORT, timeoutMs = 4000) {
  return (packet) =>
    new Promise((resolve, reject) => {
      const socket = dgram.createSocket('udp4');
      const timer = setTimeout(() => {
        socket.close();
        reject(new Error(`No answer from ${host} within ${timeoutMs} ms`));
      }, timeoutMs);
      socket.once('message', (message) => {
        clearTimeout(timer);
        socket.close();
        resolve(message);
      });
      socket.once('error', (err) => {
        clearTimeout(timer);
        socket.close();
        reject(err);
      });
      socket.send(packet, port, host, (err) => {
        if (err) {
          clearTimeout(timer);
          socket.close();
          reject(err);
        }
      });
    });
}

/** Hex or base64 text to bytes; throws on anything else. */
export function decodeCode(text) {
  const clean = String(text ?? '').replace(/\s+/g, '');
  if (clean.length === 0) {
    throw new Error('Empty IR/RF code');
  }
  if (/^([0-9a-fA-F]{2})+$/.test(clean)) {
    return Buffer.from(clean, 'hex');
  }
  if (/^[A-Za-z0-9+/]+={0,2}$/.test(clean)) {
    return Buffer.from(clean, 'base64');
  }
  throw new Error('The code must be hexadecimal or base64');
}

/**
 * A client for one hub. `transport` sends a packet and resolves the answer.
 */
export function createClient({ host, transport = udpTransport(host) }) {
  let session = null; // { model, mac, id, key }
  let count = Math.floor(Math.random() * 0xffff);

  async function discover() {
    return parseHello(await transport(buildHello()));
  }

  async function authenticate() {
    const info = await discover();
    const payload = Buffer.alloc(0x50);
    payload.fill(0x31, 0x04, 0x13);
    payload[0x1e] = 0x01;
    payload[0x2d] = 0x01;
    payload.write('Gladys', 0x30, 'ascii');
    count += 1;
    const answer = await transport(
      buildFrame({ ...info, count, key: DEFAULT_KEY, command: COMMANDS.AUTH, payload }),
    );
    const decoded = parseFrame(answer, DEFAULT_KEY);
    session = { ...info, id: decoded.subarray(0, 4), key: decoded.subarray(4, 20) };
    return info;
  }

  async function run(action, data) {
    if (!session) {
      await authenticate();
    }
    count += 1;
    const frame = buildFrame({
      ...session,
      count,
      command: COMMANDS.PACKET,
      payload: buildAction(action, data),
    });
    try {
      return parseFrame(await transport(frame), session.key);
    } catch (err) {
      session = null; // re-authenticate next time (the hub may have rebooted)
      throw err;
    }
  }

  return {
    host,
    discover,
    async readSensors() {
      return parseSensors(await run(ACTIONS.SENSORS));
    },
    async sendCode(code) {
      await run(ACTIONS.SEND_CODE, decodeCode(code));
    },
    async enterLearning() {
      await run(ACTIONS.ENTER_LEARNING);
    },
    /** The learned code as hex, or null while the hub still waits. */
    async checkLearned() {
      const data = (await run(ACTIONS.CHECK_DATA)).subarray(6);
      const end = data.findLastIndex((byte) => byte !== 0);
      return end < 0 ? null : data.subarray(0, end + 1).toString('hex');
    },
  };
}
