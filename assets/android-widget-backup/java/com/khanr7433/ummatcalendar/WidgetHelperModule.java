package com.khanr7433.ummatcalendar;

import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReactContextBaseJavaModule;
import com.facebook.react.bridge.ReactMethod;

public class WidgetHelperModule extends ReactContextBaseJavaModule {

    private final ReactApplicationContext reactContext;

    public WidgetHelperModule(ReactApplicationContext reactContext) {
        super(reactContext);
        this.reactContext = reactContext;
    }

    @Override
    public String getName() {
        return "WidgetHelper";
    }

    @ReactMethod
    public void forceUpdate() {
        Context context = reactContext.getApplicationContext();
        AppWidgetManager appWidgetManager = AppWidgetManager.getInstance(context);
        ComponentName thisWidget = new ComponentName(context, UmmatWidget.class);
        int[] appWidgetIds = appWidgetManager.getAppWidgetIds(thisWidget);
        
        for (int appWidgetId : appWidgetIds) {
             UmmatWidget.updateAppWidget(context, appWidgetManager, appWidgetId);
        }
    }
}
