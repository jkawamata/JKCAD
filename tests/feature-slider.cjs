const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  const p=await b.newPage({viewport:{width:1340,height:754}}),errors=[];
  p.setDefaultTimeout(4500);p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)});
  const src=fs.readFileSync(process.argv[2]||'JK_CAD.html','utf8').replace('resize();\n})();',`window.probe=()=>({ready:!anim&&!pendingWork,preview:!!sketchFeaturePreview||edgePreview,undo:undoList.length});resize();\n})();`);
  const click=id=>p.click('#'+id),read=()=>p.evaluate(()=>probe()),wait=()=>p.waitForFunction(()=>probe().ready);
  for(const solid of [false,true]){
   await p.goto('about:blank');await p.setContent(src);await click('rect');await wait();
   await p.mouse.click(490,280);await p.mouse.click(850,474);
   if(solid){
    await click('raise');await wait();await p.fill('#height','20');await p.keyboard.press('Tab');await click('next');await wait();
    await click('iso');await wait();await p.mouse.click(670,300)
   }
   const before=(await read()).undo;
   for(const tool of ['fillet','bevel']){
    await click(tool);await p.waitForSelector('#featureRange');
    const box=await p.locator('#featureRange').boundingBox();
    await p.mouse.move(box.x+box.width*.2,box.y+box.height/2);await p.mouse.down();
    await p.mouse.move(box.x+box.width*.45,box.y+box.height/2,{steps:7});await p.mouse.up();await wait();
    const d=Number(await p.inputValue('#featureSize'));
    assert.ok(d>4&&d<5&&Number.isInteger(d*10));
    assert.equal(d,Number(await p.inputValue('#featureRange')));
    await p.fill('#featureSize','12.3');assert.equal(await p.inputValue('#featureRange'),'12.3');
    await p.fill('#featureSize','2.3');await p.press('#featureRange','ArrowRight');await wait();
    assert.equal(await p.inputValue('#featureSize'),'2.4');assert.ok((await read()).preview);
    assert.equal((await read()).undo,before);
    if(tool==='fillet')await click('dismiss');else await click('applyFeature');
    await p.waitForSelector('#feature',{state:'hidden'});await p.waitForFunction(()=>!probe().preview);await wait();
    assert.equal((await read()).undo,before+(tool==='bevel'?1:0));console.log(solid?'solid':'sketch',tool,'OK')
   }
  }
  assert.deepEqual(errors,[])
 }finally{await b.close()}
})()
