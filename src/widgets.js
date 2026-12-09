// -----------------------------------------------------------------------------
// Dashboard widget: the state of the hubs. Live tiles follow the published
// states by themselves; the status rows and the button are computed here.
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { DEVICE_TYPE, FEATURE } from './devices/hub.js';

const logger = createLogger({ name: 'widgets' });

export const HUBS_STATUS_WIDGET = 'hubs_status';
const ACTIONS = { REFRESH: 'refresh' };

// A widget content is bounded: show the first hubs only.
const MAX_HUBS = 3;

export const WIDGETS = {
  [HUBS_STATUS_WIDGET]: {
    async get(gladys, { hubs }) {
      logger.debug(`onWidgetGet <- ${HUBS_STATUS_WIDGET}`);
      const shown = hubs.list().slice(0, MAX_HUBS);
      const components = [];
      for (const hub of shown) {
        const ids = gladys.externalIds(DEVICE_TYPE, hub.mac);
        components.push(
          {
            type: 'value',
            label: { en: `Temperature ${hub.host}`, fr: `Température ${hub.host}` },
            icon: 'thermometer',
            device_feature: ids.feature(FEATURE.TEMPERATURE),
          },
          {
            type: 'value',
            label: { en: `Humidity ${hub.host}`, fr: `Humidité ${hub.host}` },
            icon: 'droplet',
            device_feature: ids.feature(FEATURE.HUMIDITY),
          },
        );
      }
      components.push({
        type: 'status',
        items:
          shown.length === 0
            ? [
                {
                  label: { en: 'Hubs', fr: 'Hubs' },
                  icon: 'wifi',
                  value: { en: 'None found', fr: 'Aucun trouvé' },
                  color: WIDGET_COLORS.WARNING,
                },
              ]
            : shown.map((hub) => ({
                label: hub.host,
                icon: 'wifi',
                value: hub.online
                  ? { en: 'Online', fr: 'En ligne' }
                  : { en: 'Offline', fr: 'Hors ligne' },
                color: hub.online ? WIDGET_COLORS.SUCCESS : WIDGET_COLORS.DANGER,
              })),
      });
      components.push({
        type: 'button',
        label: { en: 'Refresh now', fr: 'Rafraîchir' },
        icon: 'refresh-cw',
        style: 'secondary',
        action: { key: ACTIONS.REFRESH, params: {} },
      });
      // Online/offline is not a device feature: a short TTL plus the nudge
      // sent after every read keeps it fresh.
      return { ttl_seconds: 120, components };
    },

    async action(gladys, { actionKey, hubs }) {
      logger.info(`onWidgetAction <- ${HUBS_STATUS_WIDGET}.${actionKey}`);
      if (actionKey === ACTIONS.REFRESH) {
        const results = await hubs.readAll(gladys);
        const ok = results.filter(Boolean).length;
        return {
          en: `${ok}/${results.length} hub(s) read.`,
          fr: `${ok}/${results.length} hub(s) lu(s).`,
        };
      }
      throw new Error(`Unknown widget action: ${actionKey}`);
    },
  },
};

/** Ask the core to re-pull every widget now instead of waiting for the TTL. */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
