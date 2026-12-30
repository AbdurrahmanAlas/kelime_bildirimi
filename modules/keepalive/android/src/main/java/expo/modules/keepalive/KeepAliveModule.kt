package expo.modules.keepalive

import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class KeepAliveModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("KeepAlive")

    // Widget'ı her aralığın başında yenileyen alarm.
    Function("scheduleWidgetRefresh") { intervalMin: Int ->
      val ctx = appContext.reactContext ?: return@Function false
      WidgetAlarm.schedule(ctx, intervalMin)
      true
    }

    Function("pinWidget") { name: String ->
      val ctx = appContext.reactContext ?: return@Function false
      Pinned.request(ctx, name)
    }

    Function("pinnedWidgetCount") { name: String ->
      val ctx = appContext.reactContext ?: return@Function 0
      Pinned.count(ctx, name)
    }
  }
}
