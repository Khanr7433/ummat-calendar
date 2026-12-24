const { withAndroidColors } = require("@expo/config-plugins");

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

function withAndroidPrimaryColor(config) {
  return withAndroidColors(config, (modConfig) => {
    modConfig.modResults.resources = setColorResource(
      modConfig.modResults.resources,
      "colorPrimary",
      BRAND_PRIMARY,
    );
    return modConfig;
  });
}

module.exports = withAndroidPrimaryColor;
module.exports.setColorResource = setColorResource;
