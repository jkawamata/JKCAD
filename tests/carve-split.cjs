// node tests/carve-split.cjs [JK_CAD_...html]
const assert=require('node:assert/strict'),vm=require('node:vm');

function testSplit({file,block}){
 const noop=()=>{},controls={},$=id=>controls[id]??={ownerDocument:{createElement:()=>({})},append:noop,replaceChildren:noop,add:noop,getAttribute:()=>id,
  setAttribute:noop,addEventListener:noop,classList:{toggle:noop}};
 const s={$,window:{addEventListener:noop},Option:class{},picked:new Set(),pickKind:'body',pickModes:new Set(['body']),
  stage:'body',renderer:noop,p:[],history:[],references:[],nextPart:3,groundHalfMM:500,collisionOn:true,
  bodyInfo:new Map(),bodyColors:new Map([[1,'#55B3E6']]),bodyFinishes:new Map([[1,10]]),finishOptions:new Map([[1,0]]),
  bodyPoses:new Map([[1,{translation:[1,0,0],angles:[0,0,0],orientation:[1,0,0,0]}]]),
  drafts:new Map(),spinSources:new WeakMap(),rotationOpen:()=>false,sketch:()=>false,
  draw:()=>s.syncBodyChoice(),tell:noop,syncPickModes:noop,closeBodyMenu:noop,showOffsets:noop,
  requestAnimationFrame:fn=>fn(),showDrawHint:m=>{s.hint=m},resetPopup:noop,modelFit:noop,
  viewSnapshot:()=>({}),scheduleRecovery:noop,setLiftAngles:noop,resetPullCheck:noop,
  processing:(_,run)=>run(),upload:noop,refreshMesh:noop};
 for(const k of `anim drag measuring faceTilt loft four movePanel sketchGauge sketchBoxPick faceOperation
  makeSeparate liftAngles roundMethod sectionSketch preparedProfiles sketchAngle chainStart letters
  selectingRegion regionSelected others revolution fourRef mode face pose returnView sketchView solid fitCenter
  diameter preview h depth limitDepth manualDepth zoom base`.split(/\s+/))s[k]=null;
 vm.runInNewContext([
  block('const add=(a,b)=>','// Per-owner overrides'),
  block('function cross([x,y]','\n'),
  block('function enters(p,node)','// The sketch stays fixed'),
  block('function partEdges(','function stlEdges('),
  block('function checkBevelBoundary(','// At a step,'),
  block('const bodyTools=[','for(const [id,name,icon] of commandList)'),
  block('let editing=null,original=null;','let makeSeparate='),
  block('function snapshot(){',"document.addEventListener('keydown'"),
  block('function bodyTravel(','let bodyPoses='),
  block('const identityPose=','function axisAngle('),
  block('function applyBodies(','function dropBodies('),
  block('const joinSources=new WeakMap();','function bodyShortcut('),
  block('function selectBodies(','c.ondblclick='),
  block('const draftKey=','\n'),
  block('function sectionBody(',"$('sectionCut').onclick="),
  'const plane=frame(Z);Object.assign(this,{plane,draftKey,joinSources,undoCount:()=>undoList.length,bundles:()=>bodyBundles})'
 ].join('\n'),s,{filename:file});
 const box=(id,x0,x1,y0=-10,y1=10,z0=0,z1=10)=>{
  const patches=s.prism(s.plane,[[x0,y0],[x1,y0],[x1,y1],[x0,y1]],z0,z1);
  for(const p of patches)p.face.owner=id;
  return patches
 };
 const plate=box(1,-10,10),die=box(2,-1,1),original=plate.concat(die);
 const top=plate.find(p=>p.face.n[1]===1).face;
 for(const p of plate)p.rgb=p.v.map(()=>[9,8,7]);
 s.drafts.set(top,{items:[]});
 const before=JSON.stringify(original);
 const click=id=>{$(id).onclick({detail:1})};
 function carve(parts,split,keep=false){
  s.stock=parts;
  click('carve');s.selectBodies([1,2],false,1);
  assert.equal($('carveSplit').checked,false,'くり抜きごとに分割設定をオフに戻します。');
  $('carveSplit').checked=split;$('carveKeep').checked=keep;
  $('carveSplit').onchange();assert(!$('choiceApply').disabled);click('choiceApply');
  assert($('bodyChoice').hidden,$('choiceHint').textContent)
 }
 const owners=()=>[...new Set(s.stock.map(p=>p.face.owner))].sort((a,b)=>a-b);
 const targetGroups=()=>Array.from(s.bodyGroups(s.stock.filter(p=>p.face.owner!==2))).sort((a,b)=>a.mid[0]-b.mid[0]);
 carve(original,false);assert.deepEqual(owners(),[1]);assert.equal(s.nextPart,3);
 click('undo');assert.equal(s.stock,original);
 const hole=box(2,-2,2,-2,2);
 for(const tool of [hole,box(2,-2,2,-2,2,2,8),box(2,-1,1,-11,11,1,12)]){
  carve(plate.concat(tool),true);
  assert.deepEqual(owners(),[1],'貫通穴・内部空洞・底が残る溝で分割してはいけません。');
  assert.equal(s.nextPart,3);click('undo')
 }
 // A hidden cavity must travel with the left piece, never become a third body.
 const hollow=s.carveShell(plate.concat(box(2,-8,-4,-3,3,2,8)),1,2);
 carve(hollow.concat(die),true);
 const cavities=targetGroups();
 assert.equal(cavities.length,2);
 assert.deepEqual(cavities.map(g=>s.surfaceGroups(g.parts,'open').length),[2,1]);
 assert.equal(cavities[1].parts[0].face.owner,1,'体積の大きな側が元の番号を維持します。');
 click('undo');
 for(const keep of [false,true]){
  const next=s.nextPart;
  carve(original,true,keep);
  assert.deepEqual(owners(),keep?[1,2,next]:[1,next]);
  assert.equal(s.nextPart,next+1);assert.equal(s.undoCount(),1);
  assert.equal(JSON.stringify(original),before,'履歴のボディが上書きされました。');
  if(keep)assert(die.every(p=>s.stock.includes(p)));
  const pieces=targetGroups(),ids=pieces.map(g=>g.parts[0].face.owner);
  assert.deepEqual(pieces.map(g=>g.mid[0]),[-5.5,5.5]);
  const seen=new Set(),keys=new Set();
  for(const {parts,size} of pieces){
   assert.deepEqual([...size],[9,10,20]);s.checkCutBoundary(parts);
   const id=parts[0].face.owner;
   assert.equal(s.bodyColors.get(id),'#55B3E6');assert.equal(s.bodyFinishes.get(id),10);
   assert.equal(s.finishOptions.get(id),0);assert.equal(s.bodyPoses.get(id).translation[0],1);
   assert(parts.some(p=>p.rgb?.[0][0]===9),'元の頂点色を保持します。');
   const key=s.draftKey(parts.find(p=>p.face.n[1]===1).face);
   assert(s.drafts.has(key));keys.add(key);
   assert(!parts.some(p=>seen.has(p.face)),'別々のボディが同じ面を共有しています。');
   for(const p of parts)seen.add(p.face)
  }
  assert.equal(keys.size,2,'分離した面の下書きは独立させます。');
  const cut=s.stock;
  click('undo');assert.equal(s.stock,original);assert(!s.bodyColors.has(next));assert.equal(s.drafts.size,1);
  click('redo');assert.equal(s.stock,cut);assert.equal(s.bodyColors.get(next),'#55B3E6');
  s.selectBodies([ids[0]],false,1);assert.equal(s.picked.size,1);
  assert.equal(s.moveBodies([-1,0,0],3),3);
  assert.deepEqual(targetGroups().map(g=>g.mid[0]),[-8.5,5.5],'左だけを動かしても右の位置は変わりません。');
  click('undo');click('undo');assert.equal(s.stock,original)
 }
 // An enclosed shell used as the die leaves a solid island inside an empty cavity.
 const shell=s.carveShell(box(2,-6,6,-6,6,2,8).concat(box(3,-3,3,-3,3,3,7)),2,3);
 carve(plate.concat(shell),true);
 const nested=targetGroups().sort((a,b)=>a.size[0]-b.size[0]);
 assert.deepEqual(nested.map(g=>g.size[0]),[6,20]);
 assert.deepEqual(nested.map(g=>s.surfaceGroups(g.parts,'open').length),[1,2]);
 click('undo');
 const first=s.nextPart;
 carve(plate.concat(box(2,-5,-3),box(2,3,5)),true);
 assert.deepEqual(owners(),[1,first,first+1]);assert.deepEqual(targetGroups().map(g=>g.size[0]),[5,6,5]);
 click('undo');
 const bundle={};s.bundles().set(1,bundle).set(2,bundle);
 carve(original,true,true);assert.equal(s.bundles().size,0,'分割後も型と対象がグループ化されています。');
 click('undo');assert.equal(s.bundles().size,2);
 s.bundles().clear();
 // Cancelling a carve on a joined body must not alter appearance, poses or drafts.
 const warning=$('joinWarning'),next=s.nextPart,colors=s.bodyColors,poses=s.bodyPoses,drafts=s.drafts;
 warning.showModal=()=>{warning.open=true};
 warning.addEventListener=(event,fn)=>{warning.cancel=()=>{warning.open=false;warning.returnValue='cancel';fn()}};
 const source={count:plate.length,poses:vm.runInContext('new Map([[8,null],[9,null]])',s)};
 for(const p of plate)s.joinSources.set(p,source);
 click('carve');s.selectBodies([1,2],false,1);
 $('carveSplit').checked=true;click('choiceCancel');
 assert(!warning.open);
 assert.equal(s.stock,original);assert.equal(s.nextPart,next);assert.equal(s.undoCount(),0);
 assert.equal(s.bodyColors,colors);assert.equal(s.bodyPoses,poses);assert.equal(s.drafts,drafts);
 return '中央を幅2 mmで切断、左右各9 mmの独立移動、型の保持、内部空洞・島、3分割、色・下書き、取消・元に戻す・やり直し'
}
module.exports={'くり抜きで離れた部分を別ボディにする':testSplit};
if(require.main===module)require('./regression.cjs').run(module.exports);
