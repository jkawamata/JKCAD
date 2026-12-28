const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
 const page=await browser.newPage({hasTouch:true,isMobile:true,viewport:{width:1340,height:754}}),errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});page.setDefaultTimeout(4000);
 const html=fs.readFileSync(process.argv[2],'utf8').replace('resize();\n})();',`window.groupTest=()=>{
  const bundle={};others=others.map((item,i)=>i<2?{...item,bundle}:item);selectSketchWindow([0],false)
 };window.observe=()=>({items:sketchItems(),ids:sketchSelection()?.ids,p,grips:(angleEdit||activeVertexGrip())?editHandles(sketchItems(),(angleEdit||activeVertexGrip()).ids).map(h=>add(sketchMap().map(h.v),[c.getBoundingClientRect().left,c.getBoundingClientRect().top])):[],zoom,panX,panY,origin:project(offset).slice(0,2).map((v,i)=>v+c.getBoundingClientRect()[i?"top":"left"]),ready:!anim&&!pendingWork,stage,drag:!!drag,others:others.length});resize();\n})();`);
 const client=await page.context().newCDPSession(page);
 const send=(type,...pts)=>client.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:pts.map(([x,y],id)=>({x,y,id}))});
 const wait=()=>page.waitForFunction(()=>observe().ready),read=()=>page.evaluate(()=>observe()),sleep=ms=>page.waitForTimeout(ms),tap=id=>page.tap('#'+id);
 await page.setContent(html);await tap('rect');await wait();
 await page.touchscreen.tap(410,260);await page.touchscreen.tap(735,465);
 await send('Start',[550,360]);await sleep(640);await send('End');
 await tap('sketchCopy');
 await send('Start',[920,530]);await sleep(640);await send('End');
 await tap('menuPaste');await wait();
 const a=await read();assert.equal(a.items.length,2);assert.deepEqual(a.ids,[1]);
 assert.notDeepEqual(a.items[0].q,a.items[1].q);
 const key=async k=>{await page.keyboard.press('Control+'+k);await sleep(120);await wait()};
 await key('z');assert.equal((await read()).items.length,1);
 await key('Shift+z');assert.equal((await read()).items.length,2);
 await page.mouse.click(550,360,{button:'right'});await page.click('#sketchCopy');
 await key('v');assert.deepEqual((await read()).ids,[2]);
 await key('x');assert.equal((await read()).items.length,2);
 await key('v');assert.equal((await read()).items.length,3);
 await key('c');await key('v');assert.equal((await read()).items.length,4);
 await page.evaluate(()=>groupTest());await key('c');await key('v');
 const group=await read();assert.deepEqual(group.ids,[4,5]);
 const delta=(i,j)=>group.items[i].q[0].map((n,k)=>n-group.items[j].q[0][k]);
 assert.deepEqual(delta(4,5),delta(0,1));
 await key('x');assert.equal((await read()).items.length,4);
 await key('z');assert.equal((await read()).items.length,6);
 assert.deepEqual(errors,[]);console.log('PASS touch, right click, undo, redo, cut, copy and paste')
 }finally{await browser.close()}
})()
