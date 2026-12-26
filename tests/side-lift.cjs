// node tests/side-lift.cjs [JK_CAD_...html]
const assert=require('node:assert/strict'),vm=require('node:vm');
const profileFixture=require('./profile-fixture.cjs');

function testSideLift(source){
 const create=profileFixture(source),{file,block}=source;
 const code=[
  block('function smoothRimSide(','function processProfiles('),
  block('function* planarTiles(','function letterSolid('),
  block('function liftDirection(','function throughLength('),
  block('function camera(v,center)','function inside('),
  block('function project(v)','function point(e)'),
  block('function faceAt(x,y)','function drawFour('),
  block('function pickTarget(','function featureAt('),
  block('function groundClickAllowed(','// Drafts live'),
  'function volume(){let sum=0;for(const {v} of stock)for(let i=2;i<v.length;i++)sum+=dp(v[0],vec(v[i-1],v[i]))/6;return sum}'
 ].join('\n');
 // At 40° and 53° a click can lie precisely on the shared diagonal of two patches.
 for(const angle of [0,35,40,45,53])for(const pocket of [false,true]){
  const label=(pocket?'くぼみ':'突起')+' '+angle+'°　';
  const s=create({centers:[]});
  Object.assign(s,{picked:new Set(),pickKind:'face',pickModes:new Set(['face']),measuring:false,
   bodyShown:()=>true,sectionVisible:()=>false,groundAt:()=>false,recordUndo:state=>s.undoList.push(state),
   turn:null,roll:0,offset:[0,0,0],panX:0,screenPanY:()=>0,w:1200,t:900,s:16,activePane:null});
  vm.runInContext(code,s,{filename:file});
  const near=(a,b,where)=>assert(Math.abs(a-b)<1e-5,label+where+'　期待値 '+b+'、実測値 '+a);
  function pick(x,y,z,dx=0,dy=0){
   // Project the point from above, facing the wall under test. Exercise the canvas hit test.
   const [u,v]=s.turned([dx,dy],[0,0],angle);
   s.pitch=dx||dy?Math.PI/3:Math.PI/2;s.yaw=dx||dy?Math.atan2(-u,-v):0;
   const [px,py]=s.project(s.at(s.ground,s.turned([x,y],[0,0],angle),z));
   s.picked.clear();s.pickSurface(px,py);
   const face=s.selectedPlane();
   assert(face,label+'面が選べません。');
   return face
  }
  function area(face){
   const loops=s.planeProfiles(face);
   assert.equal(loops.length,1,label+'面の輪郭数');
   return loops[0].area-loops[0].holes.reduce((n,h)=>n+h.area,0)
  }
  function commit(distance,cut=false){
   s.command(cut?'bore':'raise');
   assert.equal(s.stage,cut?'cut':'pull',label+(s.message||'加工を開始できません。'));
   if(cut)s.depth=distance;
   assert(s.build(distance),label+s.message);
   s.commitPart(true);assert.equal(s.stage,'body',label+s.message);
   assert(s.stock.every(p=>p.face.owner===1),label+'別のボディが生じました。')
  }
  // Form a 16 × 10 mm boss or recess, 4 mm high, on the 60 × 30 × 10 mm block.
  s.activate({mode:'rect',p:[[-8,-5],[8,5]],angle});
  commit(4,pocket);
  const sign=pocket?-1:1,mid=pocket?8:12;
  near(s.volume(),18000+sign*640,'加工前の体積');
  let x=sign*8;
  for(const distance of [3,2]){
   near(area(pick(x,0,mid,1,0)),40,'移動する面の面積');
   commit(distance);
   const added=x+distance/2;
   x+=distance;
   const width=8+sign*x,footprint=width*10;
   near(s.volume(),18000+sign*footprint*4,'延長後の体積');
   s.checkCutBoundary(s.stock);
   const features=s.extractFeatures(s.stock);
   assert.equal(features.edges.length,24,label+'元の面との境界に余分な辺が残っています。');
   for(const z of [10,10+sign*4]){
    const isBase=z===10;
    const face=pick(isBase?-11:0,0,z);
    // The new strip lies on the boss cap or on the base around a pocket.
    if(isBase===pocket)assert.equal(pick(added,0,z),face,label+'水平な面を一続きで選択できません。');
    near(area(face),isBase?1800-footprint:footprint,'水平な面の面積')
   }
   const side=pick(0,5,mid,0,sign);
   if(!pocket)assert.equal(pick(added,5,mid,0,sign),side,label+'延長した側面を選択できません。');
   near(area(side),width*4,'隣接する側面の面積')
  }
  // The updated horizontal surface must remain editable after two successive side pulls.
  pick(0,0,10+sign*4);
  commit(1);
  near(s.volume(),18000+(sign*4+1)*(16+sign*5)*10,'再加工後の体積');
  s.checkCutBoundary(s.stock);
  if(pocket){
   near(area(pick(x,0,8,1,0)),30,'埋め戻し前の側面積');
   commit(8-x);
   near(s.volume(),18000,'埋め戻した体積');
   s.checkCutBoundary(s.stock);
   assert.equal(s.extractFeatures(s.stock).edges.length,12,label+'埋め戻した内部の辺');
   assert.equal(pick(0,0,10),pick(-11,0,10),label+'埋め戻した上面の選択');
   near(area(s.selectedPlane()),1800,'埋め戻した上面積')
  }
 }
 return '0°・35°・40°・45°・53°の突起とくぼみの側面を2回引き上げ、クリック選択、輪郭面積、閉殻、体積、再加工と埋め戻し'
}
module.exports={'突起の側面とくぼみの内壁の引き上げ':testSideLift};
if(require.main===module)require('./regression.cjs').run(module.exports);
