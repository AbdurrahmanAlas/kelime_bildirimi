const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1920}});
await p.goto('file://'+process.cwd()+'/shots2.html');await p.waitForTimeout(400);
for(const [i,n] of [['a','6_diller'],['b','7_seviye'],['c','8_ozellikler']]){await (await p.$('#'+i)).screenshot({path:`shots/${n}.png`});}
await b.close();})();
