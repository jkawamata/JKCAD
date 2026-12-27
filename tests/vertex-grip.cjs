const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url'),fs=require('node:fs');
const file=process.argv[2]||'JK_CAD.html',url=pathToFileURL(file).href;
const body=fs.readFileSync(file,'utf8').replace('function previewTurn(){',`
 const paintGrip=paintVertexGrip;
 paintVertexGrip=(xy,valid)=>{window.lastGrip=xy;paintGrip(xy,valid)};
 window.gripInfo=()=>({ready:!anim,armed:!!angleEdit||!!activeVertexGrip(),items:sketchItems().map(a=>sketchHandles(a).map(h=>sketchMap().map(h.v)))});
 function previewTurn(){`);
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  for(const tool of ['rect','regular','line','curve','chain']){
   const page=await browser.newPage({viewport:{width:1440,height:900}});
   page.setDefaultTimeout(3500);
   const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
   await page.route(url,r=>r.fulfill({body,contentType:'text/html'}));
   await page.goto(url);
   const read=()=>page.evaluate(()=>gripInfo()),click=(x,y)=>page.mouse.click(x,y);
   await page.click('#'+tool);
   if(tool==='regular')await page.press('#sideCount','Enter');
   await page.waitForFunction(()=>gripInfo().ready);
   await click(550,410);await click(700,485);
   if(['curve','chain'].includes(tool)){await click(840,380);await page.keyboard.press('Enter')}
   const before=(await read()).items;
   const i=tool==='chain'?1:0;
   const [x,y]=before[0][i];
   await page.mouse.click(x,y,{button:'right'});await page.mouse.move(360,200);
   assert.ok((await read()).armed,tool+' click');
   assert.ok(await page.evaluate(()=>window.lastGrip));
   assert.deepEqual((await read()).items,before);
   await page.keyboard.press('Escape');assert.ok(!(await read()).armed);
   await page.mouse.click(x,y,{button:'right'});await page.mouse.move(x,y);await page.mouse.down();
   await page.keyboard.down('Space');
   await page.mouse.move(x-35,y-43,{steps:6});await page.mouse.up();await page.keyboard.up('Space');
   const after=(await read()).items;
   assert.equal(after.length,before.length);
   const [u,v]=after[0][i];
   assert.ok(Math.hypot(u-x+35,v-y+43)<2,JSON.stringify({tool,before,after}).slice(0,450));
   if(tool==='rect')assert.deepEqual(after[0][2],before[0][2]);
   if(tool==='chain')assert.deepEqual(after[0][1],after[1][0]);
   await page.click('#undo');assert.deepEqual((await read()).items,before);
   if(tool==='rect'){
    await click(820,540);await click(970,690);
    const shapes=(await read()).items;
    const [a,b]=shapes[0][1];
    await page.mouse.click(a,b,{button:'right'});await page.mouse.down();await page.mouse.move(a+60,b-35,{steps:5});await page.mouse.up();
    const changed=(await read()).items;
    assert.notDeepEqual(changed[0],shapes[0]);assert.deepEqual(changed[1],shapes[1]);
    await page.click('#undo');assert.deepEqual((await read()).items,shapes);
   }
   assert.deepEqual(errors,[]);console.log(tool,'PASS');await page.close();
  }
 }finally{await browser.close()}
})();
