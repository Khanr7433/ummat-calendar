# Android Widget Backup

This directory is the tracked, non-secret source for the custom Android home-screen widget. Since `android/` is gitignored, update these files rather than editing only their generated copies.

## Tracked files

- `java/com/khanr7433/ummatcalendar/UmmatWidget.java`
- `java/com/khanr7433/ummatcalendar/WidgetHelperModule.java`
- `java/com/khanr7433/ummatcalendar/WidgetHelperPackage.java`
- `res/layout/ummat_widget.xml`
- `res/xml/ummat_widget_info.xml`
- `res/drawable/widget_background.xml`
- `res/drawable/widget_preview.xml`

## Automatic restoration

The `withAndroidWidget` Expo config plugin copies the tracked `java/` and `res/` files into `android/app/src/main/` and registers `UmmatWidget` and `WidgetHelperPackage` during Android prebuild. It runs on clean and regular prebuilds, and repeated application does not duplicate registrations.

No manual widget copy or registration is needed after `npx expo prebuild --platform android --clean`.

The widget's `widget_background.xml` and `widget_preview.xml` intentionally retain a pitch-black `#000000` oval with a `2dp` `#FFFFFF` border.

## Excluded from automatic restoration

Signing keys and machine-specific Android configuration are not stored here and are never copied by the widget plugin:

- `android/key.properties`
- `credentials/android/keystore.jks`
- `android/local.properties`

### Optional release signing configuration

After a clean prebuild, restore release signing in `android/app/build.gradle` if needed (the values come from gitignored `android/key.properties`):

```groovy
signingConfigs {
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
}
```

Inside `buildTypes.release`:

```groovy
signingConfig rootProject.file('key.properties').exists() ? signingConfigs.release : signingConfigs.debug
```

### Optional Windows 260-character path fix

For local CMake/ninja builds that hit the Windows path limit, apply this in `android/app/build.gradle` under `android`:

```groovy
externalNativeBuild {
    cmake {
        version "3.31.0"
        buildStagingDirectory file("D:/ucxx")
    }
}
```

Under `android.defaultConfig`:

```groovy
externalNativeBuild {
    cmake {
        arguments "-DCMAKE_OBJECT_PATH_MAX=128"
    }
}
```
