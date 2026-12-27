// node tests/stl-bodies.cjs [JK_CAD_...html]
const assert=require('node:assert/strict'),vm=require('node:vm');

async function testSTL({file,block}){
 const noop=()=>{},controls={},$=id=>controls[id]??={};
 const s={$,visibleSketchDraft:noop,bodyShown:()=>true,references:[],Blob,TextEncoder,TextDecoder,stage:'body',picked:new Set(),pickKind:'body',bodyColors:new Map(),
  anim:false,drag:null,faceTilt:null,edgePreview:null,bodyChoice:null,sketch:()=>false,sectionVisible:()=>false,
  document:{createElement:()=>({click(){s.filename=this.download},remove:noop}),body:{append:noop}},setTimeout:noop,
  showDrawHint:message=>{s.hint=message},alert:message=>{throw Error(message)},URL:{createObjectURL:blob=>{s.output=blob}}};
 Object.assign(s,{projectName:'',exportName:''});
 vm.runInNewContext([
  block('const add=(a,b)=>','// Per-owner overrides'),block('function cross([x,y]','\n'),
  block('function enters(p,node)','// The sketch stays fixed'),
  block('function partEdges(','function stlEdges('),
  block('function checkBevelBoundary(','// At a step,'),block('function carveShell(','function endBodyChoice('),
  block('const zipTable=','function check3MF('),block('function parseSTL(','let displayMode='),
  block('function editableShells(','// Keep reference triangles'),
  block('function exportScope(','// Slice convex patches'),block('function chooseStlBodies(',"$('sectionSVG').onclick"),
  'this.plane=frame(Z);this.zipCRC=zipCRC;'
 ].join('\n'),s,{filename:file});
 function box(id,x,y,z){
  const parts=s.prism(s.plane,[[-x,-y],[x,-y],[x,y],[-x,y]],0,z);
  for(const p of parts)p.face.owner=id;
  return parts
 }
 async function save(id,mime){
  s.syncExport();s.output=null;assert(!$(id).hidden);$(id).onclick();
  assert.equal(s.output.type,mime);return s.output.arrayBuffer()
 }
 function read(bytes){
  const data=s.parseSTL(bytes),[x,y,z]=data.sourceCenter;
  return Array.from(data.ranges||[[0,data.v.length]],([a,b])=>{
   const bodies=s.editableShells(data,a,b,[x,z,-y]);
   assert.equal(bodies.length,1);
   const parts=bodies[0],size=s.bounds(parts.flatMap(p=>p.v)).size;
   const {triangles,vertices}=s.exportGeometry(parts);
   let volume=0;
   for(const tri of triangles){
    const [a,b,c]=tri.map(i=>vertices[i]);
    volume+=(a[0]*(b[1]*c[2]-b[2]*c[1])+a[1]*(b[2]*c[0]-b[0]*c[2])+a[2]*(b[0]*c[1]-b[1]*c[0]))/6
   }
   return [[...size],Math.round(volume)]
  })
 }
 // A flush through-tool and its plate share the entire bore wall.
 const plate=box(7,10,10,10),tool=box(3,4,2,10);
 const result=s.carveShell(plate.concat(tool),7,3),both=result.concat(tool);
 s.stock=both;
 const expected=[[[20,10,20],3680],[[8,10,4],320]];
 const stl=await save('exportSTL','model/stl');
 const n=new DataView(stl).getUint32(80,true);
 assert.equal(stl.byteLength,84+50*n);
 for(let i=0;i<n;i++)assert.equal(new DataView(stl).getUint16(132+i*50,true),0);
 assert.deepEqual(read(stl),expected,'型を残して全体出力したSTLの再読み込み');
 // Foreign / externally edited STL must not use stale boundaries.
 const modified=stl.slice(0);new Uint8Array(modified)[84]^=1;
 assert.equal(s.parseSTL(modified).ranges,undefined);
 const foreign=stl.slice(0);new Uint8Array(foreign,0,80).fill(0);
 assert.equal(s.parseSTL(foreign).ranges,undefined);
 s.stock=both.concat(box(9,30,30,30));
 s.bodyShown=f=>f.owner!==9;
 assert.deepEqual(read(await save('exportSTL','model/stl')),expected);
 s.bodyShown=f=>f.owner===3;
 assert.deepEqual(read(await save('exportSTL','model/stl')),[expected[1]]);
 s.bodyShown=()=>false;s.syncExport();assert($('exportSTL').disabled);
 s.output=null;s.saveModel('stl');assert.equal(s.output,null);
 s.bodyShown=()=>true;s.picked=new Set([7,3]);
 s.syncExport();assert($('exportSTL').hidden);assert(!$('exportBodies').hidden);
 s.saveModel('zip',new Set([7,3]));
 const stem=s.filename.slice(0,-4);
 if(s.suggestedFileStem)assert.match(s.filename,/^\d{4}_\d{2}_\d{2}_\d{4}_[A-Z]{4}\.zip$/);
 const zip=await s.output.arrayBuffer();
 const dv=new DataView(zip),end=zip.byteLength-22;
 assert.equal(dv.getUint32(end,true),0x06054b50);assert.equal(dv.getUint16(end+10,true),2);
 let central=dv.getUint32(end+16,true);
 for(const [i,id] of [7,3].entries()){
  assert.equal(dv.getUint32(central,true),0x02014b50);
  const pos=dv.getUint32(central+42,true),len=dv.getUint16(central+28,true);
  assert.equal(dv.getUint32(pos,true),0x04034b50);assert.equal(dv.getUint16(pos+8,true),0);
  const name=new TextDecoder().decode(new Uint8Array(zip,pos+30,len));
  assert.equal(name,(s.suggestedFileStem?stem:'JK_CAD')+'_Body_'+id+'.stl');
  const start=pos+30+len,bytes=zip.slice(start,start+dv.getUint32(pos+18,true));
  assert.equal(s.zipCRC(new Uint8Array(bytes)),dv.getUint32(central+16,true));
  assert.deepEqual(read(bytes),[expected[i]]);
  central+=46+len
 }
 assert.equal(central,end);
 s.picked.delete(3);assert.deepEqual(read(await save('exportSTL','model/stl')),[expected[0]]);
 assert(!$('exportBodies').hidden);
 assert.equal($('exportScope').textContent,'選択中（1ボディ）');
 // If all boundaries do not fit, never publish a partial / truncated table.
 s.picked.clear();s.stock=Array.from({length:36},(_,i)=>box(i+1,1,1,1)).flat();
 const many=s.parseSTL(await save('exportSTL','model/stl'));
 assert.equal(many.ranges,undefined);assert.equal(many.v.length,36*12*9);assert.match(s.hint,/ZIP/);
 return '保持した型と板を一括STLから個別に復元、選択ボディ別のZIP、板だけの出力、外部変更時の判定'
}
module.exports={'接触したボディのSTL出力と再読み込み':testSTL};
if(require.main===module)require('./regression.cjs').run(module.exports);
