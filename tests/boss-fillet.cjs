// node tests/boss-fillet.cjs [JK_CAD_...html]
const assert=require('node:assert/strict'),vm=require('node:vm');

function testBossFillet({file,block}){
 const cad={};
 vm.runInNewContext([
  block('const add=(a,b)=>','// Per-owner overrides'),
  block('function cross([x,y]','function path(q,'),block('function inside(x,y,ps)','\n'),
  block('function partEdges(','function stlEdges('),block('function enters(p,node)','function bodiesOverlap('),
  block('function contoursCrossSelf(q)','let loft=null;'),block('function contoursCross(a,b)','// Each bounded cell'),
  block('function regionEdges(q)','\n'),block('function* planarTiles(','function letterSolid('),
  block('function faceRims(','// Anchor the chamfer'),block('function partialEdges(','function bevelSelection('),
  block('function extractFeatures(','// Cache the projected'),block('function unionShell(','// Only two incident patches'),
  block('const extensions=new WeakMap();','// A loft can subdivide'),
  'const plane=frame(Z),joinSources=new WeakMap(),draftKey=()=>null;',
  'Object.assign(this,{plane,extensions,add,sub,mul,unit,vec,dp,len,zero,eps});'
 ].join('\n'),cad,{filename:file});
 const {add,sub,mul,unit,vec,dp,len,zero,eps}=cad;
 const close=(a,b)=>Math.abs(a-b)<1e-6;
 const square=r=>[[-r,-r],[r,-r],[r,r],[-r,r]];
 function solid(owner,profile,low,high){
  const parts=cad.prism(cad.plane,profile,low,high);
  for(const p of parts)p.face.owner=owner;
  return parts
 }
 function groups(ft){
  const top=[],root=[],vertical=[];
  for(const e of ft.edges){
   const points=e.segments.flatMap(s=>s.ends.map(n=>n.v));
   if(points.every(v=>close(v[1],36)))top.push(e);
   else if(points.some(v=>close(v[1],36)))vertical.push(e);
   else if(points.every(([x,h,z])=>close(h,20)&&Math.hypot(x,z)<24))root.push(e)
  }
  return {top,root,vertical}
 }
 // Check each patch independently so two identical faces cannot conceal a non-manifold seam.
 function verify(parts,owner,label){
  cad.checkCutBoundary(parts);
  let volume=0,balance=zero;
  for(const {face,v} of parts){
   assert.equal(face.owner,owner,label);
   assert.ok(v.length>=3&&v.every(p=>Math.abs(dp(sub(p,face.o),face.n))<eps),label+' 同一平面上にない頂点');
   const area=v.reduce((sum,p,i)=>add(sum,vec(p,v[(i+1)%v.length])),zero);
   assert.ok(dp(area,face.n)>0,label+' 面の向き');
   volume+=dp(area,v[0])/6;
   balance=add(balance,area)
  }
  assert.ok(len(balance)<1e-6,label+' 面積ベクトル');
  const {size,mid}=cad.bounds(parts.flatMap(p=>p.v));
  assert.ok(len(sub(size,[60,36,60]))<eps&&len(sub(mid,[0,18,0]))<eps,label+' 外形寸法');
  return volume
 }
 // Every selected edge must have a cylindrical strip at R1, including the short C1 edges.
 function hasArc(parts,edge,inside){
  const [a,b]=edge.segments[0].faces.map(f=>f.n);
  const axis=unit(vec(a,b)),origin=edge.segments[0].ends[0].v;
  const center=add(origin,mul(add(a,b),(inside?1:-1)/(1+dp(a,b))));
  return parts.some(({face,v})=>face.fillet&&Math.abs(dp(face.n,axis))<eps&&
   v.every(p=>close(len(vec(sub(p,center),axis)),1)))
 }
 function finish(source,ft,edges,radius){
  const failed=[];
  let parts;
  try{
   if(edges===ft.edges)parts=cad.finishPrism(source,ft,radius,true);
   parts??=cad.edgeStock(radius,new Set(edges),null,true,ft,source)
  }catch(err){
   if(err.name!=='Error')throw err;
   parts=cad.partialEdges(edges,ft,source,radius,true,failed)
  }
  return {parts,failed}
 }
 for(const sides of [6,5,8,4]){
  const ring=(n,r,turn=0)=>Array.from({length:n},(_,i)=>[Math.cos(i*2*Math.PI/n+turn)*r,Math.sin(i*2*Math.PI/n+turn)*r]);
  if(sides===6)for(const turn of [0,.23,Math.PI/6]){
   const hex=ring(6,21,turn);
   const block=cad.subtract(solid(1,square(30),0,36),solid(2,hex,12,37));
   for(const p of block)p.face.owner=1;
   const ft=cad.extractFeatures(block);
   assert.equal(ft.edges.length,30);
   const vertical=ft.edges.filter(e=>e.segments.some(s=>s.ends.every(n=>Math.hypot(n.v[0],n.v[2])<25)&&!close(s.ends[0].v[1],s.ends[1].v[1])));
   assert.equal(vertical.length,6);
   for(const edges of [ft.edges,vertical,vertical.slice(0,1)]){
    let parts;
    const failed=[];
    try{parts=cad.edgeStock(1,new Set(edges),null,false,ft,block)}
    catch(err){
     if(err.name!=='Error')throw err;
     parts=cad.partialEdges(edges,ft,block,1,false,failed)
    }
    assert.equal(failed.length,0,'角形の台座、六角穴 C1 '+edges.length+'辺');
    verify(parts,1,'角形の台座 C1');
    const full=edges===ft.edges;
    const strips=parts.filter(({face,v})=>face.band&&!face.round&&Math.abs(face.n[1])<eps&&
      v.some(p=>close(p[1],full?13:12))&&v.some(p=>close(p[1],full?35:36))&&v.every(p=>Math.hypot(p[0],p[2])<25));
    assert.equal(strips.length,full?6:edges.length);
    for(const edge of full?vertical:edges){
     const [x,,z]=edge.segments[0].ends[0].v;
     assert(strips.some(({v})=>v.every(p=>close(Math.hypot(p[0]-x,p[2]-z),1))));
    }
   }
  }
  if(sides===6){
   const hex=ring(6,21,.23);
   const block=cad.subtract(solid(1,square(30),0,36),solid(2,hex,12,37));
   for(const p of block)p.face.owner=1;
   const ft=cad.extractFeatures(block);
   for(const wide of [false,true]){
    const option={wide};
    const result=cad.edgeStock(3,new Set(ft.edges),null,true,ft,block,null,option);
    verify(result,1,'六角形のくぼみ');
    assert.ok(option.available);
    const rv=wide?6:3;
    const vertices=result.flatMap(p=>p.v);
    for(const point of hex){
     const [x,,z]=cad.at(cad.plane,point.map(v=>v*(1-rv/(21*Math.cos(Math.PI/6)))));
     for(const [height,r] of [[12,rv-3],[15,rv],[33,rv],[36,rv+3]]){
      const arc=new Set(vertices.filter(([a,h,b])=>close(h,height)&&close(Math.hypot(a-x,b-z),r)).map(v=>v.map(n=>n.toFixed(6)).join(',')));
      assert.ok(arc.size>=(r?13:1),'六角形の角 h='+height+' R='+r)
     }
    }
   }
  }
  const base=cad.prism(cad.plane,ring(96,30),0,36,true);
  const src=cad.subtract(base,solid(2,ring(sides,24,.23),22,37));
  for(const p of src)p.face.owner=1;
  const ft=cad.extractFeatures(src);
  assert.equal(ft.edges.length,3*sides+2);
  for(const fillet of sides===6?[false,true]:[false]){
   const failed=[];
   const parts=cad.partialEdges(ft.edges,ft,src,1,fillet,failed);
   assert.equal(failed.length,0,sides+'角形の止まり穴');
   verify(parts,1,'pocket');
   if(!fillet){
    // A C1 upright strip starts 1 mm from the original corner on each wall.
    const strips=parts.filter(({face,v})=>face.band&&!face.round&&Math.abs(face.n[1])<eps&&
      v.some(p=>close(p[1],23))&&v.some(p=>close(p[1],35)));
    assert.equal(strips.length,sides);
    for(const point of ring(sides,24,.23)){
     const [x,,z]=cad.at(cad.plane,point);
     assert(strips.some(({v})=>v.every(p=>close(Math.hypot(p[0]-x,p[2]-z),1))));
    }
   }
  }
 }
 for(const angle of [0,35,45])for(const kind of ['角柱','C1結合','C1面取り','旧版C1']){
  const a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
  const label=kind+' '+angle+'°';
  const base=solid(1,square(30),0,20);
  const profile=kind==='C1結合'?[[-14,-15],[14,-15],[15,-14],[15,14],[14,15],[-14,15],[-15,14],[-15,-14]]:square(15);
  const rotated=profile.map(([x,y])=>[c*x-s*y,s*x+c*y]);
  const boss=solid(2,rotated,20,36);
  let source;
  if(kind==='C1結合')source=cad.combineShells([{parts:base},{parts:boss}],3,new Map());
  else{
   cad.stock=base;cad.joinFaceSketch(boss,base,base[0].face);
   source=cad.extensions.get(boss);
   if(kind==='C1面取り'||kind==='旧版C1'){
    const ft=cad.extractFeatures(source);
    source=cad.edgeStock(1,new Set(groups(ft).vertical),null,false,ft,source);
    // V4.39 stored the four planar bevels with the same flag as a curved strip.
    const flats=new Set(source.map(p=>p.face).filter(f=>f.band&&f.fillet===false));
    assert.equal(flats.size,4,label);
    for(const face of flats){
     assert.ok(!face.round,label+' 面取りは平面です。');
     if(kind==='旧版C1')face.round=true
    }
   }
  }
  const owner=kind==='C1結合'?3:1,n=kind==='角柱'?4:8;
  const ft=cad.extractFeatures(source),{top,root,vertical}=groups(ft);
  assert.deepEqual([ft.edges.length,top.length,root.length,vertical.length],[12+3*n,n,n,n],label);
  const volume=60*60*20+(30*30-(n===8?2:0))*16;
  assert.ok(close(verify(source,owner,label),volume),label+' 加工前体積');
  for(const [mode,edges] of [['全辺',ft.edges],['上面',top],['根元',root],['上下',top.concat(root)]]){
   const test=label+' '+mode;
   const {parts,failed}=finish(source,ft,edges,1);
   assert.equal(failed.length,0,test+'に未加工の辺があります。');
   const result=verify(parts,owner,test);
   for(const edge of edges)assert.ok(hasArc(parts,edge,root.includes(edge)),test+' R1の丸み');
   if(mode==='全辺'||mode==='上面')assert.ok(result<volume,test+' 外角の丸み');
   if(mode==='根元')assert.ok(result>volume,test+' 内角の丸み');
   // In the boss frame, R1 moves the top tangency inward by 1 mm and the foot outward by 1 mm.
   function reach(height){
    const values=parts.filter(p=>Math.abs(p.face.n[1])<1-eps).flatMap(p=>p.v)
     .filter(([x,h,z])=>close(h,height)&&Math.hypot(x,z)<24)
     .map(([x,,z])=>Math.max(Math.abs(c*x-s*z),Math.abs(s*x+c*z)));
    return Math.max(...values)
   }
   assert.ok(close(reach(36),mode==='根元'?15:14),test+' 上面の接線位置');
   assert.ok(close(reach(20),mode==='上面'?15:16),test+' 根元の接線位置')
  }
  if(angle===35){
   const {parts,failed}=finish(source,ft,ft.edges,60);
   assert.equal(failed.length,ft.edges.length,label+' 半径過大');
   assert.ok(close(verify(parts,owner,label),volume),label+' 加工不可時の体積')
  }
  if(kind==='C1結合'){
   // Raising only the material surrounding the sketch leaves an angled pocket.
   const pocket=cad.subtract(solid(1,square(30),0,36),solid(2,rotated,20,37));
   for(const p of pocket)p.face.owner=1;
   const pf=cad.extractFeatures(pocket),result=finish(pocket,pf,pf.edges,1);
   assert.equal(pf.edges.length,36);
   assert.equal(result.failed.length,0,label+' くぼみの未加工辺');
   verify(result.parts,1,label+' くぼみ');
   for(const edge of pf.edges){
    const inner=edge.segments.some(s=>s.ends.some(n=>close(n.v[1],20)&&Math.hypot(n.v[0],n.v[2])<24));
    assert.ok(hasArc(result.parts,edge,inner),label+' くぼみのR1')
   }
   // Continue on the 24 remaining edges after an earlier partial finish.
   const baseEdges=ft.edges.filter(e=>![...top,...root,...vertical].includes(e));
   const partial=finish(source,ft,baseEdges,.5);
   assert.equal(partial.failed.length,0);
   const remaining=cad.extractFeatures(partial.parts);
   const sharp=remaining.edges.filter(e=>e.segments.every(s=>s.faces.every(f=>!f.round)));
   assert.equal(sharp.length,24);
   const done=finish(partial.parts,remaining,sharp,1);
   assert.equal(done.failed.length,0,label+' 台座加工済みの突起');
   verify(done.parts,owner,label+' 台座加工済み');
   for(const e of sharp)assert.ok(hasArc(done.parts,e,groups(remaining).root.includes(e)));
   const preserved=new Set(done.parts);
   assert.ok(partial.parts.filter(p=>p.face.fillet).every(p=>preserved.has(p)),label+' 台座の丸みを保持')
  }
 }
 return '角形台座の六角穴C1（全30辺・縦6辺・単独1辺）、円柱の多角形止まり穴のC1、0°・35°・45°で角柱24辺と四隅C1の36辺（旧版を含む）、上面・根元・全辺のR1、くぼみ、台座の丸みの保持、閉殻・面の向き・寸法と過大半径'
}

module.exports={'台座上の突起のフィレット':testBossFillet};
if(require.main===module)require('./regression.cjs').run(module.exports);
