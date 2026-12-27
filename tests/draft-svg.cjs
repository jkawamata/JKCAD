const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];
  page.setDefaultTimeout(4500);
  page.on('pageerror',e=>errors.push(e.message));
  const src=fs.readFileSync(process.argv[2],'utf8').replace('resize();\n})();','window.ready=()=>!anim&&!pendingWork;window.placing=placingLetters;resize();\n})();');
  await page.setContent(src);
  const click=id=>page.click('#'+id),wait=()=>page.waitForFunction(()=>ready());
  async function svg(id){
   await click('exportsMenu summary');
   const [file]=await Promise.all([page.waitForEvent('download'),click(id)]);
   assert.match(file.suggestedFilename(),/\.svg$/);
   return fs.readFileSync(await file.path(),'utf8')
  }
  await click('rect');await wait();await page.mouse.click(320,290);await page.mouse.click(510,500);
  await click('text');await page.fill('#letterValue','Sだfjk8');await click('letterPlace');
  await page.waitForFunction(()=>placing());await page.mouse.click(650,300);await page.mouse.click(1130,465);
  const active=await svg('exportSVG');
  assert.equal(active.match(/<path /g).length,2);
  assert(active.split('contour-2')[1].split('M').length>8);
  await click('topSketch');await wait();
  const draft=await svg('exportDraftSVG');
  assert.equal(draft,active);
  await click('draftToggle');await click('exportsMenu summary');
  await page.waitForFunction(()=>document.querySelector('#exportDraftSVG').hidden);
  assert(await page.isDisabled('#exportSVG'));
  assert.deepEqual(errors,[]);console.log('SVG ON/OFF identical, including Japanese, counters and rectangle. Hidden draft disabled.');
 }finally{await browser.close()}
})()
