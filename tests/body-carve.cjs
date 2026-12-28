// node tests/body-carve.cjs [JK_CAD_...html]
const assert=require('node:assert/strict'),vm=require('node:vm');

function testCarve({file,block}){
 const cad={};
 vm.runInNewContext([
  block('const add=(a,b)=>','// Per-owner overrides'),
  block('function cross([x,y]', '\n'),
  block('function enters(p,node)','// The sketch stays fixed'),
  block('function partEdges(','function stlEdges('),
  block('function checkBevelBoundary(','// At a step,'),
  block('function carveShell(','function endBodyChoice('),
  'Object.assign(this,{plane:frame(Z),dp,vec,sub})'
 ].join('\n'),cad,{filename:file});
 function solid(id,outline,z0,z1,round=false){
  const parts=cad.prism(cad.plane,outline,z0,z1,round);
  for(const p of parts)p.face.owner=id;
  return parts
 }
 const box=(id,x0,x1,y0,y1,z0,z1)=>solid(id,[[x0,y0],[x1,y0],[x1,y1],[x0,y1]],z0,z1);
 const plate=box(7,-10,10,-10,10,0,10),other=box(21,-1,1,-1,1,0,11);
 function checkShell(result,target,expected){
  cad.checkBevelBoundary(result,'切断後の表面にすき間があります。');
  // Signed tetrahedral volume also detects an inside-out cavity.
  let volume=0;
  for(const {face,v} of result){
   assert.equal(face.owner,target,'切断面の所属ボディ');
   for(let i=2;i<v.length;i++){
    const n=cad.vec(cad.sub(v[i-1],v[0]),cad.sub(v[i],v[0]));
    assert(cad.dp(n,face.n)>=-1e-9,'三角形の向きと面の法線が一致しません。');
    volume+=cad.dp(v[0],n)/6
   }
  }
  assert(Math.abs(volume-expected)<1e-6,'くり抜き後の体積　期待値 '+expected+'、実測値 '+volume);
 }
 function cut(tool,expected,target=7,cutter=3){
  // Put the cutter first to detect using array order instead of selection order.
  const stock=[...tool,...other,...plate],before=JSON.stringify(stock);
  const run=()=>cad.carveShell(stock,target,cutter);
  try{
   if(expected===null){
    assert.throws(run,{name:'Error'},'加工できない組み合わせが受理されました。');
    return
   }
   const result=run();
   checkShell(result,target,expected);
   return result
  }finally{
   assert.equal(JSON.stringify(stock),before,'加工前のボディが書き換えられました。')
  }
 }
 const side=box(3,6,14,-3,3,6,12);
 cut(side,4000-4*6*4);
 cut(side,8*6*6-4*6*4,3,7);
 const painted=side.map(p=>({...p,rgb:p.v.map(()=>[240,120,0])}));
 assert(cut(painted,4000-4*6*4).every(p=>!p.rgb),'型の色が切断面に移っています。');
 const tool=box(3,-4,4,-2,2,0,10);
 const hole=cut(tool,4000-8*4*10); // coplanar caps
 // A retained tool touches the wall but no longer overlaps solid material.
 assert.throws(()=>cad.carveShell([...hole,...tool],7,3),{name:'Error'},'同じ型で二重にくり抜けてしまいます。');
 cut(box(3,-4,4,-2,2,2,8),4000-8*4*6);   // enclosed cavity
 cut(solid(3,[[0,-5],[5,0],[0,5],[-5,0]],4,12),4000-50*6);
 const n=96,step=2*Math.PI/n;
 const ring=Array.from({length:n},(_,i)=>[3*Math.cos(i*step),3*Math.sin(i*step)]);
 const bore=cut(solid(3,ring,-2,12,true),4000-10*n*9*Math.sin(step)/2);
 const walls=bore.filter(p=>p.face.round);
 assert(walls.length>=n,'円筒の内壁が失われました。');
 for(const {face,v} of walls)assert(cad.dp(face.n,v[0])<0,'穴の内壁が外を向いています。');
 cut(side,null,7,7);
 cut(box(3,11,12,-2,2,2,8),null); // disjoint
 cut(box(3,10,12,-2,2,2,8),null); // face contact
 cut(box(3,-12,12,-12,12,-1,12),null); // entire target removed
 cut(box(3,-10,10,-10,10,0,10),null);
 testChoices(cad,file,block,plate,side,other,checkShell,box);
 return '1回で確定、型の表示・保持・削除、入替・取消、元に戻す・やり直し、内部空洞、円筒、接触と全消失の防止'
}
// Exercise the actual command, selection, confirmation, and history handlers.
// The UI controls and mesh upload are in-memory stand-ins for the browser.
function testChoices(cad,file,block,plate,tool,other,checkShell,box){
 const controls={},noop=()=>{};
 const $=id=>controls[id]??={ownerDocument:{createElement:()=>({})},append:noop,replaceChildren:noop,add:noop,getAttribute:()=>id==="carve"?"くり抜き":id,setAttribute:noop,classList:{toggle:noop}};
 const original=[...tool,...other,...plate];
 const uploads=[];
 const owners=(parts=cad.mesh.parts)=>[...new Set(parts.map(p=>p.face.owner))].sort((a,b)=>a-b);
 const warning=$('joinWarning');
 warning.addEventListener=(event,fn)=>{warning.closeWith=value=>{warning.returnValue=value;warning.open=false;fn()}};
 warning.showModal=()=>{warning.open=true};
 Object.assign(cad,{$,window:{addEventListener:noop},Option:class{},picked:new Set(),stock:original,mesh:{parts:original},
  pickKind:'face',pickModes:new Set(['face','body']),stage:'body',renderer:noop,p:[],history:[],references:[],bodyPoses:new Map([[3,{}]]),
  bodyInfo:new Map(),bodyColors:new Map([[7,'#008888']]),bodyFinishes:new Map(),finishOptions:new Map(),joinedIds:new Set(),nextPart:22,
  rotationOpen:()=>false,sketch:()=>false,draw:()=>cad.syncBodyChoice(),tell:noop,syncPickModes:noop,closeBodyMenu:noop,
  requestAnimationFrame:fn=>fn(),showDrawHint:message=>{cad.hint=message},
  resetPopup:noop,modelFit:noop,viewSnapshot:()=>({}),scheduleRecovery:noop,setLiftAngles:noop,resetPullCheck:noop,
  processing:(label,work)=>work(),upload:parts=>{uploads.push(owners(parts));cad.mesh={parts}},refreshMesh:()=>cad.upload(cad.stock),
  faceAt:id=>({owner:id}),draftKey:f=>f});
 for(const k of `anim drag measuring faceTilt loft four movePanel sketchGauge sketchBoxPick faceOperation
  makeSeparate liftAngles roundMethod sectionSketch preparedProfiles drafts sketchAngle chainStart letters
  selectingRegion regionSelected others revolution fourRef mode face pose returnView sketchView solid fitCenter
  diameter preview h depth limitDepth manualDepth zoom base`.split(/\s+/))cad[k]=null;
 vm.runInContext([
  block('const bodyTools=[','for(const [id,name,icon] of commandList)'),
  block('let editing=null,original=null;','let makeSeparate='),
  block('function snapshot(){',"document.addEventListener('keydown'"),
  block('function applyBodies(','const moveWarning='),
  block('const joinSources=new WeakMap();','function carveShell('),
  block('function sectionBody(',"$('sectionCut').onclick="),
  block('function endBodyChoice(','function bodyShortcut('),
  block('function selectBodies(','c.ondblclick='),
  block('function pickSurface(','let drafts=new Map();'),
  'this.bundles=()=>bodyBundles;this.undoCount=()=>undoList.length;'
 ].join('\n'),cad,{filename:file});
 const click=(id,detail=1)=>{assert(!$(id).disabled,'使用できないボタン '+id);$(id).onclick({detail})};
 const choose=(id,value)=>{$(id).value=String(value);$(id).onchange()};
 const apply=()=>{
  assert.equal($('choiceApply').textContent,'くり抜きを確定','くり抜きはプレビューを挟まずに確定します。');
  click('choiceApply')
 };
 click('carve');assert($('choiceApply').disabled);
 cad.pickSurface(7,0);assert($('choiceApply').disabled);
 cad.pickSurface(3,0);
 assert.deepEqual([...cad.picked],[7,3]);
 click('carveSwap');assert.deepEqual([...cad.picked],[3,7]);
 click('choiceCancel');assert.equal(cad.mesh.parts,original);assert.equal(cad.undoCount(),0);
 assert.equal(cad.pickKind,'face');assert.equal(cad.picked.size,0);
 // Tangency must leave the target, the die and history intact for either keep setting.
 const rim=Array.from({length:96},(_,i)=>[5+5*Math.cos(i*Math.PI/48),5*Math.sin(i*Math.PI/48)]);
 const die=cad.prism(cad.plane,rim,0,20,true);
 for(const p of die)p.face.owner=3;
 const tangent=plate.concat(die);
 cad.stock=cad.mesh.parts=tangent;
 for(const keep of [false,true]){
  click('carve');cad.pickSurface(7,0);cad.pickSurface(3,0);
  $('carveKeep').checked=keep;$('carveKeep').onchange?.();apply();
  assert.match($('choiceHint').textContent,/肉厚が0/);
  assert.equal(cad.stock,tangent);assert.equal(cad.mesh.parts,tangent);
  assert.equal(cad.history.length,0);assert.equal(cad.undoCount(),0);assert.deepEqual(uploads,[]);
  assert.equal($('carveKeep').checked,keep);assert.deepEqual([...cad.picked],[7,3]);
  click('choiceCancel')
 }
 cad.stock=cad.mesh.parts=original;
 // A failed operation leaves the original mesh intact and allows reselection.
 click('carve');cad.pickSurface(21,0);cad.pickSurface(3,0);apply();
 assert.match($('choiceHint').textContent,/重な/);assert.equal(cad.stock,original);
 assert.equal(cad.undoCount(),0);assert.deepEqual(uploads,[]);
 choose('carveTarget',7);click('carveSwap');apply();
 assert.deepEqual(uploads,[[3,21]]);assert.equal(cad.undoCount(),1);
 assert($('bodyChoice').hidden);assert.equal(cad.stock,cad.mesh.parts);
 checkShell(cad.stock.filter(p=>p.face.owner===3),3,8*6*6-4*6*4);
 click('undo');assert.equal(cad.stock,original);
 // Bring a selection in, retain the die and verify both undo and redo.
 uploads.length=0;
 cad.pickKind='body';cad.picked.add(7);cad.picked.add(3);click('carve');
 assert.equal($('carveKeep').checked,false);
 $('carveKeep').checked=true;$('carveKeep').onchange?.();
 assert.equal(cad.stock,original);assert.equal(cad.undoCount(),0);assert.deepEqual(uploads,[]);
 apply();
 assert.deepEqual(uploads,[[3,7,21]],'確定の途中で型が非表示になりました。');
 assert($('bodyChoice').hidden);assert.equal(cad.stock,cad.mesh.parts);assert.equal(cad.undoCount(),1);
 checkShell(cad.stock.filter(p=>p.face.owner===7),7,4000-4*6*4);
 assert.match(cad.hint,/型.*元の位置/);
 assert(tool.every(p=>cad.stock.includes(p))&&other.every(p=>cad.stock.includes(p)));
 const kept=cad.stock;
 click('undo');assert.equal(cad.stock,original);
 click('redo');assert.equal(cad.stock,kept);click('undo');
 // A grouped die is removable without deleting its other group members.
 const bundle={};cad.bundles().set(3,bundle).set(21,bundle);
 click('carve');choose('carveTarget',7);choose('carveTool',7);assert($('choiceApply').disabled);
 choose('carveTool',3);apply();
 assert.deepEqual(owners(),[7,21]);assert(!cad.bodyPoses.has(3));assert.equal(cad.bundles().size,0);
 assert.equal(cad.bodyColors.get(7),'#008888');
 assert(other.every(p=>cad.stock.includes(p)));
 click('undo');assert.equal(cad.stock,original);assert(cad.bodyPoses.has(3));assert.equal(cad.bundles().size,2);
 click('redo');assert.deepEqual(owners(),[7,21]);
 // Undo restores the original bodies. Machining no longer prompts about separation.
 click('undo');cad.bundles().clear();
 cad.selectBodies([7,21],false,1);click('combine');assert.deepEqual(owners(),[3,22]);
 assert.equal($('separate').onclick,undefined);click('undo');assert.deepEqual(owners(),[3,7,21]);
 click('redo');assert.deepEqual(owners(),[3,22]);
 const joined=cad.stock;
 uploads.length=0;
 click('carve');cad.selectBodies([22,3],false,1);apply();
 assert(!warning.open);
 assert.deepEqual(owners(),[22]);click('undo');assert.equal(cad.stock,joined);
 if(typeof cad.carveDifference==='function'){
  // Two plates, two crossing dies and one unused die. Each plate becomes three pieces.
  const batch=plate.concat(box(8,-10,10,-10,10,12,22),box(9,-6,-4,-12,12,-1,24),
   box(10,4,6,-12,12,-1,24),box(11,25,30,0,1,0,1));
  cad.drafts=new Map();const before=cad.undoCount(),first=cad.nextPart;
  cad.stock=cad.mesh.parts=batch;cad.picked.clear();
  click('carve');click('targetMode');cad.selectBodies([7,8],false,1);
  click('toolMode');cad.pickSurface(9,0);choose('carveTool',10);choose('carveTool',11);
  assert.deepEqual([...cad.picked],[7,8,9,10,11]);
  click('carveSwap');assert.deepEqual([...cad.picked],[9,10,11,7,8]);click('carveSwap');
  $('carveSplit').checked=true;apply();
  assert($('bodyChoice').hidden,$('choiceHint').textContent);
  assert.equal(cad.undoCount(),before+1);
  assert.deepEqual(owners(),[7,8,11,first,first+1,first+2,first+3]);
  for(const id of owners())if(id!==11)checkShell(cad.stock.filter(p=>p.face.owner===id),id,id<first?1600:800);
  const cut=cad.stock;click('undo');assert.equal(cad.stock,batch);click('redo');assert.equal(cad.stock,cut);
  click('undo');cad.picked.clear();
  // The second target is swallowed. Do not commit the first cut or discard any tool.
  const fail=plate.concat(box(8,0,1,0,1,12,13),box(9,-2,2,-2,2,5,15));
  cad.stock=cad.mesh.parts=fail;click('carve');click('targetMode');
  cad.selectBodies([7,8],false,1);choose('carveTool',9);apply();
  assert.match($('choiceHint').textContent,/ボディ 8.*すべて/);
  assert.equal(cad.stock,fail);assert.equal(cad.undoCount(),before);click('choiceCancel');
  cad.stock=cad.mesh.parts=joined;cad.picked.clear()
 }
 // Cancelling before asynchronous processing runs must not replace the mesh.
 let pending;
 cad.processing=(label,work)=>{pending=work};
 click('carve');cad.selectBodies([22,3],false,1);apply();
 click('choiceCancel');pending();assert.equal(cad.mesh.parts,joined);
}
module.exports={'ボディのくり抜き':testCarve};
if(require.main===module)require('./regression.cjs').run(module.exports);
