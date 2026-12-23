# Aurora LuCI 2026

A modern, responsive LuCI theme for OpenWrt, combining a network-operations dashboard aesthetic with light, dark and automatic colour schemes.

**Status:** native LuCI theme integration and an initial live router dashboard are present. The OpenWrt 25.12.6 Filogic SDK build and runtime installation still need to pass before this can be called a tested release.

## Target build

The primary build target is OpenWrt 25.12.6 on MediaTek Filogic:

- SDK: `openwrt-sdk-25.12.6-mediatek-filogic`
- Package architecture: `aarch64_cortex-a53`
- LuCI feed branch: `openwrt-25.12`
- Package format: **APK** (OpenWrt 25.12 and later use APK, not IPK).

A GitHub Actions workflow builds the package on pushes affecting the theme and can also be started manually from the Actions tab. The resulting APK and SHA256 checksum are uploaded as a workflow artifact.

## Features

- Native ucode theme templates using the OpenWrt 25.12 LuCI template API.
- Standard LuCI page shell and Bootstrap navigation hooks.
- Light, dark and automatic (system preference) colour schemes.
- Russian-first visual direction and responsive layout.
- A dedicated Aurora dashboard with live hostname/model, uptime, load average, memory use, WAN state, WAN RX/TX throughput and active DHCP clients.
- Dashboard refreshes status periodically and uses a read-only rpcd ACL.
- Original project styling; no copied third-party theme assets.

## Package layout

- `luci-theme-aurora/Makefile` — OpenWrt package definition.
- `luci-theme-aurora/ucode/template/themes/aurora/` — LuCI header and footer templates.
- `luci-theme-aurora/root/etc/uci-defaults/` — registers Aurora in LuCI's theme selector.
- `luci-theme-aurora/root/usr/share/luci/menu.d/` — adds the Aurora dashboard menu entry.
- `luci-theme-aurora/root/usr/share/rpcd/acl.d/` — grants read-only access to the dashboard's required status methods.
- `luci-theme-aurora/htdocs/luci-static/resources/view/status/aurora.js` — live dashboard view.
- `luci-theme-aurora/htdocs/luci-static/aurora/` — CSS, theme-mode controller and static preview.

The package depends on `luci-theme-bootstrap` for the established LuCI navigation renderer and baseline UI styles, and on `luci-mod-status` for the Status menu parent. Aurora overrides the visual layer while retaining LuCI's normal page and menu behavior.

## Build locally

Use the matching OpenWrt 25.12.6 Filogic SDK from the [official download directory](https://downloads.openwrt.org/releases/25.12.6/targets/mediatek/filogic/). Add the LuCI release feed and package:

```sh
printf '%s\n' 'src-git luci https://git.openwrt.org/project/luci.git;openwrt-25.12' > feeds.conf
./scripts/feeds update luci
mkdir -p package/feeds/luci
ln -s /path/to/aurora-luci-2026/luci-theme-aurora package/feeds/luci/luci-theme-aurora
make defconfig
make package/utils/lua/compile V=s
make package/feeds/luci/luci-theme-aurora/compile V=s
```

The generated package is an `.apk`, not an `.ipk`.

## Install on OpenWrt 25.12

Copy the generated APK to the router, verify its checksum, then install it:

```sh
apk add --allow-untrusted /tmp/luci-theme-aurora-*.apk
```

Then open **System → Language and Style** in LuCI and select **Aurora LuCI 2026**. Keep an SSH session available during first testing so the theme can be reverted if the browser UI has a problem.

## Preview

Open `luci-theme-aurora/htdocs/luci-static/aurora/demo.html` in a browser to preview the visual design system. The values in that standalone demo are illustrative only and are not router telemetry.

## Compatibility and validation

The templates follow the OpenWrt 25.12 ucode-based LuCI theme layout. The automated build must pass, followed by installation and checks of login, navigation, CBI forms, tables, mobile layout and light/dark mode on a real device.

The initial dashboard reads system and DHCP information directly from ubus. Per-interface traffic graphs and thermal sensors are not included yet; temperature support will be added only where the device exposes a usable sensor. Existing LuCI pages continue to provide their normal live data.

## License

Apache-2.0. See [LICENSE](LICENSE).
