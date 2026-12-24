# Android Widget Backup

Tracked, non-secret copies of the custom native Android home screen widget files for `ummat-calendar` (because `android/` is gitignored).

## Files Included
- `java/com/khanr7433/ummatcalendar/UmmatWidget.java`
- `java/com/khanr7433/ummatcalendar/WidgetHelperModule.java`
- `java/com/khanr7433/ummatcalendar/WidgetHelperPackage.java`
- `res/layout/ummat_widget.xml`
- `res/xml/ummat_widget_info.xml`
- `res/drawable/widget_background.xml` (pitch-black `#000000` oval, `2dp` `#FFFFFF` border)
- `res/drawable/widget_preview.xml` (matching preview oval)

**Excluded on purpose (keep secret / machine-specific):**
- `android/key.properties`
- `credentials/android/keystore.jks`
- `android/local.properties`

## Restore After `npx expo prebuild --platform android --clean`

1. Copy the mirrored folders into `android/app/src/main/`:
   ```powershell
   Copy-Item -Recurse -Force assets\android-widget-backup\java\* android\app\src\main\java\
   Copy-Item -Recurse -Force assets\android-widget-backup\res\* android\app\src\main\res\
   ```

2. Register the native module in `android/app/src/main/java/com/khanr7433/ummatcalendar/MainApplication.kt`:
   ```kotlin
   packageList =
     PackageList(this).packages.apply {
       add(WidgetHelperPackage())
     }
   ```

3. Register the widget receiver inside `<application>` in `android/app/src/main/AndroidManifest.xml`:
   ```xml
   <receiver android:name=".UmmatWidget" android:exported="true">
     <intent-filter>
       <action android:name="android.appwidget.action.APPWIDGET_UPDATE"/>
     </intent-filter>
     <meta-data android:name="android.appwidget.provider" android:resource="@xml/ummat_widget_info"/>
   </receiver>
   ```

4. Restore release signing in `android/app/build.gradle` (reads from gitignored `android/key.properties`):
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
   And inside `buildTypes.release`:
   ```groovy
   signingConfig rootProject.file('key.properties').exists() ? signingConfigs.release : signingConfigs.debug
   ```

5. **Windows 260-char path fix (optional, for local CMake/ninja builds):**
   In `android/app/build.gradle` under `android`:
   ```groovy
   externalNativeBuild {
       cmake {
           version "3.31.0"
           buildStagingDirectory file("D:/ucxx")
       }
   }
   ```
   And under `android.defaultConfig`:
   ```groovy
   externalNativeBuild {
       cmake {
           arguments "-DCMAKE_OBJECT_PATH_MAX=128"
       }
   }
   ```
