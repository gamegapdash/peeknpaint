import type { ConfigContext, ExpoConfig } from "@expo/config";

/**
 * Native project name. ios/PeekNPaint.* and the Fastlane scheme stay in sync.
 */
const nativeName = "PeekNPaint";

const displayName =
  process.env.EXPO_PUBLIC_APP_DISPLAY_NAME?.trim() || "PeekNPaint";
const packageId =
  process.env.EXPO_PUBLIC_PACKAGE_ID?.trim() ||
  "au.com.sourcecode.peeknpaint";
const scheme = process.env.EXPO_PUBLIC_SCHEME?.trim() || "peeknpaint";

const versionName = process.env.APP_VERSION_NAME?.trim() || "1.0.0";
const buildNumber = process.env.APP_BUILD_NUMBER?.trim() || "1";
const versionCode = Number(process.env.APP_VERSION_CODE?.trim() || "1");
const appleTeamId = process.env.APPLE_TEAM_ID?.trim() || undefined;

const cameraUsage =
  "PeekNPaint uses the camera to name what you point at and to take a colouring photo.";

export default ({ config }: ConfigContext): { expo: ExpoConfig } => ({
  expo: {
    ...config,
    name: nativeName,
    slug: "peeknpaint",
    version: versionName,
    orientation: "portrait",
    icon: "./assets/images/icon.png",
    scheme,
    userInterfaceStyle: "light",
    // Root window colour — avoids a white/empty flash when Android leaves the splash theme.
    backgroundColor: "#79D2FF",
    ios: {
      deploymentTarget: "17.0",
      bundleIdentifier: packageId,
      buildNumber: String(buildNumber),
      ...(appleTeamId ? { appleTeamId } : {}),
      infoPlist: {
        CFBundleDisplayName: displayName,
        NSCameraUsageDescription: cameraUsage,
        NSPhotoLibraryUsageDescription:
          "PeekNPaint saves your finished picture and lets you pick a portrait for My face.",
        NSPhotoLibraryAddUsageDescription:
          "PeekNPaint saves your finished picture to Photos.",
        ITSAppUsesNonExemptEncryption: false,
      },
    },
    android: {
      package: packageId,
      versionCode,
      backgroundColor: "#79D2FF",
      adaptiveIcon: {
        foregroundImage: "./assets/images/android-icon-foreground.png",
        backgroundImage: "./assets/images/android-icon-background.png",
        backgroundColor: "#79D2FF",
      },
      permissions: [
        "android.permission.CAMERA",
        "android.permission.READ_MEDIA_IMAGES",
        "android.permission.WRITE_EXTERNAL_STORAGE",
      ],
      predictiveBackGestureEnabled: false,
    },
    web: {
      favicon: "./assets/images/favicon.png",
      backgroundColor: "#79D2FF",
    },
    plugins: [
      "expo-router",
      [
        "expo-splash-screen",
        {
          backgroundColor: "#79D2FF",
          image: "./assets/images/splash-icon.png",
          imageWidth: 180,
        },
      ],
      [
        "expo-camera",
        {
          cameraPermission: cameraUsage,
          microphonePermission: "PeekNPaint does not record audio.",
          recordAudioAndroid: false,
        },
      ],
      [
        "expo-image-picker",
        {
          photosPermission:
            "PeekNPaint uses a photo for My face or for a sticker you make.",
          cameraPermission:
            "PeekNPaint uses the camera for a portrait on My face.",
        },
      ],
      [
        "expo-media-library",
        {
          photosPermission: "PeekNPaint saves your finished picture to Photos.",
          savePhotosPermission:
            "PeekNPaint saves your finished picture to Photos.",
          isAccessMediaLocationEnabled: false,
        },
      ],
      [
        "expo-build-properties",
        {
          android: {
            minSdkVersion: 26,
          },
        },
      ],
      "@kesha-antonov/react-native-background-downloader",
      ["./plugins/with-android-app-label", { label: displayName }],
      "./plugins/with-android-splash-window",
      "./plugins/with-android-release-signing",
      "./plugins/with-ios-development-team",
    ],
    experiments: {
      typedRoutes: true,
      reactCompiler: true,
    },
    extra: {
      appEnv: process.env.EXPO_PUBLIC_ENV ?? "production",
      packageId,
      displayName,
      scheme,
    },
  },
});
