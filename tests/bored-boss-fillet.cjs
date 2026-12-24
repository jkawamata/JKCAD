// node tests/bored-boss-fillet.cjs [JK_CAD_...html]
const assert=require('node:assert/strict'),vm=require('node:vm');
const profileFixture=require('./profile-fixture.cjs');

function testBoredBossFillet(source){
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
 function fixture(angle,through){
  const s=create({onGround:true,centers:[]});
  // Run the real whole-body selection, preview, fallback and commit paths.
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
  raise(30,0,20,20);raise(15,angle,16,36);
  s.activate({mode:'circle',p:[[0,0],[5,0]]});
  assert.equal(s.sketchItems()[0].q.length,96);
  s.command('bore');assert.equal(s.stage,'cut',s.message);
  s.depth=10;s.$('through').checked=through;
  assert(s.build(),s.message);s.commitPart(true);
  assert.equal(s.stage,'body',s.message);
  return s
 }
 function reopen(s){
  // Round-trip the actual shared plane and band references, without relying on undo history.
  vm.runInContext(`{
   const state={stage:"body",stock,mode:"rect",preview:[],p:[],others:[],history:[],
    drafts:new Map(),bodyBundles:new Map(),bodyPoses:new Map(),fitCenter:[0,0,0],offset:[0,0,0],
    yaw:0,pitch:0,panX:0,panY:0,base:1,zoom:1,diameter:60,fourRef:1};
   const view={displayMode:0,four:false,splitX:.5,splitY:.5,groundOn:true,infiniteGround:false,
    collisionOn:true,rulersOn:true,showDrafts:true};
   const section={sectionValues:[0,0,0,0,0,0],orientation:[1,0,0,0],sectionOn:false,sectionRotating:false};
   const text=encodeProject({state,view,section,undo:[],redo:[],regularSides:6,nextPart:2});
   stock=decodeProject(text).state.stock;topology=null;history=[];
  }`,s)
 }
 const close=(a,b)=>Math.abs(a-b)<1e-6;
 function checkSolid(s,parts,label){
  const {sub,add,vec,len,dp,zero,eps}=s;
  s.checkCutBoundary(parts);
  const {size,mid}=s.bounds(parts.flatMap(p=>p.v));
  assert(len(sub(size,[60,36,60]))<eps&&len(sub(mid,[0,18,0]))<eps,label+' 外形寸法');
  let balance=zero;
  for(const {face,v} of parts){
   assert.equal(face.owner,1,label+' 所属ボディ');
   const area=v.reduce((sum,p,i)=>add(sum,vec(p,v[(i+1)%v.length])),zero);
   assert(dp(area,face.n)>0,label+' 面の向き');
   balance=add(balance,area)
  }
  assert(len(balance)<1e-5,label+' 面積ベクトル')
 }
 function checkStraight(s,parts,edge,label){
  const {sub,add,mul,vec,dp,unit,len}=s;
  const [a,b]=edge.segments[0].faces.map(f=>f.n);
  const axis=unit(vec(a,b)),origin=edge.segments[0].ends[0].v;
  const root=edge.segments.every(t=>t.ends.every(({v:[x,y,z]})=>close(y,20)&&Math.hypot(x,z)<24));
  const center=add(origin,mul(add(a,b),(root?1:-1)/(1+dp(a,b))));
  const arc=parts.filter(({face,v})=>face.fillet&&Math.abs(dp(face.n,axis))<s.eps&&
   v.every(p=>close(len(vec(sub(p,center),axis)),1)));
  assert(arc.length>=3,label+' 直線のR1がありません。辺の端点 '+origin)
 }
 function checkRing(parts,radius,height,end,label){
  // In a radial section the arc has radius 1 about (radius,height).
  // The mouth grows to 6 mm, but a blind bore floor shrinks to 4 mm.
  const rim=new Set(),wall=new Set(),middle=new Set();
  for(const {v,face} of parts)if(face.fillet)for(const [x,y,z] of v){
   const r=Math.hypot(x,z);
   if(r>7||!close(Math.hypot(r-radius,y-height),1))continue;
   const i=Math.round(Math.atan2(z,x)*48/Math.PI);
   if(!close(x,r*Math.cos(i*Math.PI/48))||!close(z,r*Math.sin(i*Math.PI/48)))continue;
   const id=(i+96)%96;
   if(close(y,end))rim.add(id);
   else if(close(y,height))wall.add(id);
   else middle.add(id)
  }
  assert.deepEqual([rim.size,wall.size,middle.size],[96,96,96],label+' 円形縁の接線位置とR1の中間点')
 }
 const isStraight=e=>e.segments.every(t=>t.faces.every(f=>!f.round));
 function fillet(s,selection,count,label,{oversize=false,cap=null}={}){
  const before=s.stock;
  s.pickKind=cap?'face':selection?'edge':'body';
  s.picked=new Set(cap?[cap]:selection||[1]);
  s.apply=null;
  const input=s.$('featureSize');
  input.valueAsNumber=oversize?60:1;s.bevelSelection(cap,true);
  assert(s.apply,label+' '+s.message);
  assert.equal(Number(s.caption.match(/(\d+)\s*辺/)[1]),count,label+' 選択辺数');
  if(oversize){
   assert.equal(s.$('applyFeature').disabled,true,label+' 過大半径');
   assert.equal(s.failedEdges.length,26,label+' 過大半径の未加工数');
   assert.equal(s.stock,before);
   input.valueAsNumber=1;input.oninput()
  }
  assert.equal(s.$('applyFeature').disabled,false,label+' '+s.$('featureError').textContent);
  assert.equal(s.failedEdges.length,0,label+' '+s.$('featureError').textContent);
  const preview=s.rendered;
  assert.equal(s.stock,before,label+' プレビュー中に元形状が変化しました。');
  s.apply(1);
  assert.equal(s.failedEdges.length,0,label);assert.equal(s.stock,preview,label+' 表示と確定の不一致');
  checkSolid(s,s.stock,label);
 }
 function verify(s,original,through,label){
  assert.equal(original.length,26,label);
  const straight=original.filter(isStraight);
  assert.equal(straight.length,24,label);
  for(const edge of straight)checkStraight(s,s.stock,edge,label);
  checkRing(s.stock,6,35,36,label+' 上面');
  if(through)checkRing(s.stock,6,1,0,label+' 裏面');
  else checkRing(s.stock,4,27,26,label+' 穴底');
  const {bytes}=s.binarySTL([s.exportGeometry(s.stock)]);
  const data=s.parseSTL(bytes),[x,y,z]=data.sourceCenter;
  assert.equal(s.editableShells(data,0,data.v.length,[x,z,-y]).length,1,label+' STL再読込')
 }
 for(const through of [true,false]){
  const angle=through?35:45,label=angle+'° '+(through?'貫通穴':'止まり穴');
  const s=fixture(angle,through),original=s.modelFeatures().edges;
  checkSolid(s,s.stock,label);
  fillet(s,null,26,label,{oversize:true});
  verify(s,original,through,label)
 }
 {
  // Select the actual top face after one edge has been rounded. Its hole
  // and the tangent boundary of the first fillet must not be selected.
  const s=fixture(35,true),label='1辺加工後の上面選択';
  const top=s.modelFeatures().edges.filter(e=>isStraight(e)&&e.segments.every(t=>t.ends.every(n=>close(n.v[1],36))));
  assert.equal(top.length,4,label);
  fillet(s,[top[0]],1,label+' 最初の辺');
  const cap=s.stock.find(p=>close(p.face.n[1],1)&&close(p.v[0][1],36)).face;
  fillet(s,null,3,label+' 残り3辺',{cap});
  for(const edge of top)checkStraight(s,s.stock,edge,label);
  assert(!s.stock.some(p=>p.face.fillet&&p.v.some(([x,,z])=>Math.hypot(x,z)<7)),label+' 穴の縁が変化しました。')
 }
 // Re-pick from the updated topology. The final body selection must skip
 // earlier fillets while joining their ends to the remaining R1 strips.
 for(const count of [1,2]){
  const s=fixture(25,true),original=s.modelFeatures().edges;
  const label='段階加工 '+count+'辺';
  const base=e=>isStraight(e)&&e.segments.every(t=>t.ends.every(({v:[x,,z]})=>Math.hypot(x,z)>29));
  if(count===1){
   fillet(s,original.filter(e=>!isStraight(e)),2,label+' 穴の縁');
   fillet(s,s.modelFeatures().edges.filter(base),12,label+' 台座')
  }else fillet(s,original.filter(e=>base(e)||!isStraight(e)),14,label+' 台座と穴の縁');
  const top=()=>s.modelFeatures().edges.filter(e=>isStraight(e)&&e.segments.every(t=>t.ends.every(n=>close(n.v[1],36))));
  const direction=e=>s.unit(s.sub(...e.segments[0].ends.map(n=>n.v)));
  const [first]=top(),axis=direction(first);
  fillet(s,[first],1,label+' 上面の1辺目');
  checkStraight(s,s.stock,first,label+' 上面の1辺目');
  if(count===2){
   const adjacent=top().find(e=>Math.abs(s.dp(axis,direction(e)))<s.eps);
   assert(adjacent,label+' 隣り合う辺が見つかりません。');
   fillet(s,[adjacent],1,label+' 上面の2辺目');
   checkStraight(s,s.stock,first,label+' 上面の1辺目を維持');
   checkStraight(s,s.stock,adjacent,label+' 上面の2辺目')
  }else{
   // V4.42 did not store the sharp-corner correspondence.
   for(const {face} of s.stock)if(face.band?.tips){
    delete face.band.tips;delete face.band.radius;delete face.band.rails
   }
  }
  reopen(s);
  fillet(s,null,12-count,label+' 残りの辺');
  verify(s,original,true,label)
 }
 {
  const s=fixture(35,false),original=s.modelFeatures().edges,label='旧版の台座と根元が同一の帯';
  const first=original.filter(e=>!isStraight(e)||e.segments.every(t=>t.ends.every(n=>n.v[1]<21)));
  fillet(s,first,18,label);
  const shared=vm.runInContext('({})',s);
  for(const p of s.stock)if(p.face.fillet&&p.v.every(v=>v[1]<=21+s.eps))p.face.band=shared;
  reopen(s);
  fillet(s,null,8,label+' 残りの辺');
  verify(s,original,false,label)
 }
 return '斜めの角柱と台座、貫通穴・止まり穴の全26辺のR1、1辺加工後の上面選択、旧版と段階加工の保存・再開、円周96分割、過大半径、閉殻・寸法・STL再読込'
}
module.exports={'丸穴付きの突起と台座のフィレット':testBoredBossFillet};
if(require.main===module)require('./regression.cjs').run(module.exports);
