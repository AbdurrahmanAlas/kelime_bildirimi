package expo.modules.keepalive

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.appwidget.AppWidgetManager
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.util.Log
import androidx.core.content.ContextCompat

/**
 * Kullanıcının açtığı "Kesintisiz mod": ön plan servisi uygulama sürecini canlı tutar,
 * böylece telefon arka plandaki uygulamayı kapatıp widget / bildirim zamanlayıcılarını silmez.
 * Her 5 dakikada widget'a yenileme yayını da gönderir.
 */
class KeepAliveService : Service() {
  private val handler = Handler(Looper.getMainLooper())
  private val tick = object : Runnable {
    override fun run() {
      refreshWidgets(this@KeepAliveService)
      handler.postDelayed(this, TICK_MS)
    }
  }

  override fun onBind(intent: Intent?): IBinder? = null

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    val notification = buildNotification()
    if (Build.VERSION.SDK_INT >= 34) {
      startForeground(NOTIF_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE)
    } else {
      startForeground(NOTIF_ID, notification)
    }
    handler.removeCallbacks(tick)
    handler.postDelayed(tick, TICK_MS)
    return START_STICKY
  }

  override fun onDestroy() {
    handler.removeCallbacks(tick)
    super.onDestroy()
  }

  private fun buildNotification(): Notification {
    ensureChannel(this)
    val launch = packageManager.getLaunchIntentForPackage(packageName)
    val pi = PendingIntent.getActivity(this, 0, launch, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
    var icon = resources.getIdentifier("notification_icon", "drawable", packageName)
    if (icon == 0) icon = applicationInfo.icon
    val b = if (Build.VERSION.SDK_INT >= 26) Notification.Builder(this, CHANNEL) else Notification.Builder(this)
    return b.setSmallIcon(icon)
      .setContentTitle("Kelime Pop çalışıyor")
      .setContentText("Widget ve bildirimler kesintisiz yenileniyor")
      .setContentIntent(pi)
      .setOngoing(true)
      .build()
  }

  companion object {
    private const val PREFS = "kelime_keepalive"
    private const val KEY = "enabled"
    private const val CHANNEL = "keepalive"
    private const val NOTIF_ID = 4711
    private const val TICK_MS = 5 * 60 * 1000L

    const val CHANNEL_ID = CHANNEL

    /** Bildirim kanalını oluşturur (varsa dokunmaz). Kanal ayar ekranı açılmadan önce de gerekir. */
    fun ensureChannel(ctx: Context) {
      if (Build.VERSION.SDK_INT < 26) return
      val nm = ctx.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
      if (nm.getNotificationChannel(CHANNEL) != null) return
      val ch = NotificationChannel(CHANNEL, "Kesintisiz mod", NotificationManager.IMPORTANCE_MIN)
      ch.setShowBadge(false)
      ch.setSound(null, null)
      nm.createNotificationChannel(ch)
    }

    fun isEnabled(ctx: Context): Boolean =
      ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getBoolean(KEY, false)

    fun setEnabled(ctx: Context, enabled: Boolean): Boolean {
      ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putBoolean(KEY, enabled).apply()
      return try {
        val i = Intent(ctx, KeepAliveService::class.java)
        if (enabled) ContextCompat.startForegroundService(ctx, i) else ctx.stopService(i)
        true
      } catch (e: Exception) {
        Log.e("KelimeKeepAlive", "service toggle failed", e)
        false
      }
    }

    fun startIfEnabled(ctx: Context) {
      if (!isEnabled(ctx)) return
      try {
        ContextCompat.startForegroundService(ctx, Intent(ctx, KeepAliveService::class.java))
      } catch (e: Exception) {
        Log.e("KelimeKeepAlive", "service start failed", e)
      }
    }

    fun refreshWidgets(ctx: Context) {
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
        Log.e("KelimeKeepAlive", "widget refresh failed", e)
      }
    }
  }
}
