package expo.modules.keepalive

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/** Telefon açılınca, kesintisiz mod açıksa servisi yeniden başlatır. */
class KeepAliveBootReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent?) {
    KeepAliveService.startIfEnabled(context)
    WidgetAlarm.rescheduleFromPrefs(context)
    KeepAliveService.refreshWidgets(context)
  }
}
