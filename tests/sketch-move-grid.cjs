const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:1340,height:754}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(4000);
  const html=fs.readFileSync(process.argv[2],'utf8').replace('resize();\n})();',`
   window.setup=()=>{
    const make=(mode,p)=>({mode,p,q:outline(p,mode,0)});
    others=[make('line',[[-38,12],[23,12]]),make('line',[[8,-15],[8,24]]),make('rect',[[-40,-30],[-15,-15]])];p=[];draw()
   };
   window.inspect=()=>({ready:!anim,step:grid,q:others.at(-1)?.q,guide:drag?.vertex?.guide||angleEdit?.guide});
   window.screenAt=v=>add(sketchMap().map(v),[c.getBoundingClientRect().left,c.getBoundingClientRect().top]);
   resize();\n})();`);
  const read=()=>page.evaluate(()=>inspect()),m=page.mouse,k=page.keyboard;
  const at=v=>page.evaluate(v=>screenAt(v),v);
  await page.setContent(html);await page.click('#rect');await page.waitForFunction(()=>inspect().ready);
  for(const menu of [false,true]){
   await page.evaluate(()=>setup());
   const start=await at([-27.5,-22.5]);
   await m.click(...start,{button:'right'});
   if(menu)await page.click('#moveCommand');
   await m.move(...start);await m.down();
   for(const [point,label] of [[[8,12],'交点'],[[-20,12],'辺上'],[[-7.5,12],'中点']]){
    await m.move(...await at(point),{steps:3});
    const {guide}=await read();assert.equal(guide.label,label);assert(guide.snapped);
    if(!menu&&process.env.PREVIEW)await page.screenshot({path:process.env.PREVIEW+label+'.png',clip:{x:398,y:126,width:536,height:295}})
   }
   await m.up();
   const before=await read();
   const center=await at([-7.5,12]);
   if(menu){await m.click(...await at([-12,10]),{button:'right'});await page.click('#moveCommand')}
   await m.move(...center);await m.down();await m.move(...await at([35,-21]),{steps:6});
   const aligned=async()=>{const {q,step}=await read();return q.flat().every(n=>Math.abs(n/step-Math.round(n/step))<1e-6)};
   assert(await aligned());await k.down('Space');assert(!await aligned());await k.up('Space');
   await m.up();assert(await aligned());await k.press('Control+z');
   assert.deepEqual((await read()).q,before.q);console.log(menu?'menu':'center','PASS');
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})()
