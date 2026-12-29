const fs = require("node:fs");
const path = require("node:path");
const {
  withDangerousMod,
  withMainActivity,
  withAppBuildGradle,
} = require("expo/config-plugins");

const HARDENED_STYLES_XML = `<resources xmlns:tools="http://schemas.android.com/tools">
  <style name="AppTheme" parent="Theme.AppCompat.Light.NoActionBar">
    <item name="android:editTextBackground">@drawable/rn_edit_text_material</item>
    <item name="colorPrimary">@color/colorPrimary</item>
    <item name="colorAccent">@color/colorPrimary</item>
    <item name="android:colorAccent">@color/colorPrimary</item>
    <item name="android:datePickerDialogTheme">@style/DatePickerDialogTheme</item>
    <item name="android:timePickerDialogTheme">@style/TimePickerDialogTheme</item>
    <item name="android:timePickerStyle">@style/TimePickerTheme</item>
  </style>
  <style name="DatePickerDialogTheme" parent="Theme.AppCompat.Light.Dialog">
    <item name="colorPrimary">@color/datePicker_colorAccent</item>
    <item name="colorAccent">@color/datePicker_colorAccent</item>
    <item name="android:colorAccent">@color/datePicker_colorAccent</item>
    <item name="android:windowBackground">#FFFFFF</item>
  </style>
  <style name="TimePickerDialogTheme" parent="Theme.AppCompat.Light.Dialog">
    <item name="colorPrimary">@color/timePicker_headerBackground</item>
    <item name="colorAccent">@color/timePicker_numbersSelectorColor</item>
    <item name="android:colorAccent">@color/timePicker_numbersSelectorColor</item>
    <item name="android:windowBackground">#FFFFFF</item>
    <item name="android:timePickerStyle">@style/TimePickerTheme</item>
  </style>
  <style name="TimePickerTheme" parent="android:Widget.Material.Light.TimePicker">
    <item name="android:headerBackground">@color/timePicker_headerBackground</item>
    <item name="android:headerTimeTextAppearance">@style/TimePickerHeaderText</item>
    <item name="android:headerAmPmTextAppearance">@style/TimePickerHeaderAmPmText</item>
    <item name="android:numbersBackgroundColor">#F3F4F6</item>
    <item name="android:numbersTextColor">#111827</item>
    <item name="android:numbersInnerTextColor">#111827</item>
    <item name="android:numbersSelectorColor">@color/timePicker_numbersSelectorColor</item>
    <item name="android:amPmTextColor">#E0E7FF</item>
  </style>
  <style name="TimePickerHeaderText" parent="android:TextAppearance.Material.Widget.ActionBar.Title">
    <item name="android:textSize">56sp</item>
    <item name="android:textColor">#FFFFFF</item>
  </style>
  <style name="TimePickerHeaderAmPmText" parent="android:TextAppearance.Material.Widget.ActionBar.Subtitle">
    <item name="android:textSize">16sp</item>
    <item name="android:textColor">#FFFFFF</item>
  </style>
  <style name="Theme.App.SplashScreen" parent="AppTheme">
    <item name="android:windowBackground">@color/splashscreen_background</item>
  </style>
</resources>
`;

const SPLASH_DENSITIES = [
  "drawable-mdpi",
  "drawable-hdpi",
  "drawable-xhdpi",
  "drawable-xxhdpi",
  "drawable-xxxhdpi",
];

function patchMainActivity(contents) {
  let updated = contents;
  if (!updated.includes("import androidx.core.view.WindowCompat")) {
    updated = updated.replace(
      "import android.os.Bundle",
      "import android.os.Bundle\nimport androidx.core.view.WindowCompat",
    );
  }
  if (!updated.includes("WindowCompat.setDecorFitsSystemWindows(window, false)")) {
    updated = updated.replace(
      "super.onCreate(null)",
      "WindowCompat.setDecorFitsSystemWindows(window, false)\n    super.onCreate(null)",
    );
  }
  return updated;
}

function patchBuildGradle(contents) {
  let updated = contents;

  // 1. Windows 260-char MAX_PATH CMake workaround
  if (!updated.includes("buildStagingDirectory")) {
    updated = updated.replace(
      "compileSdk rootProject.ext.compileSdkVersion",
      `compileSdk rootProject.ext.compileSdkVersion

    // Short staging directory + object path cap avoids Windows 260-char MAX_PATH errors in ninja
    externalNativeBuild {
        cmake {
            version "3.31.0"
            buildStagingDirectory file("D:/ucxx")
        }
    }`,
    );
  }

  if (!updated.includes("-DCMAKE_OBJECT_PATH_MAX=128")) {
    updated = updated.replace(
      /buildConfigField "String", "REACT_NATIVE_RELEASE_LEVEL".*$/m,
      (match) => `${match}

        externalNativeBuild {
            cmake {
                arguments "-DCMAKE_OBJECT_PATH_MAX=128"
            }
        }`,
    );
  }

  // 2. Release signing config reading gitignored android/key.properties
  if (!updated.includes("keyPropsFile")) {
    updated = updated.replace(
      /signingConfigs\s*\{\s*debug\s*\{[\s\S]*?\n\s*\}\s*\n\s*\}/,
      (match) =>
        match.replace(
          /\n\s*\}$/,
          `
        release {
            def keyPropsFile = rootProject.file('key.properties')
            if (keyPropsFile.exists()) {
                def keyProps = new Properties()
                keyProps.load(new FileInputStream(keyPropsFile))
                storeFile file(keyProps['storeFile'])
                storePassword keyProps['storePassword']
                keyAlias keyProps['keyAlias']
                keyPassword keyProps['keyPassword']
            }
        }
    }`,
        ),
    );
  }

  updated = updated.replace(
    /(release\s*\{[\s\S]*?)signingConfig\s+signingConfigs\.debug/,
    "$1signingConfig rootProject.file('key.properties').exists() ? signingConfigs.release : signingConfigs.debug",
  );

  return updated;
}

function withAndroidHardening(config) {
  // Restore hardened styles.xml and replace Expo's placeholder splash target-grid drawables
  config = withDangerousMod(config, [
    "android",
    async (modConfig) => {
      const resRoot = path.join(
        modConfig.modRequest.platformProjectRoot,
        "app",
        "src",
        "main",
        "res",
      );
      const stylesPath = path.join(resRoot, "values", "styles.xml");
      fs.mkdirSync(path.dirname(stylesPath), { recursive: true });
      fs.writeFileSync(stylesPath, HARDENED_STYLES_XML, "utf8");

      const iconPath = path.join(
        modConfig.modRequest.projectRoot,
        "assets",
        "icon.png",
      );
      if (fs.existsSync(iconPath)) {
        for (const density of SPLASH_DENSITIES) {
          const targetDir = path.join(resRoot, density);
          if (fs.existsSync(targetDir)) {
            fs.copyFileSync(
              iconPath,
              path.join(targetDir, "splashscreen_logo.png"),
            );
          }
        }
      }
      return modConfig;
    },
  ]);

  config = withMainActivity(config, (modConfig) => {
    modConfig.modResults.contents = patchMainActivity(
      modConfig.modResults.contents,
    );
    return modConfig;
  });

  config = withAppBuildGradle(config, (modConfig) => {
    modConfig.modResults.contents = patchBuildGradle(
      modConfig.modResults.contents,
    );
    return modConfig;
  });

  return config;
}

module.exports = withAndroidHardening;
module.exports.patchMainActivity = patchMainActivity;
module.exports.patchBuildGradle = patchBuildGradle;
