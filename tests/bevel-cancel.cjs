const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
 const page=await browser.newPage({viewport:{width:1340,height:800}}),errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});page.setDefaultTimeout(6500);
 const html=fs.readFileSync(process.argv[2],'utf8')
 .replace("const worker=createBevelWorker();","const worker=createBevelWorker();window.starts++;const close=worker.terminate.bind(worker);worker.terminate=()=>{window.stops++;close()};")
 .replace(" 'onmessage=e=>{try{postMessage(bevelWorkerMain", " 'onmessage=e=>{try{if(e.data.pause){const until=performance.now()+9000;while(performance.now()<until){}}postMessage(bevelWorkerMain")
 .replace("worker.postMessage({source,steps,lastSize:", "worker.postMessage({pause:window.pause,source,steps,lastSize:")
 .replace('resize();\n})();',`window.starts=window.stops=0;
 window.fixture=(value,kind)=>{
 const shape=traceLetters(value,true,'gothic'),a=shape.ratio*10;
 stock=letterSolid(frame(Z),{letters:shape,p:[[-a,-10],[a,10]]},8);
 renderer??=initGL();assignNewBodies(stock);finish(false);pickKind=kind;picked.clear();
 if(kind==='body')for(const part of stock)picked.add(part.face.owner);
 else picked.add(stock.find(p=>p.face.n[1]===1).face);
 draw();const original=stock,originalMesh=mesh;
 window.state=()=>({same:stock===original,mesh:mesh===originalMesh,undo:undoList.length,redo:redoList.length,history:history.length,selected:picked.size});
 };resize();\n})();`);
 await page.setContent(html);
 const state=()=>page.evaluate(()=>state());
 const start=async id=>{await page.click('#'+id);await page.waitForSelector('#feature[open]')};
 const check=async()=>{await page.waitForFunction(()=>starts===stops&&!document.querySelector('#feature').open);await page.waitForTimeout(100)};
 for(const id of ['bevel','fillet']){
  await page.evaluate(()=>{window.pause=true;fixture('JKCAD','body')});
  const before=await state();
  await start(id);
  const hint=await page.locator('#finishHint').boundingBox();assert(hint);
  await page.waitForSelector('#processNote:popover-open');
  const progress=await page.locator('#processNote').boundingBox();
  assert(Math.abs(hint.y-progress.y)<1);assert(!await page.isVisible('#finishHint'));
  assert(await page.isDisabled('#applyFeature'));
  if(id==='bevel')await page.keyboard.press('Escape');else await page.click('#dismiss');
  await check();assert.deepEqual(await state(),before);
  assert(!await page.isVisible('#processNote'));
  console.log(id,'cancel OK');
 }
 // Real curved glyph, without artificial work. Resize while a previous job runs.
 await page.evaluate(()=>{window.pause=false;fixture('S','body')});
 const snapshot=await state();
 await start('bevel');
 await page.waitForFunction(()=>starts>stops);
 await page.fill('#featureSize','0.25');
 await page.waitForFunction(()=>starts>=4&&starts>stops);
 await page.keyboard.press('Escape');await check();
 assert.deepEqual(await state(),snapshot);
 for(const [kind,id] of [['body','bevel'],['face','fillet']]){
  await page.evaluate(k=>{window.pause=false;fixture('L',k)},kind);
  const before=await state();
  const n=await page.evaluate(()=>starts);
  await start(id);
  await page.waitForFunction(n=>starts>n&&starts===stops,n);
  await page.waitForTimeout(200);
  const msg=await page.innerText('#featureError');console.log(kind,id,msg);
  await page.click('#applyFeature');await check();
  const after=await state();assert(!after.same);assert.equal(after.undo,before.undo+1);
  assert.equal(after.history,before.history+1)
 }
 assert.deepEqual(errors,[]);console.log('OK')
 }finally{await browser.close()}
})()
