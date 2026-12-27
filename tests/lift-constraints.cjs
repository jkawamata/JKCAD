const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  const page=await b.newPage({viewport:{width:1340,height:754}}),errors=[];
  page.setDefaultTimeout(4500);page.on('pageerror',e=>{console.log(e.message);errors.push(e.message)});
  const src=fs.readFileSync(process.argv[2]||'JK_CAD.html','utf8').replace('resize();\n})();',`window.probe=()=>({collisionOn,ready:!anim&&!pendingWork,stage,h,p,axis,arrow:arrow&&add(arrow,[c.getBoundingClientRect().left,c.getBoundingClientRect().top]),pitch:handlePitch,free:gridBypass(),makeSeparate});resize();\n})();`);
  const click=id=>page.click('#'+id),read=()=>page.evaluate(()=>probe()),wait=()=>page.waitForFunction(()=>probe().ready),m=page.mouse,k=page.keyboard;
  for(const id of ['rect','circle','ellipse']){
   await page.goto('about:blank');await page.setContent(src);if((await read()).collisionOn)await click('collisionToggle');await click(id);
   if(await page.isVisible('#choose-'+id))await click('choose-'+id);
   await wait();await m.click(540,295);
   if(id==='rect')await k.down('Shift');
   await m.click(680,390);await k.up('Shift');await click('raise');await wait();
   const {arrow,axis,p,pitch,stage}=await read();assert.equal(stage,'pull');
   const [x,y]=p[1].map((n,i)=>Math.abs(n-p[0][i]));
   if(id==='rect')assert.equal(x,y);
   const base=id==='rect'?x:id==='circle'?2*Math.hypot(x,y):2*Math.max(x,y);
   const move=d=>m.move(...arrow.map((a,i)=>a+axis[i]*d));
   await m.move(...arrow);await m.down();await move(43);await wait();
   const normal=(await read()).h;assert.ok(Math.abs(normal/pitch-Math.round(normal/pitch))<1e-5);
   await k.down('Shift');await wait();assert.ok(Math.abs((await read()).h-base)<1e-5);
   await move(-38);await wait();assert.ok(Math.abs((await read()).h+base)<1e-5);
   await move(43);await k.up('Shift');await wait();assert.equal((await read()).h,normal);
   await k.down('Space');await wait();assert.ok((await read()).free);assert.notEqual((await read()).h,normal);
   await k.up('Space');await wait();assert.equal((await read()).h,normal);
   await k.down('Shift');await m.up();await k.up('Shift');await wait();
   assert.ok(Math.abs((await read()).h-base)<1e-5);assert.equal((await read()).stage,'pull');
   await click('next');await wait();assert.equal((await read()).stage,'body');console.log(id,base,'OK')
  }
  assert.deepEqual(errors,[])
 }finally{await b.close()}
})()
