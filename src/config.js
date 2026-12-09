// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user from the manifest
// `config_schema`. Defaults MUST stay consistent with the manifest defaults.
// -----------------------------------------------------------------------------

export const DEFAULT_CONFIG = {
  // Comma- or space-separated IP addresses (or host names) of the hubs.
  hosts: '',
  // Seconds between two reads of the hubs.
  poll_frequency: 60,
  // Reserved key (NOT in config_schema): sent by Gladys when the manifest
  // declares both transports. This integration is local only, so it is unused.
  GLADYS_PREFER_LOCAL: true,
};

/** Split the `hosts` text into a clean, de-duplicated list. */
export function parseHosts(text) {
  return [
    ...new Set(
      String(text ?? '')
        .split(/[\s,;]+/)
        .filter(Boolean),
    ),
  ];
}

/**
 * Merge the user config with the defaults; `hosts` becomes an array.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  const frequency = Number(raw.poll_frequency ?? DEFAULT_CONFIG.poll_frequency);
  return {
    ...DEFAULT_CONFIG,
    ...raw,
    hosts: parseHosts(raw.hosts),
    // Never faster than 10 s: the hubs are small devices on UDP.
    poll_frequency: Number.isFinite(frequency) ? Math.max(10, frequency) : 60,
    GLADYS_PREFER_LOCAL: raw.GLADYS_PREFER_LOCAL !== false,
  };
}
