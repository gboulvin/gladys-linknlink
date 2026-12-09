import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { setup } from './helpers.js';

test('send_code sends the code through the chosen hub', async () => {
  const { gladys, client, hubs } = await setup();
  const device = gladys.externalIds('hub', 'a043b0112233').device;
  const out = await SCENE_ACTIONS.send_code(gladys, { fields: { device, code: '2600ab' }, hubs });
  assert.deepEqual(out, { sent: true });
  assert.deepEqual(client.calls.sent, ['2600ab']);
});

test('send_code fails on an unknown hub, so the scene logs it', async () => {
  const { gladys, hubs } = await setup();
  await assert.rejects(
    SCENE_ACTIONS.send_code(gladys, { fields: { device: 'x', code: '00' }, hubs }),
    /Unknown hub/,
  );
});

test('learn_code returns the learned code', async () => {
  const { gladys, client, hubs } = await setup();
  const device = gladys.externalIds('hub', 'a043b0112233').device;
  const out = await SCENE_ACTIONS.learn_code(gladys, { fields: { device }, hubs });
  assert.deepEqual(out, { code: '2600ab' });
  assert.equal(client.calls.learning, 1);
});

test('refresh_sensors reads every hub and counts the successes', async () => {
  const { gladys, hubs } = await setup();
  assert.deepEqual(await SCENE_ACTIONS.refresh_sensors(gladys, { hubs }), { refreshed: 1 });
});
