import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { createHubs } from '../src/devices/hub.js';
import { normalizeConfig } from '../src/config.js';

export const MAC = 'a043b0112233';

// A scripted client: each readSensors() takes the next reading (or throws it).
export function fakeClient(readings = [{ temperature: 21, humidity: 40, motion: false }]) {
  const calls = { sent: [], learning: 0 };
  let index = 0;
  return {
    calls,
    discover: async () => ({ model: 1, mac: MAC }),
    async readSensors() {
      const next = readings[Math.min(index, readings.length - 1)];
      index += 1;
      if (next instanceof Error) {
        throw next;
      }
      return next;
    },
    sendCode: async (code) => calls.sent.push(code),
    enterLearning: async () => {
      calls.learning += 1;
    },
    checkLearned: async () => (calls.learning > 0 && calls.sent.length === 0 ? '2600ab' : null),
  };
}

export async function setup(readings) {
  const gladys = createFakeGladys();
  const client = fakeClient(readings);
  const hubs = createHubs({ connect: () => client });
  await hubs.discover(normalizeConfig({ hosts: '192.168.1.20' }));
  return { gladys, client, hubs };
}
