# Aurora LuCI 2026

A modern, responsive LuCI theme concept for OpenWrt, combining a network-operations dashboard aesthetic with a choice of light, dark and system colour schemes.

**Status:** early development scaffold. This repository is not yet a ready-to-install LuCI theme. The first milestone establishes the visual design system and package layout; LuCI template integration and live router data are subsequent milestones.

## Design goals

- Light, dark and automatic (system preference) colour schemes.
- Russian-first interface, with translation support planned.
- Responsive layout for desktop, tablet and mobile.
- Clear cards for router health, network traffic and connected clients.
- Accessible contrast, keyboard focus states and reduced-motion support.
- No copied assets from other themes; original project styling.

## Planned milestones

1. **Foundation:** colour tokens, typography, responsive components and theme-mode persistence.
2. **LuCI integration:** package metadata, theme templates and appearance settings compatible with supported LuCI releases.
3. **Live data:** connect dashboard components to LuCI/RPC data rather than displaying mock values.
4. **Validation:** build and test on OpenWrt 23.05+ and current LuCI.

## Repository layout

- `luci-theme-aurora/` — OpenWrt package scaffold and theme assets.
- `docs/` — design notes and screenshots (to be added).

## Development

The CSS and JavaScript in this initial scaffold are plain browser assets. The theme-mode switch can be previewed by loading `luci-theme-aurora/htdocs/luci-static/aurora/demo.html` in a browser.

Do not treat the demo values as router telemetry. Live monitoring will be wired to LuCI in a later milestone.

## License

Apache-2.0. See [LICENSE](LICENSE).
