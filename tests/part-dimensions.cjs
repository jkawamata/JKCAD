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
 window.sampleSheet=()=>{
 renderer??=initGL();
 const base=prism(plane,[[0,0],[80,0],[80,40],[0,40]],0,12);
 const tool=prism(plane,Array.from({length:48},(_,i)=>[20+6*Math.cos(i*Math.PI/24),15+6*Math.sin(i*Math.PI/24)]),-1,13,true);
 base.forEach(p=>p.face.owner=1);tool.forEach(p=>p.face.owner=2);
 stock=carveShell([...base,...tool],1,2);
 nextPart=3;finish();modelFit();draw();
 return [partDimensions().size,partDimensions().circles.length,assemblyAxes(stock).length]
 };
 resize();\n})();`));
 assert.deepEqual(await p.evaluate(()=>sampleSheet()),[[80,12,40],1,1]);await p.click('#rulerToggle');
 await p.mouse.move(2,2);
 await p.click('#exportsMenu summary');await p.click('#exportSheet');
 await p.waitForSelector('#sheetDialog[open]');assert(await p.isChecked('#sheetDims'));
 await p.fill('#sheetTitle','穴あきプレート　寸法図');
 for(const mode of ['one','four']){
  await p.evaluate(()=>window.labels=[]);
  await p.selectOption('#sheetViews',mode);
  const labels=await p.evaluate(()=>window.labels);
  for(const label of ['X 80','Y 40','Z 12','20','15','穴 ⌀12'])assert(labels.includes(label),JSON.stringify(labels))
 }
 fs.mkdirSync('tmp/pdfs',{recursive:true});
 const [file]=await Promise.all([p.waitForEvent('download'),p.click('#sheetPDF')]);
 await file.saveAs('tmp/pdfs/dimensions.pdf');
 await p.evaluate(()=>window.labels=[]);
 await p.uncheck('#sheetDims');assert.equal(await p.getAttribute('#rulerToggle','aria-pressed'),'false');
 assert(!(await p.evaluate(()=>window.labels.includes('X 80'))));
 await p.check('#sheetDims');await p.selectOption('#sheetOrientation','portrait');
 assert(await p.evaluate(()=>window.labels.includes('穴 ⌀12')));await p.click('#sheetPrint');assert(await p.evaluate(()=>window.didPrint));assert.deepEqual(errors,[]);console.log('PASS dimensions');
 }finally{await b.close()}
})();
