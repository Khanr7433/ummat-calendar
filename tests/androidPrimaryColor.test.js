import { setColorResource } from "../plugins/withAndroidPrimaryColor";

describe("Android primary color config plugin", () => {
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
});
