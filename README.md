# Aurora LuCI 2026

A modern, responsive LuCI theme for OpenWrt, combining a network-operations dashboard aesthetic with light, dark and automatic colour schemes.

**Status:** native LuCI theme integration scaffold is now present. It has not yet been built or tested on a physical/router target; treat it as development software until the build and runtime checks below pass.

## Features

- Native ucode theme templates using LuCI's standard page shell.
- Standard LuCI Bootstrap navigation contract, with Aurora styling layered on top.
- Light, dark and automatic (system preference) colour schemes.
- Russian-first visual direction and responsive layout.
- Original project styling; no copied third-party theme assets.

## Package layout

- `luci-theme-aurora/Makefile` — OpenWrt package definition.
- `luci-theme-aurora/ucode/template/themes/aurora/` — LuCI header and footer templates.
- `luci-theme-aurora/root/etc/uci-defaults/` — registers Aurora in LuCI's theme selector.
- `luci-theme-aurora/ipkg/postinst` — applies theme registration on package installation.
- `luci-theme-aurora/htdocs/luci-static/aurora/` — CSS, theme-mode controller and static preview.

The package currently depends on `luci-theme-bootstrap` for the established LuCI navigation renderer and baseline UI styles. Aurora overrides the visual layer while retaining LuCI's normal page and menu behavior.

## Build

Build from an OpenWrt source tree with the LuCI feed installed and updated:

```sh
./scripts/feeds update luci
./scripts/feeds install -a -p luci
```

Copy or symlink `luci-theme-aurora` into `feeds/luci/themes/`, then run:

```sh
make menuconfig
# Select LuCI → Themes → luci-theme-aurora
make package/feeds/luci/luci-theme-aurora/compile V=s
```

The exact package output depends on the OpenWrt release and target architecture. This repository does not yet publish prebuilt `.ipk` files.

## Preview

Open `luci-theme-aurora/htdocs/luci-static/aurora/demo.html` in a browser to preview the visual design system. The values in that standalone demo are illustrative only and are not router telemetry.

## Compatibility and validation

The templates follow the current ucode-based LuCI theme layout. Before calling a release stable, build and test on each intended OpenWrt release (starting with 23.05 and 24.10), verify installation/removal, login, navigation, CBI forms, tables, mobile layout and light/dark mode.

Live CPU, memory, temperature, network traffic and client data are not yet wired into a custom dashboard. Existing LuCI pages continue to provide their normal live data.

## License

Apache-2.0. See [LICENSE](LICENSE).
