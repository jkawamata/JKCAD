// node tests/new-design.cjs [JK_CAD_...html]
// Use the application's actual menu, reset, redraw, storage and restoration paths.
const assert=require('node:assert/strict'),vm=require('node:vm');
async function testNewDesign({file,block}){
 const script=block('const $=id=>document.getElementById(id),c=', '\nresize();\n})();');
 const idle=()=>new Promise(done=>setImmediate(done));
 const noop=()=>{};
 let record;
 function database(){
  // Requests finish after their handlers have been installed, as in IndexedDB.
  const request=result=>{
   const req={result};queueMicrotask(()=>req.onsuccess());return req
  };
  return {close:noop,transaction(){
   const tx={abort(){tx.aborted=true;tx.onabort()},objectStore:()=>({
    openCursor:()=>request(record),
    getKey(){
     const req=request(record?.key);
     queueMicrotask(()=>{if(!tx.aborted)tx.oncomplete()});return req
    },
    clear(){record=undefined},put(value,key){record={key,value}}
   })};
   return tx
  }}
 }
 async function start(){
  const nodes=new Map();
  function el(id){
   if(nodes.has(id))return nodes.get(id);
   const node=new Proxy({id,hidden:true,open:false,disabled:false,checked:false,value:'',textContent:'',
    dataset:{},style:{setProperty:noop,removeProperty:noop},children:[],childNodes:[],
    classList:{contains:()=>false,add:noop,toggle:noop,remove:noop},
    clientWidth:1000,clientHeight:800,getContext:kind=>el('ctx'+kind),
    getBoundingClientRect:()=>({x:0,y:0,top:0,left:0,width:1000,height:800,right:1000,bottom:800}),
    measureText:()=>({width:80}),contains:()=>false,closest:()=>null,getAttribute:()=>'',
    parentElement:id==='parent'?null:el('parent'),cloneNode:()=>el('clone'+id),querySelector:q=>el(id+q),querySelectorAll:()=>[],
    showModal(){this.open=true},close(){this.open=false;this.onclose?.()},
    click(){if(!this.disabled)this.onclick?.({target:this})}
   },{get:(o,k)=>k in o?o[k]:noop});
   nodes.set(id,node);return node
  }
  const document={body:el('body'),documentElement:el('html'),title:'JKCAD',fonts:el('fonts'),
   getElementById:el,createElement:el,createElementNS:(_,tag)=>el(tag),addEventListener:noop,
   querySelectorAll:()=>[],querySelector:q=>q==='dialog[open]'?[...nodes.values()].find(n=>n.open)||null:el(q)};
  const db=database();
  const s={document,TextEncoder,TextDecoder,URL,Blob,performance,structuredClone,
   addEventListener:noop,removeEventListener:noop,setTimeout:noop,setInterval:noop,clearTimeout:noop,
   requestAnimationFrame:noop,cancelAnimationFrame:noop,MutationObserver:class{observe(){}},ResizeObserver:class{observe(){}},Option:class{},
   innerWidth:1000,innerHeight:800,devicePixelRatio:1,navigator:{userAgent:''},
   getComputedStyle:()=>({getPropertyValue:()=>''}),matchMedia:()=>({matches:false}),
   confirm:()=>false,showCadWarning:noop,IDBKeyRange:{lowerBound:noop},
   indexedDB:{open(){const req={result:db};queueMicrotask(()=>req.onsuccess());return req}}};
  s.window=s;
  vm.runInNewContext(script+`
   w=1000;t=800;s=1;
   this.sketchTest=()=>{stage='sketch';solid=false;p=[[0,0],[12,7]];identifyProject('試作.jkcad',{});return flushRecovery()};
   this.bodyTest=()=>{
    stage='body';stock=prism(plane,[[0,0],[8,0],[8,5],[0,5]],0,4);mesh={parts:stock};
    nextPart=2;for(const part of stock)part.face.owner=1;
    undoList.push({});redoList.push({});history.push({parts:stock});drafts.set('ground',{});
    references=[{}];picked.add(1);bodyColors.set(1,'#123456');joinedIds.add(1);
    four=true;sectionOn=true;makeSeparate=true;h=20;depth=10;liftAngles=[20,0];
    preparedProfiles=[{}];letters={};revolution={};chainStart={};$('model').hidden=false
   };
   this.state=()=>[stage,p.length,stock.length,drafts.size,history.length,undoList.length,redoList.length,
    picked.size,references.length,bodyColors.size,nextPart,projectName,!!projectHandle,sectionOn,four,makeSeparate,
    h,depth,liftAngles[0],!!(preparedProfiles||letters||revolution||chainStart),!!mesh,joinedIds.size];
  `,s,{filename:file,timeout:4000});
  await idle();return {...s,el}
 }
 const clean=['ground',0,0,0,0,0,0,0,0,0,1,'',false,false,false,false,0,0,0,false,false,0];
 const first=await start();
 await first.sketchTest();await idle();assert(record?.value.blob,'自動保存されていません');
 const s=await start(),{el}=s;
 assert.equal(s.state()[0],'sketch','前回のスケッチを復元できません');
 const before=[...s.state()],saved=record;
 el('new').click();assert(el('newDesignBox').open,'ブラウザが確認を抑止しても確認画面が必要です');
 el('newDesignCancel').click();assert.deepEqual([...s.state()],before);assert.equal(record,saved);
 el('new').click();el('newDesignConfirm').click();await idle();
 assert.deepEqual([...s.state()],clean);assert.equal(record,undefined,'退避データが残っています');
 const fresh=await start();
 assert.deepEqual([...fresh.state()],clean,'再起動後に古い設計が戻りました');
 fresh.bodyTest();fresh.el('new').click();fresh.el('newDesignConfirm').click();await idle();
 assert.deepEqual([...fresh.state()],clean);assert(fresh.el('model').hidden);
 assert.equal(fresh.el('projectName').textContent,'無題');
 fresh.el('new').click();assert(!fresh.el('newDesignBox').open);
 return '確認の抑止、キャンセル、復元したスケッチと立体の初期化、退避データの削除、再起動'
}
module.exports={'新規作成':testNewDesign};
if(require.main===module)require('./regression.cjs').run(module.exports);
