include $(TOPDIR)/rules.mk

LUCI_TITLE:=Aurora LuCI 2026 Theme
LUCI_DESCRIPTION:=Responsive LuCI theme with light, dark and automatic colour schemes
LUCI_DEPENDS:=+luci-base
LUCI_PKGARCH:=all

PKG_NAME:=luci-theme-aurora
PKG_VERSION:=0.1.0
PKG_RELEASE:=1

include $(TOPDIR)/feeds/luci/luci.mk

# The initial milestone installs the static design-system assets.
# LuCI theme template registration will be added after compatibility
# is validated against the target LuCI release.
