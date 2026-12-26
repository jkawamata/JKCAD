// node tests/zero-thickness.cjs [JK_CAD_...html]
const assert=require('node:assert/strict'),vm=require('node:vm');
const profileFixture=require('./profile-fixture.cjs');

function testCutBoundary(source){
 const {file,block}=source,create=profileFixture(source);
 const code=[
  block('function surfaceGroups(','function endBodyChoice('),
  block('function validDepth(',"$('height').onfocus"),
  block('function processDepth(',"$('height').oninput"),
  block("$('through').onchange=",'function project(v)'),
  block('function exportGeometry(','// Uncompressed ZIP entries'),
  block('function parseSTL(','let displayMode='),
  block('function editableShells(','// Keep reference triangles')
 ].join('\n');
 function fixture(options){
  const s=create(options);
  // Capture the actual binary STL bytes synchronously without opening a save dialog.
  Object.assign(s,{TextEncoder,TextDecoder,Blob:class{constructor([bytes]){this.bytes=bytes}},
   liftValid:()=>true,panel:{hidden:false},warnBeforeMachining:()=>false,
   yaw:0,pitch:0,roll:0,moveView:(target,pivot,into,done)=>done()});
  vm.runInContext(code,s,{filename:file});
  return s
 }
 function roundTrip(s,parts){
  const {bytes}=s.binarySTL([s.exportGeometry(parts)]);
  const data=s.parseSTL(bytes),[x,y,z]=data.sourceCenter;
  const bodies=s.editableShells(data,0,data.v.length,[x,z,-y]);
  assert.equal(bodies.length,1,'STLを編集可能な1つの立体として再読み込みできません。')
 }
 const error=/肉厚が0/;
 const s=fixture({onGround:true,centers:[]});
 function solid(id,q,low,high,round=false){
  const parts=s.prism(s.ground,q,low,high,round);
  for(const p of parts)p.face.owner=id;
  return parts
 }
 const plate=solid(1,[[-10,-10],[10,-10],[10,10],[-10,10]],0,10);
 // Rejoin partial opposing walls; a real line-only contact must still fail.
 if(s.cleanJoinedShell){
  const adjacent=solid(1,[[10,-4],[15,-4],[15,4],[10,4]],0,10);
  const old=plate.concat(adjacent),before=JSON.stringify(old);
  const repaired=s.cleanJoinedShell(old);
  s.checkCutBoundary(repaired);
  assert.equal(JSON.stringify(old),before);
  const tool=solid(2,[[8,-2],[12,-2],[12,2],[8,2]],-1,11);
  const cut=s.carveShell(old.concat(tool),1,2);
  s.checkCutBoundary(cut);
  roundTrip(s,cut);
  const tangent=solid(1,[[10,10],[15,10],[15,15],[10,15]],0,10);
  assert.throws(()=>s.cleanJoinedShell(plate.concat(tangent)),error);
  assert.throws(()=>s.cleanJoinedShell(old.slice(1)));
 }
 // An existing four-face edge outside the tool must not block a separate notch.
 if(source.block('function checkCutBoundary(','function insideReturns(').includes('function inherited(')){
  const old=plate.concat(solid(1,[[10,10],[15,10],[15,15],[10,15]],0,10));
  const remote=[{mid:[-9,5,0],size:[4,12,4]}];
  const notch=solid(2,[[-11,-2],[-7,-2],[-7,2],[-11,2]],-1,11);
  const changed=s.subtract(old,notch);
  assert.throws(()=>s.checkCutBoundary(changed),error);
  s.checkCutBoundary(changed,undefined,old,remote);
  assert.throws(()=>s.checkCutBoundary(changed,undefined,old,[{mid:[10,5,-10],size:[2,10,2]}]),error);
  assert.throws(()=>s.checkCutBoundary(changed.slice(1),undefined,old,remote));
 }

 function cylinder(x,y,low){
  return solid(2,s.outline([[x,y],[x+5,y]],'circle',0),low,20,true)
 }
 for(const low of [0,6]){
  for(const [x,y] of [[5,0],[-5,0],[0,5],[0,-5]]){
   const stock=plate.concat(cylinder(x,y,low)),before=JSON.stringify(stock);
   assert.throws(()=>s.carveShell(stock,1,2),error,'外周に接する穴を確定できました。');
   assert.equal(JSON.stringify(stock),before,'加工前のボディが変化しました。')
  }
  for(const x of [4.9,4.999,5.001,5.1]){
   const result=s.carveShell(plate.concat(cylinder(x,0,low)),1,2);
   assert.equal(s.slice(result,8).length,x<5?2:1,'穴と外側に開いた切り欠きの判定');
   roundTrip(s,result)
  }
 }
 // A flat tool ending flush with the edge makes an ordinary rectangular notch.
 const flush=solid(2,[[5,-2],[10,-2],[10,2],[5,2]],0,20);
 roundTrip(s,s.carveShell(plate.concat(flush),1,2));
 // Two holes touching each other have the same four-patch seam.
 const first=s.carveShell(plate.concat(solid(2,s.outline([[-3,0],[0,0]],'circle',0),0,20,true)),1,2);
 const second=solid(3,s.outline([[3,0],[6,0]],'circle',0),0,20,true);
 assert.throws(()=>s.carveShell(first.concat(second),1,3),error);

 // The sketch fixture has a 60 mm wide plate and a 3 mm radius circle.
 for(const section of [false,true])for(const through of [false,true]){
  for(const x of [27,26.9,27.1]){
   const cut=fixture({centers:[x],section});
   cut.command('bore');assert.equal(cut.stage,'cut');
   const before=cut.stock,undo=cut.undoList.length,previous=cut.preview;
   const field=cut.$('height'),box=cut.$('through');
   if(through){box.checked=true;box.onchange()}
   else field.valueAsNumber=4;
   if(x===27){
    if(!through)assert.equal(cut.changeDepth(4),false,'肉厚ゼロの止まり穴が受理されました。');
    assert.equal(box.checked,false);assert.equal(cut.depth,0);
    assert.equal(cut.preview,previous);assert.equal(cut.$('next').disabled,true);
    assert.match(cut.$('pullError').textContent,error);
    field.valueAsNumber=4;cut.$('next').onclick({});
    assert.equal(cut.stage,'cut');assert.equal(cut.stock,before);
    assert.equal(cut.history.length,0);assert.equal(cut.undoList.length,undo);
    assert.equal(cut.sketchItems()[0].p[0][0],x);
    // Return to the same sketch and move the circle 0.1 mm inward.
    cut.$('back').onclick({});
    assert.equal(cut.stage,section?'sketch':'hole');assert.equal(cut.sketchItems().length,1);
    cut.p=cut.p.map(([u,v])=>[u-.1,v]);
    cut.command('bore');assert(cut.$('pullError').hidden);
    field.valueAsNumber=4;cut.$('next').onclick({});
    assert.equal(cut.stage,'body');assert.equal(cut.slice(cut.stock,8).length,2);
    continue
   }
   if(through){assert(box.checked);field.valueAsNumber=cut.depth}
   cut.$('next').onclick({});
   assert.equal(cut.stage,'body',cut.$('pullError').textContent);
   assert.equal(cut.slice(cut.stock,8).length,x<27?2:1);
   roundTrip(cut,cut.stock)
  }
 }
 return 'くり抜き・面上と追加平面の穴あけ、貫通・止まり穴、薄壁と切り欠き、STLの再読み込み'
}
module.exports={'穴と外周が接する肉厚ゼロの防止':testCutBoundary};
if(require.main===module)require('./regression.cjs').run(module.exports);
