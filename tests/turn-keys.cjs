const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
 const page=await b.newPage({viewport:{width:1340,height:754}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(4000);
 const m=page.mouse,k=page.keyboard,angle=async()=>Number(await page.inputValue('#turnDegrees'));
 await page.setContent(fs.readFileSync(process.argv[2],'utf8'));
 await page.click('#rect');await page.waitForTimeout(800);await m.click(410,260);await m.click(735,465);
 for(const dial of [true,false]){
  await page.click('#rotateLetters');const r=await page.locator('#turnDial').boundingBox();
  const x=dial?r.x+r.width/2:572,y=dial?r.y+r.height/2:362;
  await k.down('Space');await m.move(x+68,y);await m.down();await m.move(x+65,y-41);
  const free=await angle();console.log({dial,free});assert(free>24&&free<41&&free%5!==0);
  await k.down('Shift');assert.equal(await angle(),45);
  await k.up('Shift');assert.equal(await angle(),free);
  await k.up('Space');assert.equal((await angle())%5,0);
  await k.down('Shift');await m.move(x+65,y+68);assert.equal(await angle(),-45);
  await m.up();await k.up('Shift');assert.equal(await angle(),-45);
  await page.focus('#turnDial');await k.press('Shift+ArrowRight');assert.equal(await angle(),0);
  await k.press('ArrowRight');assert.equal(await angle(),5);
  await k.down('Space');await k.press('ArrowLeft');await k.up('Space');assert.equal(await angle(),4.9);
  await page.click('#turnCancel')
 }
 assert.deepEqual(errors,[]);console.log('PASS turn keys')
 }finally{await b.close()}
})()
