// Run with node tests/cut-selection.cjs [JK_CAD_...html]. No browser required.
// Use JKCAD's actual selection, preview, solid subtraction, commit and slice code.
const assert=require('node:assert/strict'),vm=require('node:vm');

function testCutSelection({file,block}){
 const code=[
  block('const add=(a,b)=>','// Per-owner overrides'),
  block('function inside(x,y,ps)','\n'),
  block('function turned(','function path(q,'),
  block('function partEdges(','function stlEdges('),
  block('function checkBevelBoundary(','// At a step,'),
  block('function copyPoint(','let makeSeparate='),
  block('const inkPath=','function curveOutline('),
  block('const sectorFamily=','const shapeName='),
  block('function lineTool(','function previewChain('),
  block('const sketch=()=>stage','function tell('),
  block('function clear(m=mode)','// Share the extrusion graph'),
  block('function canSelectRegion(','function drawRegions('),
  block('function profileSolid(','// Trace the half-coverage'),
  block('function processProfiles(','function featureSize('),
  block('function svgSlice(','function svgSection('),
  block('function finish(refit=true)','function sectionAt('),
  block('function enters(p,node)','function bodiesOverlap('),
  block('function throughLength(','function setLiftAngles('),
  block('function expandSketch(','function choiceMembers('),
  block('let sketchBoxPick=null','function windowPaneAt('),
  block('function selectSketchWindow(','function selectionWindow('),
  block('let drafts=new Map();','function drawDraft('),
  block('function commitPart(','function refreshMesh('),
  block('function cutFromSection(','function changeLift('),
  block('function sectionParts(','// Compose world-axis'),
  'const plane=frame(Z);this.current=current;',
  'function selection(){return regionSelected}',
  'function saved(f){return drafts.get(draftKey(f))}',
  'function parkGround(items){drafts.set("ground",{items})}'
 ].join('\n');
 function fixture({centers=[-15,15],parked=false,section=false,guide=false}={}){
  const controls={},noop=()=>{};
  const $=id=>controls[id]??={};
  const s={$,document:{},HTMLButtonElement:class{},processing:(name,work)=>work(),
   draw:noop,requestAnimationFrame:noop,hintForDrawing:noop,upload:noop,modelFit:noop,refreshMesh:noop,
   resetPullCheck:noop,setLiftAngles:noop,resetPopup:noop,sectionPanel:{},inclined:()=>false,
   movePlane:(x,y,visit)=>visit({inverse:(u,v)=>[u,v]},0),captureView:()=>({offset:[0,0,0]}),
   moveView:noop,returnView:{},snapshot:()=>({stage:s.stage}),tell:m=>{s.message=m},
   stage:section?'sketch':'hole',anim:false,solid:false,drag:null,bodyChoice:null,
   mode:'circle',p:[],sketchAngle:0,liveBundle:null,faceOperation:null,sectionSketch:null,face:null,
   stock:[],history:[],bodyBundles:new Map(),bodyPoses:new Map(),undoList:[],redoList:[],
   renderer:true,four:false,creationSpace:false,collisionOn:true,pullHits:()=>{throw Error('穴あけ中に引き上げの干渉判定が実行されました。')}};
  vm.runInNewContext(code,s,{filename:file});
  const ground=s.current();
  s.stock=s.prism(ground,[[-30,-15],[30,-15],[30,15],[-30,15]],0,10);
  for(const patch of s.stock)patch.face.owner=1;
  const top=s.stock.find(p=>p.face.n[1]===1).face;
  if(section){
   s.sectionSketch={...top,sketchKey:'section/test',targetIds:new Set([1])};
   s.parkGround(['unrelated']);
  }else s.face=top;
  const items=centers.map(x=>{
   const p=[[x,0],[x+3,0]];
   return {mode:'circle',p,q:s.outline(p,'circle',0)}
  });
  if(guide)items.unshift({mode:'line',p:[[-20,9],[20,9]],q:[[-20,9],[20,9]]});
  for(const a of items){s.activate(a);s.park()}
  if(!parked){
   const a=items.at(-1);
   vm.runInContext('activate(others.pop())',s);
   assert.equal(s.p[0][0],a.p[0][0]);
  }
  s.originalPlane=s.current();s.ground=ground;
  s.command=(name='bore',ctrlKey=false)=>$(name).onclick({ctrlKey,preventDefault:noop});
  s.chosen=()=>Array.from(s.selection().chosen,a=>a.sketchIndex);
  s.go=()=> $('regionGo').onclick({});
  s.slice=(parts,height)=>Array.from(s.svgSlice({...ground,o:[0,height,0]},emit=>{
   for(const patch of parts)emit(patch.v)
  }),q=>({q,...s.bounds(q)}));
  return s
 }
 function checkSlice(s,parts,height,xs){
  const where=(parts===s.stock?'確定後':'プレビュー')+'　底面から '+height+' mm';
  const loops=s.slice(parts,height);
  assert.equal(loops.length,xs.length+1,where+' の外周と穴の合計数');
  // Identify the plate, then check every remaining loop, including oversized holes.
  const [plate,...holes]=loops.sort((a,b)=>b.size[0]-a.size[0]);
  function near(actual,expected,label){
   assert(Math.abs(actual-expected)<1e-5,where+'　'+label+'　期待値 '+expected+' mm、実測値 '+actual+' mm')
  }
  near(plate.size[0],60,'板の幅');near(plate.size[1],30,'板の縦');
  holes.sort((a,b)=>a.mid[0]-b.mid[0]);
  holes.forEach(({q,mid,size},i)=>{
   near(mid[0],xs[i],'穴の中心 X');near(mid[1],0,'穴の中心 Y');
   near(size[0],6,'穴の横径');near(size[1],6,'穴の縦径');
   // A 96-sided circle of R3 can have chord points up to 0.00161 mm inside.
   for(const [x,y] of q)assert(Math.abs(Math.hypot(x-xs[i],y)-3)<.002,where+' の穴が円形ではありません。')
  })
 }
 function machine(s,through,xs,remaining){
  assert.equal(s.stage,'cut',s.message);
  s.$('through').checked=through;s.depth=4;
  assert(s.build(),s.message);
  function checkCut(parts){
   // The 4 mm blind hole ends at a height of 6 mm on the 10 mm plate.
   checkSlice(s,parts,8,xs);
   checkSlice(s,parts,6.01,xs);
   checkSlice(s,parts,5.99,through?xs:[]);
   checkSlice(s,parts,.01,through?xs:[]);
  }
  checkCut(s.preview);
  s.commitPart(true);
  assert.equal(s.stage,'body');
  checkCut(s.stock);
  if(remaining)assert.deepEqual(Array.from(s.saved(s.originalPlane).items,a=>a.p[0][0]),remaining,'未加工の図形が元の面に残っていません。');
 }
 for(const parked of [false,true])for(const through of [false,true])for(const index of [0,1]){
  const s=fixture({parked});
  s.selectSketchWindow([index],false);s.command();
  assert.equal(s.selection()?.cut,true,'穴あけ切断に選択した図形が引き継がれていません。');
  assert.deepEqual(s.chosen(),[index],'選択した円と加工対象が一致しません。');s.go();
  const x=index?15:-15;
  machine(s,through,[x],[-x]);
  s.face=s.originalPlane;s.stage='hole';s.resumeDraft();
  assert.equal(s.sketchItems().length,1);assert.equal(s.sketchItems()[0].p[0][0],-x)
 }
 {
  const s=fixture({centers:[-15,0,15],guide:true,section:true});
  s.selectSketchWindow([1],false);s.selectSketchWindow([3],true);s.command();
  assert.deepEqual(s.chosen(),[1,3]);s.go();machine(s,true,[-15,15],[-20,0]);
  assert.equal(s.saved(s.ground).items[0],'unrelated')
 }
 {
  const s=fixture();s.selectSketchWindow([0],false);s.command();
  s.pickRegion(-15,0,false);s.go();assert.equal(s.stage,'hole');
  s.pickRegion(15,0,false);s.go();machine(s,false,[15],[-15])
 }
 {
  const s=fixture();s.command();machine(s,true,[-15,15])
 }
 {
  const s=fixture();s.selectSketchWindow([0],false);s.command('bore',true);
  assert.equal(s.selection().chosen.length,0);
  s.pickRegion(15,0,false);s.go();machine(s,true,[15])
 }
 {
  const s=fixture();s.selectSketchWindow([0],false);s.command('raise');
  assert.deepEqual(s.chosen(),[0]);assert.equal(s.selection().cut,false)
 }
 {
  const s=fixture({centers:[-2,2]});s.selectSketchWindow([0],false);s.command();
  assert.equal(s.selection().cells.length,3);
  assert.equal(s.selection().chosen.length,0)
 }
 {
  const s=fixture({guide:true});s.selectSketchWindow([0],false);s.command();
  assert.equal(s.selection().chosen.length,0);s.go();assert.equal(s.stage,'hole')
 }
 {
  const s=fixture({guide:true,centers:[15]});s.selectSketchWindow([1],false);s.command();
  assert.deepEqual(s.chosen(),[1]);s.go();machine(s,false,[15],[-20])
 }
 {
  const s=fixture({parked:true,centers:[-15]});
  s.activate({mode:'circle',p:[[-15,0],[-9,0]]});
  s.selectSketchWindow([0],false);s.command();
  assert.equal(s.selection().chosen.length,1);s.go();machine(s,false,[-15])
 }
 {
  const s=fixture({parked:true,centers:[-15]});
  s.activate({mode:'text',letters:{value:'A'},p:[[4,-2],[12,2]]});
  s.selectSketchWindow([0],false);s.command();
  assert.deepEqual(Array.from(s.selection().chosen,a=>a.mode),['poly']);
  s.go();machine(s,false,[-15])
 }
 return '直径6 mmの止まり穴・貫通穴、未選択図形の保持、追加平面、領域選択';
}

module.exports={'選択した図形と穴あけ切断対象の一致':testCutSelection};
if(require.main===module)require('./regression.cjs').run(module.exports);
