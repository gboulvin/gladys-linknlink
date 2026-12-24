# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.1.0] - 2026-12-09

### Added

- LinkNLink hubs controlled locally over UDP: one device per hub with temperature, humidity and motion.
- Scene triggers `motion_detected` and `hub_offline`; scene actions `send_code`, `learn_code` and `refresh_sensors` (IR/RF remote).
- `hubs_status` dashboard widget and a "Test the connection" button in the configuration.
- Manifest texts and documentation in English, French, German and Spanish.

### Removed

- The template demo devices (weather station, light, plug, camera, switch, motion simulator) and their tests.

### Changed

- `@gladysassistant/integration-sdk` is already at its latest version (0.16.1): no upgrade needed.

[Unreleased]: https://github.com/gboulvin/gladys-linknlink/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-linknlink/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-linknlink/releases/tag/v1.1.0
