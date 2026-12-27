const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
 const page=await browser.newPage({hasTouch:true,isMobile:true,viewport:{width:1340,height:754}}),errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});page.setDefaultTimeout(4000);
 const html=fs.readFileSync(process.argv[2]||'JK_CAD.html','utf8').replace('resize();\n})();',`window.observe=()=>({p,grips:(angleEdit||activeVertexGrip())?editHandles(sketchItems(),(angleEdit||activeVertexGrip()).ids).map(h=>add(sketchMap().map(h.v),[c.getBoundingClientRect().left,c.getBoundingClientRect().top])):[],zoom,panX,panY,origin:project(offset).slice(0,2).map((v,i)=>v+c.getBoundingClientRect()[i?"top":"left"]),ready:!anim&&!pendingWork,stage,drag:!!drag,others:others.length});resize();\n})();`);
 const client=await page.context().newCDPSession(page);
 const send=(type,...pts)=>client.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:pts.map(([x,y],id)=>({x,y,id}))});
 const wait=()=>page.waitForFunction(()=>observe().ready),read=()=>page.evaluate(()=>observe()),sleep=ms=>page.waitForTimeout(ms),tap=id=>page.tap('#'+id);
 await page.setContent(html);await tap('rect');await wait();
 await page.touchscreen.tap(410,260);await page.touchscreen.tap(735,465);
 await send('Start',[550,360]);await sleep(640);await send('End');
 const a=await read();assert.equal(a.grips.length,8);
 await page.evaluate(()=>{window.events=[];for(const type of ['pointerdown','pointerup','pointercancel','gotpointercapture'])document.addEventListener(type,e=>events.push([type,e.target.id]),true)});
 const resize=async([x,y],dx,dy,hold=0)=>{
  await send('Start',[x,y]);if(hold)await sleep(hold);
  for(let i=1;i<=6;i++)await send('Move',[x+dx*i/6,y+dy*i/6]);
  await send('End');await sleep(100);return read()
 };
 const [x,y]=a.grips[0];
 const b=await resize([x+13,y],-55,-55);
 assert(!await page.evaluate(()=>events.some(([name])=>name==='pointercancel')));
 assert(b.p[0][0]<a.p[0][0]&&b.p[0][1]>a.p[0][1]);assert.deepEqual(b.p[1],a.p[1]);
 await page.touchscreen.tap(...b.grips[4]);assert.equal((await read()).grips.length,8);
 const next=await resize(b.grips[5],55,0,620);
 assert(next.p[1][0]>b.p[1][0]);assert.equal(next.p[1][1],b.p[1][1]);assert.deepEqual(next.p[0],b.p[0]);
 console.log('PASS corner, tap, held midpoint',a.p,b.p,next.p);
 assert.notDeepEqual(a.p,b.p);assert.equal(b.grips.length,8);assert.deepEqual(errors,[])
 }finally{await browser.close()}
})()
