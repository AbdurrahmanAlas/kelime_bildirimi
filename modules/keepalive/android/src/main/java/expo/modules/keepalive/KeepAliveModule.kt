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

    Function("placedWidgetCount") { name: String ->
      val ctx = appContext.reactContext ?: return@Function -1
      Widgets.placedCount(ctx, name)
    }
  }
}
