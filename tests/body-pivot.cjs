const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs');
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
 const p=await b.newPage({viewport:{width:1366,height:768}}),errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});p.setDefaultTimeout(4500);
 const src=fs.readFileSync(process.argv[2],'utf8');
 await p.setContent(src.replace('resize();\n})();',`
 window.fixture=()=>{
  renderer??=initGL();stock=[];
  const board=prism(plane,[[-45,-10],[45,-10],[45,10],[-45,10]],0,6);
  const pin=prism(plane,Array.from({length:48},(_,i)=>[-25+4*Math.cos(i*Math.PI/24),4*Math.sin(i*Math.PI/24)]),6,12,true);
  for(const a of board)a.face.owner=1;
  for(const a of pin)a.face.owner=2;
  stock=board.concat(pin);nextPart=3;finish();fit();draw()
 };
 window.start=()=>{pickKind='body';picked.clear();picked.add(1);$('menuRotate').click();draw()};
 window.read=()=>{
  const r=c.getBoundingClientRect(),screen=v=>add(v.slice(0,2),[r.left,r.top]);
  const h=spinHandles[2];
  return {hover:transformStart.pivotHover,vertex:screen(project([45,6,10])),middle:screen(project([0,6,10])),snap:drag?.body?.snap?.label,mid:bounds(selectionPoints()).mid,pivot:bodyPivot(),hub:screen(h.anchor),pin:screen(project([-25,12,0])),
   arc:screen(h.points.find(q=>spinHit(...q)===h&&len(sub(q,h.anchor))>14)),center:screen(h.center),angle:axisAngle(1,2),undo:undoList.length}
 };
 window.ready=()=>!anim&&!pendingWork;
 resize();\n})();`));
 await p.evaluate(()=>fixture());await p.waitForFunction(()=>ready());await p.evaluate(()=>start());
 const m=p.mouse,k=p.keyboard,read=()=>p.evaluate(()=>read());
 const drag=async(a,b)=>{await m.move(...a);await m.down();await m.move(...b,{steps:8});await m.up()};
 const close=(a,b)=>assert.ok(a.every((v,i)=>Math.abs(v-b[i])<1e-5),JSON.stringify([a,b]));
 const a=await read();await m.move(...a.hub);assert.ok((await read()).hover);
 await m.move(a.hub[0]+30,a.hub[1]);assert.ok(!(await read()).hover);
 for(const [target,label,expected] of [[a.vertex,'頂点',[45,3,10]],[a.middle,'中点',[0,3,10]],[a.pin,'円の中心',[-25,3,0]]]){
  await m.move(...a.hub);await m.down();await m.move(...target,{steps:5});
  const live=await read();assert.equal(live.snap,label);close(live.pivot,expected);close(live.mid,a.mid);
  await m.up();await m.dblclick(...live.hub);
  const back=await read();assert.ok(!back.pivot);close(back.hub,a.hub);assert.equal(back.undo,a.undo)
 }
 await k.down('Space');await drag(a.hub,[a.hub[0]-160,a.hub[1]+100]);await k.up('Space');
 const outside=await read();assert.ok(Math.abs(outside.pivot[2])>10);close(outside.mid,a.mid);
 await m.dblclick(...outside.hub);close((await read()).hub,a.hub);
 await drag(a.hub,a.pin);
 const d=await read();console.log(d);close(d.pivot,[-25,3,0]);close(d.mid,a.mid);assert.equal(d.undo,a.undo);
 await k.down('Shift');await drag(d.hub,[d.hub[0],d.hub[1]-45]);await k.up('Shift');
 const z=await read();assert.ok(z.pivot[1]>3);close(z.pivot,[-25,z.pivot[1],0]);close(z.mid,a.mid);
 await p.fill('#menuAngleZ','90');await k.press('Enter');await p.waitForFunction(()=>ready());
 const turn=await read();console.log(turn);close(turn.mid,[-25,3,-25]);close(turn.pivot,z.pivot);
 const [x,y]=turn.center,[u,v]=turn.arc;
 await drag(turn.arc,[x-(v-y),y+(u-x)]);
 const end=await read();console.log(end);assert.notEqual(end.angle,90);
 const rad=end.angle*Math.PI/180;close(end.mid,[-25+25*Math.cos(rad),3,-25*Math.sin(rad)]);close(end.pivot,z.pivot);
 await p.click('#transformCancel');await p.evaluate(()=>start());const reset=await read();close(reset.mid,a.mid);assert.ok(!reset.pivot);assert.equal(reset.undo,a.undo);
 assert.deepEqual(errors,[]);console.log('PASS')
 }finally{await b.close()}
})();
