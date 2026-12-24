package com.khanr7433.ummatcalendar;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.SharedPreferences;
import android.os.Bundle;
import android.util.TypedValue;
import android.view.View;
import android.widget.RemoteViews;

/**
 * Circular clock widget.
 * Uses RelativeLayout to automatically align text container with the background image.
 * Scaling: Aggressive scaling to ensure text readability even if minWidth under-reports.
 */
public class UmmatWidget extends AppWidgetProvider {

    private static final String SHARED_PREFS_FILE = "react-native";

    static void updateAppWidget(Context context, AppWidgetManager appWidgetManager,
                                int appWidgetId) {

        SharedPreferences prefs = context.getSharedPreferences(SHARED_PREFS_FILE, Context.MODE_PRIVATE);
        String topDate = prefs.getString("widget_top_date", "-- -- --");
        String hijriDate = prefs.getString("widget_hijri_date", "-- -- --");

        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.ummat_widget);
        views.setTextViewText(R.id.widget_top_date, topDate);
        views.setTextViewText(R.id.widget_hijri_date, hijriDate);

        // Get Widget Dimensions
        Bundle options = appWidgetManager.getAppWidgetOptions(appWidgetId);
        int width = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH);
        
        if (width == 0) width = 160;

        // Use width as primary scale factor.
        // Since minWidth often under-reports (e.g. 100dp for a 160dp view), we use a lower denominator.
        // Baseline: 120dp -> 1.0x scale.
        
        float scale = width / 120f;
        
        // Clamp scale:
        // Min 0.85f: Ensure text is readable but doesn't overflow 100dp. 
        // Max 1.8f: Prevent explosion on tablets.
        scale = Math.max(0.85f, Math.min(scale, 1.8f));

        // Base Sizes (Increased for better visibility)
        // Top: 11sp
        views.setTextViewTextSize(R.id.widget_top_date, TypedValue.COMPLEX_UNIT_SP, 11f * scale);
        
        // Hijri: 13sp
        views.setTextViewTextSize(R.id.widget_hijri_date, TypedValue.COMPLEX_UNIT_SP, 13f * scale);
        
        // Clock: 32sp (Restored from 28sp)
        views.setTextViewTextSize(R.id.widget_clock, TypedValue.COMPLEX_UNIT_SP, 32f * scale);
        
        // Label: 9sp
        views.setTextViewTextSize(R.id.widget_bottom_text, TypedValue.COMPLEX_UNIT_SP, 9f * scale);

        appWidgetManager.updateAppWidget(appWidgetId, views);
    }

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        for (int appWidgetId : appWidgetIds) {
            updateAppWidget(context, appWidgetManager, appWidgetId);
        }
    }

    @Override
    public void onAppWidgetOptionsChanged(Context context, AppWidgetManager appWidgetManager,
                                          int appWidgetId, Bundle newOptions) {
        // Re-scale on resize
        updateAppWidget(context, appWidgetManager, appWidgetId);
    }

    @Override
    public void onEnabled(Context context) {}

    @Override
    public void onDisabled(Context context) {}
}
