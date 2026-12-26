// node tests/section-start.cjs [JK_CAD_...html]
const assert=require('node:assert/strict'),vm=require('node:vm');

function testSectionStart({file,block}){
 const code=[
  block('const add=(a,b)=>','function cap(q)'),'const plane=frame(Z);this.plane=plane;',
  block('const sketch=()=>stage','function tell('),'this.current=current;',
  block('function rotation(','function interpolateRotation('),
  block('function composePose(','function recordTurn('),
  block('function setSection(values,','for(const [i,key]'),
  block('function sectionVisible()', 'function sectionParts('),
  block('function sketchPlaneKind()', 'const paintRGB='),
  block('function selectedPlane()', '// Trace the half-coverage'),
  block('function chooseTool(', 'function flatProfiles('),
  block('sketchButton.onclick=', '// Reuse the boundary'),
  block('function waiting()','// Filters may coexist.'),
  block('function sketchCamera(', 'let editing=null,original=null;'),
  block('function beginFaceSketch(', '// Match a full face'),
  block('function groundClickAllowed(', 'function leaveSketch('),
  block("$('sectionSketch').onclick=",'\n'),
  'function save(f,item){drafts.set(draftKey(f),{items:[item]})}'
 ].join('\n');
 const noop=()=>{};
 function fixture(stage='ground'){
  const controls={},$=id=>controls[id]??={dataset:{},classList:{toggle:noop},setAttribute:noop,blur:noop};
  const s={$,stage,sketchButton:$('sketch'),boxTool:$('box'),sketchLabel:{},shapeMenu:{hidden:true},
   regularBox:{},sketchGauge:false,angleEdit:null,selectingRegion:false,loft:null,sweepSession:null,
   commandList:[['rect','長方形']],tools:['rect'],bodyTools:[],shapeFamilies:{},complete:()=>false,
   face:null,faceOperation:null,sectionOn:true,sectionSketch:null,sectionHint:{classList:{remove:noop}},
   faceTilt:null,edgePreview:null,anim:false,bodyChoice:null,measuring:false,rotationOpen:()=>false,
   picked:new Set(),pickKind:'face',stock:[],others:[],p:[],panes:[],yaw:0,pitch:0,roll:0,
   groundSpec:{center:[0,0,0]},groundOn:true,four:false,infiniteGround:true,sectionScreens:[],
   sketchMap:()=>({usable:true}),paneAt:noop,faceAt:noop,choosingSpinAxis:()=>false,
   checkpoint:noop,tell:noop,moveView:(v,c,e,done)=>done(),captureView:()=>({}),
   editLetters:()=>{s.textPlane=s.current()},showDrafts:true,wireItem:()=>false,
   g:{save:noop,restore:noop,setLineDash:noop},project:v=>v,path:q=>{s.trace=q}};
  vm.runInNewContext(code,s,{filename:file});
  s.setSection([0,0,12,0,0,0],true,[1,0,0,0]);
  s.top=s.frame([0,1,0],[0,5,0]);
  if(stage==='body')s.stock=[{face:s.top,v:[[0,5,0],[4,5,0],[0,5,2]]}];
  return s
 }
 for(const stage of ['ground','body']){
  for(const action of ['この面にスケッチ','スケッチ開始','rect','circle','text']){
   const s=fixture(stage);
   if(action==='この面にスケッチ')s.$('sectionSketch').onclick();
   else if(action==='スケッチ開始')s.sketchButton.onclick();
   else s.chooseTool(action);
   assert.equal(s.stage,'sketch');
   assert.equal(s.current().o[1],12,stage+' の '+action+' で作図面の高さが変わりました。');
   assert.equal(s.current().sketchKey,s.sectionFrame.sketchKey);
   assert.equal(s.mode,['circle','text'].includes(action)?action:'rect');
   if(action==='text')assert.equal(s.textPlane,s.current())
  }
 }
 // Preserve rotation, local origin and the machining target when selection clears.
 const tilted=fixture('body');
 tilted.pickKind='body';tilted.picked.add(7);
 tilted.setSection([3,4,12,90,0,0],true,[Math.SQRT1_2,Math.SQRT1_2,0,0]);
 tilted.chooseTool('rect');
 assert.deepEqual(tilted.at(tilted.current(),[2,3]),tilted.at(tilted.sectionFrame,[2,3]));
 assert.deepEqual([...tilted.current().targetIds],[7]);
 assert.equal(tilted.picked.size,0);
 // A picked flat face still takes precedence. An explicit ground click stays at Z=0.
 for(const tool of [false,true]){
  const s=fixture('body');s.picked.add(s.top);
  if(tool)s.chooseTool('circle');else s.sketchButton.onclick();
  assert.equal(s.current(),s.top);
  const g=fixture();g.sectionOn=false;
  if(tool)g.chooseTool('rect');else g.sketchButton.onclick();
  assert.equal(g.current(),g.plane)
 }
 const ground=fixture();ground.pickSurface(10,10);assert.equal(ground.current(),ground.plane);
 const s=fixture(),item={mode:'rect',q:[[1,2],[4,2],[4,5],[1,5]]};
 s.save(s.plane,{mode:'circle'});s.syncCommands(false);s.syncPlaneStatus();
 assert.match(s.sketchButton.dataset.hint,/開始.*追加平面/);
 assert.equal(s.$('planeStatus').dataset.plane,'section');
 assert.match(s.$('planeOrigin').textContent,/Z 12 mm/);
 s.save(s.sectionFrame,item);s.syncCommands(false);s.drawDraft();
 assert.match(s.sketchButton.dataset.hint,/再開.*追加平面/);
 assert.equal(s.trace[0][1],12);
 s.sketchButton.onclick();assert.equal(s.others[0],item);
 const bad=fixture();bad.$('sectionSketch').disabled=true;bad.syncCommands(false);
 assert.ok(bad.sketchButton.disabled&&bad.$('rect').disabled);
 bad.sketchButton.onclick();bad.chooseTool('rect');assert.equal(bad.stage,'ground');
 return '追加平面の高さ・傾き、上部ボタンと作図ツール、加工対象・選択面・グランド、下書きと入力エラー'
}

module.exports={'追加平面を表示中の作図開始':testSectionStart};
if(require.main===module)require('./regression.cjs').run(module.exports);
