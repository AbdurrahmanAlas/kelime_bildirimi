package expo.modules.keepalive

import android.appwidget.AppWidgetManager
import android.content.Context
import android.content.Intent
import android.util.Log

object Widgets {
  fun refresh(ctx: Context) {
    try {
      val manager = AppWidgetManager.getInstance(ctx)
      for (info in manager.getInstalledProvidersForPackage(ctx.packageName, null)) {
        val ids = manager.getAppWidgetIds(info.provider)
        if (ids == null || ids.isEmpty()) continue
        val refresh = Intent(AppWidgetManager.ACTION_APPWIDGET_UPDATE)
        refresh.component = info.provider
        refresh.putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, ids)
        ctx.sendBroadcast(refresh)
      }
    } catch (e: Exception) {
      Log.e("KelimeWidgets", "widget refresh failed", e)
    }
  }
}
