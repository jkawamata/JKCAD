const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
 const page=await browser.newPage({hasTouch:true,isMobile:true,viewport:{width:1340,height:754}}),errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});page.setDefaultTimeout(4000);
 const html=fs.readFileSync(process.argv[2],'utf8').replace('resize();\n})();',`window.createShape=type=>{
  const make=(mode,p,angle=0)=>({mode,p,angle,q:outline(p,mode,angle)});
  const a=make('rect',[[-20,-15],[20,15]],25);
  const b=make('circle',[[34,0],[41,0]]);
  if(type==='group')a.bundle=b.bundle={};
  others=type==='group'?[a,b]:[type==='rect'?a:make(type,type==='line'?[[-20,0],[20,0]]:[[0,0],[20,15]])];
  p=[];vertexGrip=sketchBoxPick=null;draw()
 };
 window.observe=()=>({items:sketchItems(),ready:!anim&&!pendingWork,handles:angleEdit?editHandles(angleEdit.items,angleEdit.ids).map(h=>sketchMap().map(h.v)):[],center:angleEdit?sketchMap().map(angleEdit.center):null});resize();\n})();`);
 const client=await page.context().newCDPSession(page);
 const send=(type,...pts)=>client.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:pts.map(([x,y],id)=>({x,y,id}))});
 const wait=()=>page.waitForFunction(()=>observe().ready),read=()=>page.evaluate(()=>observe()),sleep=ms=>page.waitForTimeout(ms),tap=id=>page.tap('#'+id);
 await page.setContent(html);await tap('rect');await wait();
 await page.touchscreen.tap(410,260);await page.touchscreen.tap(735,465);
 for(const type of ['touch','rect','circle','line','ellipse','group']){
  if(type==='touch'){await send('Start',[550,360]);await sleep(650);await send('End')}
  else{await page.evaluate(t=>createShape(t),type);await page.mouse.click(670,377,{button:'right'})}
  const before=await read();assert(before.center,type);
  const [x,y]=before.center;
  if(type==='touch'){
   await send('Start',[x+8,y]);await send('Move',[x+96,y+48]);await send('End')
  }else{
   await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+90,y+47,{steps:4});await page.mouse.up()
  }
  await sleep(90);const after=await read();
  const dx=after.items[0].q[0][0]-before.items[0].q[0][0],dy=after.items[0].q[0][1]-before.items[0].q[0][1];
  console.log(type,dx,dy);assert(dx>5&&dy<0);
  after.items.forEach((a,i)=>a.q.forEach(([u,v],k)=>{
   const [x,y]=before.items[i].q[k];assert(Math.hypot(u-x-dx,v-y-dy)<1e-6)
  }));
  await page.keyboard.press('Control+z');await wait();assert.deepEqual((await read()).items,before.items)
 }
 for(const [type,i] of [['rect',0],['rect',4],['ellipse',0],['line',0],['rect',-1]]){
  await page.evaluate(t=>createShape(t),type);await page.mouse.click(670,377,{button:'right'});
  const before=await read(),[x,y]=i<0?before.center:before.handles[i];
  if(i===0&&type==='rect'&&process.env.PREVIEW)await page.screenshot({path:process.env.PREVIEW,clip:{x:475,y:190,width:580,height:470}});
  await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+66,y+32,{steps:4});
  const free=await read();await page.keyboard.down('Shift');await sleep(60);
  const locked=await read(),q=locked.items[0].q;
  const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  if(i<0)assert.equal(q[0][1],before.items[0].q[0][1]);
  else if(type==='rect'){
   assert(Math.abs(dist(q[0],q[1])-dist(q[1],q[2]))<1e-6);
   if(!i)assert(dist(q[2],before.items[0].q[2])<1e-6)
  }else if(type==='line')assert.equal(q[0][1],q[1][1]);
  else assert(Math.abs(dist(q[0],q[48])-dist(q[24],q[72]))<1e-6);
  await page.keyboard.up('Shift');await sleep(50);assert.deepEqual((await read()).items,free.items);
  if(i<0){await page.keyboard.press('Escape');await page.mouse.up();assert.deepEqual((await read()).items,before.items)}
  else{await page.keyboard.down('Shift');await page.mouse.up();await page.keyboard.up('Shift');assert.deepEqual((await read()).items,locked.items)}
  console.log('Shift',type,i)
 }
 assert.deepEqual(errors,[])
 }finally{await browser.close()}
})()
