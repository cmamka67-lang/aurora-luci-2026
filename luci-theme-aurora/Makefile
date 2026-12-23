include $(TOPDIR)/rules.mk

LUCI_TITLE:=Aurora LuCI 2026 Theme
LUCI_DESCRIPTION:=Responsive LuCI theme with light, dark and automatic colour schemes
LUCI_DEPENDS:=+luci-base +luci-theme-bootstrap +luci-mod-status
LUCI_PKGARCH:=all

PKG_NAME:=luci-theme-aurora
PKG_VERSION:=0.2.0
PKG_RELEASE:=4
PKG_LICENSE:=Apache-2.0

define Package/luci-theme-aurora/postrm
#!/bin/sh
[ -n "$${IPKG_INSTROOT}" ] || {
  if [ "$$(uci -q get luci.main.mediaurlbase)" = "/luci-static/aurora" ]; then
    uci set luci.main.mediaurlbase='/luci-static/bootstrap'
  fi
  uci -q delete luci.themes.Aurora
  uci commit luci
}
endef

include $(TOPDIR)/feeds/luci/luci.mk

# call BuildPackage - OpenWrt buildroot signature
