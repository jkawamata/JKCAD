// node tests/regression.cjs [JK_CAD_...html] — no external packages required.
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');

function latestBeta(){
 const root=path.resolve(__dirname,'..');
 const files=fs.readdirSync(root).filter(name=>/^JK_CAD_V\d+\.\d+_beta\.html$/.test(name));
 if(!files.length){
  // GitHub Pages publishes a single HTML file without the version suffix.
  const published=path.join(root,'JK_CAD.html');
  if(fs.existsSync(published))return published;
  throw Error('JKCAD のベータ版または JK_CAD.html が見つかりません。');
 }
 return path.join(root,files.sort((a,b)=>a.localeCompare(b,'en',{numeric:true})).at(-1));
}

// Read once so every suite sees exactly the same revision, even during a save.
function loadSource(file){
 const html=fs.readFileSync(file,'utf8');
 const scripts=Array.from(html.matchAll(/<script>([\s\S]*?)<\/script>/g),m=>m[1]);
 if(!scripts.length)throw Error('JKCAD のスクリプトが見つかりません。');
 for(const script of scripts)new vm.Script(script,{filename:file});
 function block(first,last){
  const script=scripts.find(s=>s.includes(first));
  const a=script?.indexOf(first),b=script?.indexOf(last,a+first.length);
  if(!script||b<=a)throw Error('テスト対象の処理が見つかりません。 '+first+' ～ '+last);
  return script.slice(a,b)
 }
 return {file,block}
}

async function run(suites){
 let source;
 try{
  const file=process.argv[2]||latestBeta();
  console.log('JKCAD 自動検証　'+path.basename(file));
  source=loadSource(file);
 }catch(e){
  console.error('検証を開始できませんでした。'+e.message);
  process.exitCode=1;
  return
 }
 const results=[];
 let passed=0;
 for(const [name,test] of Object.entries(suites)){
  try{
   const detail=await test(source);
   results.push('合格　'+name+'\n　　　'+detail);
   passed++;
  }catch(e){
   process.exitCode=1;
   const at=e.stack?.split('\n').find(line=>line.includes('    at ')&&line.includes('.cjs:'));
   let message=e.message||String(e);
   if(e.code==='ERR_ASSERTION'&&e.operator==='strictEqual'){
    message=e.generatedMessage?'値が一致しません。':message.split('\n')[0];
    if(typeof e.expected==='number')message+='　期待値 '+e.expected+'、実測値 '+e.actual;
   }
   const location=at?.match(/([^/\\]+\.cjs:\d+):\d+\)?$/);
   results.push('不合格　'+name+'\n　　　'+message.slice(0,500)+(location?'　('+location[1]+')':''));
  }
 }
 console.log('\n'+results.join('\n\n'));
 console.log('\n結果　'+results.length+'項目中'+passed+'項目合格');
}

module.exports={run};
if(require.main===module)run({
 ...require('./rotated-dimensions.cjs'),
 ...require('./rotated-drafts.cjs'),
 ...require('./cut-selection.cjs'),
 ...require('./raise-selection.cjs'),
 ...require('./face-draft-raise.cjs'),
 ...require('./side-lift.cjs'),
 ...require('./boss-fillet.cjs'),
 ...require('./bored-boss-fillet.cjs'),
 ...require('./adjacent-fillet.cjs'),
 ...require('./body-carve.cjs'),
 ...require('./carve-split.cjs'),
 ...require('./zero-thickness.cjs'),
 ...require('./stepped-bore.cjs'),
 ...require('./history-render.cjs'),
 ...require('./new-design.cjs'),
 ...require('./3mf-colors.cjs'),
 ...require('./stl-bodies.cjs'),
 ...require('./section-start.cjs'),
 ...require('./toolbar.cjs'),
 ...require('./sketch-camera.cjs'),
 ...require('./sketch-plane.cjs')
});
