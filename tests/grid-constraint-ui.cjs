const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
 const src=fs.readFileSync(process.argv[2],'utf8').replace('resize();\n})();',`
 const savedCanvasText=g.fillText;
 g.fillText=function(msg,...args){if(msg.includes?.('方眼解除'))window.caption=[msg,this.fillStyle];savedCanvasText.call(this,msg,...args)};
 window.observe=()=>({p,hover,shiftLock,gridKey,stage,spin:drag?.spin?.applied,ready:!anim,vertical:drag?.body?.vertical,shift:drag?.body?.shift});
 window.handles=()=>{
  const h=spinHandles.find(h=>h.i===2),r=c.getBoundingClientRect();
  const screen=v=>add(v,[r.left,r.top]);
  return {z:screen(h.label),center:screen(h.center),arc:screen(h.points.find(q=>spinHit(...q)===h&&len(sub(q,h.center))>12))}
 };
 resize();\n})();`);
 const errors=[];
 const page=await browser.newPage({viewport:{width:1340,height:754}});page.setDefaultTimeout(4000);
 page.on('pageerror',e=>{console.log(e.message);errors.push(e.message)});await page.setContent(src);
 const m=page.mouse,k=page.keyboard,info=()=>page.evaluate(()=>observe()),caption=()=>page.evaluate(()=>window.caption);
 await page.click('#rect');await page.waitForFunction(()=>observe().ready);await m.click(451,300);await m.move(723,512);
 const normal=await caption();assert.equal(normal[0],'スペースで方眼解除');
 await k.down('Space');assert.deepEqual(await caption(),['方眼解除中','#c32120']);
 await page.screenshot({path:'tmp/free491.png',clip:{x:0,y:530,width:340,height:220}});
 await k.up('Space');assert.deepEqual(await caption(),normal);
 await page.goto('about:blank');await page.setContent(src);await page.click('#files summary');await page.click('#sample');
 await page.waitForFunction(()=>observe().ready);await page.click('#raise');await page.waitForTimeout(900);
 await page.fill('#height','20');await k.press('Tab');await page.click('#next');await page.waitForTimeout(700);
 await page.click('#iso');await page.waitForTimeout(700);
 await m.click(510,365,{button:'right'});await page.click('#menuRotate');
 const handles=()=>page.evaluate(()=>handles());
 const reset=async()=>{await page.click('#transformCancel');await m.click(510,365,{button:'right'});await page.click('#menuRotate')};
 await k.down('Shift');await m.move(510,365);await m.down();await m.move(597,338,{steps:5});
 const a=await info();assert(a.vertical&&a.shift[1]>0&&a.shift.filter(v=>Math.abs(v)>1e-6).length===1);
 await k.down('Space');assert((await info()).gridKey);assert.notDeepEqual((await info()).shift,a.shift);
 const zStart=(await info()).shift;
 await k.up('Shift');assert.deepEqual((await info()).shift,zStart);
 await m.move(615,330);const xy=(await info()).shift;assert.equal(xy[1],zStart[1]);assert.notDeepEqual(xy,zStart);
 await k.down('Shift');await m.move(625,306);const zEnd=(await info()).shift;
 assert(zEnd[1]>xy[1]&&zEnd[0]===xy[0]&&zEnd[2]===xy[2]);await k.up('Shift');
 await m.up();await k.up('Space');await reset();
 const {z}=await handles();await m.move(...z);await m.down();await m.move(z[0],z[1]-55,{steps:5});
 const up=await info();assert(up.vertical&&up.shift[1]>0&&up.shift[0]===0&&up.shift[2]===0);
 await m.up();await reset();
 const {arc,center}=await handles(),dx=arc[0]-center[0],dy=arc[1]-center[1];
 const rad=32*Math.PI/180;
 await m.move(...arc);await m.down();await m.move(center[0]+dx*Math.cos(rad)-dy*Math.sin(rad),center[1]+dx*Math.sin(rad)+dy*Math.cos(rad),{steps:4});
 const spin=async()=>Math.abs((await info()).spin);
 assert.equal(await spin(),30);await k.down('Space');assert(Math.abs(await spin()-32)<.05);
 await k.down('Shift');assert.equal(await spin(),45);await k.up('Space');assert.equal(await spin(),45);
 await k.up('Shift');assert.equal(await spin(),30);await m.up();
 const tab=await browser.newPage({hasTouch:true,viewport:{width:1024,height:768}});tab.setDefaultTimeout(4000);
 tab.on('pageerror',e=>{console.log(e.message);errors.push(e.message)});await tab.setContent(src);
 await tab.tap('#rect');await tab.waitForFunction(()=>observe().ready);
 await tab.touchscreen.tap(360,250);await tab.tap('#shapeLock');await tab.tap('#gridRelease');await tab.touchscreen.tap(567,370);
 const [u,v]=await tab.evaluate(()=>observe().p);
 assert(Math.abs(Math.abs(u[0]-v[0])-Math.abs(u[1]-v[1]))<1e-6);
 assert.deepEqual(errors,[]);console.log('PASS caption, body XY/Z, rotation, touch');
 }finally{await browser.close()}
})()
