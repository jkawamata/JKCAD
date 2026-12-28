const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
 const page=await browser.newPage({hasTouch:true,isMobile:true,viewport:{width:1340,height:754}}),errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});page.setDefaultTimeout(4000);
 const html=fs.readFileSync(process.argv[2],'utf8').replace('resize();\n})();',`window.observe=()=>({p,zoom,panX,panY,origin:project(offset).slice(0,2).map((v,i)=>v+c.getBoundingClientRect()[i?"top":"left"]),ready:!anim&&!pendingWork,stage,drag:!!drag,others:others.length});resize();\n})();`);
 const client=await page.context().newCDPSession(page);
 const send=(type,...pts)=>client.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:pts.map(([x,y],id)=>({x,y,id}))});
 const wait=()=>page.waitForFunction(()=>observe().ready),read=()=>page.evaluate(()=>observe()),sleep=ms=>page.waitForTimeout(ms),tap=id=>page.tap('#'+id);
 async function checkPinch(){
  const center=[560,345],start=await read();
  const fingers=r=>[[560-r,345],[560+r,345]];
  await send('Start',...fingers(70));
  for(const radius of [140,35,70]){
   await send('Move',...fingers(radius));await sleep(80);
   const state=await read(),ratio=radius/70;
   assert(Math.abs(state.zoom/start.zoom-ratio)<1e-6);
   for(const [i,v] of center.entries())assert(Math.abs(state.origin[i]-v-(start.origin[i]-v)*ratio)<0.1)
  }
  await send('End');console.log(start.stage,'pinch 2x, 0.5x, 1x and center OK')
 }
 await page.setContent(html);await tap('rect');await wait();
 await checkPinch();
 assert.equal(await page.evaluate(()=>visualViewport.scale),1);
 await send('Start',[70,200],[70,350]);
 await send('Move',[70,130],[70,430]);await send('End');await sleep(200);
 assert.equal(await page.evaluate(()=>visualViewport.scale),1);
 assert(await page.evaluate(()=>['gesturestart','gesturechange'].every(type=>!document.dispatchEvent(new Event(type,{cancelable:true})))));
 assert.deepEqual(errors,[]);console.log('page scale OK')
 }finally{await browser.close()}
})()
