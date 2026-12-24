const {
  AndroidConfig,
  withAndroidColors,
  withAndroidStyles,
} = require("expo/config-plugins");

const BRAND_PRIMARY = "#4F46E5";

function setColorResource(resources, name, value) {
  const colors = resources.color || [];
  const existingColor = colors.find((color) => color.$?.name === name);

  if (existingColor) {
    existingColor._ = value;
  } else {
    resources.color = [...colors, { $: { name }, _: value }];
  }

  return resources;
}

function setThemeColor(styles, name, value) {
  return AndroidConfig.Styles.assignStylesValue(styles, {
    add: true,
    parent: AndroidConfig.Styles.getAppThemeGroup(),
    name,
    value,
  });
}

function setThemeAccentColors(styles) {
  styles = setThemeColor(styles, "colorAccent", "@color/colorPrimary");
  styles = setThemeColor(styles, "android:colorAccent", "@color/colorPrimary");
  return AndroidConfig.Styles.assignStylesValue(styles, {
    add: true,
    parent: {
      name: "DatePickerDialogTheme",
      parent: "Theme.AppCompat.Light.Dialog",
    },
    name: "android:colorAccent",
    value: "@color/datePicker_colorAccent",
  });
}

function withAndroidPrimaryColor(config) {
  config = withAndroidColors(config, (modConfig) => {
    modConfig.modResults.resources = setColorResource(
      modConfig.modResults.resources,
      "colorPrimary",
      BRAND_PRIMARY,
    );
    return modConfig;
  });

  return withAndroidStyles(config, (modConfig) => {
    modConfig.modResults = setThemeAccentColors(modConfig.modResults);
    return modConfig;
  });
}

module.exports = withAndroidPrimaryColor;
module.exports.setColorResource = setColorResource;
module.exports.setThemeAccentColors = setThemeAccentColors;
