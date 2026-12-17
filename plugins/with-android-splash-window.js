const { withDangerousMod, withMainActivity } = require('@expo/config-plugins');
const fs = require('fs');
const path = require('path');

const WINDOW_DRAWABLE = `<?xml version="1.0" encoding="utf-8"?>
<layer-list xmlns:android="http://schemas.android.com/apk/res/android">
  <item android:drawable="@color/splashscreen_background"/>
  <item>
    <bitmap android:gravity="center" android:src="@drawable/splashscreen_logo"/>
  </item>
</layer-list>
`;

const NATIVE_SPLASH_LAYOUT = `<?xml version="1.0" encoding="utf-8"?>
<FrameLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:id="@+id/native_splash_root"
    android:layout_width="match_parent"
    android:layout_height="match_parent"
    android:background="@color/splashscreen_background"
    android:clickable="true"
    android:focusable="true">

  <ImageView
      android:layout_width="240dp"
      android:layout_height="240dp"
      android:layout_gravity="center"
      android:contentDescription="@null"
      android:scaleType="fitCenter"
      android:src="@drawable/splashscreen_logo" />
</FrameLayout>
`;

const SPLASH_STYLE = `
  <style name="AppTheme" parent="Theme.AppCompat.DayNight.NoActionBar">
    <item name="android:editTextBackground">@drawable/rn_edit_text_material</item>
    <item name="colorPrimary">@color/colorPrimary</item>
    <item name="android:windowBackground">@drawable/splashscreen_window</item>
    <item name="android:statusBarColor">@android:color/transparent</item>
    <item name="android:navigationBarColor">@android:color/transparent</item>
  </style>
  <style name="Theme.App.SplashScreen" parent="Theme.SplashScreen">
    <item name="android:windowBackground">@drawable/splashscreen_window</item>
    <item name="android:windowDisablePreview">true</item>
    <item name="windowSplashScreenBackground">@color/splashscreen_background</item>
    <item name="windowSplashScreenAnimatedIcon">@drawable/splashscreen_logo</item>
    <item name="postSplashScreenTheme">@style/AppTheme</item>
  </style>
`;

/**
 * On some Android 12 OEMs the system splash paints background color only (no icon).
 * windowDisablePreview skips that starting window; MainActivity shows native_splash
 * as soon as the activity exists.
 */
function withAndroidSplashWindow(config) {
  config = withDangerousMod(config, [
    'android',
    async (config) => {
      const resRoot = path.join(config.modRequest.platformProjectRoot, 'app/src/main/res');
      const drawableDir = path.join(resRoot, 'drawable');
      const layoutDir = path.join(resRoot, 'layout');
      const valuesDir = path.join(resRoot, 'values');
      fs.mkdirSync(drawableDir, { recursive: true });
      fs.mkdirSync(layoutDir, { recursive: true });
      fs.writeFileSync(path.join(drawableDir, 'splashscreen_window.xml'), WINDOW_DRAWABLE);
      fs.writeFileSync(path.join(layoutDir, 'native_splash.xml'), NATIVE_SPLASH_LAYOUT);

      const stylesPath = path.join(valuesDir, 'styles.xml');
      if (fs.existsSync(stylesPath)) {
        let styles = fs.readFileSync(stylesPath, 'utf8');
        if (styles.includes('Theme.App.SplashScreen')) {
          styles = styles.replace(
            /<style name="AppTheme"[\s\S]*?<\/style>\s*<style name="Theme\.App\.SplashScreen"[\s\S]*?<\/style>/,
            SPLASH_STYLE.trim(),
          );
          fs.writeFileSync(stylesPath, styles);
        }
      }
      return config;
    },
  ]);

  config = withMainActivity(config, (config) => {
    let src = config.modResults.contents;
    if (!src.includes('SplashScreenManager.preventAutoHideCalled = true')) {
      src = src.replace(
        /SplashScreenManager\.registerOnActivity\(this\)\s*/,
        `SplashScreenManager.registerOnActivity(this)
    SplashScreenManager.preventAutoHideCalled = true
`,
      );
      config.modResults.contents = src;
    }
    return config;
  });

  return config;
}

module.exports = withAndroidSplashWindow;
