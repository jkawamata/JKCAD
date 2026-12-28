const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
 const p=await b.newPage({viewport:{width:1300,height:800}}),errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});
 await p.setContent(fs.readFileSync(process.argv[2],'utf8').replace('resize();\n})();',`
 window.joint=({r=4,dx=0,fused=false,stop=false,n=48,reverse=false,depth=3,offsetX=0}={})=>{
  if(rotationOpen())cancelTransform();
  renderer??=initGL();collisionOn=true;
  const make=(id,q,a,b,c=false)=>prism(plane,q,a,b,c).map(p=>{p.face.owner=id;return p});
  const circle=(r,x,n)=>Array.from({length:n},(_,i)=>[x+r*Math.cos(i*2*Math.PI/n),r*Math.sin(i*2*Math.PI/n)]);
  const q=[[-8,-7],[56,-7],[56,7],[-8,7]];
  const arm=carveShell([...make(1,q,4,8),...make(4,circle(4,0,48),depth,10,true)],1,4);
  const pin=make(2,circle(r,dx,n),4,9,true),base=make(3,q,0,4);
  const fixed=fused?combineShells(bodyGroups([...base,...pin]),2,new Map()):base.concat(pin);
  stock=arm.concat(fixed);
  if(stop)stock.push(...make(5,[[-2,-41],[2,-41],[2,-37],[-2,-37]],4,10));
  nextPart=6;finish();fit();pickKind='body';picked.clear();picked.add(reverse?2:1);$('menuRotate').click();
  transformStart.pivot={id:reverse?2:1,local:[offsetX,6,0]};draw();
  return assemblyAxes(stock).map(a=>[a.owner,a.hole,a.cylinder.radius])
 };
 window.rotateArm=deg=>!!turnBodies(Z,deg);
 window.homeArm=()=>{resetBodyRotation();return axisAngle(1,2)};
 window.inspectJoint=()=>({angle:axisAngle(1,2),on:collisionOn,undo:undoList.length,
  axis:assemblyAxes(stock).find(a=>a.hole).p,caption:collisionToggle.querySelector(".collisionName").textContent,conflicts:interferenceIds.size,ready:!pendingWork&&!anim&&!interferenceWorker});
 window.handlePoints=()=>{
  const h=spinHandles[2],r=c.getBoundingClientRect(),screen=pt=>add(pt.slice(0,2),[r.left,r.top]);
  return {center:screen(h.center),arc:screen(h.points.find(q=>spinHit(...q)===h&&len(sub(q,h.center))>14))}
 };
 resize();\n})();`));
 const setup=opts=>p.evaluate(s=>joint(s),opts);
 const turn=deg=>p.evaluate(deg=>rotateArm(deg),deg);
 const state=()=>p.evaluate(()=>inspectJoint());
 for(const settings of [{},{fused:true},{n:64},{reverse:true},{r:3.9}]){
  await setup(settings);assert(await turn(-105),JSON.stringify(settings));
  await p.waitForFunction(()=>inspectJoint().ready);assert.equal((await state()).conflicts,0);
  assert(await turn(227));assert(await turn(-359));
  if(!settings.reverse)assert.equal(await p.evaluate(()=>homeArm()),0);
  assert((await state()).on)
 }
 for(const r of [4,4.1]){
  await setup({n:144,r});
  if(r===4)assert(await turn(-105));
  await p.waitForFunction(()=>inspectJoint().ready);
  const report=await state();assert.equal(report.conflicts,r===4?0:2);assert.notEqual(report.caption,'判定未完')
 }
 for(const settings of [{r:4.1},{dx:.2},{offsetX:1},{stop:true},{depth:5}]){
  await setup(settings);const before=await state();
  assert.equal(await turn(-150),false,JSON.stringify(settings));const after=await state();
  assert.equal(after.angle,0);assert.equal(after.undo,before.undo);
  if(settings.stop)assert(await turn(-45))
 }
 await setup({fused:true});
 await p.fill('#menuAngleZ','-105');await p.keyboard.press('Enter');await p.waitForFunction(()=>inspectJoint().ready);
 assert.equal((await state()).angle,-105);
 const {arc:[x,y],center:[u,v]}=await p.evaluate(()=>handlePoints());
 await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(u-(y-v),v+x-u,{steps:9});await p.mouse.up();
 const final=await state();assert.notEqual(final.angle,-105);assert.ok(Math.hypot(final.axis[0],final.axis[2])<1e-6);
 assert.deepEqual(errors,[]);console.log('PASS pivot collision',final)
 }finally{await b.close()}
})();
