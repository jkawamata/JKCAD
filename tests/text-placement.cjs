const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
 for(const touch of [false,true]){
 const width=touch?900:1340,height=754;
 const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch}),errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});page.setDefaultTimeout(6000);
 const html=fs.readFileSync(process.argv[2],'utf8').replace('resize();\n})();',`window.read=()=>({ready:!anim&&!pendingWork,placing:!!placingLetters(),done:complete(),p,initial:letters?.initialSize,handles:textFrames[0]?.handles,corners:textFrames[0]?.corners});resize();\n})();`);
 await page.setContent(html);const read=()=>page.evaluate(()=>window.read());
 const click=id=>touch?page.tap('#'+id):page.click('#'+id);
 await click('text');await page.fill('#letterValue',touch?'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789ABCDEFG':'JKCAD');await click('letterPlace');
 await page.waitForFunction(()=>read().ready&&read().placing);
 if(touch)await page.touchscreen.tap(730,360);else await page.mouse.click(425,275);
 const a=await read();assert(a.done&&a.handles?.length>=4,JSON.stringify(a));
 const size=a=>a.p[1].map((v,i)=>v-a.p[0][i]);
 const [w,h]=size(a);assert(Math.abs(w/h-a.initial[0]/a.initial[1])<1e-6);
 assert(touch?w<a.initial[0]:Math.abs(w-a.initial[0])<1e-6);
 assert(a.corners.every(([x,y])=>x>15&&x<width-15&&y>15&&y<height-15));
 console.log({touch,w,h,corners:a.corners});
 const [x,y]=a.corners[1];
 if(touch){
  assert.equal(await page.evaluate(([x,y])=>document.elementFromPoint(x,y).id,[x,y]),"view");
  const client=await page.context().newCDPSession(page);
  const send=(type,...pts)=>client.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:pts.map(([x,y],id)=>({x,y,id}))});
  await send('Start',[x,y]);for(let i=1;i<=6;i++)await send('Move',[x+6*i,y+6*i]);await send('End')
 }else{
  await page.keyboard.press('Control+z');assert.equal((await read()).p.length,0);
  await page.keyboard.press('Control+Shift+z');assert((await read()).done);
  await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+60,y+35,{steps:6});await page.mouse.up()
 }
 const b=await read();assert(size(b)[0]>w&&size(b)[1]>h,JSON.stringify(b));
 assert(b.corners[3].every((v,i)=>Math.abs(v-a.corners[3][i])<.01));
 await click('text');await click('letterPlace');await page.waitForFunction(()=>read().ready&&read().done);
 assert.deepEqual((await read()).p,b.p);
 assert.deepEqual(errors,[]);await page.close()
 }
 }finally{await browser.close()}
})()
