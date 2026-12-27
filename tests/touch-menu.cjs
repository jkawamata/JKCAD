const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
 const page=await browser.newPage({hasTouch:true,viewport:{width:1340,height:754}}),errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});page.setDefaultTimeout(4000);
 const html=fs.readFileSync(process.argv[2]||'JK_CAD.html','utf8').replace('resize();\n})();',`window.observe=()=>({p,zoom,panX,panY,origin:project(offset).slice(0,2).map((v,i)=>v+c.getBoundingClientRect()[i?"top":"left"]),ready:!anim&&!pendingWork,stage,drag:!!drag,others:others.length});resize();\n})();`);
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
 await page.touchscreen.tap(410,260);await page.touchscreen.tap(735,465);
 const initial=await read();assert.equal(initial.p.length,2);
 await send('Start',[550,360]);await sleep(180);assert(await page.isVisible('#touchHold'));assert(!await page.isVisible('#sketchTurn'));
 await sleep(420);assert(await page.isVisible('#sketchTurn'));await send('End');await page.keyboard.press('Escape');
 assert.deepEqual((await read()).p,initial.p);assert.equal((await read()).others,0);
 console.log('sketch hold OK');await checkPinch();
 await send('Start',[555,340]);await send('Start',[555,340],[695,340]);await sleep(550);
 assert(!await page.isVisible('#sketchTurn'));await send('Move',[585,370],[725,370]);await sleep(60);
 let moved=await read();assert(Math.abs(moved.panX-initial.panX-30)<1e-6);assert(Math.abs(moved.panY-initial.panY-30)<1e-6);
 await send('Move',[525,370],[785,370]);await sleep(60);await send('End');
 assert((await read()).zoom>initial.zoom);assert.deepEqual((await read()).p,initial.p);assert.equal((await read()).others,0);
 console.log('two fingers OK');
 await send('Start',[550,350]);await send('Move',[590,360]);await sleep(600);
 assert(!await page.isVisible('#touchHold'));assert(!await page.isVisible('#sketchTurn'));await send('End');
 await page.goto('about:blank');await page.setContent(html);await tap('files summary');await tap('sample');await wait();
 await tap('raise');await wait();await page.fill('#height','20');await page.keyboard.press('Tab');await tap('next');await wait();await tap('iso');await wait();
 await checkPinch();await send('Start',[510,365]);await sleep(600);await send('End');
 assert(await page.isVisible('#menuRotate'));await tap('menuRotate');assert(await page.isVisible('#transformCancel'));
 await send('Start',[405,365],[630,365]);await send('Move',[440,370],[665,370]);await send('End');
 assert(await page.isVisible('#transformCancel'));assert.deepEqual(errors,[]);console.log('drag, body menu, transform OK')
 }finally{await browser.close()}
})()
