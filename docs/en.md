# LinkNLink

LinkNLink hubs: temperature, humidity, motion and IR/RF remote, controlled locally.

## Installation

In Gladys, open **Integrations**, then the external integrations store. Search for **LinkNLink**, click **Install** and wait for the container to start.

## Configuration

Give each hub a fixed IP address in your router. In the **Configuration** tab, enter the hub IP addresses (separated by commas) and the refresh interval, save, then press **Test the connection**. Run a device scan in Gladys to add the hubs.

## Usage

Each hub becomes one device with temperature, humidity and (when the hub has a detector) motion. The integration works on your local network only: no cloud account is needed.

## Scenes and dashboards

**Triggers**: _Motion detected_ and _Hub offline_ (fired once per change, filterable by hub).

**Actions**: _Learn an IR/RF code_ (point a remote at the hub, the code is returned as hexadecimal), _Send an IR/RF code_ (hexadecimal or base64) and _Refresh the sensors_.

**Widget**: _LinkNLink hubs_ shows temperature, humidity and connection of each hub, with a refresh button.

## Limits

The communication frames are implemented from the public description of this family of hubs and have not been validated on every model yet: report any problem with the log lines.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-linknlink/issues).
