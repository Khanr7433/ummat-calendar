import {
  setColorResource,
  setThemeAccentColors,
} from "../plugins/withAndroidPrimaryColor";

describe("Android theme color config plugin", () => {
  test("updates the app theme color while preserving other resources", () => {
    const resources = {
      color: [
        { $: { name: "colorPrimary" }, _: "#023c69" },
        { $: { name: "notification_icon_color" }, _: "#ffffff" },
      ],
    };

    const updated = setColorResource(resources, "colorPrimary", "#4F46E5");

    expect(updated.color).toEqual([
      { $: { name: "colorPrimary" }, _: "#4F46E5" },
      { $: { name: "notification_icon_color" }, _: "#ffffff" },
    ]);
  });

  test("adds the primary color if generated resources omit it", () => {
    expect(setColorResource({}, "colorPrimary", "#4F46E5")).toEqual({
      color: [{ $: { name: "colorPrimary" }, _: "#4F46E5" }],
    });
  });

  test("sets appcompat and native accents to the primary color", () => {
    const styles = {
      resources: {
        style: [
          {
            $: { name: "AppTheme", parent: "Theme.AppCompat.DayNight.NoActionBar" },
            item: [{ $: { name: "colorPrimary" }, _: "@color/colorPrimary" }],
          },
          {
            $: { name: "DatePickerDialogTheme", parent: "Theme.AppCompat.Light.Dialog" },
            item: [{ $: { name: "colorAccent" }, _: "@color/datePicker_colorAccent" }],
          },
        ],
      },
    };

    const updated = setThemeAccentColors(styles);
    const appTheme = updated.resources.style[0];
    const datePickerTheme = updated.resources.style[1];

    expect(appTheme.item).toEqual(
      expect.arrayContaining([
        { $: { name: "colorAccent" }, _: "@color/colorPrimary" },
        { $: { name: "android:colorAccent" }, _: "@color/colorPrimary" },
      ]),
    );
    expect(appTheme.item).toHaveLength(3);
    expect(datePickerTheme.item).toContainEqual({
      $: { name: "android:colorAccent" },
      _: "@color/datePicker_colorAccent",
    });
  });

  test("does not duplicate accent entries when applied repeatedly", () => {
    const styles = {
      resources: {
        style: [
          {
            $: { name: "AppTheme", parent: "Theme.AppCompat.DayNight.NoActionBar" },
            item: [],
          },
          {
            $: { name: "DatePickerDialogTheme", parent: "Theme.AppCompat.Light.Dialog" },
            item: [{ $: { name: "colorAccent" }, _: "@color/datePicker_colorAccent" }],
          },
        ],
      },
    };

    const updated = setThemeAccentColors(setThemeAccentColors(styles));

    expect(updated.resources.style[0].item).toHaveLength(2);
    expect(updated.resources.style[1].item).toHaveLength(2);
  });
});
