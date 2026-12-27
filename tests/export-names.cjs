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
window.testList={identifyProject,exportFileStem,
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
  async function openMenu(){
   await page.evaluate(()=>{
    const menu=document.querySelector('#exportsMenu');
    window.menuReady=new Promise(resolve=>menu.addEventListener('toggle',()=>{if(menu.open)resolve()}))
   });
   await page.click('#exportsMenu summary');
   await page.evaluate(()=>window.menuReady)
  }
  await page.evaluate(()=>testList.create());
  await page.evaluate(()=>testList.identifyProject('2026_12_26_1710_ABCD.jkcad'));
  assert.notEqual(await page.evaluate(()=>testList.exportFileStem()),'2026_12_26_1710_ABCD');
  await page.evaluate(()=>testList.identifyProject('Coffee_Cup_Saucer_Flared.jkcad'));
  await openMenu();
  const auto=/^\d{4}_\d{2}_\d{2}_\d{4}_[A-Z]{4}$/;

  const preview=await page.getAttribute('#exportName','placeholder');
  assert.match(preview,auto);
  assert.equal(await page.inputValue('#exportName'),'');
  const [first]=await Promise.all([page.waitForEvent('download'),page.click('#exportSTL')]);
  console.log(first.suggestedFilename());
  assert.equal(first.suggestedFilename(),preview+'.stl');
  await openMenu();
  await page.fill('#exportName','試作.2.stl');
  await page.click('#exportBodies');await page.click('#stlAll');
  const [zip]=await Promise.all([page.waitForEvent('download'),page.click('#stlDownload')]);
  assert.equal(zip.suggestedFilename(),'試作.2.zip');
  const bytes=fs.readFileSync(await zip.path());
  assert(bytes.includes('試作.2_Body_1.stl'));assert(bytes.readUInt16LE(6)&2048);
  for(const [button,ext] of [['exportSTL','stl'],['export3MF','3mf'],['exportSVG','svg'],['sheetPDF','pdf'],['lensSave','png']]){
   if(ext==='png')await page.click('#perspective');
   else await openMenu();
   if(ext==='pdf'){await page.click('#exportSheet');await page.fill('#sheetTitle','試験作品')}
   const [file]=await Promise.all([page.waitForEvent('download'),page.click('#'+button)]);
   const name=file.suggestedFilename();console.log(name);
   assert.equal(name,'試作.2.'+ext);
   assert(name.endsWith('.'+ext));assert(fs.statSync(await file.path()).size>0);
   if(ext==='pdf')await page.click('#sheetCancel')
  }
  await page.click('#lensReturn');await openMenu();await page.fill('#exportName','');
  assert.equal(await page.evaluate(()=>testList.exportFileStem()),await page.getAttribute('#exportName','placeholder'));
  await page.fill('#exportName','別の名前');
  await page.evaluate(()=>testList.identifyProject('新しい作品.jkcad'));
  assert.equal(await page.evaluate(()=>testList.exportFileStem()),'別の名前');
  await page.evaluate(()=>testList.identifyProject());
  assert.match(await page.evaluate(()=>testList.exportFileStem()),auto);
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
