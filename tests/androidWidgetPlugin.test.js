const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const {
  ensureWidgetPackageRegistration,
  ensureWidgetReceiver,
  restoreWidgetFiles,
} = require("../plugins/withAndroidWidget");

describe("Android widget config plugin", () => {
  test("adds the receiver registration idempotently", () => {
    const manifest = {
      manifest: {
        application: [
          {
            receiver: [
              {
                $: { "android:name": ".UmmatWidget" },
                "intent-filter": [
                  {
                    action: [
                      { $: { "android:name": "android.intent.action.OTHER" } },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      },
    };

    ensureWidgetReceiver(manifest);
    ensureWidgetReceiver(manifest);

    const [receiver] = manifest.manifest.application[0].receiver;
    expect(manifest.manifest.application[0].receiver).toHaveLength(1);
    expect(receiver.$["android:exported"]).toBe("true");
    expect(
      receiver["intent-filter"].filter((filter) =>
        filter.action.some(
          (action) =>
            action.$["android:name"] ===
            "android.appwidget.action.APPWIDGET_UPDATE",
        ),
      ),
    ).toHaveLength(1);
    expect(receiver["meta-data"]).toEqual([
      {
        $: {
          "android:name": "android.appwidget.provider",
          "android:resource": "@xml/ummat_widget_info",
        },
      },
    ]);
  });

  test("adds the native package registration exactly once", () => {
    const source = [
      "class MainApplication {",
      "  val packageList =",
      "      PackageList(this).packages.apply {",
      "      }",
      "}",
    ].join("\n");

    const once = ensureWidgetPackageRegistration(source);
    const twice = ensureWidgetPackageRegistration(once);

    expect(twice).toBe(once);
    expect(twice.match(/add\(WidgetHelperPackage\(\)\)/g)).toHaveLength(1);
  });

  test("copies the tracked widget files into a clean Android source tree", () => {
    const backupRoot = path.resolve(
      __dirname,
      "../assets/android-widget-backup",
    );
    const temporaryRoot = fs.mkdtempSync(
      path.join(os.tmpdir(), "ummat-widget-plugin-"),
    );
    const destinationRoot = path.join(temporaryRoot, "app", "src", "main");
    fs.mkdirSync(destinationRoot, { recursive: true });

    try {
      restoreWidgetFiles(backupRoot, destinationRoot);

      for (const relativePath of [
        "java/com/khanr7433/ummatcalendar/UmmatWidget.java",
        "java/com/khanr7433/ummatcalendar/WidgetHelperModule.java",
        "java/com/khanr7433/ummatcalendar/WidgetHelperPackage.java",
        "res/drawable/widget_background.xml",
        "res/drawable/widget_preview.xml",
        "res/layout/ummat_widget.xml",
        "res/xml/ummat_widget_info.xml",
      ]) {
        expect(
          fs.readFileSync(path.join(destinationRoot, relativePath)),
        ).toEqual(fs.readFileSync(path.join(backupRoot, relativePath)));
      }
    } finally {
      fs.rmSync(temporaryRoot, { recursive: true, force: true });
    }
  });
});
