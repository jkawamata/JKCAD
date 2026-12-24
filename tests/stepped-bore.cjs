// node tests/stepped-bore.cjs [JK_CAD_...html]
const assert=require('node:assert/strict'),vm=require('node:vm');
const profileFixture=require('./profile-fixture.cjs');

function testSteppedBore(source){
 const create=profileFixture(source),{file,block}=source;
 const code=[
  block('function liftDirection(','function throughLength('),
  block('function validDepth(',"$('height').onfocus"),
  block('function processDepth(',"$('height').oninput"),
  block("$('through').onchange=",'function project(v)'),
  block('function exportGeometry(','// Uncompressed ZIP entries'),
  block('function parseSTL(','let displayMode='),
  block('function editableShells(','// Keep reference triangles'),
  // Check the real confirmation button state, without a canvas.
  "function draw(){const spinning=false,sk=false,pull=stage==='pull',cut=stage==='cut';",
  block("$('height').disabled=cut&&","if(pull||cut){"),
  '}'
 ].join('\n');
 function fixture(){
  const s=create({onGround:true,centers:[]});
  Object.assign(s,{TextEncoder,TextDecoder,Blob:class{constructor([bytes]){this.bytes=bytes}},
   liftValid:()=>true,panel:{hidden:false},warnBeforeMachining:()=>false,
   yaw:0,pitch:0,roll:0,moveView:(target,pivot,into,done)=>done()});
  for(const id of ['height','boreSize']){
   const field=s.$(id);
   Object.assign(field,{value:'',validity:{valid:true},reportValidity:()=>true,
    setCustomValidity(message){this.validity.valid=!message}});
   Object.defineProperty(field,'valueAsNumber',{
    get(){return this.value===''?NaN:Number(this.value)},
    set(v){this.value=String(v)}
   })
  }
  vm.runInContext(code,s,{filename:file});
  function raise(mode,corner,amount,top){
   s.activate({mode,p:corner});
   s.command('raise');assert.equal(s.stage,'pull',s.message);
   assert(s.build(amount),s.message);
   s.commitPart(true);assert.equal(s.stage,'body',s.message);
   s.face=s.stock.find(p=>p.face.n[1]===1&&p.v[0][1]===top).face;
   s.stage='hole'
  }
  // The ellipse just touches the front and back of the narrower lower block.
  raise('rect',[[-37.5,-35],[37.5,35]],60,60);
  raise('circle',[[0,0],[79.057,0]],55,115);
  assert.equal(new Set(s.stock.map(p=>p.face.owner)).size,1);
  s.activate({mode:'ellipse',p:[[0,0],[70,35]]});
  s.command('bore');assert.equal(s.stage,'cut',s.message);
  return s
 }
 function checkEllipse(s,parts,minor){
  const loops=s.slice(parts,90);
  assert.equal(loops.length,2,'円柱の断面の輪郭数');
  const inner=loops.find(l=>Math.abs(l.size[0]-140)<1e-5);
  assert(inner&&Math.abs(inner.size[1]-minor)<1e-5,'楕円の寸法が不正です。');
  assert(Math.hypot(...inner.mid)<1e-5,'楕円が移動しました。')
 }
 for(const through of [false,true]){
  const s=fixture(),$=s.$,box=$('through'),field=$('height');
  const stock=s.stock,history=s.history.length,points=JSON.stringify(s.p);
  assert(s.changeDepth(55),'接合面までの穴あけに失敗しました。');
  const preview=s.preview;
  checkEllipse(s,preview,70);
  assert.equal(s.slice(preview,55).length,1,'下の角柱が先に削られました。');
  if(through){box.checked=true;box.onchange()}
  else assert.equal(s.changeDepth(80),false);
  assert.equal(s.depth,55);assert.equal(s.preview,preview);
  assert.equal(s.stock,stock);assert.equal(s.history.length,history);
  assert.equal(box.checked,false);assert.equal($('next').disabled,true);
  const message=$('pullError').textContent;
  assert.match(message,/肉厚が0/);assert.match(message,/55\s*mm/);
  assert.match(message,through?/貫通/:/80\s*mm/);
  assert.equal($('boreSizeFix').hidden,false,'楕円を調整できません。');
  assert.match($('boreSizeLabel').textContent,/縦/);
  assert.equal($('boreSize').valueAsNumber,70);
  const lines=vm.runInContext('cutContactLines',s);
  assert.equal(lines.length,2,'前後の接触線');
  for(const z of [-35,35]){
   const line=lines.find(l=>l.every(v=>Math.abs(v[0])<1e-6&&Math.abs(v[2]-z)<1e-6));
   assert(line,'角柱の接触位置に印がありません。');
   const y=line.map(v=>v[1]);
   assert(Math.abs(Math.max(...y)-60)<1e-6&&Math.abs(Math.min(...y)-(through?0:35))<1e-6,'接触線の高さ')
  }
  // Retrying with no change must keep both the last preview and the rejected request.
  $('boreRetry').onclick();
  assert.equal(s.depth,55);assert.equal(s.preview,preview);
  assert.equal(s.stock,stock);assert.equal(s.history.length,history);
  assert.equal($('boreSizeFix').hidden,false);assert.equal($('next').disabled,true);
  assert.equal($('pullError').textContent,message);assert.equal(box.checked,false);
  assert.equal(vm.runInContext('cutContactLines.length',s),2);
  const minor=through?72:68;
  $('boreSize').valueAsNumber=minor;
  assert.equal(JSON.stringify(s.p),points,'再計算前にスケッチが変化しました。');
  $('boreRetry').onclick();
  assert.equal(s.depth,through?115:80,$('pullError').textContent);
  assert.equal(field.valueAsNumber,s.depth);assert.equal(box.checked,through);
  assert.equal(field.disabled,through);assert.equal($('next').disabled,false);
  assert.equal($('boreSizeFix').hidden,true);assert.equal($('pullError').hidden,true);
  assert.equal(vm.runInContext('cutContactLines.length',s),0);
  assert.equal(s.stock,stock,'確定前にボディが変化しました。');
  checkEllipse(s,s.preview,minor);
  $('next').onclick({});assert.equal(s.stage,'body',$('pullError').textContent);
  checkEllipse(s,s.stock,minor);s.checkCutBoundary(s.stock);
  assert.equal(s.slice(s.stock,35.1).length,through?4:2,'穴底の直上の断面');
  assert.equal(s.slice(s.stock,34.9).length,through?4:1,'穴底の直下の断面');
  const {bytes}=s.binarySTL([s.exportGeometry(s.stock)]);
  const data=s.parseSTL(bytes),[x,y,z]=data.sourceCenter;
  assert.equal(s.editableShells(data,0,data.v.length,[x,z,-y]).length,1,'STL再読込')
 }
 return '円柱から角柱に届く楕円穴、前後の接触線と55 mmの保持、短径68 mmで深さ80 mm、72 mmで貫通、STL再読込'
}
module.exports={'段付きボディの穴あけ寸法の再計算':testSteppedBore};
if(require.main===module)require('./regression.cjs').run(module.exports);
