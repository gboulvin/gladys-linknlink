import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { createHubs, buildDevice } from '../src/devices/hub.js';
import { HUBS_STATUS_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { setup } from './helpers.js';

const widget = WIDGETS[HUBS_STATUS_WIDGET];

test('the content is valid and its live tiles reference published features', async () => {
  const { gladys, hubs } = await setup();
  const content = await widget.get(gladys, { settings: {}, hubs });
  assert.deepEqual(validateWidgetContent(content), []);
  const published = new Set(
    buildDevice(gladys, hubs.list()[0]).features.map((feature) => feature.external_id),
  );
  const tiles = content.components.filter((c) => c.device_feature);
  assert.equal(tiles.length, 2);
  for (const tile of tiles) {
    assert.ok(published.has(tile.device_feature));
  }
});

test('an offline hub shows in danger, and no hub shows a warning', async () => {
  const { gladys, hubs } = await setup();
  hubs.list()[0].online = false;
  let status = (await widget.get(gladys, { hubs })).components.find((c) => c.type === 'status');
  assert.equal(status.items[0].color, 'danger');

  const empty = createHubs();
  const content = await widget.get(gladys, { hubs: empty });
  assert.deepEqual(validateWidgetContent(content), []);
  status = content.components.find((c) => c.type === 'status');
  assert.equal(status.items[0].color, 'warning');
});

test('the refresh button reads the hubs and answers a short toast', async () => {
  const { gladys, hubs } = await setup();
  const { action } = (await widget.get(gladys, { hubs })).components.find(
    (c) => c.type === 'button',
  );
  const toast = await widget.action(gladys, { actionKey: action.key, params: action.params, hubs });
  assert.match(toast.en, /1\/1/);
  assert.ok(toast.en.length <= 200);
});

test('an unknown widget action fails, so the user sees the error', async () => {
  const { gladys, hubs } = await setup();
  await assert.rejects(widget.action(gladys, { actionKey: 'nope', hubs }), /Unknown widget action/);
});

test('refreshWidgets nudges every widget', () => {
  const fresh = createFakeGladys();
  refreshWidgets(fresh);
  assert.deepEqual(fresh.fake.widgetRefreshes, Object.keys(WIDGETS));
});
