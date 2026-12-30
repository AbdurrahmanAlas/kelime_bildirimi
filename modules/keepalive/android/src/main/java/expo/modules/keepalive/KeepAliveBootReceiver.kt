package expo.modules.keepalive

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/** Telefon açılınca ya da uygulama güncellenince widget alarmını yeniden kurar. */
class KeepAliveBootReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent?) {
    WidgetAlarm.rescheduleFromPrefs(context)
    Widgets.refresh(context)
  }
}
