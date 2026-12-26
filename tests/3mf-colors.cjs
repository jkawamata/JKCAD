// node tests/3mf-colors.cjs [JK_CAD_...html]
const assert=require('node:assert/strict'),vm=require('node:vm');
const materialNS='http://schemas.microsoft.com/3dmanufacturing/material/2015/02';

// Only the simple elements and double-quoted attributes written by JKCAD.
// The application itself creates and reads the ZIP, relationships and mesh.
class DOMParser{
 parseFromString(xml){
  const doc={children:[],querySelector:()=>null},stack=[doc],local=s=>s.split(':').at(-1);
  for(const [,close,name,body,end] of xml.matchAll(/<(\/?)([\w:.-]+)([^<>]*?)(\/?)>/g)){
   if(close){assert.equal(stack.pop().name,name);continue}
   const attrs=Object.fromEntries(Array.from(body.matchAll(/([\w:.-]+)="([^"]*)"/g),m=>[m[1],m[2]]));
   const parent=stack.at(-1),ns={...parent.ns,...attrs};
   const uri=k=>k.includes(':')?ns['xmlns:'+k.split(':')[0]]:undefined;
   if(name.startsWith('m:'))assert.equal(uri(name),materialNS);
   const node={name,ns,localName:local(name),children:[],
    attributes:Object.entries(attrs).map(([k,value])=>({localName:local(k),namespaceURI:uri(k),value})),
    getAttribute:k=>attrs[k]??null,hasAttribute:k=>Object.hasOwn(attrs,k)};
   parent.children.push(node);if(!end)stack.push(node)
  }
  assert.equal(stack.length,1);assert.equal(doc.children.length,1);
  doc.documentElement=doc.children[0];return doc
 }
}

async function test3MF({file,block}){
 const noop=()=>{},s={Blob,TextDecoder,TextEncoder,DOMParser,stage:'body',anim:false,drag:null,
  faceTilt:null,edgePreview:null,bodyChoice:null,pickKind:'body',picked:new Set(),bodyFinishes:new Map(),
  bodyColors:new Map(),collisionOn:false,stock:[],setTimeout:noop,alert:message=>{throw Error(message)},
  document:{createElement:()=>({click:noop,remove:noop}),body:{append:noop}},
  URL:{createObjectURL:blob=>{s.output=blob}}};
 Object.assign(s,{projectName:'',exportName:''});
 vm.runInNewContext([
  block('const add=(a,b)=>','// Partition convex'),block('function cross([x,y]','\n'),
  block('const zipTable=','let displayMode='),block('function editableShells(','// Keep reference triangles'),
  block('function meshShift(','function addMeshBodies('),block('function exportScope(','function syncExport('),
  block('function exportGeometry(','// Slice convex patches'),block('function saveModel(',"$('exportSTL').onclick"),
  'const plane=frame(Z);'
 ].join('\n'),s,{filename:file});
 async function output(){
  s.output=null;s.saveModel('3mf');assert.equal(s.output?.type,'model/3mf');
  return s.parse3MF(await s.output.arrayBuffer())
 }
 function edit(data){
  s.stage='body';s.bodyColors.clear();s.stock=[];
  const shift=s.meshShift(data);
  for(const [i,[a,b]] of data.ranges.entries()){
   const shells=s.editableShells(data,a,b,shift);
   assert.equal(shells.length,1);
   for(const p of shells[0]){p.face.owner=i+1;s.stock.push(p)}
  }
 }
 function checkPlate(data,description){
  assert.deepEqual([...data.size],[60,36,10]);assert.equal(data.v.length,12*9);
  assert.equal(data.coloredFaces.filter(Boolean).length,12,description+'で青い板の着色面が変化しました。');
  assert(data.colors.every((n,i)=>n===[85,179,230][i%3]),description+'で青のRGB値が変化しました。')
 }
 // Match colors to the physical corners of each triangle, independent of mesh order.
 function faces(data,i){
  const [x,y,z]=data.sourceCenter,[a,b]=data.ranges[i],list=[];
  for(let j=a;j<b;j+=9){
   const row=[];
   for(let k=j;k<j+9;k+=3){
    const pos=[data.v[k]+x,data.v[k+1]+z,data.v[k+2]-y];
    const rgb=data.coloredFaces[j/9]?Buffer.from(data.colors.subarray(k,k+3)).toString('hex'):'-';
    row.push(pos.join(',')+'='+rgb)
   }
   list.push(row.sort().join('|'))
  }
  return list.sort()
 }
 vm.runInNewContext('stock=prism(plane,[[-30,-18],[30,-18],[30,18],[-30,18]],0,10)',s);
 for(const p of s.stock)p.face.owner=1;
 s.bodyColors.set(1,'#55B3E6');
 const plate=await output();checkPlate(plate,'初回出力');
 edit(plate);checkPlate(await output(),'編集用ボディの再出力');
 s.stage='stl';s.mesh={...plate,name:'plate.3mf'};checkPlate(await output(),'プレビューの再出力');

 // Three separate bodies, including explicit pink next to an unpainted face.
 const v=Float32Array.from([...plate.v,...plate.v,...plate.v],(n,k)=>n+(k%3?0:80*(Math.floor(k/108)-1)));
 const data={...plate,v,ranges:[[0,108],[108,216],[216,324]],colors:new Uint8Array(v.length),coloredFaces:[]};
 data.colors.set(plate.colors);data.coloredFaces.push(...plate.coloredFaces);
 data.colors.set([255,0,0,0,255,0,0,0,255],216);
 data.colors.set([255,189,209,255,189,209,255,189,209],225);
 data.coloredFaces[24]=data.coloredFaces[25]=true;
 s.mesh={...data,name:'mix.3mf'};
 const preview=await output();
 edit(preview);
 const edited=await output();
 for(const result of [preview,edited]){
  assert.equal(result.ranges.length,3);
  for(let i=0;i<3;i++)assert.deepEqual(faces(result,i),faces(data,i),'ボディ'+(i+1)+'の頂点と色の対応')
 }
 s.picked.add(3);
 // Force winding correction, carrying each color with its original vertex.
 for(const p of s.stock.filter(p=>p.face.owner===3)){p.v.reverse();p.rgb?.reverse()}
 const selected=await output();
 assert.equal(selected.ranges.length,1);assert.deepEqual(faces(selected,0),faces(data,2));
 s.bodyColors.set(3,'#123456');
 const painted=await output();
 assert.equal(painted.coloredFaces.filter(Boolean).length,12);
 assert(painted.colors.every((n,i)=>n===[18,52,86][i%3]));
 s.picked=new Set([2]);
 const plain=await output();assert.equal(plain.colors,null,'未着色ボディに色が付きました。');
 // An extra vertex on a long edge makes the exporter subdivide the triangle.
 // The color on the other side of the edge must not leak into the new corners.
 const face={n:[0,1,0],owner:2},a=[0,0,0],b=[6,0,0],m=[3,0,0];
 s.stock=[{face,v:[a,b,[0,0,-6]],rgb:[[240,0,0],[0,240,0],[0,0,240]]},
          {face,v:[m,a,[0,0,3]]}];
 const split=await output();
 assert.equal(split.coloredFaces.filter(Boolean).length,4);
 const subdivided=faces(split,0).filter(row=>!row.includes('=-'));
 assert(subdivided.every(row=>row.includes('2,0,-2=505050')),'分割した三角形の重心の色');
 assert.equal(subdivided.filter(row=>row.includes('3,0,0=787800')).length,2,'分割した辺の中点の色');
 return '青い板の12面と寸法、編集とプレビュー、複数ボディ・頂点色・未着色・選択と塗り替え'
}
module.exports={'3MFの読み込み・再出力時の色の保持':test3MF};
if(require.main===module)require('./regression.cjs').run(module.exports);
