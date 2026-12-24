// node tests/sketch-camera.cjs [JK_CAD_...html]
const assert=require('node:assert/strict'),vm=require('node:vm');

function testCamera({file,block}){
 const code=[
  block('const add=(a,b)=>','function cap(q)'),
  'const plane=frame(Z);Object.assign(this,{plane,unit,add,mul,vec});',
  block('const sketch=()=>stage','function tell('),
  block('function composePose(','function recordTurn('),
  block('function rotation(','let makeSeparate='),
  block('function viewSnapshot(){','\n'),
  block('function screenPanY()', "$('normal').onclick"),
  block('function camera(v,center)','function inside('),
  block('function project(v)','function hit('),
  block('function sketchMap(f=', 'function drawGrid('),
  block('function inPane(', 'function paneAt('),
  block('function activate(a)', '// Trace the half-coverage'),
  block('sketchButton.onclick=', 'function syncCommands('),
  block('function waiting()', '// Filters may coexist.'),
  block('function beginFaceSketch(', '// Match a full face'),
  block('let drafts=new Map();','function drawDraft('),
  block('function leaveSketch(', '// Ground sketches form'),
  block('function normalView()', '// Keep geometry in sketch coordinates.'),
  'function parkDraft(f,p){drafts.set(draftKey(f),{items:[{mode:"rect",p}],active:true})}'
 ].join('\n');
 const noop=()=>{},half=Math.PI/2,zero=[0,0,0];
 function fixture(yaw,pitch,roll=0,four=false){
  let now=0;
  const frames=[];
  const s={yaw,pitch,roll,four,fourRef:200,activePane:null,panes:[],offset:[2,4,-3],
   w:1200,t:800,zoom:1.5,s:6,base:4,panX:19,panY:-12,viewDrop:.12,turn:null,
   stage:'ground',face:null,sectionSketch:null,sectionFrame:null,groundSpec:null,groundSideMM:200,
   sketchButton:{blur:noop},faceOperation:null,stock:[],picked:new Set(),pickKind:'face',
   anim:false,loft:null,sketchGauge:false,others:[],p:[],panel:{},document:{querySelector:()=>({})},
   checkpoint:noop,tell:noop,complete:()=>false,choosingSpinAxis:()=>false,$:()=>({}),
   sectionVisible:()=>!!s.sectionFrame,sectionTarget:()=>null,performance:{now:()=>now},
   requestAnimationFrame:fn=>fn(now+=135),frames,draw:()=>frames.push(s.camera([1,0,0],zero))};
  vm.runInNewContext(code,s,{filename:file});
  return s
 }
 function near(a,b,label){
  assert(a.length===b.length&&a.every((n,i)=>Math.abs(n-b[i])<1e-8),label+'　'+a+' / '+b)
 }
 // Compare projected axes independently of camera angles and quaternion signs.
 function checkView(s,f,u,v){
  near(s.camera(f.n,zero),[0,0,1],'作図面に正対していません');
  const a=s.camera(f.u,zero),b=s.camera(f.v,zero);
  const scores=[u[0]+v[1],u[1]-v[0],-u[0]-v[1],v[0]-u[1]];
  const i=[[1,0],[0,1],[-1,0],[0,-1]].findIndex(([x,y])=>Math.hypot(a[0]-x,a[1]-y)<1e-8);
  assert(i>=0&&Math.max(...scores)-scores[i]<1e-8,'作図面の方眼に沿う最も近い向きではありません。');
  near(b,[-a[1],a[0],0],'作図面の上下左右が反転しています');
  const view=s.sketchMap(f),point=[-21,12];
  near(view.inverse(...view.map(point)),point,'ポインターと作図座標が一致しません')
 }
 {
  // Looking down from the opposite side used to produce a half turn.
  const s=fixture(Math.PI,half),before=s.captureView();
  s.sketchButton.onclick();assert.equal(s.stage,'sketch');
  assert(s.frames.length>1);
  for(const x of s.frames)near(x,[-1,0,0],'正対済みのグランドが回転しました');
  s.normalView();near(s.camera([1,0,0],zero),[1,0,0],'「作図面」で標準方向に戻れません');
  s.sketchButton.onclick();assert.deepEqual(s.captureView(),before)
 }
 {
  const s=fixture(-Math.PI/4,Math.atan(1/Math.sqrt(2)));
  s.startToolbarSketch('circle');assert.equal(s.mode,'circle');
  near(s.camera([1,0,0],zero),[1,0,0],'初期の等角図からの向きが変わりました')
 }
 for(const n of [[0,1,0],[0,-1,0],[1,0,0],[0,0,-1],[1,2,-3]]){
  for(const r of [0,.63,half,Math.PI,-1.07])for(const section of [false,true]){
   const s=fixture(2.73,.47,r),f=s.frame(s.unit(n),[4,7,-2]);
   const axes=[f.u,f.v],twist=section ? .61 : -.29;
   f.u=s.add(s.mul(axes[0],Math.cos(twist)),s.mul(axes[1],Math.sin(twist)));
   f.v=s.vec(f.n,f.u);
   const u=s.camera(f.u,zero),v=s.camera(f.v,zero),points=[[1,2],[9,7]];
   const world=points.map(p=>s.at(f,p));
   if(section)s.sectionFrame=f;
   else{
    s.stage='body';s.stock=[{face:f,v:world}];s.picked.add(f);s.parkDraft(f,points)
   }
   s.sketchButton.onclick();
   assert.equal(s.stage,section?'sketch':'hole');
   checkView(s,f,u,v);
   if(!section)for(let i=0;i<2;i++)near(s.at(f,s.p[i]),world[i],'下書きの位置が変わりました')
  }
 }
 {
  const s=fixture(2.3,.41,.7,true),before=s.captureView();
  s.beginGround();assert.deepEqual(s.captureView(),before);
  s.leaveSketch();
  const f=s.sectionFrame=s.frame(s.unit([3,2,1]));
  const u=s.camera(f.u,zero),v=s.camera(f.v,zero);
  s.sketchButton.onclick();checkView(s,f,u,v);
  for(const [i,a,b,right] of [[0,0,half,[1,0,0]],[2,0,0,[1,0,0]],[3,-half,0,[0,0,-1]]]){
   s.inPane({i,a,b,scale:3,shift:0},()=>near(s.camera(right,zero),[1,0,0],'三面図が回転しました'))
  }
  checkView(s,f,u,v);
  s.leaveSketch();assert.deepEqual(s.captureView(),before)
 }
 return '真上からの反転防止、初期等角図、回転した面の下書き、追加平面、座標の往復、4画面、作図面と終了時の視点'
}
module.exports={'スケッチ開始時のカメラの向き':testCamera};
if(require.main===module)require('./regression.cjs').run(module.exports);
