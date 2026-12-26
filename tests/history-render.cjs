// node tests/history-render.cjs [JK_CAD_...html]
// Each VM starts with an empty viewport and no WebGL renderer.
const assert=require('node:assert/strict'),vm=require('node:vm');

function testHistoryRender({file,block}){
 const code=[
  block('const add=(a,b)=>','// Partition convex'),
  block('function cross([x,y]', '\n'),
  block('let mesh=null,renderer;', '\n'),
  block('const modeNames=', '\n'),
  block('const importPink=', '\n'),
  block('const paintRGB=', '\n'),
  block('const finishes=', '\n'),
  block('const transparentFinish=', 'const grainAxes='),
  block('let references=[],sceneCache=null;', 'function referenceBounds('),
  block('function sceneMesh(', 'function sceneEdges('),
  block('function surfaceData(', "let stage='ground'"),
  block('const sketch=()=>stage','function tell('),
  block('let editing=null,original=null;', 'let makeSeparate='),
  block('function viewSnapshot(){','\n'),
  block('function snapshot(){',"document.addEventListener('keydown'"),
  block('let projectExtras={};','const projectTitle='),
  block("$('menuDelete').onclick=", "$('menuDrop').onclick="),
  block('function refreshMesh(){','function beginFaceSketch('),
  // Run the actual single-view and four-view render calls, without the DOM overlays.
  `function draw(){
    if(four){for(const pane of [0,1,2,3]){${block('drawGround();if(mesh||references.length)renderer(pane);','g.save();g.beginPath();g.rect(pane.x,')}}}
    else{${block('drawGround();if(mesh||references.length)renderer();','drawSection();drawDraft();')}}
  }`,
  `const spinSources=new WeakMap(),joinSources=new WeakMap(),extensions=new WeakMap(),
   openingCaps=new WeakSet(),terminalCaps=new WeakSet(),identityPose=[1,0,0,0];
   let bodyInfo=new Map(),bodyColors=new Map(),bodyFinishes=new Map(),finishOptions=new Map(),bodyBundles=new Map(),
    bodyPoses=new Map(),drafts=new Map(),sectionFrame={},fitCenter=zero,offset=zero;
   function seed(){
    const box=prism(plane,[[-20,-10],[20,-10],[20,10],[-20,10]],0,5);
    const disk=prism(plane,Array.from({length:96},(_,i)=>[30+3*Math.cos(i*Math.PI/48),3*Math.sin(i*Math.PI/48)]),0,8,true);
    for(const p of box)p.face.owner=1;
    for(const p of disk)p.face.owner=2;
    stage='body';stock=box.concat(disk);bodyColors.set(2,'#2288AA');nextPart=3
   }
   function addReference(){
    references=[{low:[0,0,0],high:[1,1,0],vertices:packedBytes(new Float32Array([0,0,0,1,0,0,0,1,0]))}]
   }
   function save(){const data=projectState();validateProject(data);return encodeProject(data)}
   function open(text){installProject(decodeProject(text))}
   function counts(){return [undoList.length,redoList.length]}`
 ].join('\n');
 function tab(){
  const noop=()=>{},controls={},$=id=>controls[id]??={querySelectorAll:()=>[],setAttribute:noop};
  const s={$,atob,btoa,picked:new Set(),rulerButton:$('ruler'),stage:'ground',mode:'rect',
   stock:[],preview:[],p:[],others:[],history:[],regularSides:6,nextPart:1,groundSideMM:200,diameter:200,
   zoom:1,base:1,fourRef:1,yaw:0,pitch:0,roll:0,panX:0,panY:0,viewDrop:0,splitX:.5,splitY:.5,
   four:false,displayMode:3,groundOn:true,infiniteGround:false,collisionOn:true,showDrafts:true,rulersOn:true,
   sectionOn:false,sectionRotating:false,sectionValues:[0,0,0,0,0,0],liftAngles:[0,0],solid:true,
   closeBodyMenu:noop,hideShapes:noop,setSection:noop,syncDraftButton:noop,syncCollisionIcon:noop,
   setLiftAngles:noop,resetPullCheck:noop,scheduleRecovery:noop,viewFit:noop,drawGround:noop,
   tell:message=>{s.message=message},inits:0,draws:0,
   initGL(){
    if(s.unavailable)throw Error('WebGL 2 unavailable');
    s.inits++;
    return ()=>{s.draws++;s.rendered=s.sceneMesh()}
   }};
  for(const key of ('makeSeparate roundMethod sectionSketch preparedProfiles sketchAngle chainStart liveBundle '+
   'faceOperation letters selectingRegion regionSelected revolution face pose returnView sketchView h depth '+
   'limitDepth manualDepth sectionPlacement bodyChoice anim drag movePanel sketchGauge loft measuring').split(' '))s[key]=null;
  vm.runInNewContext(code,s,{filename:file});
  s.undo=$('undo').onclick;s.redo=$('redo').onclick;
  s.erase=()=>{s.pickKind='body';for(const p of s.stock)s.picked.add(p.face.owner);$('menuDelete').onclick()};
  return s
 }
 const source=tab();source.seed();
 const full=source.save();
 source.open(full);assert.equal(source.inits,1);
 const positions=source.rendered.v,colors=source.rendered.colors;
 source.erase();
 assert.equal(source.stage,'ground');assert.equal(source.stock.length,0);
 const empty=source.save();
 for(const four of [false,true]){
  const s=tab();s.open(empty);s.four=four;
  assert.equal(s.inits,0,'空の状態で描画処理を先に初期化しています。');
  for(let i=1;i<=2;i++){
   s.undo();
   assert.equal(s.stage,'body');assert.equal(s.stock.length,292);
   assert.equal(s.rendered.parts,s.stock);
   assert.deepEqual([...s.rendered.v],[...positions],'復元した立体の頂点座標');
   assert.deepEqual([...s.rendered.colors],[...colors],'復元した立体の色');
   assert.deepEqual([...new Set(s.rendered.parts.map(p=>p.face.owner))],[1,2]);
   assert.equal(s.inits,1);assert.equal(s.draws,i*(four?4:1));
   s.redo();assert.equal(s.stage,'ground');assert.equal(s.sceneMesh(),null);
   assert.equal(s.draws,i*(four?4:1))
  }
 }
 {
  const first=tab();first.checkpoint();first.seed();first.open(first.save());first.undo();
  const s=tab();s.open(first.save());assert.equal(s.inits,0);
  s.redo();assert.equal(s.rendered.parts.length,292);assert.equal(s.inits,1)
 }
 {
  // A first extrusion preview can have geometry while stock is still empty.
  const first=tab();first.seed();first.preview=first.stock;first.stock=[];
  first.stage='pull';first.h=5;first.checkpoint();
  first.stage='ground';first.preview=[];
  const s=tab();s.open(first.save());s.undo();
  assert.equal(s.stage,'pull');assert.equal(s.stock.length,0);
  assert.equal(s.rendered.parts.length,292);assert.equal(s.inits,1)
 }
 {
  const first=tab();first.addReference();first.checkpoint();vm.runInContext('references=[]',first);
  const s=tab();s.open(first.save());s.undo();
  assert.equal(s.rendered.v.length,9);assert.equal(s.inits,1)
 }
 {
  const s=tab();s.open(empty);s.unavailable=true;s.undo();
  assert.match(s.message,/WebGL/);assert.equal(s.stage,'ground');assert.deepEqual(Array.from(s.counts()),[1,0]);
  s.unavailable=false;s.undo();assert.equal(s.rendered.parts.length,292)
 }
 return '全削除後の保存・再読み込み、初回の復元とやり直し、1画面・4画面、参照、初期化失敗後の再試行'
}
module.exports={'保存した履歴からの立体の初回描画':testHistoryRender};
if(require.main===module)require('./regression.cjs').run(module.exports);
