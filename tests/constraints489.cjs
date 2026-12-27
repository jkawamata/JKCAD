const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict');
(async()=>{
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
try{
 const page=await b.newPage({viewport:{width:1440,height:900}}),errors=[];
 page.setDefaultTimeout(3500);page.on('pageerror',e=>{console.log(e.message);errors.push(e.message)});
 const src=fs.readFileSync(process.argv[2]||'JK_CAD.html','utf8').replace('resize();\n})();',`window.read=()=>({p,mode,hover,grid,free:gridBypass(),lock:shapeLocked(),ready:!anim&&sketch(),labels:labels.map(a=>a.value),v:bodyShiftHeld});resize();\n})();`);
 const read=()=>page.evaluate(()=>read()),click=id=>page.click('#'+id),m=page.mouse,k=page.keyboard;
 for(const id of ['rect','line','chain','regular','ellipse','text']){
  await page.goto('about:blank');await page.setContent(src);await click(id);
  if(await page.isVisible('#choose-'+id))await click('choose-'+id);
  if(id==='regular'&&await page.isVisible('#sideCount'))await page.press('#sideCount','Enter');
  if(id==='text'){await page.fill('#letterValue','AB');await click('letterPlace');await page.waitForFunction(()=>read().mode==='text')}
  await page.waitForFunction(()=>read().ready);
  await m.click(517,323);await m.move(782,452);const plain=await read();
  await k.down('Shift');const locked=await read();
  console.log(id,plain.hover,locked.hover,locked.labels);
  assert(plain.hover&&locked.hover);
  await k.up('Shift');assert.deepEqual((await read()).hover,plain.hover);
  await k.down('Space');await k.down('Shift');const live=await read();
  assert(live.free&&live.lock);await m.click(782,452);await k.up('Shift');await k.up('Space');
  const {p:[a,z]}=await read();assert(z,id);
  if(id!=='text')assert.deepEqual(z,live.hover);
  if(id==='regular')assert.equal(a[0],z[0]);
  else if(id==='line'||id==='chain')assert.equal(a[1],z[1]);
  else assert(Math.abs(Math.abs(z[0]-a[0])-Math.abs(z[1]-a[1]))<1e-6);
  if(id==='chain'){await k.down('Shift');await m.click(799,686);await k.up('Shift');const {p:[a,z]}=await read();assert.equal(a[0],z[0])}
 }
 assert.deepEqual(errors,[])
}finally{await b.close()}
})()
