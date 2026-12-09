import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  ACTIONS,
  COMMANDS,
  DEFAULT_KEY,
  buildAction,
  buildFrame,
  buildHello,
  createClient,
  decodeCode,
  parseFrame,
  parseHello,
  parseSensors,
} from '../src/linknlink.js';

const MAC = 'a043b0112233';
const MODEL = 0x6001;

// A fake hub: answers hello, auth and the sensor/learning commands, in the
// same frame format as the real ones.
function fakeHub({ sensors = [23, 50, 45, 0, 1], learned = Buffer.alloc(0) } = {}) {
  const sessionKey = Buffer.from('00112233445566778899aabbccddeeff', 'hex');
  const seen = [];
  const answer = (key, payload, error = 0) => {
    const frame = buildFrame({ model: MODEL, mac: MAC, count: 1, key, command: 0xee, payload });
    frame.writeInt16LE(error, 0x22);
    return frame;
  };
  const transport = async (packet) => {
    if (packet[0x26] === COMMANDS.HELLO && packet.length === 0x30) {
      const response = Buffer.alloc(0x40);
      response.writeUInt16LE(MODEL, 0x34);
      Buffer.from(MAC, 'hex').reverse().copy(response, 0x3a);
      return response;
    }
    if (packet[0x26] === COMMANDS.AUTH) {
      return answer(DEFAULT_KEY, Buffer.concat([Buffer.from('01020304', 'hex'), sessionKey]));
    }
    const payload = parseFrame(packet, sessionKey); // throws on a wrong key
    const action = payload[2];
    seen.push({ action, data: payload.subarray(6, 2 + payload.readUInt16LE(0)) });
    if (action === ACTIONS.SENSORS) {
      return answer(sessionKey, Buffer.concat([Buffer.alloc(6), Buffer.from(sensors)]));
    }
    if (action === ACTIONS.CHECK_DATA) {
      return answer(sessionKey, Buffer.concat([Buffer.alloc(6), learned]));
    }
    return answer(sessionKey, Buffer.alloc(6));
  };
  return { transport, seen };
}

test('hello: the packet is 0x30 bytes and the answer yields model and MAC', () => {
  assert.equal(buildHello().length, 0x30);
  const response = Buffer.alloc(0x40);
  response.writeUInt16LE(MODEL, 0x34);
  Buffer.from(MAC, 'hex').reverse().copy(response, 0x3a);
  assert.deepEqual(parseHello(response), { model: MODEL, mac: MAC });
  assert.throws(() => parseHello(Buffer.alloc(8)), /too short/);
});

test('a frame survives an encrypt/decrypt round trip, and a hub error is reported', () => {
  const frame = buildFrame({
    model: MODEL,
    mac: MAC,
    count: 7,
    key: DEFAULT_KEY,
    command: COMMANDS.PACKET,
    payload: Buffer.from('hello'),
  });
  assert.equal((frame.length - 0x38) % 16, 0);
  assert.equal(parseFrame(frame, DEFAULT_KEY).subarray(0, 5).toString(), 'hello');
  frame.writeInt16LE(-4, 0x22);
  assert.throws(() => parseFrame(frame, DEFAULT_KEY), /error -4/);
});

test('buildAction prefixes the length and the action byte', () => {
  const payload = buildAction(ACTIONS.SEND_CODE, Buffer.from([1, 2]));
  assert.deepEqual([...payload], [6, 0, ACTIONS.SEND_CODE, 0, 0, 0, 1, 2]);
});

test('parseSensors reads temperature, humidity and the optional motion byte', () => {
  const withMotion = parseSensors(
    Buffer.concat([Buffer.alloc(6), Buffer.from([23, 50, 45, 0, 1])]),
  );
  assert.deepEqual(withMotion, { temperature: 23.5, humidity: 45, motion: true });
  const without = parseSensors(Buffer.concat([Buffer.alloc(6), Buffer.from([20, 0, 40, 0])]));
  assert.equal(without.motion, undefined);
});

test('decodeCode accepts hex and base64 and refuses the rest', () => {
  assert.deepEqual([...decodeCode('26 00 ab')], [0x26, 0x00, 0xab]);
  assert.deepEqual([...decodeCode('JgCr')], [0x26, 0x00, 0xab]);
  assert.throws(() => decodeCode(''), /Empty/);
  assert.throws(() => decodeCode('not a code!'), /hexadecimal or base64/);
});

test('the client authenticates, reads the sensors and sends a code', async () => {
  const { transport, seen } = fakeHub();
  const client = createClient({ host: '192.168.1.20', transport });
  assert.deepEqual(await client.discover(), { model: MODEL, mac: MAC });
  assert.deepEqual(await client.readSensors(), { temperature: 23.5, humidity: 45, motion: true });
  await client.sendCode('2600ab');
  assert.deepEqual(
    seen.map((entry) => entry.action),
    [ACTIONS.SENSORS, ACTIONS.SEND_CODE],
  );
  assert.deepEqual([...seen[1].data], [0x26, 0x00, 0xab]);
});

test('checkLearned returns null until a code arrives', async () => {
  const empty = createClient({ host: 'h', transport: fakeHub().transport });
  assert.equal(await empty.checkLearned(), null);
  const full = createClient({
    host: 'h',
    transport: fakeHub({ learned: Buffer.from('2600ab00', 'hex') }).transport,
  });
  assert.equal(await full.checkLearned(), '2600ab');
});
