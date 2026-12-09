import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import {
  HUB_OFFLINE_TRIGGER,
  MOTION_DETECTED_TRIGGER,
  buildDevice,
  createHubs,
} from '../src/devices/hub.js';
import { normalizeConfig } from '../src/config.js';
import { MAC, fakeClient, setup } from './helpers.js';

test('Gladys accepts the discovery payload, with every column it needs', async () => {
  const { gladys, hubs } = await setup();
  const device = buildDevice(gladys, hubs.list()[0]);
  await gladys.publishDiscoveredDevices([device]);
  assert.equal(gladys.fake.discoveredDevices.length, 1);
  for (const feature of device.features) {
    for (const key of ['name', 'min', 'max', 'read_only', 'has_feedback']) {
      assert.notEqual(feature[key], undefined, `${feature.external_id} lacks ${key}`);
    }
    assert.ok(feature.min <= feature.max);
  }
});

test('the external id is built from the MAC address', async () => {
  const { gladys, hubs } = await setup();
  assert.equal(
    buildDevice(gladys, hubs.list()[0]).external_id,
    gladys.externalIds('hub', MAC).device,
  );
});

test('discover skips a silent address and keeps the others', async () => {
  const gladys = createFakeGladys();
  const hubs = createHubs({
    connect: (host) =>
      host === 'dead'
        ? { discover: async () => Promise.reject(new Error('timeout')) }
        : fakeClient(),
  });
  const found = await hubs.discover(normalizeConfig({ hosts: 'dead 192.168.1.20' }));
  assert.equal(found.length, 1);
  assert.ok(hubs.byExternalId(gladys, gladys.externalIds('hub', MAC).device));
});

test('a read publishes the states and fires motion_detected on the 0 -> 1 edge only', async () => {
  const { gladys, hubs } = await setup([
    { temperature: 21.5, humidity: 40, motion: true },
    { temperature: 21.5, humidity: 40, motion: true },
  ]);
  const [hub] = hubs.list();
  await hubs.read(gladys, hub);
  await hubs.read(gladys, hub);
  assert.equal(gladys.fake.states.length >= 3, true);
  const events = gladys.fake.sceneEvents.filter((e) => e.key === MOTION_DETECTED_TRIGGER);
  assert.equal(events.length, 1, 'a repeated detection is not a new event');
  assert.equal(events[0].data.device, gladys.externalIds('hub', MAC).device);
});

test('a hub that stops answering fires hub_offline once', async () => {
  const { gladys, hubs } = await setup([new Error('timeout')]);
  const [hub] = hubs.list();
  assert.equal(await hubs.read(gladys, hub), false);
  assert.equal(await hubs.read(gladys, hub), false);
  const events = gladys.fake.sceneEvents.filter((e) => e.key === HUB_OFFLINE_TRIGGER);
  assert.equal(events.length, 1);
  assert.equal(hub.online, false);
});

test('learnCode returns the code and gives up after the timeout', async () => {
  const { gladys, hubs } = await setup();
  const id = gladys.externalIds('hub', MAC).device;
  assert.equal(await hubs.learnCode(gladys, id, 5000, async () => {}), '2600ab');
  await hubs.sendCode(gladys, id, '2600ab');
  await assert.rejects(
    hubs.learnCode(gladys, id, 3000, async () => {}),
    /No IR\/RF code/,
  );
});

test('an unknown hub is refused', async () => {
  const { gladys, hubs } = await setup();
  await assert.rejects(hubs.sendCode(gladys, 'nope', '00'), /Unknown hub/);
});
