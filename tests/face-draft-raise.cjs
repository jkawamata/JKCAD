// node tests/face-draft-raise.cjs [JK_CAD_...html]
const assert=require('node:assert/strict'),vm=require('node:vm');
const profileFixture=require('./profile-fixture.cjs');

function testFaceDraftRaise(source){
 const create=profileFixture(source),{file,block}=source;
 const code=[
  block('function smoothRimSide(','function processProfiles('),
  block('function* planarTiles(','function letterSolid('),
  block('function liftDirection(','function throughLength('),
  block('function leaveSketch(','// Ground sketches form'),
  block('function beginFaceSketch(','// Match a full face')
 ].join('\n');
 const outer=[[-30,-15],[30,-15],[30,15],[-30,15]];
 // A 20 x 12 mm rectangle with four C1 chamfers, rotated on the top of a 60 x 30 mm block.
 const corners=[[-9,-6],[9,-6],[10,-5],[10,5],[9,6],[-9,6],[-10,5],[-10,-5]];
 function fixture({withDraft=true,drilled=false}={}){
  const s=create({centers:[]});
  Object.assign(s,{picked:new Set(),pickKind:'face',loft:null,sketchGauge:null,sketchView:null,
   yaw:0,pitch:0,roll:0,showDrafts:true,sketchCamera:s.captureView,
   moveView:(to,center,into,done)=>done?.(),checkpoint:()=>{},recordUndo:state=>s.undoList.push(state)});
  vm.runInContext(code,s,{filename:file});
  if(drilled){
   s.hole=[[-2,-2],[2,-2],[2,2],[-2,2]];
   s.activate({mode:'rect',p:[s.hole[0],s.hole[2]]});
   s.command('bore');s.$('through').checked=true;
   assert(s.build(),s.message);s.commitPart(true);
   assert.equal(s.stage,'body',s.message);
   s.beginFaceSketch(s.originalPlane)
  }
  if(withDraft)s.activate({mode:'poly',p:corners,angle:32});
  s.leaveSketch();
  assert.equal(s.stage,'body');
  if(withDraft){
   s.inner=s.saved(s.originalPlane).items[0].q.map(v=>v.slice());
   assert.equal(s.inner.length,8);
   assert(Math.abs(s.inner[0][1]-s.inner[1][1])>1,'下書きが回転していません。')
  }else s.picked.add(s.originalPlane);
  assert.equal(s.selectedPlane(),s.originalPlane);
  return s
 }
 function choose(s){
  s.command('raise');
  assert(s.selection(),'面の下書きを選べず、上面全体の引き上げに進みました。');
  assert.equal(s.selection().cells.length,2);
  assert.equal(s.selection().chosen.length,0);
  assert.equal(s.regionAt([5,0]).holes.length,s.hole?1:0);
  if(s.hole)assert.equal(s.regionAt([0,0]),undefined,'貫通穴が選択対象に含まれています。');
  assert.equal(s.regionAt([23,0]).holes.length,1);
  assert.equal(s.regionAt([31,0]),undefined)
 }
 function area(q){
  return Math.abs(q.reduce((sum,[x,y],i)=>sum+x*q[(i+1)%q.length][1]-y*q[(i+1)%q.length][0],0))/2
 }
 function checkLift(s,expected,net){
  assert.equal(s.stage,'pull',s.message);
  assert(s.build(4),s.message);
  function check(parts,label){
   assert.equal(Math.max(...parts.flatMap(p=>p.v.map(v=>v[1]))),14,label+'の上面の高さ');
   const loops=s.slice(parts,12).map(a=>a.q).sort((a,b)=>area(b)-area(a));
   assert.equal(loops.length,expected.length,label+'の断面の輪郭数');
   expected.forEach((q,i)=>assert(s.sameOutline(q,loops[i]),label+'の輪郭が異なります。'));
   const measured=area(loops[0])-(loops[1]?area(loops[1]):0);
   assert(Math.abs(measured-net)<1e-5,label+'の断面積　期待値 '+net+'、実測値 '+measured+' mm²')
  }
  check(s.preview,'プレビュー');
  s.commitPart(true);
  assert.equal(s.stage,'body',s.message);
  check(s.stock,'確定後');
  assert.equal(new Set(s.stock.map(p=>p.face.owner)).size,1);
  s.checkBevelBoundary(s.stock,'確定後の立体が閉じていません。');
  const base=s.slice(s.stock,5).sort((a,b)=>area(b.q)-area(a.q));
  assert.equal(base.length,s.hole?2:1);
  if(s.hole)assert(s.sameOutline(s.hole,base[1].q),'元の直方体の貫通穴が変わりました。');
  assert(s.sameOutline(outer,base[0].q),'元の直方体の断面が変わりました。')
 }
 {
  const s=fixture({withDraft:false});
  s.command('raise');
  assert(!s.selection());
  checkLift(s,[outer],1800)
 }
 for(const which of ['center','outside','both','all']){
  const s=fixture();choose(s);
  if(which==='all')s.$('regionAll').onclick();
  else{
   if(which!=='outside')s.pickRegion(0,0,false);
   if(which!=='center')s.pickRegion(23,0,false)
  }
  s.go();
  if(which==='center')checkLift(s,[s.inner],238);
  else if(which==='outside')checkLift(s,[outer,s.inner],1562);
  else checkLift(s,[outer],1800)
 }
 for(const all of [false,true]){
  const s=fixture({drilled:true});choose(s);
  if(all)s.$('regionAll').onclick();
  else s.pickRegion(5,0,false);
  s.go();
  checkLift(s,[all?outer:s.inner,s.hole],(all?1800:238)-16)
 }
 {
  const s=fixture(),stock=s.stock;
  choose(s);s.go();
  assert.equal(s.stage,'hole','未選択のまま引き上げに進みました。');
  s.pickRegion(23,0,false);
  s.$('regionCancel').onclick();
  assert(!s.selection());assert.equal(s.stock,stock);
  assert.equal(s.stage,'hole');
  assert.equal(s.sketchItems().length,1);
  assert(s.sameOutline(s.sketchItems()[0].q,s.inner));
  s.leaveSketch();
  assert.equal(s.selectedPlane(),s.originalPlane);
  assert(s.sameOutline(s.saved(s.originalPlane).items[0].q,s.inner));
  choose(s)
 }
 return 'スケッチ終了後の面選択、斜めの面取り長方形・周囲・両方・全選択、貫通穴の保持、キャンセルと再選択、下書きのない上面'
}
module.exports={'面の下書きからの引き上げ':testFaceDraftRaise};
if(require.main===module)require('./regression.cjs').run(module.exports);
