const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
 const src=fs.readFileSync(process.argv[2]||'JK_CAD.html','utf8').replace('resize();\n})();',`
 const savedCanvasText=g.fillText;
 g.fillText=function(msg,...args){if(msg.includes?.('方眼解除'))window.caption=[msg,this.fillStyle];savedCanvasText.call(this,msg,...args)};
 window.observe=()=>({p,hover,shiftLock,gridKey,bodyShiftHeld,stage,ready:!anim,vertical:drag?.body?.vertical,shift:drag?.body?.shift});
 resize();\n})();`);
 const errors=[];
 const page=await browser.newPage({viewport:{width:1340,height:754}});page.setDefaultTimeout(4000);
 page.on('pageerror',e=>{console.log(e.message);errors.push(e.message)});await page.setContent(src);
 const m=page.mouse,k=page.keyboard,info=()=>page.evaluate(()=>observe()),caption=()=>page.evaluate(()=>window.caption);
 await page.click('#rect');await page.waitForFunction(()=>observe().ready);await m.click(451,300);await m.move(723,512);
 const normal=await caption();assert.equal(normal[0],'スペースで方眼解除');
 await k.down('Space');assert.deepEqual(await caption(),['方眼解除中','#c32120']);
 await k.up('Space');assert.deepEqual(await caption(),normal);
 await page.goto('about:blank');await page.setContent(src);await page.click('#files summary');await page.click('#sample');
 await page.waitForFunction(()=>observe().ready);await page.click('#raise');await page.waitForTimeout(900);
 await page.fill('#height','20');await k.press('Tab');await page.click('#next');await page.waitForTimeout(700);
 await page.click('#iso');await page.waitForTimeout(700);
 await m.click(510,365,{button:'right'});await page.click('#menuRotate');
 await k.down('Shift');await m.move(510,365);await m.down();await m.move(520,310,{steps:5});
 const a=await info();console.log(a);assert(a.vertical&&a.shift[1]>0&&a.shift[0]===0&&a.shift[2]===0);
 await k.down('Space');assert((await info()).gridKey);
 await k.up('Shift');assert.equal((await info()).vertical,false);await m.up();await k.up('Space');
 const tab=await browser.newPage({hasTouch:true,viewport:{width:1024,height:768}});tab.setDefaultTimeout(4000);
 tab.on('pageerror',e=>{console.log(e.message);errors.push(e.message)});await tab.setContent(src);
 await tab.tap('#rect');await tab.waitForFunction(()=>observe().ready);
 await tab.touchscreen.tap(360,250);await tab.tap('#shapeLock');await tab.tap('#gridRelease');await tab.touchscreen.tap(567,370);
 const [u,v]=await tab.evaluate(()=>observe().p);
 assert(Math.abs(Math.abs(u[0]-v[0])-Math.abs(u[1]-v[1]))<1e-6);
 assert.deepEqual(errors,[]);console.log('PASS caption, body Z, touch');
 }finally{await browser.close()}
})()
