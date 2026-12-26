const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict'),path=require('path');
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
 const p=await b.newPage(),errors=[];
 p.setDefaultTimeout(12000);
 p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.dismiss());
 await p.setContent(fs.readFileSync(process.argv[2]||'JK_CAD.html','utf8'));
 await p.evaluate(()=>{
  window.seen=[];window.saved=false;
  const node=document.querySelector('#fileProgress');
  new MutationObserver(()=>{if(!node.hidden)requestAnimationFrame(()=>{
   if(node.offsetWidth)seen.push([node.textContent,getComputedStyle(node,'::before').animationName,getComputedStyle(node).opacity])
  })}).observe(node,{attributes:true,childList:true});
  window.showSaveFilePicker=async()=>({name:'cup.jkcad',createWritable:async()=>({
   async write(blob){if(blob.size<10000||node.hidden)throw Error('save status');},
   async close(){saved=true}
  })});
 });
 const cup=path.resolve(process.argv[3]||'ベータ公開データ/Coffee_Cup_Saucer_Flared.jkcad');
 await p.setInputFiles('#projectFile',cup);
 await p.waitForFunction(()=>document.title.includes('Coffee_Cup')&&document.querySelector('#fileProgress').hidden);
 await p.evaluate(()=>document.querySelector('#saveProjectAs').click());
 await p.waitForFunction(()=>saved&&document.querySelector('#fileProgress').hidden);
 const seen=await p.evaluate(()=>window.seen);
 console.log(seen);
 for(const text of ['作品を読み込み中…','作品を保存中…'])assert.ok(seen.some(x=>x.join()===[text,'fileTurn','1'].join()));
 await p.setInputFiles('#projectFile',{name:'bad.jkcad',mimeType:'application/octet-stream',buffer:Buffer.from('invalid')});
 await p.waitForFunction(()=>document.querySelector('#fileProgress').hidden);
 await p.setInputFiles('#projectFile',cup);
 await p.waitForFunction(()=>document.querySelector('#fileProgress').hidden);
 assert.match(await p.title(),/cup.jkcad/);
 const c=await p.context().newCDPSession(p);
 const drop=async()=>{for(const type of ['dragEnter','dragOver','drop'])await c.send('Input.dispatchDragEvent',{type,x:650,y:340,data:{items:[],files:[cup],dragOperationsMask:1}})};
 await drop();await p.waitForSelector('#dropMessage.fileWorking');await p.click('#dropCancel');await p.waitForSelector('#dropFileBox',{state:'hidden'});
 await drop();await p.waitForSelector('#dropSkip');await p.click('#dropSkip');
 await p.waitForFunction(()=>document.title.includes('Coffee_Cup')&&!document.querySelector('.fileWorking'));
 assert.deepEqual(errors,[]);console.log('PASS cup, save, malformed file, cancel, drop, replace');
 }finally{await b.close()}
})()
