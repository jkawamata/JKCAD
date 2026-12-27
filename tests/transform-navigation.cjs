const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
 const page=await b.newPage({hasTouch:true,viewport:{width:1340,height:754}}),errors=[];
 page.setDefaultTimeout(4200);page.on('pageerror',e=>{console.log(e.message);errors.push(e.message)});
 const src=fs.readFileSync(process.argv[2]||'JK_CAD.html','utf8').replace('resize();\n})();',`
 window.observe=()=>({ready:!anim&&!pendingWork,active:rotationOpen(),picked:[...picked],camera:[yaw,pitch,roll,zoom],undo:undoList.length,geom:stock.map(a=>a.v)});
 resize();\n})();`);
 const m=page.mouse,k=page.keyboard,read=()=>page.evaluate(()=>observe()),click=id=>page.click('#'+id),wait=()=>page.waitForFunction(()=>observe().ready);
 await page.setContent(src);await click('files summary');await click('sample');await wait();
 await click('raise');await wait();await page.fill('#height','20');await k.press('Tab');await click('next');await wait();
 await click('iso');await wait();
 const open=async()=>{await m.click(510,365,{button:'right'});await click('menuRotate');await page.waitForSelector('#transformCancel')};
 await open();const base=await read();
 const cancel=await page.locator('#transformCancel').boundingBox();
 assert.equal(await page.locator('#transformCancel').innerText(),'キャンセル');
 assert.equal(cancel.width,(await page.locator('#transformDone').boundingBox()).width);
 assert.ok(cancel.height>=44&&cancel.width>=110);
 await m.move(470,330);await m.down({button:'right'});await m.move(502,346,{steps:5});await m.up({button:'right'});
 assert.ok((await read()).active);
 await click('iso');
 await page.fill('#offsetX','8');await k.press('Tab');await wait();assert.notDeepEqual((await read()).geom,base.geom);
 const beforeToggle=await read();
 for(const touch of [true,false]){
  const button=page.locator('#collisionToggle'),on=await button.getAttribute('aria-pressed');
  if(touch)await button.locator('svg').tap();else await button.click();
  await wait();
  assert.equal(await button.getAttribute('aria-pressed'),String(on!=='true'));
  const now=await read();assert.ok(now.active,'collision toggle closed transform');
  assert.deepEqual(now.geom,beforeToggle.geom);assert.deepEqual(now.picked,beforeToggle.picked);
  assert.equal(now.undo,beforeToggle.undo);assert.equal(Number(await page.inputValue('#offsetX')),8)
 }
 const cube=await page.locator('#viewCube').boundingBox();
 await m.move(cube.x+cube.width/2,cube.y+cube.height/2);await m.down();await m.move(cube.x+20,cube.y+26,{steps:6});await m.up();
 assert.notDeepEqual((await read()).camera,base.camera);assert.ok((await read()).active);
 await click('viewCube');await click('menuZ');await wait();
 const moved=await read();assert.ok(moved.active);assert.ok(moved.undo>=base.undo+2);
 await m.move(590,330);await m.wheel(0,-100);await page.waitForTimeout(100);
 for(const id of ['rollLeft','zoomIn','zoomOut','fit','four','single','iso']){
  await click(id);await wait();const now=await read();assert.ok(now.active,id);assert.deepEqual(now.picked,base.picked);assert.deepEqual(now.geom,moved.geom)
 }
 await click('rollRight');const view=(await read()).camera;
 await click('transformCancel');await wait();
 const reset=await read();assert.deepEqual(reset.geom,base.geom);assert.equal(reset.undo,base.undo);assert.deepEqual(reset.camera,view);assert.ok(!reset.active);
 await click('iso');await open();await click('menuZ');await wait();await page.focus('#menuAngleX');await k.press('Escape');await wait();
 assert.ok(!(await read()).active);assert.deepEqual((await read()).geom,base.geom);assert.equal((await read()).undo,base.undo);
 await open();await m.move(510,365);await m.down();await m.move(545,333,{steps:5});
 await k.press('Escape');await m.up();await wait();
 assert.ok(!(await read()).active);assert.deepEqual((await read()).geom,base.geom);
 await open();await click('menuZ');await wait();await click('transformDone');await wait();
 assert.ok(!(await read()).active);assert.notDeepEqual((await read()).geom,base.geom);
 assert.deepEqual(errors,[]);console.log('PASS navigation, cancel, Esc, confirm')
 }finally{await b.close()}
})()
