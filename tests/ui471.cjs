const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs');
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
 const p=await b.newPage({viewport:{width:1366,height:768}}),errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});p.setDefaultTimeout(4500);
 const src=fs.readFileSync(process.argv[2]||'JK_CAD.html','utf8');
 const i=src.lastIndexOf('resize();\n})();');assert(i>0);
 await p.setContent(src.slice(0,i)+`
 window.fixture=()=>{
  renderer??=initGL();stock=[];
  for(let i=0;i<2;i++){
   const x=i*38,parts=prism(plane,[[x,0],[x+30,0],[x+30,30],[x,30]],0,12);
   for(const p of parts)p.face.owner=i+1;
   stock.push(...parts)
  }
  nextPart=3;finish();fit();draw()
 };
 window.state=()=>({stage,anim,n:picked.size,ready:!anim&&!pendingWork,depth});
 window.pt=(top)=>{
  const r=c.getBoundingClientRect(),a=([x,y])=>[r.left+x,r.top+y];
  if(top)return a(project([15,12,-15]));
  for(let x=350;x<w-250;x+=20)for(let y=180;y<t-80;y+=25)
   if(groundAt(x,y)&&!faceAt(x,y)&&document.elementFromPoint(...a([x,y]))===c)return a([x,y])
 };
 `+src.slice(i));
 await p.evaluate(()=>fixture());
 const click=id=>p.click('#'+id),read=()=>p.evaluate(()=>state()),ready=()=>p.waitForFunction(()=>state().ready);
 for(const width of [1366,375]){
  await p.setViewportSize({width,height:768});
  await p.evaluate(()=>document.querySelector('#exportSheet').click());
  await p.waitForSelector('#sheetDialog[open]');
  assert(await p.evaluate(()=>{
   const [d,h,t,x]=['#sheetDialog','#sheetDialog header','#sheetHeading','#sheetClose'].map(s=>document.querySelector(s).getBoundingClientRect());
   return h.width>=d.width-20&&x.right>h.right-25&&x.left>t.right&&Math.abs(x.y+x.height/2-t.y-t.height/2)<2&&h.bottom<=document.querySelector('#sheetBody').getBoundingClientRect().top+1
  }));await click('sheetClose')
 }
 console.log('A4 OK');
 await p.setViewportSize({width:1366,height:768});
 await click('listToggle');await click('carve');
 const names=p.locator('#bodyRows .name');
 await names.nth(0).click();await names.nth(1).click();
 if(await p.locator('#targets').count()){
  assert.match(await p.innerText('#targets'),/ボディ 1/);assert.match(await p.innerText('#tools'),/ボディ 2/);
 }else{assert.equal(await p.inputValue('#carveTarget'),'1');assert.equal(await p.inputValue('#carveTool'),'2')}
 assert(await p.isEnabled('#choiceApply'));await names.nth(0).click();assert(await p.isDisabled('#choiceApply'));
 await click('choiceCancel');await click('listToggle');console.log('carve OK');
 for(const k of ['body','edge','vertex'])await click('pick-'+k);
 const blank=await p.evaluate(()=>pt(false)),top=await p.evaluate(()=>pt(true));
 await p.mouse.click(...top);assert.equal((await read()).n,1);
 for(let j=0;j<2;j++){await p.mouse.click(...blank);const v=await read();assert(v.n===0&&!v.anim&&v.stage==='body')}
 console.log('face OK');
 await p.mouse.click(...top);await click('circle');await click('choose-circle');await ready();
 await p.mouse.click(683,384);await p.mouse.click(719,384);await click('bore');
 await p.waitForFunction(()=>state().stage==='cut'&&!document.querySelector('#pull').hidden);
 await ready();await p.waitForSelector('#height:focus');
 assert.equal(await p.inputValue('#height'),'0');await p.keyboard.type('5');await ready();
 assert.equal((await read()).depth,5);assert.equal((await read()).stage,'cut');
 await click('next');await ready();assert.equal((await read()).stage,'body');
 console.log('cut OK');
 await click('topSketch');await ready();assert.equal((await read()).stage,'sketch');
 assert.deepEqual(errors,[]);console.log('ground sketch button OK')
 }finally{await b.close()}
})()
