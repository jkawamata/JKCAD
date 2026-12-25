// node tests/toolbar.cjs [JK_CAD_...html]
const assert=require('node:assert/strict'),vm=require('node:vm');

function testToolbar({file,block}){
 const controls={},$=id=>controls[id]??={
  id,hidden:false,dataset:{},classList:{toggle(){}},setAttribute(k,v){this[k]=v}
 };
 const s={$,bodyChoice:null,stage:'ground',mode:'rect',p:[],others:[],picked:new Set(),pickKind:'face',
  sketchButton:$('topSketch'),boxTool:$('sketchBox'),sketchLabel:{},shapeMenu:{hidden:true},
  regularBox:{},brushWidth:0,shapeFamilies:{},plane:{},sectionFrame:null,sectionVisible:()=>false,
  face:null,faceOperation:null,sectionSketch:null,faceTilt:null,angleEdit:null,sweepSession:null,
  loft:null,loftTarget:()=>null,rotationOpen:()=>false,selectedSweepProfile:()=>null,
  drafts:new Map(),draftKey:()=>'',nestedFaceDraft:()=>null,sketchCornerTargets:()=>[],
  boxSelecting:false,sketchGauge:false,selectingRegion:false,canSelectRegion:()=>false,
  measuring:false,anim:false,lineRegions:()=>[]};
 const ids=vm.runInNewContext([
  'const '+block("tools=['rect'",'\n'),block('const commandList=','let bodyChoice=null;'),
  ...['const sketch=()=>stage','const sectorFamily=','function choosingSpinAxis()',
   'function lineTool()','function drawingChain()','function complete()','function waiting()']
   .map(prefix=>block(prefix,'\n')),
  block('function selectedPlane()', 'function startToolbarSketch('),
  block('sketchButton.onclick=', '// Reuse the boundary'),
  "this.isSketch=()=>!!(sketch()||choosingSpinAxis());",
  "['topSketch','sketchBox',...commandList.map(([id])=>id)]"
 ].join('\n'),s,{filename:file});
 function show(changes={}){
  Object.assign(s,changes);
  s.syncCommands(s.isSketch());
  assert.ok(!s.sketchButton.hidden,'スケッチの切り替えは常に表示します。');
  return Array.from(ids).filter(id=>!$(id).hidden)
 }
 const start=show();
 assert.deepEqual(start,['topSketch','rect','regular','circle','ellipse','line','chain','curve','text','ink']);
 assert.equal(s.sketchLabel.textContent,'OFF');
 const drawing=show({stage:'sketch'});
 assert.ok(drawing.includes('sketchBox')&&!drawing.includes('raise'));
 assert.equal(s.sketchLabel.textContent,'ON');
 assert.deepEqual(show({anim:true}),drawing);
 assert.ok($('rect').disabled&&s.boxTool.disabled);
 assert.deepEqual(show({anim:false,angleEdit:{}}),drawing);
 assert.ok(s.boxTool.disabled);
 s.angleEdit=null;
 show({anim:false,selectingRegion:true,regionSelected:{}});
 assert.ok(s.boxTool.disabled&&s.boxTool.hidden);
 assert.ok(show({selectingRegion:false,p:[[0,0],[10,5]]}).includes('raise'));
 show({stage:'pull'});
 assert.equal($('raise')['aria-pressed'],'true');
 assert.ok($('raise').disabled&&$('raise').hidden);
 const body=['combine','carve','separate','group','ungroup'];
 assert.deepEqual(show({stage:'body',p:[]}),['topSketch',...body]);
 s.picked.add({});
 const face=show();
 assert.equal(face.length,21);
 assert.ok(face.includes('bore')&&face.includes('raise'));
 // Measurement clears the face selection before the next redraw.
 s.picked.clear();
 assert.deepEqual(show({measuring:true}),face);
 assert.ok($('raise').disabled);
 assert.deepEqual(show({measuring:false}),['topSketch',...body]);
 assert.deepEqual(show({faceTilt:{}}),['topSketch',...body]);
 assert.deepEqual(show({faceTilt:null,rotationOpen:()=>true}),['topSketch',...body]);
 s.rotationOpen=()=>false;
 assert.deepEqual(show({bodyChoice:{action:'carve'}}),['topSketch','carve']);
 s.picked.add({});
 assert.deepEqual(show({bodyChoice:null,pickKind:'edge'}),['topSketch','bevel','fillet',...body]);
 assert.ok(s.sketchButton.disabled);
 // Each of these modes leaves the normal command loop early.
 s.picked.clear();
 assert.deepEqual(show({stage:'spin',revolution:{picking:true}}),['topSketch','line','spin']);
 assert.deepEqual(show({stage:'loftOffset',loft:{}}),['topSketch','loft']);
 assert.deepEqual(show({stage:'sketch',loft:null,sweepSession:{}}),['topSketch','sweep']);
 return '起動時・作図・範囲選択・引き上げ・立体の面と辺、視点移動中と測定中の表示維持'
}

function testToolbarSize({file,block}){
 const props=new Map(),style={setProperty:(k,v)=>props.set(k,v),removeProperty:k=>props.delete(k)};
 const classes=new Set(),bar={style,classList:{add:k=>classes.add(k),remove:k=>classes.delete(k)}};
 let sparse=false;
 const widths={sketchTools:45,drawing:350,making:330,bodyTools:245};
 const s={anim:false,fitModes(){},fitControlDock(){},document:{body:{style}},
  $:id=>id==='commands'?bar:{getBoundingClientRect(){
   if(id==='mast')return {height:35.25};
   return {width:!classes.has('sizing')&&sparse&&['making','bodyTools'].includes(id)?0:widths[id]}
  }},
  getComputedStyle:()=>({columnGap:'6px'})};
 vm.runInNewContext(block('function sizeCommandGroups()','if(window.ResizeObserver){\n const toolbarObserver'),s,{filename:file});
 for(const width of [786,999,1000,1024,1199,1200,1280,1440,1920,2047,2048,2560,3840]){
  const inset=width<1000?154:width<1200?196:206;
  const room=bar.clientWidth=width-2*inset;
  s.matchMedia=q=>({matches:q.includes('min-width')?width>=Number(q.match(/\d+/)[0]):width<=Number(q.match(/\d+/)[0])});
  s.sizeCommandGroups();
  assert(!classes.size,'幅の計測が完了していません');
  // Hidden sections must not reserve the widths measured for scaling.
  assert([...props.keys()].every(k=>k==='--tool-zoom'),width+' px 固定幅が残っています');
  const zoom=Number(props.get('--tool-zoom')??1);
  const needed=widths.sketchTools+widths.drawing+widths.making+(width>=1200?widths.bodyTools:0);
  const base=Math.min(1,(room-(width>=1200?18:12)-16)/needed);
  const factor=1.2;
  assert(zoom>0&&zoom<=factor&&needed*zoom+(width>=1200?18:12)<=room);
  if(width>=1920)assert.equal(zoom,factor);
  sparse=true;s.sizeCommandGroups();sparse=false;
  const expanded=Number(props.get('--tool-zoom'));
  assert.equal(expanded,width<1000?base:base*factor);
  assert(expanded*(widths.sketchTools+widths.drawing)+6<=room)
 }
 s.matchMedia=()=>({matches:true});
 for(const bottom of [52,102,152,52]){
  bar.getBoundingClientRect=()=>({bottom});
  s.alignCompactToolbar();
  assert.equal(props.get('--commands-bottom'),bottom+'px');
  assert.equal(props.get('--toolbar-end'),(bottom+36)+'px')
 }
 return 'グループの固定幅なし、画面幅786～3840 pxの縮尺、スマートフォンの折り返し後のロゴと操作欄の位置計算'
}

module.exports={'上部のツールバー':testToolbar,'上部のグループの幅と折り返し':testToolbarSize};
if(require.main===module)require('./regression.cjs').run(module.exports);
