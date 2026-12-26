const assert=require('node:assert/strict'),fs=require('node:fs'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const src=fs.readFileSync(process.argv[2]||'JK_CAD.html','utf8');
  await page.setContent(src.replace('resize();\n})();',`
  window.checkCurves=()=>{
   stage='sketch';solid=false;mode='curve';
   const left=[[0,0],[5,7],[10,4]],right=[[20,4],[24,-2],[30,2]];
   const line={mode:'line',p:[left[2],right[0]],q:[left[2],right[0]]};
   const expected=curveItem(left.concat(right.slice(1)),false);
   const first=curveItem(left,false),second=curveItem(right,false);
   const merged=appendCurve([left[2],...right.slice(1)],[first]);
   const reverse=appendCurve(left,[curveItem([right[2],right[1],left[2]],false)]);
   others=[first,line];p=right;hover=null;
   const preview=curvePreview().item;
   finishCurve();syncCurveJoints();
   const mixed=others;
   others=[first,second];mode='chain';p=[];chainPoint(left[2]);chainPoint(right[0]);park();syncCurveJoints();
   const chain=others;
   const branch=appendCurve([left[2],...right.slice(1)],[first,line]);
   return {expected,first,second,line,merged,reverse,preview,mixed,chain,branch}
  };
  resize();\n})();`));
  const r=await page.evaluate(()=>checkCurves());
  assert.deepEqual(r.merged,[r.expected]);assert.deepEqual(r.reverse,[r.expected]);
  assert.deepEqual(r.preview,r.second);
  assert.deepEqual(r.mixed,[r.first,r.line,r.second]);
  assert.deepEqual(r.chain.slice(0,2),[r.first,r.second]);
  assert.equal(r.chain[2].mode,'line');assert.deepEqual(r.chain[2].q,r.line.q);
  assert.equal(r.branch.length,3);assert.deepEqual(errors,[]);
  console.log('PASS joined splines, reversed endpoints, preview, straight line, polyline, branch')
 }finally{await browser.close()}
})()
