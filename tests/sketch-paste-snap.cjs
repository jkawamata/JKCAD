const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
 const page=await browser.newPage({viewport:{width:1340,height:754}}),errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});page.setDefaultTimeout(4000);
 const html=fs.readFileSync(process.argv[2],'utf8').replace('resize();\n})();',`window.labels=[];
 const paint=paintSnapLabel;
 paintSnapLabel=(xy,label)=>{window.labels.push(label);paint(xy,label)};
 window.fixture=()=>{
 const rect={mode:'rect',p:[[1,2],[9,8]],q:[[1,2],[9,2],[9,8],[1,8]]};
 sketchClipboard={items:[rect],center:[5,5],shift:[0,0]};
 const line=(a,b)=>({mode:'line',p:[a,b],q:[a,b]});
 const circle=[[35,22],[40,22]];
 others=[line([-36,12],[23,12]),line([8,-15],[8,24]),{mode:'circle',p:circle,q:outline(circle,'circle')}];
 p=[];sketchBoxPick=null;draw()
 };
 window.screenAt=v=>add(sketchMap().map(v),[c.getBoundingClientRect().left,c.getBoundingClientRect().top]);
 window.observe=()=>({step:grid,at:sketchPasteAt,items:sketchItems(),stage,ready:!anim&&!pendingWork});resize();\n})();`);
 const wait=()=>page.waitForFunction(()=>observe().ready),read=()=>page.evaluate(()=>observe()),sleep=ms=>page.waitForTimeout(ms);
 await page.setContent(html);await page.click('#rect');await wait();
 const right=async(x,y)=>{await page.mouse.click(x,y,{button:'right'});await sleep(90)};


 for(const free of [false,true])for(const [expected,label] of [
  [[-36,12],'端点'],[[-6.5,12],'中点'],[[8,12],'交点'],[[35,22],'円の中心'],[[-20,12],'辺上']
 ]){
  await page.evaluate(()=>fixture());
  const [x,y]=await page.evaluate(v=>screenAt(v),expected);
  if(free)await page.keyboard.down('Space');
  await page.evaluate(()=>window.labels=[]);
  await right(x+1,y+2);
  assert(await page.evaluate(name=>window.labels.includes(name),label));
  const {at}=await read();assert.equal(at.label,label);
  if(free)await page.keyboard.up('Space');
  await page.click(await page.isVisible('#sketchPaste')?'#sketchPaste':'#menuPaste');
  const result=(await read()).items.at(-1);
  const target=label==='辺上'&&free?[at.raw[0],12]:expected;
  assert(result.q[0].every((v,i)=>Math.abs(v-target[i])<1e-6),JSON.stringify({at,result,target}));
  console.log(free,label,result.q[0])
 }
 await page.evaluate(()=>fixture());
 const [u,v]=await page.evaluate(()=>screenAt([-6.5,12]));
 await page.mouse.move(u+1,v+1);
 await page.keyboard.press('Control+v');
 const first=(await read()).items.at(-1);
 assert.deepEqual(first.q[0],[-6.5,12]);
 await page.keyboard.press('Control+v');
 assert.notDeepEqual((await read()).items.at(-1).q,first.q);
 console.log('PASS markers and keyboard paste');
 assert.deepEqual(errors,[])
 }finally{await browser.close()}
})()
