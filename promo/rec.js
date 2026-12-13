const { chromium } = require('playwright');
(async()=>{
  const b = await chromium.launch(); const p = await b.newPage({viewport:{width:1080,height:1920}});
  await p.goto('file://'+process.cwd()+'/promo.html'); await p.waitForTimeout(500);
  const FPS=24, D=37, N=FPS*D;
  require('fs').mkdirSync('frames',{recursive:true});
  for(let i=0;i<N;i++){ await p.evaluate(t=>window.render(t), i/FPS); await p.screenshot({path:`frames/f${String(i).padStart(4,'0')}.jpg`,type:'jpeg',quality:92}); }
  await b.close();
})();
