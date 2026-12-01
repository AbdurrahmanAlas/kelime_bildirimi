// expo prebuild sonrası android/ klasörünü Play Store kurallarına göre denetler.
const fs = require('fs');
const m = fs.readFileSync('android/app/src/main/AndroidManifest.xml', 'utf8');
const g = fs.readFileSync('android/app/build.gradle', 'utf8');
let fails = 0;
const ok = (c, msg) => { if (!c) { fails++; console.log('KALDI  ' + msg); } else console.log('tamam  ' + msg); };
ok(/applicationId ['"]com\.abdurrahmanalas\.kelimebildirimi['"]/.test(g), 'paket adı');
const removed = (n) => new RegExp(`${n}"[^>]*tools:node="remove"`).test(m) || !m.includes(n);
ok(removed('SYSTEM_ALERT_WINDOW'), 'SYSTEM_ALERT_WINDOW engelli');
ok(removed('WRITE_EXTERNAL_STORAGE') && removed('READ_EXTERNAL_STORAGE'), 'depolama izinleri engelli');
ok(m.includes('com.google.android.gms.ads.APPLICATION_ID'), 'AdMob uygulama kimliği bildirilmiş');
ok(m.includes('RNWidgetProvider') || m.includes('WordWidget'), 'widget sağlayıcısı var');
ok(/android:name="com\.google\.firebase\.messaging\.default_notification_icon"/.test(m) || m.includes('notification_icon'), 'bildirim ikonu tanımlı');
process.exit(fails ? 1 : 0);
