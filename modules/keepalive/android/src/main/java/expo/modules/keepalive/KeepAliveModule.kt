package expo.modules.keepalive

import android.content.Intent
import android.provider.Settings
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class KeepAliveModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("KeepAlive")

    Function("setEnabled") { enabled: Boolean ->
      val ctx = appContext.reactContext ?: return@Function false
      KeepAliveService.setEnabled(ctx, enabled)
    }

    // Widget'ı her aralığın başında yenileyen alarm (kesintisiz moddan bağımsız).
    Function("scheduleWidgetRefresh") { intervalMin: Int ->
      val ctx = appContext.reactContext ?: return@Function false
      WidgetAlarm.schedule(ctx, intervalMin)
      true
    }

    // "Kelime Pop çalışıyor" bildirimini gizlemek için: sistemin bu bildirim kanalı ayar ekranını açar.
    // Kanal kapatılınca bildirim görünmez; servis (ve widget yenileme) çalışmaya devam eder.
    Function("openNotificationSettings") {
      val ctx = appContext.reactContext ?: return@Function false
      try {
        KeepAliveService.ensureChannel(ctx)
        val i = Intent(Settings.ACTION_CHANNEL_NOTIFICATION_SETTINGS)
          .putExtra(Settings.EXTRA_APP_PACKAGE, ctx.packageName)
          .putExtra(Settings.EXTRA_CHANNEL_ID, KeepAliveService.CHANNEL_ID)
          .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        ctx.startActivity(i)
        true
      } catch (e: Exception) {
        try {
          ctx.startActivity(Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS)
            .putExtra(Settings.EXTRA_APP_PACKAGE, ctx.packageName)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
          true
        } catch (e2: Exception) { false }
      }
    }

    Function("isEnabled") {
      val ctx = appContext.reactContext ?: return@Function false
      KeepAliveService.isEnabled(ctx)
    }

    // Uygulama her açıldığında, mod açıksa servisin çalıştığından emin ol.
    OnActivityEntersForeground {
      appContext.reactContext?.let { KeepAliveService.startIfEnabled(it) }
    }
  }
}
