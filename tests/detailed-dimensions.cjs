const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
 const p=await b.newPage({viewport:{width:1280,height:800}}),errors=[];
 p.setDefaultTimeout(4000);p.on('pageerror',e=>{errors.push(e.message);console.log(e.message,e.stack)});
 p.on('dialog',async d=>{console.log(d.message());await d.dismiss()});
 const src=fs.readFileSync(process.argv[2],'utf8');
 await p.setContent(src.replace('resize();\n})();',`
 window.labels=[];
 const dimOriginal=CanvasRenderingContext2D.prototype.fillText;
 CanvasRenderingContext2D.prototype.fillText=function(text,...a){
  if(this.canvas.id==='sheetPage')window.labels.push(text);
  return dimOriginal.call(this,text,...a)
 };
 window.print=()=>window.didPrint=true;
 window.testSlope=()=>{
  stock=prism(plane,[[0,0],[60,0],[60,20],[30,60],[0,60]],0,10);
  for(const part of stock)part.face.owner=1;
  finish();modelFit();draw()
 };
 window.roundtrip=()=>{
  const data=projectState();validateProject(data);installProject(decodeProject(encodeProject(data)))
 };
 window.sampleSheet=()=>{
 renderer??=initGL();
 const base=prism(plane,[[0,0],[100,0],[100,45],[65,45],[65,36],[42,36],[42,45],[0,45]],0,15);
 base.forEach(p=>p.face.owner=1);
 stock=base;
 for(const [x,y,r] of [[12,10,4],[32,10,4],[56,10,4],[86,10,4],[20,30,6],[82,29,5]]){
  const tool=prism(plane,Array.from({length:48},(_,i)=>[x+r*Math.cos(i*Math.PI/24),y+r*Math.sin(i*Math.PI/24)]),-1,16,true);
  tool.forEach(p=>p.face.owner=2);
  stock=carveShell([...stock,...tool],1,2)
 }
 nextPart=3;finish();modelFit();draw();
 return [partDimensions().size,partDimensions().circles.length,assemblyAxes(stock).length]
 };
 resize();\n})();`));
 assert.deepEqual(await p.evaluate(()=>sampleSheet()),[[100,15,45],6,6]);const toggle=p.locator('#rulerToggle');
 const shift=()=>toggle.click({modifiers:['Shift']});
 await shift();assert.equal(await toggle.getAttribute('data-detail'),'true');
 await shift();assert.equal(await toggle.getAttribute('data-detail'),'false');
 await shift();
 await p.evaluate(()=>roundtrip());assert.equal(await toggle.getAttribute('data-detail'),'true');
 await p.mouse.move(2,2);
 await p.click('#exportsMenu summary');await p.click('#exportSheet');
 await p.waitForSelector('#sheetDialog[open]');assert(await p.isChecked('#sheetDims'));
 await p.fill('#sheetTitle','切り欠きと丸穴のあるプレート');
 for(const mode of ['one','four']){
  await p.evaluate(()=>window.labels=[]);
  await p.selectOption('#sheetViews',mode);
  const labels=await p.evaluate(()=>window.labels);
  assert.equal(labels.filter(s=>s.startsWith('穴 ⌀')).length,6);
  for(const value of ['X 100','Y 45','Z 15','23','9','24','4','1'])assert(labels.includes(value),JSON.stringify(labels));
 }
 fs.mkdirSync('tmp/pdfs',{recursive:true});
 const [file]=await Promise.all([p.waitForEvent('download'),p.click('#sheetPDF')]);
 await file.saveAs('tmp/pdfs/detailed.pdf');
 await p.evaluate(()=>window.labels=[]);
 await p.uncheck('#sheetDims');assert.equal(await p.getAttribute('#rulerToggle','aria-pressed'),'false');
 assert(!(await p.evaluate(()=>window.labels.includes('X 100'))));
 await p.check('#sheetDetail');assert(await p.isChecked('#sheetDims'));await p.selectOption('#sheetOrientation','portrait');
 assert(await p.evaluate(()=>window.labels.includes('穴 ⌀12')));await p.click('#sheetPrint');assert(await p.evaluate(()=>window.didPrint));await p.click('#sheetClose');
 await p.evaluate(()=>{testSlope();window.labels=[]});
 await p.click('#exportsMenu summary');await p.click('#exportSheet');
 await p.selectOption('#sheetViews','four');
 assert(await p.evaluate(()=>window.labels.includes('50')));
 assert.deepEqual(errors,[]);console.log('PASS detailed dimensions');
 }finally{await b.close()}
})();
