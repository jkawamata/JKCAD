// Usage: node tests/edge-view.cjs JK_CAD.html
// The camera can move while the bevel or fillet panel is open.
const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
 const errors=[];let page;
 const html=fs.readFileSync(process.argv[2],'utf8').replace('resize();\n})();',`
 window.fixture=()=>{
 const shape=traceLetters('L',true,'gothic'),a=shape.ratio*10;
 stock=letterSolid(frame(Z),{letters:shape,p:[[-a,-10],[a,10]]},8);
 renderer??=initGL();assignNewBodies(stock);finish(false);
 pickKind='edge';picked.clear();
 picked.add(modelFeatures().edges.filter(e=>e.segments.length===1).reduce((a,b)=>b.length>a.length?b:a));draw()
 };
 window.camera5=()=>[yaw,pitch,panX,panY,zoom];
 window.anchor=()=>project(edgeView.pivot).slice(0,2);
 window.paneBox=i=>{const p=panes[i],r=$('view').getBoundingClientRect();return [p.x+p.w*.6+r.left,p.y+p.h*.93+r.top]};
 window.state=()=>({parts:stock.length,undo:undoList.length,redo:redoList.length,history:history.length,selected:picked.size,anim:!!anim});
 window.dimmed=()=>['#collisionToggle','#selector','#commands'].map(q=>{const e=document.querySelector(q);return e&&getComputedStyle(e).opacity});
 resize();\n})();`);
 const open=async hasTouch=>{
  const context=await browser.newContext({viewport:{width:1340,height:800},hasTouch});
  page=await context.newPage();
  page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});page.setDefaultTimeout(6500);
  await page.setContent(html);await page.evaluate(()=>fixture());
  return context
 };
 await open(false);
 const cam=()=>page.evaluate(()=>camera5()),state=()=>page.evaluate(()=>state());
 const still=()=>page.waitForFunction(()=>!state().anim);
 const ready=()=>page.waitForFunction(()=>!document.querySelector('#applyFeature').disabled);
 const start=async id=>{await still();await page.click('#'+id);await page.waitForSelector('#feature[open]');await ready()};
 const drag=async(x,y,dx,dy,button='left')=>{
  await page.mouse.move(x,y);await page.mouse.down({button});await page.mouse.move(x+dx,y+dy,{steps:5});await page.mouse.up({button})
 };
 for(const id of ['bevel','fillet']){
  const before=await state();
  await start(id);
  assert(await page.isVisible('#edgeViewHint'));
  await page.waitForFunction(()=>dimmed().every(v=>v==='0.4'));
  // Left drag turns about the selected edge, which stays in place.
  let a=await cam();const at=await page.evaluate(()=>anchor());
  await drag(330,640,70,-30);
  let b=await cam();const now=await page.evaluate(()=>anchor());
  assert(Math.abs(b[0]-a[0]-.56)<1e-9);assert.notEqual(b[1],a[1]);assert.equal(b[4],a[4]);
  assert(Math.hypot(at[0]-now[0],at[1]-now[1])<1e-6);
  // Right drag only pans.
  a=b;await drag(330,640,30,20,'right');b=await cam();
  assert.equal(b[0],a[0]);assert.equal(b[1],a[1]);
  assert(Math.abs(b[2]-a[2]-30)<1e-6&&Math.abs(b[3]-a[3]-20)<1e-6);
  a=b;await page.mouse.wheel(0,-300);await page.waitForTimeout(150);assert((await cam())[4]>a[4]);
  await page.click('#iso');await still();await page.click('#fit');await still();
  // Nothing here may change the model or the selection.
  await page.mouse.click(330,640);
  await page.keyboard.press('Control+z');await page.keyboard.press('Delete');
  assert.deepEqual(await state(),before);assert(await page.isVisible('#feature'));
  await page.keyboard.press('Escape');
  assert(!await page.isVisible('#feature'));assert.deepEqual(await state(),before);
  await page.waitForFunction(()=>dimmed().every(v=>v!=='0.4'));
  // Enter applies even after the canvas was dragged.
  await start(id);await drag(330,640,-40,10);await ready();
  await page.keyboard.press('Enter');
  await page.waitForFunction(n=>state().history===n+1,before.history);
  assert(!await page.isVisible('#feature'));
  await page.evaluate(()=>fixture());
  console.log(id,'OK')
 }
 // Four views: only the isometric view turns; the others pan.
 await page.click('#four');await still();await start('bevel');
 let a=await cam();const iso=await page.evaluate(()=>paneBox(1)),flat=await page.evaluate(()=>paneBox(0));
 await drag(...iso,40,0);let b=await cam();assert.notEqual(b[0],a[0]);
 a=b;await drag(...flat,30,0);b=await cam();assert.equal(b[0],a[0]);assert.notEqual(b[2],a[2]);
 await page.keyboard.press('Escape');await page.click('#single');await still();console.log('four views OK');
 // Touch: one finger turns, two fingers zoom.
 const context=await open(true);await start('bevel');
 const cdp=await context.newCDPSession(page);
 const touch=(type,...points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(([x,y],id)=>({x,y,id}))});
 a=await cam();await touch('touchStart',[300,640]);for(let i=1;i<5;i++)await touch('touchMove',[300+i*10,640]);await touch('touchEnd');
 b=await cam();assert.notEqual(b[0],a[0]);assert.equal(b[4],a[4]);
 a=b;await touch('touchStart',[300,640],[400,640]);for(let i=1;i<5;i++)await touch('touchMove',[300-i*8,640],[400+i*8,640]);await touch('touchEnd');
 b=await cam();assert(b[4]>a[4]);assert(await page.isVisible('#feature'));
 await page.keyboard.press('Escape');console.log('touch OK');
 assert.deepEqual(errors,[]);console.log('OK')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
