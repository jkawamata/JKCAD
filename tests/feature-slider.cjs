const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  const touch=process.argv.includes("--touch");
  const p=await b.newPage({hasTouch:touch,viewport:{width:1340,height:754}}),errors=[];
  p.setDefaultTimeout(4500);p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)});
  const src=fs.readFileSync(process.argv[2],'utf8').replace('resize();\n})();',`window.probe=()=>({ready:!anim&&!pendingWork,preview:!!sketchFeaturePreview||edgePreview,undo:undoList.length});resize();\n})();`);
  const client=await p.context().newCDPSession(p);
  const send=(type,x,y)=>client.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:type==='End'?[]:[{x,y}]});
  const click=id=>touch?p.tap('#'+id):p.click('#'+id),read=()=>p.evaluate(()=>probe()),wait=()=>p.waitForFunction(()=>probe().ready);
  async function checkNoHints(){
   for(const tool of ['fillet','bevel']){
    await click(tool);await p.waitForSelector('#featureRange');
    assert(!await p.locator('#finishHint').isVisible());
    await click('dismiss');await p.waitForSelector('#feature',{state:'hidden'});await wait();
   }
  }
  for(const solid of [false,true]){
   await p.goto('about:blank');await p.setContent(src);await click('rect');await wait();
   await p.mouse.click(490,280);await p.mouse.click(850,474);
   if(solid){
    await checkNoHints();
    await click('raise');await wait();await p.fill('#height','20');await p.keyboard.press('Tab');await click('next');await wait();
    await click('iso');await wait();await p.mouse.click(670,300);
    await checkNoHints();
    await click('pick-face');await p.mouse.click(670,300)
   }
   const before=(await read()).undo;
   for(const tool of ['fillet','bevel']){
    await click(tool);await p.waitForSelector('#featureRange');
    if(src.includes('id="finishHint"')){
     const hint=p.locator('#finishHint');
     const name=tool==='fillet'?'フィレット':'面取り';
     if(!solid)assert(!await hint.isVisible());
     else{
      assert.equal(await hint.innerText(),name+'をかけるのは最後がオススメです。\n設計変更がしにくくなります。');
      const pos=await hint.boundingBox();
      assert(Math.abs(pos.y+pos.height/2-754*.4)<1);
      assert.equal(await hint.evaluate(el=>getComputedStyle(el).pointerEvents),'none');
     }
     await click('dismiss');await p.waitForSelector('#feature',{state:'hidden'});await wait();
     await click(tool);await p.waitForSelector('#featureRange');assert(!await hint.isVisible())
    }
    const box=await p.locator('#featureRange').boundingBox();
    if(touch){
     assert.notEqual(await p.evaluate(()=>document.activeElement.id),'featureSize');
     assert.ok(box.height>=44);
     const y=box.y+box.height/2;
     await p.touchscreen.tap(box.x+box.width*.3,y);await wait();
     const tapped=Number(await p.inputValue('#featureSize'));
     assert.ok(tapped>2&&tapped<4);
     await p.tap('#featureSize');
     await send('Start',box.x+box.width*.3,y);
     for(const pos of [.6,.8,.95,.45])await send('Move',box.x+box.width*pos,y+6);
     await send('End');await wait();
     assert.notEqual(await p.evaluate(()=>document.activeElement.id),'featureSize')
    }else{
     assert.equal(await p.evaluate(()=>document.activeElement.id),'featureSize');
    await p.mouse.move(box.x+box.width*.2,box.y+box.height/2);await p.mouse.down();
    await p.mouse.move(box.x+box.width*.45,box.y+box.height/2,{steps:7});await p.mouse.up();await wait();
    }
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
