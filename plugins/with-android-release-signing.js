const { withAppBuildGradle } = require('@expo/config-plugins');

/**
 * Inject release signing from certs/keystore.properties after each prebuild.
 * storeFile in that file is repo-relative (certs/pickandpaint-release.keystore).
 */
const withAndroidReleaseSigning = (config) => {
  return withAppBuildGradle(config, (config) => {
    let contents = config.modResults.contents;

    if (contents.includes('certs/keystore.properties')) {
      return config;
    }

    const propsBlock = `
// Release signing — credentials live in ../certs/keystore.properties
def keystorePropertiesFile = rootProject.file('../certs/keystore.properties')
def keystoreProperties = new Properties()
if (keystorePropertiesFile.exists()) {
    keystoreProperties.load(new FileInputStream(keystorePropertiesFile))
}
`;

    if (!contents.includes('android {')) {
      console.warn('Could not find android { in app/build.gradle');
      return config;
    }
    contents = contents.replace(/android \{/, `${propsBlock}\nandroid {`);

    const signingConfigsBlock = `signingConfigs {
        debug {
            storeFile file('debug.keystore')
            storePassword 'android'
            keyAlias 'androiddebugkey'
            keyPassword 'android'
        }
        release {
            if (keystorePropertiesFile.exists()) {
                storeFile rootProject.file("../\${keystoreProperties['storeFile']}")
                storePassword keystoreProperties['storePassword']
                keyAlias keystoreProperties['keyAlias']
                keyPassword keystoreProperties['keyPassword']
            }
        }
    }`;

    const signingRegex = /signingConfigs\s*\{\s*debug\s*\{[\s\S]*?\}\s*\}/;

    if (!signingRegex.test(contents)) {
      console.warn('Could not find signingConfigs.debug in app/build.gradle');
      return config;
    }
    contents = contents.replace(signingRegex, signingConfigsBlock);

    const releaseSigning =
      /buildTypes\s*\{[\s\S]*?\brelease\s*\{[\s\S]*?signingConfig\s+signingConfigs\.debug/;

    if (!releaseSigning.test(contents)) {
      console.warn(
        'Could not rewrite release signingConfig — check app/build.gradle after prebuild',
      );
    } else {
      contents = contents.replace(
        /(buildTypes\s*\{[\s\S]*?\brelease\s*\{[\s\S]*?)signingConfig\s+signingConfigs\.debug/,
        `$1if (keystorePropertiesFile.exists()) {
                signingConfig signingConfigs.release
            } else {
                signingConfig signingConfigs.debug
            }`,
      );
    }

    console.log('Android release signing (certs/keystore.properties) applied');
    config.modResults.contents = contents;
    return config;
  });
};

module.exports = withAndroidReleaseSigning;
