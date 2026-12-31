package expo.modules.keepalive

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.content.BroadcastReceiver
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.os.Build
import android.util.Log
import android.widget.Toast

/**
 * "Ekle" düğmesiyle istenen widget gerçekten ekrana konunca telefon bu alıcıyı çağırır.
 * Yalnız bu onayı gelen widget'lar sayılır: bazı telefonlar ekranda olmayanı da "var" diye bildiriyor.
 */
class PinnedReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent?) {
    val id = intent?.getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, -1) ?: -1
    if (id > 0) Pinned.remember(context, id)
    val msg = if (java.util.Locale.getDefault().language == "tr") "Widget ana ekrana eklendi ✅" else "Widget added to the home screen ✅"
    Toast.makeText(context, msg, Toast.LENGTH_LONG).show()
  }
}

object Pinned {
  private const val PREFS = "kelime_widget_pinned"
  private const val KEY = "ids"

  private fun provider(ctx: Context, name: String): ComponentName? =
    AppWidgetManager.getInstance(ctx).getInstalledProvidersForPackage(ctx.packageName, null)
      .firstOrNull { it.provider.className.endsWith(".$name") }?.provider

  private fun ids(ctx: Context): Set<String> =
    ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getStringSet(KEY, emptySet()) ?: emptySet()

  fun remember(ctx: Context, id: Int) {
    ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putStringSet(KEY, ids(ctx) + id.toString()).apply()
  }

  /** Onayı gelmiş ve hâlâ silinmemiş widget sayısı. */
  fun count(ctx: Context, name: String): Int {
    val p = provider(ctx, name) ?: return 0
    val saved = ids(ctx)
    return AppWidgetManager.getInstance(ctx).getAppWidgetIds(p).count { saved.contains(it.toString()) }
  }

  fun request(ctx: Context, name: String): Boolean {
    if (Build.VERSION.SDK_INT < 26) return false
    return try {
      val manager = AppWidgetManager.getInstance(ctx)
      val p = provider(ctx, name)
      if (p == null || !manager.isRequestPinAppWidgetSupported) return false
      // Telefon, widget numarasını bu niyete ekleyebilsin diye değiştirilebilir olmalı
      val mutable = if (Build.VERSION.SDK_INT >= 31) PendingIntent.FLAG_MUTABLE else 0
      val done = PendingIntent.getBroadcast(
        ctx, (System.currentTimeMillis() % Int.MAX_VALUE).toInt(), Intent(ctx, PinnedReceiver::class.java),
        mutable or PendingIntent.FLAG_UPDATE_CURRENT
      )
      manager.requestPinAppWidget(p, null, done)
    } catch (e: Exception) {
      Log.e("KelimeWidgets", "pin failed", e)
      false
    }
  }
}
