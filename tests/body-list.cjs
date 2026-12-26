const fs=require('node:fs'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({hasTouch:true,viewport:{width:1024,height:768}}),errors=[];
  page.setDefaultTimeout(3000);
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  const src=fs.readFileSync(process.argv[2],'utf8'),i=src.lastIndexOf('resize();\n})();');
  await page.setContent(src.slice(0,i)+`
window.testList={
 create(){
  renderer??=initGL();stock=[];
  for(let i=0;i<3;i++){
   const x=i*20,parts=prism(plane,[[x,0],[x+10,0],[x+10,10],[x,10]],0,12);
   for(const p of parts)p.face.owner=i+1;
   stock.push(...parts)
  }
  bodyBundles=new Map([[1,1],[2,1]]);nextPart=4;finish();fit();draw()
 },
 ids:()=>[...picked],visible:()=>[...new Set(mesh.parts.map(p=>p.face.owner))],
 roundtrip(){const d=projectState();validateProject(d);installProject(decodeProject(encodeProject(d)))}
};`+src.slice(i));
  await page.evaluate(()=>testList.create());
  const rows=page.locator('#bodyRows>div'),first=rows.first();
  assert.equal(await page.isVisible('#bodyActions'),false);
  assert.match(await page.innerText('#status'),/右クリック .*Alt/);
  await page.click('#listToggle');
  assert.equal(await rows.count(),3);
  assert.deepEqual(await rows.locator('small').allTextContents(),Array(2).fill(src.includes("'グループ '+group")?'グループ 1':'グループ１'));
  assert(await first.evaluate(row=>{
   const label=row.querySelector('.name span'),original=label.textContent;
   label.textContent='非常に長いボディの名前'.repeat(4);
   const badge=row.querySelector('small').getBoundingClientRect();
   const fits=label.getBoundingClientRect().right<=badge.left&&badge.right<=row.lastElementChild.getBoundingClientRect().left;
   label.textContent=original;
   return fits
  }));
  await first.locator('.name').click();
  assert.deepEqual(await page.evaluate(()=>testList.ids()),[1,2]);
  for(const [width,height] of [[1024,768],[768,1024],[1180,660]]){
   await page.setViewportSize({width,height});
   await page.tap('#bodyActions');
   assert.equal(await page.isVisible('#menuRotate'),true);
   assert.deepEqual(await page.evaluate(()=>testList.ids()),[1,2]);
   const rect=await page.locator('#bodyActions').boundingBox();
   assert(Math.abs(rect.height-44)<1);
   await page.keyboard.press('Escape');
   assert.equal(await page.isVisible('#bodyMenu'),false)
  }
  await first.locator('button').last().click();
  await first.locator('input').fill('コンパスの針');
  await page.keyboard.press('Enter');
  await first.locator('button').first().click();
  assert.deepEqual(await page.evaluate(()=>testList.visible()),[2,3]);
  await page.evaluate(()=>testList.roundtrip());
  assert.equal(await first.locator('.name').innerText(),'コンパスの針');
  assert.deepEqual(await page.evaluate(()=>testList.visible()),[2,3]);
  await page.click('#undo');
  assert.deepEqual(await page.evaluate(()=>testList.visible()),[1,2,3]);
  for(let j=0;j<3;j++)await rows.nth(j).locator('button').first().click();
  assert.deepEqual(await page.evaluate(()=>testList.visible()),[]);
  await page.click('#listToggle');
  assert.equal(await first.isVisible(),false);
  if(src.includes('let listGrab=')){
   const box=page.locator('#bodyList'),bar=page.locator('#listToggle');
   const before=await box.boundingBox();
   await page.mouse.move(before.x+30,before.y+16);await page.mouse.down();
   await page.mouse.move(440,300,{steps:10});await page.mouse.up();
   const moved=await box.boundingBox();
   assert(Math.abs(moved.x-410)<2&&Math.abs(moved.y-284)<2);
   assert.equal(await first.isVisible(),false);
   await bar.tap();assert(await first.isVisible());
   assert((await box.boundingBox()).width>moved.width);
   const touch=await page.context().newCDPSession(page);
   for(const [type,x,y] of [['touchStart',440,300],['touchMove',600,400],['touchMove',800,540],['touchEnd']]){
    await touch.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y}]:[]})
   }
   assert(await first.isVisible());assert((await box.boundingBox()).x>650);
   await page.setViewportSize({width:480,height:400});
   await page.waitForFunction(()=>{const r=document.querySelector('#bodyList').getBoundingClientRect();return r.right<=innerWidth&&r.bottom<=innerHeight});
   await bar.click();assert.equal(await first.isVisible(),false);
   await bar.press('Enter');assert(await first.isVisible());
  }
  assert.deepEqual(errors,[]);console.log('Body list OK')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
