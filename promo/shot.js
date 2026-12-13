const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1920}});
await p.goto('file://'+process.cwd()+'/promo.html');await p.waitForTimeout(500);
const T={'1_baslangic':9.5,'2_bildirim':16.5,'3_widget':23,'4_icerik':28.5,'5_ayarla':34};
for(const [k,t] of Object.entries(T)){await p.evaluate(t=>window.render(t),t);await p.screenshot({path:`shots/${k}.png`});}
await b.close();})();
