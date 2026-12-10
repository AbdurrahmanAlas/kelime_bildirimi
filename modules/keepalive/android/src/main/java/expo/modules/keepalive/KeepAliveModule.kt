package expo.modules.keepalive

import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class KeepAliveModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("KeepAlive")

    Function("setEnabled") { enabled: Boolean ->
      val ctx = appContext.reactContext ?: return@Function false
      KeepAliveService.setEnabled(ctx, enabled)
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
