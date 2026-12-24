// Shared sketch, area selection and machining tests. Use the actual CAD functions with a headless view.
const assert=require('node:assert/strict'),vm=require('node:vm');

module.exports=function profileFixture({file,block}){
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
  block('function lowestZ(','function crossesGround('),
  block('function enters(p,node)','const liftFields='),
  block('function pullParts(','function rotatedParts('),
  block('function assignNewBodies(','function spinTail('),
  block('function faceRims(','function wallSection('),
  block('function unionShell(','function combineShells('),
  block('function matchesFace(','function cutFromSection('),
  block('function throughLength(','function setLiftAngles('),
  block('function expandSketch(','function choiceMembers('),
  block('function extractFeatures(','function drawSelectionWindow('),
  block('let drafts=new Map();','function drawDraft('),
  block('function commitPart(','function refreshMesh('),
  block('function cutFromSection(','function changeLift('),
  block('function sectionParts(','// Compose world-axis'),
  'const plane=frame(Z);this.current=current;',
  'function selection(){return regionSelected}',
  'function saved(f){return drafts.get(draftKey(f))}',
  'function parkGround(items){drafts.set("ground",{items})}'
 ].join('\n');
 return function fixture({centers=[-15,15],parked=false,section=false,guide=false,onGround=false}={}){
  const controls={},noop=()=>{};
  const $=id=>controls[id]??={};
  const s={$,document:{},HTMLButtonElement:class{},processing:(name,work)=>work(),
   draw:noop,requestAnimationFrame:noop,hintForDrawing:noop,upload:noop,modelFit:noop,refreshMesh:noop,
   setLiftAngles:noop,resetPopup:noop,sectionPanel:{},inclined:()=>false,
   movePlane:(x,y,visit)=>visit({inverse:(u,v)=>[u,v]},0),captureView:()=>({offset:[0,0,0]}),
   moveView:noop,returnView:{},snapshot:()=>({stage:s.stage}),tell:m=>{s.message=m},
   stage:section||onGround?'sketch':'hole',anim:false,solid:false,drag:null,bodyChoice:null,
   mode:'circle',p:[],sketchAngle:0,liveBundle:null,faceOperation:null,sectionSketch:null,face:null,
   stock:[],history:[],bodyBundles:new Map(),bodyPoses:new Map(),undoList:[],redoList:[],
   renderer:true,four:false,creationSpace:false,collisionOn:true,pose:[0,0],groundDrop:.12,nextPart:onGround?1:2,chainStart:null,
   sketchMap:()=>({usable:true,map:v=>v}),cornerLoops:()=>[],markCorners:()=>[]};
  Object.assign($('height'),{setCustomValidity:noop,validity:{valid:true}});
  vm.runInNewContext(code,s,{filename:file});
  const ground=s.current();
  if(!onGround){
   s.stock=s.prism(ground,[[-30,-15],[30,-15],[30,15],[-30,15]],0,10);
   for(const patch of s.stock)patch.face.owner=1;
   const top=s.stock.find(p=>p.face.n[1]===1).face;
   if(section){
    s.sectionSketch={...top,sketchKey:'section/test',targetIds:new Set([1])};
    s.parkGround(['unrelated']);
   }else s.face=top;
  }
  const items=centers.map(x=>{
   const p=[[x,0],[x+3,0]];
   return {mode:'circle',p,q:s.outline(p,'circle',0)}
  });
  if(guide)items.unshift({mode:'line',p:[[-20,9],[20,9]],q:[[-20,9],[20,9]]});
  for(const a of items){s.activate(a);s.park()}
  if(!parked&&items.length){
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
};
