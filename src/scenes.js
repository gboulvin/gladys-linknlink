// -----------------------------------------------------------------------------
// Scene actions, declared in the manifest `scene_actions` and handled here by
// key. Fields arrive resolved; the handlers return the declared `outputs`.
// Scene TRIGGERS are fired by the hub registry (src/devices/hub.js).
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';

const logger = createLogger({ name: 'scenes' });

// Learning waits for the user to press a remote key: stay under the action's
// `timeout_seconds` (30 s in the manifest).
const LEARN_TIMEOUT_MS = 20_000;

export const SCENE_ACTIONS = {
  async send_code(gladys, { fields, hubs }) {
    logger.info(`Scene action send_code <- ${fields.device}`);
    await hubs.sendCode(gladys, fields.device, fields.code);
    return { sent: true };
  },

  async learn_code(gladys, { fields, hubs }) {
    logger.info(`Scene action learn_code <- ${fields.device}`);
    return { code: await hubs.learnCode(gladys, fields.device, LEARN_TIMEOUT_MS) };
  },

  async refresh_sensors(gladys, { hubs }) {
    logger.info('Scene action refresh_sensors');
    const results = await hubs.readAll(gladys);
    return { refreshed: results.filter(Boolean).length };
  },
};
