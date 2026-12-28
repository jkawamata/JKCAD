const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
 const page=await browser.newPage({viewport:{width:1340,height:754}}),errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});page.setDefaultTimeout(4000);
 const html=fs.readFileSync(process.argv[2],'utf8').replace('resize();\n})();',`window.observe=()=>({step:grid,at:sketchPasteAt,items:sketchItems(),stage,ready:!anim&&!pendingWork});resize();\n})();`);
 const wait=()=>page.waitForFunction(()=>observe().ready),read=()=>page.evaluate(()=>observe()),sleep=ms=>page.waitForTimeout(ms);
 await page.setContent(html);await page.click('#rect');await wait();
 const right=async(x,y)=>{await page.mouse.click(x,y,{button:'right'});await sleep(90)};
 const paste=async()=>{await page.click('#menuPaste');await wait();return (await read()).items.at(-1)};
 await right(900,510);assert(await page.isVisible('#menuPaste'));assert(await page.isDisabled('#menuPaste'));
 await page.keyboard.press('Escape');assert.equal((await read()).stage,'sketch');
 await page.mouse.click(410,260);await page.mouse.click(735,465);
 await right(550,360);
 for(const id of ['sketchCut','sketchCopy','sketchPaste'])assert(await page.isVisible('#'+id));
 await page.click('#sketchCopy');await right(917,531);
 const {step,items}=await read();
 const aligned=item=>item.q.flat().every(x=>Math.abs(x/step-Math.round(x/step))<1e-6);
 assert.equal(Math.abs(items[0].p[0][0]-items[0].p[1][0])/step%2,1);
 const snapped=await paste();assert(aligned(snapped));
 await page.keyboard.down('Space');await right(928,235);
 const target=(await read()).at;assert(target.free);
 await page.keyboard.up('Space');
 const free=await paste();assert(!aligned(free));
 for(let i=0;i<2;i++)assert(Math.abs((free.p[0][i]+free.p[1][i])/2-target.raw[i])<1e-6);
 await page.keyboard.press('Control+c');await page.keyboard.press('Control+v');
 assert(aligned((await read()).items.at(-1)));
 await right(550,360);await right(261,320);assert(await page.isVisible('#menuPaste'));
 assert.deepEqual(errors,[]);console.log('PASS blank menu, odd grid width, Space bypass, resnap and menu switch')
 }finally{await browser.close()}
})()
