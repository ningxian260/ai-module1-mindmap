
const fs = require('node:fs');
const vm = require('node:vm');
function section(source,start,end){const a=source.indexOf(start),b=source.indexOf(end,a+start.length);if(a<0||b<0)throw Error('Missing source boundary: '+start);return source.slice(a,b);}
function replace(source,from,to){if(!source.includes(from))throw Error('Missing expected source: '+from.slice(0,70));return source.replace(from,to);}
function notesOnly(source){
 const sections=section(source,'const sections=[','// 每個知識點');
 const notes=section(source,'const noteTree=','const originalPages=');
 const pages=section(source,'const originalPages=','// All visible note text');
 const sourcePopup=section(source,'const showPage=','function closeTreePop');
 const closePopup=section(source,'function closeTreePop','function goExplain');
 const chapter=section(source,'function treeSection','function drawTreeLines').replace('${count}/${all.length} 筆記已講解','${all.length} 條筆記');
 const lines=section(source,'function drawTreeLines','function restoreTree');
 let map=section(source,'function map(){const all=visible()', '// The source/explanation popup');
 map=replace(map,' · ▶ 每條筆記均有獨立費曼式圖解頁',' · 完整筆記');
 map=map.replace(/<div class="small" style="margin-top:9px">筆記進度[\s\S]*?<\/div><div class="progress">[\s\S]*?<\/div>/,'');
 map=replace(map,' · 獨立費曼解說頁 · 保留 ${all.length} 項教學演示','');
 map=replace(map,'<span>▶ 教學解說（與筆記分開）</span><span>✓ 已講解</span>','');
 map=replace(map,'；動畫、教學比喻及試題為延伸教學','');
 map=replace(map,'純筆記模式隱藏動畫入口，方便截圖','純筆記模式方便截圖');
 const barStart=map.indexOf(';bar.innerHTML='),barEnd=map.indexOf('\n const refresh=',barStart);
 if(barStart<0||barEnd<0)throw Error('Missing map toolbar boundary');
 map=map.slice(0,barStart)+";bar.innerHTML='';"+map.slice(barEnd);
 map=replace(map,"app.querySelectorAll('[data-note]').forEach(b=>b.onclick=()=>selectExplain(...b.dataset.note.split('-').map(Number)));",'');
 map=replace(map,"$('reset').onclick=reset;$('next').onclick=()=>{if(next)selectExplain(...next.k.split('-').map(Number))};",'');
 const runtime=`
 const app=document.getElementById('app'),bar=document.getElementById('bar');
 const $=id=>document.getElementById(id);
 const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 let mode='all';try{mode=JSON.parse(localStorage.getItem('ai-m1-progress-v3')||'{}').mode||'all'}catch{}
 const save=()=>{try{const state=JSON.parse(localStorage.getItem('ai-m1-progress-v3')||'{}');localStorage.setItem('ai-m1-progress-v3',JSON.stringify({...state,mode}))}catch{}};
 const visible=()=>[],done=new Set(),noteDone=new Set();
 let treeChapter=-1,treeClean=false,treeOverview=false,treeScale=1,treeReturn=null,treeResize=null;
 const noteKey=(si,gi,ni)=>si+'-'+gi+'-'+ni;
 const noteList=()=>noteTree.flatMap((gs,si)=>gs.flatMap((g,gi)=>g.notes.map((n,ni)=>({n,k:noteKey(si,gi,ni)})))).filter(x=>mode==='all'||!x.n.h);
 function treeLeaf(n,si,gi,ni){const k=noteKey(si,gi,ni);const source=(a,p)=>p&&p!=='–'?'<button data-source="'+a+':'+p.split('–')[0]+'" title="查看官方教材原頁">'+(a==='j'?'初':'高')+' p.'+p+'</button>':'';return '<div class="tree-leaf" id="leaf-'+k+'" data-parent="group-'+si+'-'+gi+'" data-side="'+(treeChapter===-1&&si<2?'L':'R')+'" data-color="'+sections[si].c+'"><div class="leaf-body"><span class="leaf-title">'+esc(n.t)+'：</span><span class="leaf-text">'+esc(n.text)+'</span><div class="leaf-sources">'+(n.h?'<span class="high">高中補充</span>':'')+source('j',n.j)+source('s',n.s)+'</div></div></div>'}
 function restoreTree(){}
 function render(){map()}
 function full(){if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen?.()}
 `;
 const wiring=`
 $('mapBtn').onclick=()=>{treeChapter=-1;render();window.scrollTo(0,0)};
 $('fullBtn').onclick=full;
 $('helpBtn').onclick=()=>{$('help').hidden=false};$('closeHelp').onclick=()=>{$('help').hidden=true};
 document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeTreePop();$('help').hidden=true;return}if(e.altKey||e.ctrlKey||e.metaKey||e.target.closest('input,textarea,select'))return;if(e.key.toLowerCase()==='f')full();if(e.key.toLowerCase()==='m'){treeChapter=-1;render()}});
 window.addEventListener('resize',()=>requestAnimationFrame(drawTreeLines));
 render();
 `;
 const code=sections+notes+pages+runtime+sourcePopup+closePopup+chapter+lines+map+wiring;
 new vm.Script(code);
 let html=source.slice(0,source.indexOf('<script>'));
 html=html.replace(/<button id="libraryBtn">.*?<\/button>/,'');
 const help='<article><h2>筆記操作說明</h2><p>點擊章節放大筆記；切換完整筆記或概念總覽。使用 −／＋ 縮放，並可列印或截圖。</p><p>初高中共同／全部（含高中）切換筆記範圍。點擊頁碼查看官方教材原頁。</p><p>M 返回總圖；F 切換全屏；Escape 關閉教材原頁。</p><button class="primary" id="closeHelp">返回筆記</button></article>';
 html=html.replace(/(<div class="modal" id="help" hidden>)[\s\S]*?<\/article><\/div>/,'$1'+help+'</div>');
 html=html.replace(' · 教學改編',' · 原教材筆記');
 if(!html.includes('id="app"'))throw Error('Missing note host');
 return html+'<script>'+code+'</script></body></html>';
}
if(require.main===module){
 const page='public/index.html';
 const before=fs.readFileSync(page,'utf8');
 const after=notesOnly(before);
 fs.writeFileSync(page,after);
 fs.mkdirSync('public/module2',{recursive:true});
 fs.copyFileSync('module2.html','public/module2/index.html');
 require('./module2-build.cjs');
 console.log('Built notes-only modules; removed explanation pages.');
}
module.exports={notesOnly};

