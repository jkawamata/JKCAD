// node tests/sketch-plane.cjs [JK_CAD_...html]
const assert=require('node:assert/strict'),vm=require('node:vm');

function testPlane({file,block}){
 const label={dataset:{}},origin={},noop=()=>{};
 const trace=[],ctx={
  save:noop,restore:noop,beginPath:noop,moveTo:noop,lineTo:noop,closePath:noop,rect:noop,clip:noop,
  fill(){trace.push(this.fillStyle)},fillRect(){this.fill()},stroke(){trace.push(this.strokeStyle)}
 };
 const cad={
  $:id=>{if(id==='planeOrigin')return origin;assert.equal(id,'planeStatus');return label},
  floorCtx:ctx,floorCanvas:{hidden:false},groundSpec:null,groundOn:true,infiniteGround:false,
  groundHalfMM:100,groundSideMM:200,w:600,t:500,s:2,grid:10,turn:null,viewDrop:0,offset:[0,0,0],
  panX:0,panY:0,yaw:0,pitch:Math.PI/2,roll:0,four:false,panes:[],activePane:null,
  stock:[],stage:'ground',face:null,sectionSketch:null,loft:null,anim:false,fadeGrid:0,
  bodyChoice:null,measuring:false,sketchGauge:false,picked:new Set(),pickKind:'face',others:[],
  paneAt:noop,sectionVisible:()=>false,sectionTarget:()=>null,checkpoint:noop,tell:noop,draw:noop,
  captureView:()=>({}),moveView:(target,center,enter,done)=>done(),complete:()=>false
 };
 vm.runInNewContext([
  block('const add=(a,b)=>','function cap(q)'),'const plane=frame(Z);',
  block('const sketch=()=>stage','function tell('),
  block('function choosingSpinAxis()', '\n'),block('function selectedPlane()', '// Trace the half-coverage'),
  block('function faceGridActive()', 'const infinityButton='),
  block('function screenPanY()', "$('normal').onclick"),block('function camera(v,center)', 'function inside('),
  block('function project(v)', 'function hit('),block('function sketchMap(f=', 'function drawGrid('),
  block('function sketchPlaneKind()', '// Split collinear edges'),
  block('function rotation(','function interpolateRotation('),
  block('function composePose(','function recordTurn('),
  block('function sketchCamera(', 'let editing=null,original=null;'),
  block('function waiting()', '// Filters may coexist.'),
  block('function pickSurface(', 'function drawDraft('),
  block('function leaveSketch(', '// Ground sketches form'),
  block('function beginFaceSketch(', '// Match a full face')
 ].join('\n'),cad,{filename:file});
 function render(expected){
  trace.length=0;cad.syncPlaneStatus();cad.drawGround();
  assert.equal(label.dataset.plane,expected);
  assert.equal(!!label.textContent,!!expected);
  return trace.slice()
 }
 const idle=render('none');
 assert.match(label.textContent,/未選択/);
 cad.pickSurface(300,250);
 const active=render('ground');
 assert.match(label.textContent,/グランド/);
 assert(active.length>2&&idle.length===active.length);
 assert.notEqual(active[0],idle[0],'作図を始めてもグランドの色が変わりません。');
 assert.notEqual(active[1],idle[1],'グランドの輪郭が切り替わりません。');
 cad.four=true;cad.activePane={i:0,x:0,y:0,w:300,h:250};
 assert.equal(render('ground')[0],active[0]);
 cad.infiniteGround=true;
 assert.equal(render('ground')[0],active[0]);
 cad.pitch=0;
 assert.deepEqual(render('ground'),[active[1]]);
 cad.pitch=Math.PI/2;cad.floorCanvas.hidden=true;
 assert.deepEqual(render('ground'),[]);
 cad.floorCanvas.hidden=false;cad.infiniteGround=false;cad.four=false;cad.activePane=null;
 cad.leaveSketch();
 assert.deepEqual(render('none'),idle);
 // A separate plane at exactly Z=0 must not look like a ground sketch.
 const f=cad.frame([0,1,0]);
 cad.beginGround(null,false,null,null,f);
 assert.deepEqual(render('section'),[]);
 assert.match(label.textContent,/追加平面/);
 cad.loft={};assert.deepEqual(render('loft'),idle);cad.loft=null;
 cad.leaveSketch();
 cad.stage='body';cad.stock=[{face:f,v:[[0,0,0],[1,0,0],[0,0,1]]}];
 cad.picked.add({round:true});assert.deepEqual(render('none'),idle);
 cad.picked.clear();cad.picked.add(f);assert.deepEqual(render('picked'),idle);
 cad.beginFaceSketch(f);
 assert.deepEqual(render('face'),[]);
 assert.match(label.textContent,/ボディの面/);
 cad.four=true;cad.activePane={i:0,x:0,y:0,w:300,h:250};
 assert.equal(render('face')[0],idle[0]);
 cad.face=null;cad.stage='pull';assert.equal(render('')[0],idle[0]);
 cad.stage='spin';cad.revolution={picking:{}};
 assert.equal(render('ground')[0],active[0]);
 return '未選択、グランドの開始・終了、∞グランド、非表示、4画面、ボディの面、追加平面、ロフト、回転軸'
}
module.exports={'作図面とグランドの表示':testPlane};
if(require.main===module)require('./regression.cjs').run(module.exports);
