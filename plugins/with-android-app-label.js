const { AndroidConfig, withStringsXml } = require("@expo/config-plugins");

/** Launcher label. Keeps the home-screen name in sync with EXPO_PUBLIC_APP_DISPLAY_NAME. */
function withAndroidAppLabel(config, { label } = {}) {
  if (!label) return config;

  return withStringsXml(config, (config) => {
    config.modResults = AndroidConfig.Strings.setStringItem(
      [
        AndroidConfig.Resources.buildResourceItem({
          name: "app_name",
          value: label,
        }),
      ],
      config.modResults,
    );
    return config;
  });
}

module.exports = withAndroidAppLabel;
