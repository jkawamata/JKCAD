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
  const open=async()=>{await page.click('#exportsMenu summary');await page.waitForTimeout(80)};
  await open();
  assert(!await page.isVisible('#exportScope'));
  assert(await page.isVisible('#exportSTL'));
  await page.click('#exportBodies');
  assert(await page.isDisabled('#stlDownload'));
  await page.click('#stlAll');assert.equal(await page.locator('#stlChoices :checked').count(),3);
  await page.click('#stlNone');assert(await page.isDisabled('#stlDownload'));
  await page.keyboard.press('Escape');
  await page.click('#listToggle');
  const eye=i=>page.locator('#bodyRows>div').nth(i).locator('button').first().click();
  async function checkSTL(ids){
   await open();
   const [download]=await Promise.all([page.waitForEvent('download'),page.click('#exportSTL')]);
   const mesh=fs.readFileSync(await download.path()),n=mesh.readUInt32LE(80);
   assert.equal(n,ids.length*12);
   const found=new Set();
   for(let i=0;i<n;i++)for(let v=0;v<3;v++)found.add(1+Math.floor(mesh.readFloatLE(96+50*i+12*v)/20));
   assert.deepEqual([...found].sort(),ids)
  }
  await eye(1);await checkSTL([1,3]);
  await eye(0);await checkSTL([3]);
  await eye(2);await open();assert(await page.isDisabled('#exportSTL'));
  await page.click('#exportsMenu summary');
  for(let i=0;i<3;i++)await eye(i);
  await checkSTL([1,2,3]);
  await page.locator('#bodyRows .name').first().click();
  await open();assert(!await page.isVisible('#exportSTL'));
  await page.click('#exportBodies');
  assert.equal(await page.locator('#stlChoices :checked').count(),2);
  const checks=page.locator('#stlChoices input');
  await checks.first().uncheck();await checks.last().check();
  const [file]=await Promise.all([page.waitForEvent('download'),page.click('#stlDownload')]);
  const bytes=fs.readFileSync(await file.path());
  assert.equal(bytes.readUInt16LE(bytes.length-12),2);
  for(const n of [1,2,3])assert.equal(bytes.includes((file.suggestedFilename().startsWith('JK_CAD')?'JK_CAD':file.suggestedFilename().slice(0,-4))+'_Body_'+n+'.stl'),n!==1);
  assert.deepEqual(await page.evaluate(()=>testList.ids()),[1,2]);
  await page.locator('#bodyRows .name').last().click();await open();
  assert.equal(await page.innerText('#exportSTL'),'選択したボディをSTLで出力');
  await page.click('#exportBodies');assert(await checks.last().isChecked());
  await page.click('#stlCancel');assert.deepEqual(errors,[]);console.log('PASS STL picker')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
