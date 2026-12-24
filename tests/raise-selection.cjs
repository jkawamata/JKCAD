// Run with node tests/raise-selection.cjs [JK_CAD_...html].
const assert=require('node:assert/strict');
const profileFixture=require('./profile-fixture.cjs');

function select(s,start,end,expected){
 const pick=s.selectionWindow({sketchWindow:true,start},...end);
 assert.deepEqual(Array.from(pick.ids),expected,'範囲選択した図形');
 s.selectSketchWindow(pick.ids,false,pick.corners)
}
function checkLift(s,x,width,span,remaining){
 const ground=s.originalPlane===s.ground,base=ground?0:10;
 if(s.selection())s.go();
 assert.equal(s.stage,'pull',s.message);
 assert(s.build(4),s.message);
 function check(parts,label){
  const {mid,size}=s.bounds(parts.flatMap(p=>p.v));
  for(const [name,a,b] of [['幅',size[0],width],['中心X',mid[0],x],['縦',size[2],span],['中心Y',mid[2],0]])
   assert(Math.abs(a-b)<1e-5,label+'の'+name+'　期待値 '+b+' mm、実測値 '+a+' mm');
 }
 check(s.preview,'プレビュー');
 assert.equal(s.bounds(s.preview.flatMap(p=>p.v)).size[1],4,'引き上げの高さ');
 s.commitPart(true);
 assert.equal(s.stage,'body',s.message);
 const raised=s.stock.filter(p=>p.v.some(v=>v[1]>base));
 check(raised,'確定後');
 assert.equal(Math.max(...raised.flatMap(p=>p.v.map(v=>v[1]))),base+4);
 assert.equal(new Set(s.stock.map(p=>p.face.owner)).size,1,'共有辺に不要な分割が残っています。');
 // Reopen the original plane, including an actual face when lifting off a plate.
 if(!ground)assert(s.stock.some(p=>p.face===s.originalPlane),'元の面が残っていません。');
 s.face=ground?null:s.originalPlane;s.stage=ground?'sketch':'hole';s.resumeDraft();
 assert.deepEqual(Array.from(s.sketchItems(),a=>[a.mode,a.p[0][0]]),remaining,'元の面で再開した下書き')
}

function testRectangles(source){
 const fixture=profileFixture(source);
 function rectangles({onGround=true,right=0,third=false,parked=false}={}){
  const s=fixture({onGround,centers:[]});
  const boxes=[[-15,0],[right,15]];
  if(third)boxes.push([15,30]);
  boxes.forEach(([left,right],i)=>{
   s.activate({mode:'rect',p:[[left,-8],[right,8]]});
   if(parked||i<boxes.length-1)s.park()
  });
  return s
 }
 for(const onGround of [true,false])for(const parked of [true,false])for(const right of [false,true]){
  const s=rectangles({onGround,parked});
  if(right)select(s,[16,9],[1,-9],[1]);
  else select(s,[-16,-9],[-1,9],[0]);
  s.command('raise');
  checkLift(s,right?7.5:-7.5,15,16,[['rect',right?-15:0]])
 }
 {
  const s=rectangles({third:true});
  select(s,[1,-9],[31,9],[1,2]);s.command('raise');
  checkLift(s,15,30,16,[['rect',-15]])
 }
 {
  const s=rectangles({third:true});
  select(s,[-16,-9],[-1,9],[0]);s.command('raise');
  s.pickRegion(-8,0,false);s.pickRegion(8,0,false);
  checkLift(s,7.5,15,16,[['rect',-15],['rect',15]])
 }
 {
  const s=rectangles();
  select(s,[-16,-9],[-1,9],[0]);s.command('raise',true);
  assert.equal(s.selection().chosen.length,0);
  s.pickRegion(8,0,false);checkLift(s,7.5,15,16,[['rect',-15]])
  // Lift the remaining left rectangle to a different height in a second operation.
  s.command('raise');assert.equal(s.stage,'pull',s.message);
  assert(s.build(7),s.message);s.commitPart(true);
  assert.equal(s.stage,'body',s.message);
  const bodies=Array.from(s.bodyGroups(s.stock),a=>[a.mid[0],a.size[0],a.size[1]]);
  assert.deepEqual(bodies.sort((a,b)=>a[0]-b[0]),[[-7.5,15,7],[7.5,15,4]]);
  assert.equal(s.saved(s.ground),undefined)
 }
 {
  const s=rectangles();s.command('raise');
  checkLift(s,0,30,16,[])
 }
 {
  const s=rectangles({right:1});
  select(s,[-16,-9],[-1,9],[0]);s.command('raise');
  checkLift(s,-7.5,15,16,[['rect',1]])
 }
 {
  const s=rectangles({right:-2,parked:true});
  s.activate({mode:'circle',p:[[25,0],[28,0]]});
  select(s,[-16,-9],[-1,9],[0]);s.command('raise');
  assert.equal(s.selection().cells.length,4);
  assert.equal(s.selection().chosen.length,0,'分割された面を自動選択しない');
  s.go();assert.equal(s.stage,'sketch');
  s.pickRegion(-8,0,false);
  checkLift(s,-8.5,13,16,[['circle',25]])
 }
 return 'グランド・ボディ上で左右各15 mm、複数選択、Ctrlで選び直し、下書きの再開'
}

function testLines(source){
 const fixture=profileFixture(source);
 for(const parked of [false,true])for(const centers of [[-15],[-15,15]]){
  const s=fixture({onGround:true,centers,guide:true,parked});
  select(s,[-21,8],[21,10],[0]);s.command('raise');
  assert.equal(s.stage,'sketch','直線だけで未選択の円が引き上げに進みました。');
  assert.equal(s.selection().chosen.length,0);
  assert.match(s.message,/引き上げる面/);
  s.go();assert.equal(s.stage,'sketch');assert.equal(s.stock.length,0);
  assert.equal(s.sketchItems().length,1+centers.length);
  s.pickRegion(-15,0,false);
  checkLift(s,-15,6,6,[['line',-20],...centers.slice(1).map(x=>['circle',x])])
 }
 {
  const s=fixture({onGround:true,guide:true,centers:[-15]});
  select(s,[-19,-4],[-11,4],[1]);s.command('raise');
  checkLift(s,-15,6,6,[['line',-20]]);
  const section=s.slice(s.stock,2);
  assert.equal(section.length,1);
  for(const [x,y] of section[0].q)assert(Math.abs(Math.hypot(x+15,y)-3)<.002,'円柱の断面が円形ではありません。')
 }
 return '直線だけでは円を引き上げず、円を選ぶと直径6 mm・高さ4 mmの円柱になり、直線が残る'
}

module.exports={
 '範囲選択と引き上げ対象の一致':testRectangles,
 '直線と円が混在する場合の引き上げ':testLines
};
if(require.main===module)require('./regression.cjs').run(module.exports);
