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

  /**
   * Ana ekrana gerçekten yerleşmiş widget sayısı. Bazı telefonlar (Oppo, Realme, Xiaomi) izin yokken
   * widget'a numara verir ama ekrana koymaz; bunların boyut bilgisi boş kalır, sayılmaz.
   */
  fun placedCount(ctx: Context, name: String): Int {
    val manager = AppWidgetManager.getInstance(ctx)
    var n = 0
    for (info in manager.getInstalledProvidersForPackage(ctx.packageName, null)) {
      if (!info.provider.className.endsWith(".$name")) continue
      for (id in manager.getAppWidgetIds(info.provider)) {
        val o = manager.getAppWidgetOptions(id)
        if (o.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH) > 0 || o.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_WIDTH) > 0) n++
      }
    }
    return n
  }
}
