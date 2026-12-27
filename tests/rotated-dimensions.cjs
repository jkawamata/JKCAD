// node tests/rotated-dimensions.cjs [JK_CAD_...html]   (Node.js only)
const assert=require('node:assert/strict');
const vm=require('node:vm');
const angles=[90,0,30,45,-30,-90,137.5,179.5,180];
const near=(a,b)=>assert(Math.abs(a-b)<1e-8,'期待値 '+b+'、実測値 '+a);

function dimensionFixture({file,block}){
 // Keep the actual rotation, dimension drawing, edit and history handlers.
 // Only the browser, camera and unrelated solid/view state are stand-ins.
 const fields={};
 const noop=()=>{};
 function $(id){
  return fields[id]??={
   style:{},parentElement:{style:{},firstElementChild:{},offsetWidth:80,offsetHeight:22},
   getBoundingClientRect:()=>({left:0,top:0,width:0}),setAttribute:noop,
   validity:{valid:true},select:noop,blur(){this.onblur()},
   get valueAsNumber(){return Number(this.value)},set valueAsNumber(n){this.value=String(n)}
  };
 }
 const state={$,draw:noop,tell(text){state.message=text},scheduleRecovery:noop,stage:'sketch',
  refreshMesh:noop,setLiftAngles:noop,resetPullCheck:noop,viewSnapshot:()=>({}),
  focusTurnControl:noop,turnInput:$('turn'),turnBox:{classList:{remove:noop},close:noop},showDialAngle:noop,stopDial:noop,
  sketchAngle:0,others:[],history:[],references:[],stock:[],w:1440,t:900,s:4,c:$('view'),
  g:{save:noop,restore:noop},path:noop,rotateLetters:{hidden:true},
  camera:()=>[0,0,1],current:()=>({n:[0,0,1]})};
 for(const key of `
  bodyChoice faceOperation loft anim drag movePanel sketchGauge sketchBoxPick angleEdit measuring
  finishOptions bodyFinishes bodyColors bodyInfo makeSeparate liftAngles roundMethod sectionSketch preparedProfiles
  drafts chainStart bodyBundles liveBundle bodyPoses letters revolution fourRef face pose returnView
  sketchView solid fitCenter diameter preview h depth limitDepth manualDepth zoom base activePane savedPanel
 `.trim().split(/\s+/))state[key]=null;
 vm.runInNewContext([
  block('const add=(a,b)=>','function cap('),
  block('function turned(','function valid('),
  block('function simpleContour(','function path('),
  block('function arcSpec(','function addArcStrip('),
  block('function editableCorners(','function finishPrism('),
  block('const openArc=t=>','const editablePath='),
  block('const sectorFamily=','const shapeName='),
  block('const sectorDefaults=','function hideShapes()'),
  block('function lineTool(','function previewChain('),
  block('function complete(){return mode','function cancelRegions()'),
  block('function sketchItems(){','function windowPaneAt('),
  block('let editing=null,original=null;','let makeSeparate='),
  block('function snapshot(){',"document.addEventListener('keydown'"),
  block('function sketchTurnState(','function openSketchAngle('),
  block('function previewTurn(){',"$('deleteSketch').onclick"),
  block('function updateSize(','function resetSketch()'),
  // Use the real local axes and label values from the sketch drawing path.
  `function paintDimensions(){
   dimensionLines.length=dimensionObstacles.length=0;
   const result=null,draft=null,measured=outline(p),map=v=>add([600,400],mul(v,s));
   const usable=true,withLabels=true,sketchSelection=()=>false;
   ${block('const degrees=result?.angle??sketchAngle;', "if(mode==='text'&&complete()&&usable")}
  }`,
  'function resetHistory(){undoList.length=redoList.length=0}',
  'function historySize(){return undoList.length}',
 ].join('\n'),state,{filename:file});
 state.undo=$('undo').onclick;
 state.redo=$('redo').onclick;
 function edit(id,initial,values,key='Enter'){
  state.paintDimensions();
  const el=fields[id];
  assert.equal(el.valueAsNumber,initial,id+' before edit');
  el.onfocus();
  for(const value of values){el.valueAsNumber=value;el.oninput()}
  if(key==='blur')el.blur();
  else el.onkeydown({key,preventDefault(){},stopPropagation(){}});
 }
 function rotate(angle,pivot){
  state.angleEdit=state.sketchTurnState(state.sketchItems(),[0],v=>v);
  if(pivot)Object.assign(state.angleEdit,{center:pivot,customPivot:true});
  state.turnInput.valueAsNumber=angle;
  state.previewTurn();state.finishTurn(true);
 }
 // Measure the rendered outline in an independently calculated coordinate frame.
 // A world-axis bounding box or a length check alone misses swapped or reversed axes.
 function check(angle,width,height,center=[17,-9],reverse=false){
  state.paintDimensions();
  assert.equal(state.sketchAngle,angle);
  assert.equal($('width').parentElement.hidden,false);
  assert.equal($('width').valueAsNumber,width,'幅・直径・一辺の表示');
  assert.equal($('length').parentElement.hidden,height===null,'縦の寸法欄');
  if(height!==null)assert.equal($('length').valueAsNumber,height,'縦の表示');
  const q=state.outline(state.p),r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
  const local=q.map(([x,y])=>{
   x-=center[0];y-=center[1];
   return [x*c+y*s,-x*s+y*c]
  });
  function point(i,x,y){near(local.at(i)[0],x);near(local.at(i)[1],y)}
  if(state.mode==='circle'){
   for(const v of local)near(Math.hypot(...v),width/2);
   return
  }
  if(state.mode==='regular'){
   point(0,width,0); // Inscribed regular hexagon: side equals radius.
   for(const [i,v] of local.entries()){
    const [x,y]=local.at(i-1);
    near(Math.hypot(x-v[0],y-v[1]),width)
   }
   return
  }
  if(state.mode==='ellipseSector'){
   point(0,width/2,0);point(-2,0,height/2);point(-1,0,0);return
  }
  for(const [axis,span] of [width,height].entries()){
   const values=local.map(v=>v[axis]);
   near(Math.min(...values),-span/2);near(Math.max(...values),span/2)
  }
  if(state.mode==='ellipse'){
   point(0,width/2,0);point(24,0,height/2);
  }else if(!q[0].arc){
   const k=reverse?-0.5:0.5;
   point(0,-width*k,-height*k);point(1,width*k,-height*k);point(-1,-width*k,height*k);
   if(q.length===6)point(3,-width/4,-height/6); // inner corner of the L
  }
 }
 return {state,fields,edit,rotate,check}
}

function testRotation(source){
 const {state,edit,rotate,check}=dimensionFixture(source);
 const cases=[
  ['rect',[[-13,-24],[47,6]]],
  ['rect',[[47,6],[-13,-24]],true],
  ['text',[[-13,-24],[47,6]]],
  ['poly',[[-13,-24],[47,-24],[47,6],[-13,6]]],
  ['poly',[[-13,-24],[47,-24],[47,-14],[2,-14],[2,6],[-13,6]]],
  ['ellipse',[[17,-9],[47,6]]],
  ['ellipseSector',[Object.assign([17,-9],{angles:[0,90]}),[47,6]]],
  ['regular',[Object.assign([17,-9],{sides:6}),[77,-9]]],
  ['circle',[[17,-9],[47,-9]]]
 ];
 for(const angle of angles)for(const [mode,p,reverse] of cases){
  const h=['circle','regular'].includes(mode)?null:30;
  const verify=(w,y)=>check(angle,w,y,undefined,reverse);
  state.resetHistory();
  Object.assign(state,{mode,p,sketchAngle:0});
  try{
   rotate(angle);verify(60,h);
   const history=state.historySize();
   edit('width',60,[7,72]);verify(72,h);
   if(h){edit('length',30,[36],'blur');verify(72,36)}
   edit('width',72,[],'blur');
   if(h)edit('length',36,[41],'Escape');
   edit('width',72,[77,72]);
   verify(72,h?36:null);assert.equal(state.historySize(),history+(h?2:1));
   if(h){state.undo();verify(72,h)}
   state.undo();verify(60,h);
   state.redo();verify(72,h);
   if(h){state.redo();verify(72,36)}
  }catch(e){
   e.message=mode+' '+angle+'°　'+e.message;
   throw e
  }
 }
 // An off-center quarter turn moves (17,-9) to (9,17). Resize height first,
 // rotate again about the new center, then step all the way back and forward.
 state.resetHistory();
 Object.assign(state,{mode:'rect',p:[[-13,-24],[47,6]],sketchAngle:0});
 const moved=[9,17];
 rotate(90,[0,0]);check(90,60,30,moved);
 edit('length',30,[2,21,21.75]);check(90,60,21.75,moved);
 edit('width',60,[40.25],'blur');check(90,40.25,21.75,moved);
 rotate(-30);check(-30,40.25,21.75,moved);
 edit('width',40.25,[65.125]);check(-30,65.125,21.75,moved);
 assert.equal(state.historySize(),5);
 for(let i=0;i<5;i++)state.undo();
 check(0,60,30);
 for(let i=0;i<5;i++)state.redo();
 check(-30,65.125,21.75,moved);
 // A rounded label must not overwrite the more precise underlying length.
 const exact=[[0,0],[60.123456,30.123456]];
 Object.assign(state,{mode:'rect',p:exact,sketchAngle:45});
 const history=state.historySize();
 edit('width',60.12346,[],'blur');
 edit('length',30.12346,[42,30.12346]);
 assert.equal(state.p,exact);assert.equal(state.historySize(),history);
 return cases.length+'通りの作図 × '+angles.length+'角度、表示と実寸、再回転、取り消し・やり直し';
}

function testTrimmedRotation(source){
 const {state:s}=dimensionFixture(source),{block,file}=source;
 // Use the same retained perimeter, pivot selection and reset handlers as the sketch editor.
 vm.runInContext([
  block('function polygonRim(','function perimeterHit('),
  block('function polygonPiece(','function trackRim('),
  block('function endPivotPick(','// Use the same signed angle')
 ].join('\n'),s,{filename:file});
 s.positionPopup=s.turnInput.focus=()=>{};
 function check(items,original,center,delta){
  const rad=delta*Math.PI/180,c=Math.cos(rad),sin=Math.sin(rad);
  assert.equal(items.length,original.length);
  original.forEach(({mode,p,q},i)=>{
   const item=items[i];assert.equal(item.mode,mode);assert.equal(item.q.length,q.length);
   if(mode==='rectOpen')assert.deepEqual(Array.from(item.p[0].rimEnds),Array.from(p[0].rimEnds));
   q.forEach(([x,y],j)=>{
    const dx=x-center[0],dy=y-center[1];
    near(item.q[j][0],center[0]+dx*c-dy*sin);
    near(item.q[j][1],center[1]+dx*sin+dy*c)
   })
  })
 }
 function start(piece,group=false){
  s.resetHistory();
  const line=[[50,10],[60,20]];
  Object.assign(s,{mode:piece.mode,p:piece.p,sketchAngle:piece.angle,others:group?[{mode:'line',p:line,q:line}]:[]});
  const items=s.sketchItems();
  s.angleEdit=s.sketchTurnState(items,group?[0,1]:[0],v=>v);
  s.angleEdit.defaultCenter=s.angleEdit.center;
  return items
 }
 const rect=(angle=0,start=.75,end=.25)=>s.polygonPiece('rect',[[0,0],[40,20]],angle,start,end);
 {
  // Remove x=10..30 on the bottom edge. The lower left corner must stay at (0,0).
  const before=start(rect()),pivot=[0,0];
  s.turnInput.valueAsNumber=90;s.endPivotPick({v:pivot});
  const corner=s.angleEdit.current[0].q.at(-2);
  assert(Math.hypot(...corner)<1e-8,'固定した左下の角が ('+corner.join(', ')+') mm に移動しました。');
  check(s.angleEdit.current,before,pivot,90);
  s.finishTurn(true);check(s.sketchItems(),before,pivot,90);
  s.undo();check(s.sketchItems(),before,pivot,0);
  s.redo();check(s.sketchItems(),before,pivot,90)
 }
 for(const group of [false,true]){
  // This short remaining path has a different bounding center from the full rectangle.
  const before=start(rect(30,.25,1.5),group),pivot=[-7,3];
  const initial=group?0:30;
  s.turnInput.valueAsNumber=-17.5;s.endPivotPick({v:pivot});
  check(s.angleEdit.current,before,pivot,-17.5-initial);
  s.$('resetPivot').onclick();
  const center=group?s.bounds(before.flatMap(a=>a.q)).mid:[20,10];
  check(s.angleEdit.current,before,center,-17.5-initial);
  s.turnInput.valueAsNumber=90;s.turnInput.oninput();
  s.finishTurn(true);check(s.sketchItems(),before,center,90-initial)
 }
 return '指定した角の固定、全頂点と切り口、複数選択、回転中心のリセット、取り消し・やり直し';
}

function testFillets(source){
 const {state,fields,edit,rotate,check}=dimensionFixture(source);
 // Verify circularity from the samples, not just the radius reported by the editor.
 function checkFillets(points,radii){
  const {q,rounds}=state.editableCorners(points);
  assert.equal(rounds.size,radii.filter(Boolean).length,'寸法変更後に残ったフィレットの数');
  for(const [i,{pts,width,radius}] of rounds){
   near(radius,radii[i]);
   const d=q[i].map((x,k)=>pts[0][k]+pts.at(-1)[k]-2*x);
   const scale=Math.hypot(width,radius)/Math.hypot(...d);
   const center=q[i].map((x,k)=>x+d[k]*scale);
   for(const [x,y] of pts)near(Math.hypot(x-center[0],y-center[1]),radius);
  }
 }
 const rectangle=[[-13,-24],[47,-24],[47,6],[-13,6]];
 function round(q,r,ids=q.map((_,i)=>i)){
  return state.finishSketchCorners(q,new Set(ids),r,true)
 }
 const rounded=round(rectangle,5);
 const all5=[5,5,5,5];
 // Check a plain shrink before combining a resize with any rotation.
 Object.assign(state,{mode:'poly',p:rounded,sketchAngle:0});
 edit('width',60,[24]);check(0,24,30);checkFillets(state.p,all5);
 edit('length',30,[16]);check(0,24,16);checkFillets(state.p,all5);
 for(const angle of angles){
  state.resetHistory();
  Object.assign(state,{mode:'poly',p:rounded,sketchAngle:0});
  rotate(angle);check(angle,60,30);
  edit('width',60,[7,72]);
  check(angle,72,30);
  checkFillets(state.outline(state.p),all5);
  edit('length',30,[3,36],'blur');
  check(angle,72,36);
  checkFillets(state.outline(state.p),all5);
  state.undo();state.undo();check(angle,60,30);assert.deepEqual(state.p,rounded);
  state.redo();state.redo();check(angle,72,36);checkFillets(state.p,all5);
 }
 // Dragging one edge moves the center by half the displacement. The opposite
 // edge and the radius of all four corners must stay fixed.
 const {block,file}=source;
 vm.runInContext([
  block('const editablePath=t=>','const wireItem='),
  block('function editHandles(','function gripAt('),
  block('function startVertexEdit(','function reshapeVertex('),
  block('function previewVertex(','function drawVertexHandles('),
  'function gridBypass(){return true}',
  'function point(e){return [e.clientX,e.clientY]}',
  'function sketchMap(){return {map:v=>v,inverse:(x,y)=>[x,y],usable:true}}',
  'function geometrySnap(){return null}'
 ].join('\n'),state,{filename:file});
 for(const angle of [0,30,90]){
  Object.assign(state,{p:rounded,sketchAngle:0});
  rotate(angle);
  const items=state.sketchItems();
  const handle=state.editHandles(items,[0]).find(h=>h.i===1&&h.edge);
  assert(handle,'フィレット付き長方形の右辺を選べません。');
  const drag=state.startVertexEdit({...handle,items});
  const r=angle*Math.PI/180,dx=Math.cos(r),dy=Math.sin(r);
  state.previewVertex(drag,{clientX:17+42*dx,clientY:-9+42*dy,shiftKey:true});
  assert(drag.valid,'フィレット付き長方形の右辺を移動できません。');
  state.finishVertex(drag,false);
  check(angle,72,30,[17+6*dx,-9+6*dy]);
  checkFillets(state.outline(state.p),all5);
  state.undo();check(angle,60,30);checkFillets(state.p,all5);
 }
 // A rejected Enter must allow another input without a second focus event.
 Object.assign(state,{p:rounded,sketchAngle:0});
 const prior=state.historySize();
 edit('width',60,[10]);assert(state.message);assert.equal(state.p,rounded);
 assert.equal(state.historySize(),prior);
 fields.width.valueAsNumber=10.01;fields.width.oninput();fields.width.blur();
 near(state.bounds(state.p).size[0],10.01);checkFillets(state.p,all5);
 state.undo();
 const restored=state.p;
 assert.deepEqual(restored,rounded);
 edit('length',30,[9],'blur');assert(state.message);assert.equal(state.p,restored);
 edit('width',60,[72],'Escape');assert.equal(state.p,restored);
 assert.equal(state.historySize(),prior);
 state.redo();near(state.bounds(state.p).size[0],10.01);

 // The old horizontal stretch lost the original radius. Don't silently
 // introduce another stretch or invent a radius for such a sketch.
 const legacy=rounded.map(v=>state.copyPoint(v,[v[0]*1.2,v[1]]));
 state.p=legacy;edit('width',72,[80],'blur');
 assert(state.message);assert.equal(state.p,legacy);

 function refillet(points,index,r){
  const {q,rounds}=state.editableCorners(points);
  return state.finishSketchCorners(q,new Set([index]),r,true,rounds)
 }
 state.p=refillet(rounded,0,2);
 edit('width',60,[72]);edit('length',30,[36]);
 checkFillets(state.p,[2,5,5,5]);
 state.p=refillet(state.p,1,3);
 edit('length',36,[20]);edit('width',72,[48]);
 checkFillets(state.p,[2,3,5,5]);
 for(const [q,radii] of [
  [[[0,0],[60,0],[60,15],[30,15],[30,40],[0,40]],[3,0,0,3,0,3]],
  [[[0,0],[60,0],[20,40]],[5,5,5]],
  [rectangle.map(v=>state.turned(v,[17,-9],30)),all5]
 ]){
  state.p=round(q,radii[0],q.map((_,i)=>i).filter(i=>radii[i]));
  const box=state.bounds(state.p);
  edit('width',+box.size[0].toFixed(5),[72]);
  const resized=state.bounds(state.p);
  near(resized.size[0],72);near(resized.size[1],box.size[1]);
  box.mid.forEach((x,i)=>near(resized.mid[i],x));
  checkFillets(state.p,radii);
 }
 return 'R5の維持（'+angles.length+'角度）、辺のドラッグ、異なる半径、斜辺、凹角、縮小限界';
}

module.exports={
 '回転後の寸法変更':testRotation,
 '部分削除した長方形の回転中心':testTrimmedRotation,
 '寸法変更時のフィレット半径の維持':testFillets
};
if(require.main===module)require('./regression.cjs').run(module.exports);
