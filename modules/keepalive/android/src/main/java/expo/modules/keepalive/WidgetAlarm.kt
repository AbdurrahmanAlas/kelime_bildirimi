package expo.modules.keepalive

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Build
import android.util.Log
import java.util.Calendar

/**
 * Widget yenileme alarmı: her widget aralığının başında (örn. 10 dk: :00, :10, :20 ...) widget'a yenileme yayını yollar.
 * Sistemin 30 dakikalık güncellemesine ve "uygulamayı kapatma" gibi telefon ayarlarına bağlı kalmaz.
 */
class WidgetAlarmReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent?) {
    Widgets.refresh(context)
    WidgetAlarm.rescheduleFromPrefs(context)
  }
}

object WidgetAlarm {
  private const val PREFS = "kelime_widget_alarm"
  private const val KEY = "interval"

  fun schedule(ctx: Context, intervalMin: Int) {
    val iv = if (intervalMin < 1) 1 else intervalMin
    ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putInt(KEY, iv).apply()
    arm(ctx, iv)
  }

  fun rescheduleFromPrefs(ctx: Context) {
    val iv = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getInt(KEY, 0)
    if (iv > 0) arm(ctx, iv)
  }

  private fun arm(ctx: Context, iv: Int) {
    try {
      val am = ctx.getSystemService(Context.ALARM_SERVICE) as AlarmManager
      val step = iv * 60_000L
      val tz = Calendar.getInstance().timeZone
      val now = System.currentTimeMillis()
      val off = tz.getOffset(now).toLong()
      val next = ((now + off) / step + 1) * step - off + 1500L // dilimin hemen başı
      val pi = PendingIntent.getBroadcast(
        ctx, 4712, Intent(ctx, WidgetAlarmReceiver::class.java),
        PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
      )
      // Tam zamanlı alarm izni varsa (Android 12-13'te hazır gelir, pil kısıtlaması kaldırılınca da açılır) geciktirilmez
      if (Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms()) {
        am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next, pi)
      } else {
        am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next, pi)
      }
    } catch (e: Exception) {
      Log.e("KelimeWidgetAlarm", "schedule failed", e)
    }
  }
}
