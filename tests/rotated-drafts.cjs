// node tests/rotated-drafts.cjs [JK_CAD_...html]
const assert=require('node:assert/strict'),vm=require('node:vm');
const profileFixture=require('./profile-fixture.cjs');

function testRotatedDrafts(source){
 const create=profileFixture(source),{file,block}=source;
 const code=[
  block('function rotation(','function restoreView('),
  block('function viewSnapshot(){','\n'),
  block('function sketchCamera(','function copyPoint('),
  block('function snapshot(){',"document.addEventListener('keydown'"),
  block('function beginFaceSketch(','// Match a full face'),
  block('function leaveSketch(','// Ground sketches form'),
  block('sketchButton.onclick=','function syncCommands('),
  block('function crossesGround(','let rotationNoticeTimer;'),
  block('function resetBodyRotation(','function showBodyPoses('),
  block('function applyBodies(','moveWarning.addEventListener('),
  block('function moveBodies(','function dropBodies('),
  block('function rotatedParts(','// Tilt a planar'),
  block('const canRotate=','\n'),
  block('function beginRotationDrag(','function quarterTurnButton('),
  block('let projectExtras={};','const projectTitle='),
  // Construct maps and objects in the CAD context, as required by the project encoder.
  'bodyInfo=new Map();bodyBundles=new Map();bodyColors=new Map();bodyFinishes=new Map();finishOptions=new Map();',
  'Object.assign(this,{X,Y,Z});',
  'function draftCount(){return drafts.size}'
 ].join('\n');

 function fixture(bottom=0){
  const s=create({onGround:true,centers:[]}),noop=()=>{};
  Object.assign(s,{stage:'body',solid:true,picked:new Set(),pickKind:'face',nextPart:2,
   spinSources:new WeakMap(),joinSources:new WeakMap(),terminalCaps:new WeakSet(),openingCaps:new WeakSet(),
   sketchButton:{blur:noop},choosingSpinAxis:()=>false,moveView:(to,center,into,done)=>done?.(),
   hideRotationNotice:noop,showOffsets:noop,hideOffsets:noop,rotationOpen:()=>false,c:{style:{}},
   notifyGroundStop:()=>{s.blocked=true},scheduleRecovery:noop,closeBodyMenu:noop,hideShapes:noop,
   rulerButton:{setAttribute:noop},syncDraftButton:noop,syncCollisionIcon:noop,setSection:noop,
   references:[],preview:[],liftAngles:[0,0],s:1,zoom:1,base:1,fourRef:1,diameter:50,fitCenter:[0,0,0],groundHalfMM:500,
   yaw:0,pitch:0,roll:0,panX:0,panY:0,viewDrop:0,offset:[0,0,0],splitX:.5,splitY:.5,
   regularSides:6,displayMode:0,modeNames:['solid'],showDrafts:true,groundOn:true,infiniteGround:false,rulersOn:true,
   sectionOn:false,sectionRotating:false,sectionPlacement:null,sectionFrame:{},sectionValues:[0,0,0,0,0,0]});
  for(const k of ('loft sketchGauge movePanel measuring makeSeparate roundMethod letters '+
   'revolution sketchView returnView h depth limitDepth manualDepth').split(' '))s[k]=null;
  s.$('modes').querySelectorAll=()=>[];
  vm.runInContext(code,s,{filename:file});
  s.stock=s.prism(s.ground,[[-20,-10],[20,-10],[20,10],[-20,10]],bottom,bottom+5);
  for(const p of s.stock)p.face.owner=1;
  s.body=()=>{s.pickKind='body';s.picked.clear();s.picked.add(1)};
  s.open=f=>{s.pickKind='face';s.picked.clear();s.picked.add(f);s.sketchButton.onclick();assert.equal(s.stage,'hole')};
  s.saveDraft=(f,mode,p)=>{
   s.beginFaceSketch(f,mode);s.p=p;s.sketchButton.onclick();
   assert.equal(s.stage,'body');assert(s.saved(f));s.body()
  };
  s.top=()=>s.stock[0].face;
  s.saveDraft(s.top(),'circle',[[6,2],[9,2]]);
  return s
 }
 // JKCAD stores a world point as [X,Z,-Y]. Check physical coordinates, not just the local draft.
 function checkPoint(v,expected,label){
  const actual=[v[0],-v[2],v[1]];
  assert(actual.every((n,i)=>Math.abs(n-expected[i])<1e-7),
   label+'　期待値 ['+expected+']、実測値 ['+actual+'] mm')
 }
 function checkCircle(s,center,rim,remaining=0){
  const f=s.top();
  assert(s.saved(f),'回転後の面から下書きを参照できません。');
  s.open(f);assert.equal(s.mode,'circle');assert.equal(s.p.length,2);
  checkPoint(s.at(f,s.p[0]),center,'円の中心');
  checkPoint(s.at(f,s.p[1]),rim,'円周の指定点');
  assert.equal(s.draftCount(),remaining,'再開後に残っている下書きの数が違います。')
 }
 for(const turns of [[],[90],[90,-90],[90,90,90,90],[-37.5]]){
  const s=fixture();
  for(const angle of turns)assert(s.turnBodies(s.Z,angle));
  const a=turns.reduce((x,y)=>x+y,0)*Math.PI/180;
  const point=x=>[x*Math.cos(a)-2*Math.sin(a),x*Math.sin(a)+2*Math.cos(a),5];
  checkCircle(s,point(6),point(9))
 }
 {
  const s=fixture();
  assert.equal(s.moveBodies(s.X,5),5);assert(s.turnBodies(s.Z,90));assert.equal(s.moveBodies(s.Y,3),3);
  checkCircle(s,[3,9,5],[3,12,5])
 }
 {
  // Editing a reopened draft must replace the saved geometry before the next turn.
  const s=fixture();assert(s.turnBodies(s.Z,90));
  checkCircle(s,[-2,6,5],[-2,9,5]);
  s.p=[[7,3],[9,3]];s.sketchButton.onclick();s.body();
  assert(s.turnBodies(s.Z,90));checkCircle(s,[-7,-3,5],[-9,-3,5])
 }
 for(const command of ['raise','bore']){
  // Partial machining leaves the other rectangle parked on the original face.
  const s=fixture();s.open(s.top());
  s.activate({mode:'rect',p:[[-12,-4],[0,4]]});s.park();
  s.activate({mode:'rect',p:[[0,-4],[12,4]]});
  s.selectSketchWindow([0],false);s.command(command);s.go();
  assert.equal(s.stage,command==='raise'?'pull':'cut',s.message);
  s.$('through').checked=command==='bore';assert(s.build(3),s.message);
  s.commitPart(true);assert.equal(s.stage,'body',s.message);
  s.body();assert(s.turnBodies(s.Z,90));
  const top=s.stock.find(p=>p.face.n[1]===1&&Math.abs(p.face.o[1]-5)<1e-7).face;
  s.open(top);
  const items=s.sketchItems();assert.equal(items.length,1);assert.equal(items[0].mode,'rect');
  checkPoint(s.at(top,items[0].p[0]),[4,0,5],'未加工の長方形の始点');
  checkPoint(s.at(top,items[0].p[1]),[-4,12,5],'未加工の長方形の対角点');
  assert.equal(s.draftCount(),0)
 }
 {
  // Two different drafts on one solid, plus a stationary solid with a parallel top.
  const s=fixture(),side=s.stock.findIndex(p=>p.face.n[2]===1);
  s.saveDraft(s.stock[side].face,'rect',[[-8,-1],[-2,1]]);
  const fixed=s.prism(s.ground,[[60,-10],[100,-10],[100,10],[60,10]],0,5);
  for(const p of fixed)p.face.owner=2;
  s.stock=s.stock.concat(fixed);s.nextPart=3;
  s.saveDraft(fixed[0].face,'circle',[[4,1],[5,1]]);
  assert(s.turnBodies(s.Z,90));assert.equal(s.draftCount(),3);
  assert(s.stock.includes(fixed[0]));assert(s.saved(fixed[0].face));
  const wall=s.stock[side].face;
  s.open(wall);assert.equal(s.mode,'rect');
  checkPoint(s.at(wall,s.p[0]),[10,-8,1.5],'側面の長方形の始点');
  checkPoint(s.at(wall,s.p[1]),[10,-2,3.5],'側面の長方形の対角点');
  s.sketchButton.onclick();
  checkCircle(s,[-2,6,5],[-2,9,5],2)
 }
 {
  const s=fixture();
  assert.equal(s.turnBodies(s.X,90),false);assert(s.blocked);
  checkCircle(s,[6,2,5],[9,2,5])
 }
 for(const reset of [false,true]){
  const s=fixture(30);
  assert(s.turnBodies(s.X,90));assert(s.turnBodies(s.Y,90));
  if(reset)s.resetBodyRotation();
  checkCircle(s,reset?[6,2,35]:[2,-2.5,26.5],reset?[9,2,35]:[2,-2.5,23.5])
 }
 for(const cancel of [false,true]){
  const s=fixture();
  const d=s.beginRotationDrag({axis:s.Z,i:2,center:[0,0],sign:1},20,0);
  d.state=s.snapshot();s.spinMove(d,20,20,true);s.spinMove(d,0,20,true);s.endSpin(d,cancel);
  checkCircle(s,cancel?[6,2,5]:[-2,6,5],cancel?[9,2,5]:[-2,9,5])
 }
 {
  const s=fixture();assert(s.turnBodies(s.Z,90));
  const text=s.encodeProject(s.projectState());
  const reopened=fixture();reopened.installProject(reopened.decodeProject(text));
  assert(reopened.saved(reopened.top()));
  reopened.$('undo').onclick();assert(reopened.saved(reopened.top()));
  checkPoint(reopened.at(reopened.top(),[6,2]),[6,2,5],'元に戻した円');
  reopened.$('redo').onclick();checkCircle(reopened,[-2,6,5],[-2,9,5]);
  // Machine the restored draft and check the physical hole halfway through the plate.
  reopened.command('bore');assert.equal(reopened.stage,'cut',reopened.message);
  reopened.$('through').checked=true;assert(reopened.build(),reopened.message);
  reopened.commitPart(true);assert.equal(reopened.stage,'body');
  const loops=reopened.slice(reopened.stock,2.5);
  assert.equal(loops.length,2);
  const hole=loops.sort((a,b)=>a.size[0]-b.size[0])[0];
  for(const [x,y] of hole.q)assert(Math.abs(Math.hypot(x+2,y-6)-3)<.002,'回転後の穴の中心または半径が違います。')
 }
 return '上面と側面、複合回転、初期化、ドラッグ、再編集・部分加工後の回転、保存・再読込、元に戻す・やり直し、再開後の穴あけ位置'
}
module.exports={'ボディ回転後の下書きの再開':testRotatedDrafts};
if(require.main===module)require('./regression.cjs').run(module.exports);
