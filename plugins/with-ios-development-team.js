const { withXcodeProject } = require('@expo/config-plugins');

/** Set DEVELOPMENT_TEAM from APPLE_TEAM_ID so local Debug builds can sign after prebuild. */
const withIosDevelopmentTeam = (config) => {
  return withXcodeProject(config, (config) => {
    const teamId =
      process.env.APPLE_TEAM_ID?.trim() || process.env.FASTLANE_TEAM_ID?.trim();

    if (!teamId) {
      console.warn('APPLE_TEAM_ID not set — skip DEVELOPMENT_TEAM in the Xcode project');
      return config;
    }

    const section = config.modResults.pbxXCBuildConfigurationSection();
    Object.keys(section).forEach((key) => {
      const entry = section[key];
      if (entry.isa === 'XCBuildConfiguration' && entry.buildSettings) {
        entry.buildSettings.DEVELOPMENT_TEAM = teamId;
      }
    });

    console.log(`iOS DEVELOPMENT_TEAM=${teamId}`);
    return config;
  });
};

module.exports = withIosDevelopmentTeam;
