// -----------------------------------------------------------------------------
// Entry point of the Gladys external integration: SDK wiring only. The hub
// logic lives in src/devices/hub.js, the protocol in src/linknlink.js.
// Handlers are registered BEFORE connect().
// -----------------------------------------------------------------------------

import { GladysIntegration, logger } from '@gladysassistant/integration-sdk';
import { normalizeConfig } from './src/config.js';
import { buildDevice, hubs } from './src/devices/hub.js';
import { SCENE_ACTIONS } from './src/scenes.js';
import { WIDGETS, refreshWidgets } from './src/widgets.js';

const gladys = new GladysIntegration();

// Current configuration (hot-reloaded via onConfigUpdated).
let config = normalizeConfig();
let stopReading = () => {};

// Contact the configured hubs, then publish them (upsert by external_id).
async function discoverAndPublish() {
  const found = await hubs.discover(config);
  await gladys.publishDiscoveredDevices(found.map((hub) => buildDevice(gladys, hub)));
  return found;
}

function restartReading() {
  stopReading();
  stopReading = hubs.start(gladys, config, () => refreshWidgets(gladys));
}

gladys.onScanRequest(async () => {
  logger.info('onScanRequest -> looking for the configured hubs');
  await discoverAndPublish();
});

// Buttons of the Configuration screen.
gladys.onAction('test_connection', async () => {
  const found = await hubs.discover(config);
  if (config.hosts.length === 0) {
    return {
      en: 'Enter the hub IP addresses first.',
      fr: "Saisissez d'abord les adresses IP des hubs.",
      de: 'Geben Sie zuerst die IP-Adressen der Hubs ein.',
      es: 'Introduzca primero las direcciones IP de los hubs.',
    };
  }
  return {
    en: `${found.length} hub(s) found out of ${config.hosts.length} address(es).`,
    fr: `${found.length} hub(s) trouvé(s) sur ${config.hosts.length} adresse(s).`,
    de: `${found.length} Hub(s) bei ${config.hosts.length} Adresse(n) gefunden.`,
    es: `${found.length} hub(s) encontrado(s) de ${config.hosts.length} dirección(es).`,
  };
});

for (const [actionKey, handler] of Object.entries(SCENE_ACTIONS)) {
  gladys.onSceneAction(actionKey, (fields) => handler(gladys, { fields, config, hubs }));
}

for (const [widgetKey, widget] of Object.entries(WIDGETS)) {
  gladys.onWidgetGet(widgetKey, (request) => widget.get(gladys, { ...request, config, hubs }));
  gladys.onWidgetAction(widgetKey, (actionKey, params, { settings }) =>
    widget.action(gladys, { actionKey, params, settings, config, hubs }),
  );
}

gladys.onConfigUpdated(async (newConfig) => {
  logger.info('onConfigUpdated -> new configuration received');
  config = normalizeConfig(newConfig);
  await discoverAndPublish();
  restartReading();
  refreshWidgets(gladys);
});

gladys.on('connected', async () => {
  try {
    config = normalizeConfig(await gladys.getConfig());
    await discoverAndPublish();
    await hubs.readAll(gladys);
    restartReading();
    refreshWidgets(gladys);
    await gladys.setConnectionStatus(true);
  } catch (err) {
    logger.error('Post-connection initialization failed', err);
    await gladys
      .setConnectionStatus(false, {
        en: 'Initialization failed, check the integration logs.',
        fr: "L'initialisation a échoué, consultez les logs de l'intégration.",
        de: 'Initialisierung fehlgeschlagen, prüfen Sie die Logs der Integration.',
        es: 'La inicialización falló, consulte los registros de la integración.',
      })
      .catch(() => {});
  }
});

gladys.on('disconnected', () => stopReading());

gladys.handleShutdown((signal) => {
  logger.info(`Received ${signal} -> graceful shutdown`);
  stopReading();
});

logger.info('Starting the LinkNLink integration...');
gladys.connect().catch((err) => {
  logger.error('Initial connection failed', err);
  process.exit(1);
});
