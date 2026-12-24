const fs = require("node:fs");
const path = require("node:path");
const {
  withAndroidManifest,
  withDangerousMod,
  withMainApplication,
} = require("@expo/config-plugins");

const WIDGET_RECEIVER = ".UmmatWidget";
const WIDGET_UPDATE_ACTION = "android.appwidget.action.APPWIDGET_UPDATE";
const WIDGET_PROVIDER_NAME = "android.appwidget.provider";
const WIDGET_PROVIDER_RESOURCE = "@xml/ummat_widget_info";
const PACKAGE_REGISTRATION = "add(WidgetHelperPackage())";

function ensureManifestEntry(entries, name, attributes) {
  const entry =
    entries.find((candidate) => candidate.$?.["android:name"] === name) ||
    { $: { "android:name": name } };

  entry.$ = { ...entry.$, ...attributes, "android:name": name };
  if (!entries.includes(entry)) {
    entries.push(entry);
  }
  return entry;
}

function ensureWidgetReceiver(manifest) {
  const application = manifest.manifest.application?.[0];
  if (!application) {
    throw new Error("Android manifest has no application element");
  }

  application.receiver ||= [];
  const receiver = ensureManifestEntry(application.receiver, WIDGET_RECEIVER, {
    "android:exported": "true",
  });

  receiver["intent-filter"] ||= [];
  let updateFilter = receiver["intent-filter"].find((filter) =>
    filter.action?.some(
      (action) => action.$?.["android:name"] === WIDGET_UPDATE_ACTION,
    ),
  );
  if (!updateFilter) {
    updateFilter = {
      action: [{ $: { "android:name": WIDGET_UPDATE_ACTION } }],
    };
    receiver["intent-filter"].push(updateFilter);
  }

  receiver["meta-data"] ||= [];
  const providerMetadata = ensureManifestEntry(
    receiver["meta-data"],
    WIDGET_PROVIDER_NAME,
    { "android:resource": WIDGET_PROVIDER_RESOURCE },
  );
  providerMetadata.$["android:resource"] = WIDGET_PROVIDER_RESOURCE;

  return manifest;
}

function ensureWidgetPackageRegistration(contents) {
  const registrationPattern = /^[ \t]*add\(WidgetHelperPackage\(\)\)[ \t]*$/m;
  if (registrationPattern.test(contents)) {
    return contents;
  }

  const packageListPattern =
    /^([ \t]*)PackageList\(this\)\.packages\.apply[ \t]*\{/m;
  const packageListMatch = contents.match(packageListPattern);
  if (!packageListMatch) {
    throw new Error(
      "Could not find the React Native package list in MainApplication",
    );
  }

  const insertionPoint = packageListMatch.index + packageListMatch[0].length;
  const indentation = `${packageListMatch[1]}    `;
  return `${contents.slice(0, insertionPoint)}\n${indentation}${PACKAGE_REGISTRATION}${contents.slice(insertionPoint)}`;
}

function restoreWidgetFiles(sourceRoot, destinationRoot) {
  for (const directory of ["java", "res"]) {
    const source = path.join(sourceRoot, directory);
    if (!fs.existsSync(source)) {
      throw new Error(`Android widget backup is missing ${directory}`);
    }

    fs.cpSync(source, path.join(destinationRoot, directory), {
      recursive: true,
    });
  }
}

function withAndroidWidget(config) {
  config = withDangerousMod(config, [
    "android",
    async (modConfig) => {
      const sourceRoot = path.join(
        modConfig.modRequest.projectRoot,
        "assets",
        "android-widget-backup",
      );
      const destinationRoot = path.join(
        modConfig.modRequest.platformProjectRoot,
        "app",
        "src",
        "main",
      );

      restoreWidgetFiles(sourceRoot, destinationRoot);
      return modConfig;
    },
  ]);

  config = withAndroidManifest(config, (modConfig) => {
    modConfig.modResults = ensureWidgetReceiver(modConfig.modResults);
    return modConfig;
  });

  config = withMainApplication(config, (modConfig) => {
    if (modConfig.modResults.language !== "kt") {
      throw new Error(
        `Unsupported MainApplication language: ${modConfig.modResults.language}`,
      );
    }
    modConfig.modResults.contents = ensureWidgetPackageRegistration(
      modConfig.modResults.contents,
    );
    return modConfig;
  });

  return config;
}

module.exports = withAndroidWidget;
module.exports.ensureManifestEntry = ensureManifestEntry;
module.exports.ensureWidgetReceiver = ensureWidgetReceiver;
module.exports.ensureWidgetPackageRegistration =
  ensureWidgetPackageRegistration;
module.exports.restoreWidgetFiles = restoreWidgetFiles;
