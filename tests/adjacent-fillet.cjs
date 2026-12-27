// node tests/adjacent-fillet.cjs [JK_CAD_...html]
const assert=require('node:assert/strict'),vm=require('node:vm');
const profileFixture=require('./profile-fixture.cjs');

function testAdjacentFillet(source){
 const create=profileFixture(source),{file,block}=source;
 const code=[
  block('function contoursCrossSelf(q)','let loft=null;'),
  block('function* planarTiles(','function letterSolid('),
  block('function wallSection(','function checkBevelBoundary('),
  block('// At a step,','// Anchor the chamfer'),
  block('function partialEdges(',"$('bevel').onclick="),
  block('function modelFeatures(','function extractFeatures('),
  block('let projectExtras={};','function installProject(data)'),
  block('function exportGeometry(','// Uncompressed ZIP entries'),
  block('function parseSTL(','let displayMode='),
  block('function editableShells(','// Keep reference triangles'),
  'const joinSources=new WeakMap(),spinSources=new WeakMap(),openingCaps=new WeakSet(),terminalCaps=new WeakSet(),modeNames=["solid"];',
  'Object.assign(this,{add,sub,mul,dp,vec,unit,len,zero,eps})'
 ].join('\n');
 function fixture(){
  const s=create({onGround:true,centers:[]});
  // Run the real edge selection, preview, fallback and commit paths.
  Object.assign(s,{TextEncoder,TextDecoder,Blob:class{constructor([bytes]){this.bytes=bytes}},
   mesh:null,anchorBevel(){},positionBevel(){},checkpoint(){},picked:new Set([1]),pickKind:'body',
   topology:null,featureSize(name,text,initial,apply){s.apply=apply;s.caption=name},
   upload(parts){s.rendered=parts;s.topology=null}});
  Object.assign(s.$('feature'),{open:true,addEventListener(){}});
  Object.assign(s.$('featureSize'),{setCustomValidity(){},validity:{valid:true}});
  vm.runInContext(code,s,{filename:file});
  function raise(half,angle,height,top){
   s.activate({mode:'rect',p:[[-half,-half],[half,half]],angle});
   s.command('raise');assert.equal(s.stage,'pull',s.message);
   assert(s.build(height),s.message);s.commitPart(true);
   s.face=s.stock.find(p=>p.face.n[1]===1&&p.v[0][1]===top).face;
   s.stage='hole'
  }
  raise(10,0,20,20);s.stage='body';s.face=null;
  return s
 }
 function reopen(s){
  // Round-trip the actual shared plane and band references, including the previous shells.
  vm.runInContext(`{
   const state={stage:"body",stock,mode:"rect",preview:[],p:[],others:[],history:history.map(h=>({...h,bodyBundles:new Map(),bodyPoses:new Map()})),
    drafts:new Map(),bodyBundles:new Map(),bodyPoses:new Map(),fitCenter:[0,0,0],offset:[0,0,0],
    yaw:0,pitch:0,panX:0,panY:0,base:1,zoom:1,diameter:60,fourRef:1};
   const view={displayMode:0,four:false,splitX:.5,splitY:.5,groundOn:true,infiniteGround:false,
    collisionOn:true,rulersOn:true,showDrafts:true};
   const section={sectionValues:[0,0,0,0,0,0],orientation:[1,0,0,0],sectionOn:false,sectionRotating:false};
   const text=encodeProject({state,view,section,undo:[],redo:[],regularSides:6,nextPart:2});
   const state2=decodeProject(text).state;stock=state2.stock;topology=null;history=state2.history;
  }`,s)
 }
 function compare(s,order,width,reload){
  const original=s.stock,ft=s.extractFeatures(original);
  const bulk=s.edgeStock(width,new Set(ft.edges.filter((_,i)=>order.includes(i))),null,true,ft,original);
  for(const [k,i] of order.entries()){
   if(reload&&k===order.length-1)reopen(s);
   const base=s.extractFeatures(s.history[0]?.parts||original);
   const edge=s.modelFeatures().edges.find(e=>base.edges[i].segments[0].faces.every(f=>e.segments[0].faces.includes(f)));
   assert(edge,'missing edge '+i);
   const before=s.stock;
   s.pickKind='edge';s.picked=new Set([edge]);
   if(k){
    assert(!s.continuedFillet(before,s.history,s.picked,width+.5));
    assert(s.continuedFillet(before,s.history,s.picked,width),'continuation '+k)
   }
   s.$('featureSize').valueAsNumber=width;s.bevelSelection(null,true);
   assert(!s.$('applyFeature').disabled,s.$('featureError').textContent);
   assert.equal(s.stock,before);s.apply(width);s.topology=null;
   assert.notEqual(s.stock,before);s.checkCutBoundary(s.stock)
  }
  assert(JSON.stringify(s.stock.map(p=>p.v))===JSON.stringify(bulk.map(p=>p.v)),'different geometry '+order)
 }
 // A 0.4 mm tangent between a sketch fillet and a concave notch must allow R1.
 for(const normal of [[0,1,0],[0,-1,0],[1,0,0]]){
  const s=fixture();
  const outline=[[0,0],[40,0],[40,20.4],[0,20.4]];
  const q=s.finishSketchCorners(outline,new Set([1,2,3]),6,true);
  const arc={};
  const notch=Array.from({length:25},(_,i)=>Object.assign([14*Math.sin(i*Math.PI/48),14*Math.cos(i*Math.PI/48)],{arc}));
  q.splice(q.indexOf(outline[0]),1,...notch);
  const src=s.stock=s.prism(s.frame(normal),q,0,32);
  for(const p of src)p.face.owner=1;
  s.topology=null;s.history=[];s.pickKind='body';s.picked=new Set([1]);
  s.$('featureSize').valueAsNumber=1;
  s.bevelSelection(null,true);
  assert.equal(s.caption,'フィレット ・ 全12 辺');
  assert(!s.$('applyFeature').disabled);
  assert(!s.$('featureError').textContent,s.$('featureError').textContent);
  s.apply(1);s.checkCutBoundary(s.stock);
  const after=s.extractFeatures(s.stock);
  assert(after.segments.every(t=>s.dp(t.faces[0].n,t.faces[1].n)>.94));
  const heights=s.stock.flatMap(p=>p.v.map(v=>s.dp(v,normal)));
  assert(Math.abs(Math.min(...heights))<1e-6&&Math.abs(Math.max(...heights)-32)<1e-6);
  if(normal[1]===1){
   vm.runInContext(block('function surfaceGroups(','// Only the two named')+block('function splitBySection(',"$('sectionCut').onclick"),s);
   const base=s.extractFeatures(src),prior=s.bendFillet(src,base,new Set(base.edges),2);
   const plane=s.frame(s.unit([1,1,0]),[0,42,0]);
   const pieces=s.splitBySection(prior,plane);
   const shell=s.sectionBody(pieces.find(side=>side.some(p=>p.v.some(v=>v[1]===0))),2);
   s.history=[{section:true,parts:prior}];s.stock=shell;s.topology=null;
   const cut=s.sectionRimFace(s.extractFeatures(shell));
   assert(cut);
   const result=s.roundSection(shell,cut,1);
   s.checkCutBoundary(result);
   assert(result.every(p=>p.face.owner===2));
   assert(s.extractFeatures(result).segments.every(t=>s.dp(t.faces[0].n,t.faces[1].n)>.94));
  }
 }
 // A sketched fillet creates a curved wall, not a fillet around the top.
 for(const rounded of [[0,2],[0,1,2,3]]){
  const s=fixture(),q=s.finishSketchCorners([[-10,-10],[10,-10],[10,30],[-10,10]],new Set(rounded),4,true);
  const src=s.stock=s.prism(s.frame([0,1,0]),q,0,20);
  for(const patch of src)patch.face.owner=1;
  s.topology=null;s.history=[];
  const top=src.find(p=>p.face.n[1]===1).face;
  const walls=new Set(src.map(p=>p.face).filter(f=>f.round));
  assert(walls.size>0);
  s.pickKind='face';s.picked=new Set([top]);s.$('featureSize').valueAsNumber=1;
  s.bevelSelection(top,true);
  assert.equal(s.caption,'フィレット ・ '+(4+rounded.length)+' 辺');
  assert(!s.$('applyFeature').disabled,s.$('featureError').textContent);
  s.apply(1);s.topology=null;s.checkCutBoundary(s.stock);
  const curved=s.stock.filter(p=>walls.has(p.face));
  assert.equal(new Set(curved.map(p=>p.face)).size,walls.size);
  for(const p of curved)assert(Math.abs(Math.max(...p.v.map(v=>v[1]))-19)<1e-5);
  const applied=s.apply;
  s.bevelSelection(top,true);
  assert.equal(s.apply,applied,'already rounded rim should not be reselected');
 }
 for(const degrees of [90,225,235,270]){
  const s=fixture();
  vm.runInContext(block('function sweepAngle(m)','const spinDial='),s);
  const groove=Array.from({length:25},(_,i)=>Object.assign([10+4*Math.sin(Math.PI*i/24),6+4*Math.cos(Math.PI*i/24)],{arc:1}));
  // A sketch fillet survives on the leg but not on the revolved quads.
  const q=degrees===235?s.finishSketchCorners([[10,0],[24,0],[24,12],[10,12],...groove],new Set([1,2]),3,true):
   degrees===90?[[10,0],[24,0],[24,9],[21,12],[10,12]]:
   [[10,0],[24,0],[24,12],[10,12],...degrees===225?groove:[]];
  const walls=q.map((a,i)=>[a,q[(i+1)%q.length]]);
  const src=s.sweepAngle({degrees,axis:[0,0,1],radial:[1,0,0],normal:[0,1,0],center:[0,0,0],walls:[[],walls,[],walls],tiles:[{mask:1,pieces:s.cap(q)}]});
  if(degrees!==90){
   const f=s.frame([0,1,0]);
   const leg=s.prism(f,q.map(p=>Object.assign(s.uv(f,[p[0],0,p[1]]),{arc:p.arc})), -25,0);
   for(const p of src.slice())if(p.face.n[1]===-1&&p.v.every(v=>v[1]===0))src.splice(src.indexOf(p),1);
   src.push(...leg.filter(p=>p.face.n[1]!==1))
  }
  for(const p of src)p.face.owner=1;
  s.stock=src;s.topology=null;s.history=[];
  s.checkCutBoundary(src);
  const ft=s.extractFeatures(src);
  if(degrees===235)assert(src.some(p=>p.face.fillet));
  else assert.equal(ft.edges.length,degrees===90?15:degrees===225?27:18);
  if(degrees===90){
   const edge=ft.edges.find(e=>e.segments.length>10);
   const single=s.edgeStock(1,new Set([edge]),null,true,ft,src);
   s.checkCutBoundary(single);
   assert(single.some(p=>p.face.fillet));
   assert.throws(()=>s.bendFillet(src,ft,new Set(ft.edges),10));
  }
  s.$('featureSize').valueAsNumber=1;s.pickKind='body';s.picked=new Set([1]);
  s.bevelSelection(null,true);
  const eligible=ft.edges.filter(e=>!e.segments.every(t=>t.faces.some(f=>f.fillet)));
  assert.equal(s.caption,'フィレット ・ 全'+eligible.length+' 辺');
  assert(!s.$('applyFeature').disabled,s.$('featureError').textContent);
  assert(!s.$('featureError').textContent,s.$('featureError').textContent);
  assert.equal(s.stock,src);
  s.apply(1);s.checkCutBoundary(s.stock);
  assert(s.stock.some(p=>p.face.fillet));
  assert(s.stock.some(p=>!p.face.round&&p.face.n[2]===1));
  assert(s.stock.every(p=>p.face.owner===1&&p.v.every(v=>v.every(Number.isFinite))));
  const volume=parts=>parts.reduce((vol,{v})=>vol+v.slice(2).reduce((a,p,i)=>a+s.dp(v[0],s.vec(v[i+1],p))/6,0),0);
  assert(volume(s.stock)<volume(src)&&volume(s.stock)>.9*volume(src));
 }
 for(const dense of [false,true])for(const normal of [[0,1,0],[0,-1,0],[1,0,0]]){
  const s=fixture();
  const outline=[[-45,-9],[0,0],[0,28],[-30,28]];
  const q=s.finishSketchCorners(outline,new Set([0,1,3]),7,true);
  const notch=s.sketchCorner(outline,2,14,true).pts;
  // Reflect the rounded corner to form an inward arc.
  // With 24 facets the R1 inset passes both terminal facets.
  const bend=dense?Array.from({length:25},(_,i)=>Object.assign(
   [-14*Math.sin(i*Math.PI/48),28-14*Math.cos(i*Math.PI/48)],{arc:notch[0].arc})):notch.slice().reverse().map(p=>Object.assign([-14-p[0],42-p[1]],{arc:p.arc}));
  q.splice(q.indexOf(outline[2]),1,...bend);

  const src=s.stock=s.prism(s.frame(normal),q,0,20);
  for(const p of src)p.face.owner=1;
  s.topology=null;s.history=[];
  const bottom=src.filter(p=>s.dp(p.face.n,normal)<-.99999);
  const top=src.find(p=>s.dp(p.face.n,normal)>.99999).face;
  const walls=new Set(src.map(p=>p.face).filter(f=>f.round));
  assert(walls.size>0);
  s.pickKind='face';s.picked=new Set([top]);s.$('featureSize').valueAsNumber=1;
  s.bevelSelection(top,true);
  assert.equal(s.caption,'フィレット ・ 8 辺');
  assert(!s.$('applyFeature').disabled);
  assert(!s.$('featureError').textContent,s.$('featureError').textContent);
  s.apply(1);s.topology=null;s.checkCutBoundary(s.stock);
  const curved=s.stock.filter(p=>walls.has(p.face));
  assert.equal(new Set(curved.map(p=>p.face)).size,walls.size);
  assert(bottom.length&&bottom.every(p=>s.stock.includes(p)));
  for(const p of curved)assert(Math.abs(Math.max(...p.v.map(v=>s.dp(v,normal)))-19)<1e-5);
 }
 for(const order of [[0,1,9],[0,9,1],[1,0,9],[1,9,0],[9,0,1],[9,1,0]])compare(fixture(),order,2,true);
 for(const count of [4,5,6]){
 const s=fixture(),tip=[0,20,0],base=Array.from({length:count},(_,i)=>[15*Math.cos(Math.PI*2*i/count),0,15*Math.sin(Math.PI*2*i/count)]);
 const patch=v=>({v,face:{...s.frame(s.unit(s.vec(s.sub(v[1],v[0]),s.sub(v[2],v[0]))),v[0]),owner:1}});
 const src=s.stock=[patch(base),...base.map((a,i)=>patch([base[(i+1)%count],a,tip]))];
 s.history=[];s.topology=null;
 const ft=s.extractFeatures(src);
 const order=ft.edges.map((e,i)=>e.segments[0].ends.some(n=>n.v[1]===20)?i:-1).filter(i=>i>=0);
 assert.equal(order.length,count);compare(s,order.reverse(),1,false)
 }
 return '45度の切断面のR1、0.4 mmの直線を含む全12辺、回転体の15・27・18辺と単独辺、凹円弧を含む8辺のR1、直方体の全6順序と保存後の再加工、4〜6辺の角を一括加工と比較'
}
module.exports={'同じ半径の隣接フィレット':testAdjacentFillet};
if(require.main===module)require('./regression.cjs').run(module.exports);
