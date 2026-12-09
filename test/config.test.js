import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, parseHosts, DEFAULT_CONFIG } from '../src/config.js';

test('normalizeConfig returns the defaults, with no hub, when called with no argument', () => {
  const config = normalizeConfig();
  assert.deepEqual(config.hosts, []);
  assert.equal(config.poll_frequency, DEFAULT_CONFIG.poll_frequency);
});

test('parseHosts splits on commas and spaces and drops duplicates', () => {
  assert.deepEqual(parseHosts('192.168.1.2, 192.168.1.3;192.168.1.2  hub.local'), [
    '192.168.1.2',
    '192.168.1.3',
    'hub.local',
  ]);
  assert.deepEqual(parseHosts(undefined), []);
});

test('normalizeConfig coerces the interval and never goes under 10 seconds', () => {
  assert.equal(normalizeConfig({ poll_frequency: '120' }).poll_frequency, 120);
  assert.equal(normalizeConfig({ poll_frequency: 1 }).poll_frequency, 10);
  assert.equal(normalizeConfig({ poll_frequency: 'abc' }).poll_frequency, 60);
});

test('GLADYS_PREFER_LOCAL defaults to true and only an explicit false disables it', () => {
  assert.equal(normalizeConfig().GLADYS_PREFER_LOCAL, true);
  assert.equal(normalizeConfig({ GLADYS_PREFER_LOCAL: false }).GLADYS_PREFER_LOCAL, false);
});
