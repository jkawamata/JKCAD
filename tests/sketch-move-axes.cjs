const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
 const page=await b.newPage({viewport:{width:1340,height:754}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(4000);
 const m=page.mouse,k=page.keyboard,read=()=>page.evaluate(()=>observe());
 await page.setContent(fs.readFileSync(process.argv[2],'utf8').replace('resize();\n})();',`window.observe=()=>({p,ready:!anim,shift:angleEdit?.shift});resize();\n})();`));
 for(const tool of ['rect','circle']){
  await page.click('#'+tool);if(await page.isVisible('#choose-'+tool))await page.click('#choose-'+tool);
  await page.waitForFunction(()=>observe().ready);
  const x=tool==='rect'?400:810;
  await m.click(x,260);await m.click(x+100,360);
  const original=(await read()).p;
  await m.click(x+45,310,{button:'right'});await page.click('#moveCommand');
  await m.move(x+45,310);await m.down();if(tool==='circle')await m.up();
  await m.move(x+160,352);await k.down('Shift');
  const horizontal=(await read()).shift;assert(horizontal[0]&&horizontal[1]===0);
  await k.up('Shift');assert((await read()).shift.every(v=>v!==0));
  await k.down('Shift');await m.move(x+70,490);
  const vertical=(await read()).shift;assert(vertical[1]&&vertical[0]===0);
  await k.down('Space');assert.equal((await read()).shift[0],0);await k.up('Space');
  if(tool==='circle')await m.click(x+70,490);else await m.up();
  await k.up('Shift');const after=await read();assert(!after.shift);
  assert.equal(after.p[0][0],original[0][0]);assert.notEqual(after.p[0][1],original[0][1]);
  console.log(tool,horizontal,vertical,'PASS')
 }
 assert.deepEqual(errors,[])
 }finally{await b.close()}
})()
