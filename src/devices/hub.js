// -----------------------------------------------------------------------------
// Device type: LINKNLINK HUB (temperature, humidity, motion, IR/RF remote).
//
// One Gladys device per hub, identified by the hub MAC (stable, unlike its IP).
// The hubs are found from the addresses the user lists in the config; the
// registry below remembers which MAC lives at which address.
// -----------------------------------------------------------------------------

import {
  createLogger,
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
} from '@gladysassistant/integration-sdk';
import { createClient } from '../linknlink.js';

const logger = createLogger({ name: 'hub' });

export const DEVICE_TYPE = 'hub';
export const FEATURE = { TEMPERATURE: 'temperature', HUMIDITY: 'humidity', MOTION: 'motion' };

// Scene trigger keys, as declared in the manifest. Keys are forever.
export const MOTION_DETECTED_TRIGGER = 'motion_detected';
export const HUB_OFFLINE_TRIGGER = 'hub_offline';
export const SCENE_TRIGGER_KEYS = [MOTION_DETECTED_TRIGGER, HUB_OFFLINE_TRIGGER];

const LEARN_POLL_MS = 1000;
const sleepMs = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Discovery payload of a hub (no Gladys poll: the registry reads on a timer). */
export function buildDevice(gladys, hub) {
  const ids = gladys.externalIds(DEVICE_TYPE, hub.mac);
  const sensor = { read_only: true, has_feedback: false, keep_history: true };
  return {
    name: `LinkNLink hub ${hub.mac.slice(-4).toUpperCase()}`,
    external_id: ids.device,
    should_poll: false,
    features: [
      {
        ...sensor,
        name: 'Temperature',
        external_id: ids.feature(FEATURE.TEMPERATURE),
        category: DEVICE_FEATURE_CATEGORIES.TEMPERATURE_SENSOR,
        type: DEVICE_FEATURE_TYPES.SENSOR.DECIMAL,
        unit: DEVICE_FEATURE_UNITS.CELSIUS,
        min: -40,
        max: 80,
      },
      {
        ...sensor,
        name: 'Humidity',
        external_id: ids.feature(FEATURE.HUMIDITY),
        category: DEVICE_FEATURE_CATEGORIES.HUMIDITY_SENSOR,
        type: DEVICE_FEATURE_TYPES.SENSOR.DECIMAL,
        unit: DEVICE_FEATURE_UNITS.PERCENT,
        min: 0,
        max: 100,
      },
      {
        ...sensor,
        name: 'Motion',
        external_id: ids.feature(FEATURE.MOTION),
        category: DEVICE_FEATURE_CATEGORIES.MOTION_SENSOR,
        type: DEVICE_FEATURE_TYPES.SENSOR.BINARY,
        min: 0,
        max: 1,
      },
    ],
  };
}

/**
 * Registry of the known hubs. `connect(host)` builds the client of a hub: it is
 * injectable so tests never open a socket.
 */
export function createHubs({ connect = (host) => createClient({ host }) } = {}) {
  const hubs = new Map(); // mac -> { mac, host, client, online, motion, reading }

  function byExternalId(gladys, externalId) {
    return [...hubs.values()].find(
      (hub) => gladys.externalIds(DEVICE_TYPE, hub.mac).device === externalId,
    );
  }

  function getHub(gladys, externalId) {
    const hub = byExternalId(gladys, externalId);
    if (!hub) {
      throw new Error(`Unknown hub ${externalId}: scan for devices first`);
    }
    return hub;
  }

  const registry = {
    list: () => [...hubs.values()],
    byExternalId,

    /** Contact every configured address; a silent one is only logged. */
    async discover(config) {
      for (const host of config.hosts) {
        try {
          const client = connect(host);
          const { mac } = await client.discover();
          const known = hubs.get(mac);
          hubs.set(mac, {
            mac,
            host,
            client,
            online: known?.online ?? true,
            motion: known?.motion ?? false,
            reading: known?.reading ?? null,
          });
        } catch (err) {
          logger.warn(`No hub answered at ${host}: ${err.message}`);
        }
      }
      return [...hubs.values()];
    },

    /**
     * Read one hub, publish its states, fire the scene events. A scene event
     * is sent on a transition only (motion 0 -> 1, online -> offline), never
     * once per read: the core admits 300 events a minute.
     */
    async read(gladys, hub) {
      const ids = gladys.externalIds(DEVICE_TYPE, hub.mac);
      try {
        const reading = await hub.client.readSensors();
        hub.online = true;
        hub.reading = reading;
        const states = [
          {
            device_feature_external_id: ids.feature(FEATURE.TEMPERATURE),
            state: reading.temperature,
          },
          { device_feature_external_id: ids.feature(FEATURE.HUMIDITY), state: reading.humidity },
        ];
        if (reading.motion !== undefined) {
          states.push({
            device_feature_external_id: ids.feature(FEATURE.MOTION),
            state: reading.motion ? 1 : 0,
          });
        }
        await gladys.publishStates(states);
        if (reading.motion && !hub.motion) {
          await gladys.publishSceneEvent(MOTION_DETECTED_TRIGGER, { device: ids.device });
        }
        hub.motion = Boolean(reading.motion);
        return true;
      } catch (err) {
        logger.warn(`Reading ${hub.host} failed: ${err.message}`);
        if (hub.online) {
          hub.online = false;
          await gladys
            .publishSceneEvent(HUB_OFFLINE_TRIGGER, { device: ids.device })
            .catch((e) => logger.error('hub_offline event failed', e));
        }
        return false;
      }
    },

    readAll(gladys) {
      return Promise.all([...hubs.values()].map((hub) => registry.read(gladys, hub)));
    },

    /** Timer of the periodic reads; returns its cleanup function. */
    start(gladys, config, onChange = () => {}) {
      const timer = setInterval(async () => {
        await registry.readAll(gladys);
        onChange();
      }, config.poll_frequency * 1000);
      return () => clearInterval(timer);
    },

    async sendCode(gladys, externalId, code) {
      await getHub(gladys, externalId).client.sendCode(code);
    },

    /** Put the hub in learning mode and wait for a code (hex), or throw. */
    async learnCode(gladys, externalId, timeoutMs, sleep = sleepMs) {
      const { client } = getHub(gladys, externalId);
      await client.enterLearning();
      for (let waited = 0; waited < timeoutMs; waited += LEARN_POLL_MS) {
        await sleep(LEARN_POLL_MS);
        const code = await client.checkLearned();
        if (code) {
          return code;
        }
      }
      throw new Error('No IR/RF code received: point the remote at the hub and retry');
    },
  };
  return registry;
}

export const hubs = createHubs();
