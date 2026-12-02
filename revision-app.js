'use strict';
const DATA=JSON.parse(document.getElementById('revision-data').textContent);
const $=id=>document.getElementById(id);
const node=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;};
const button=(text,fn,cls)=>{const n=node('button',text,cls);n.type='button';n.addEventListener('click',fn);return n;};
const palette=['#245f9b','#805a9a','#217d77','#ac6526','#44794a','#6e5b91','#9a5968'];
const state={module:Number(document.body.dataset.default)||2,section:null,grade:'junior',overview:false,zoom:1,clean:false};
try{const grade=localStorage.getItem('r1-revision-grade');if(['junior','senior','compare'].includes(grade))state.grade=grade;}catch{}
let previousFocus=null,resizeObserver=null;
function currentModule(){return DATA.modules.find(m=>m.id===state.module);}
function pageRange(grade,sid){const pages=DATA.sources[grade][sid].pages.map(p=>p.page);return pages.length===1?String(pages[0]):`${pages[0]}–${pages.at(-1)}`;}
function notesFor(section,grade=state.grade){
  const common=section.common.map(n=>({...n,grades:grade==='compare'?['junior','senior']:[grade],kind:'common'}));
  const variants=(grade==='compare'?['junior','senior']:[grade]).flatMap(g=>section[g].map(n=>({...n,grades:[g],kind:g})));
  // Keep a section's conceptual groups together even when grade-specific notes join them.
  const all=[...common,...variants];const groups=[...new Set(all.map(n=>n.group))];
  return groups.flatMap(group=>all.filter(n=>n.group===group));
}
function setHash(module,section){location.hash=section||`m${module}`;}
function readHash(){
  const hash=location.hash.slice(1);const match=/^([235])\.([1-7])$/.exec(hash),module=/^m([235])$/.exec(hash);
  if(match){const mid=Number(match[1]);if(DATA.modules.find(m=>m.id===mid)?.sections.some(s=>s.id===hash)){state.module=mid;state.section=hash;return;}}
  if(module){state.module=Number(module[1]);state.section=null;return;}
  state.section=null;
}
function openPopup(title,fill){previousFocus=document.activeElement;$('popupTitle').textContent=title;$('popupBody').replaceChildren();fill($('popupBody'));$('popup').hidden=false;$('closePopup').focus();}
function closePopup(){$('popup').hidden=true;previousFocus?.focus();}
function showSource(grade,sid){const source=DATA.sources[grade][sid];openPopup(`${grade==='junior'?'初中':'高中'}教材 · ${sid} · p.${pageRange(grade,sid)}`,body=>{
  body.append(node('p','下列為本節教材的文字擷取，保留原文供核對；筆記頁為提煉後重點。此處不是官方 PDF 頁面的圖片。','source-meta'));
  source.pages.forEach(p=>{const page=node('section',null,'source-page');page.append(node('h3',`教材第 ${p.page} 頁`),node('p',p.text,'tree-source-text'));body.append(page);});
});}
function help(){openPopup('筆記操作說明',body=>{
  ['切換模組二、三、五；點章節標籤可放大閱讀，筆記總圖返回本模組。','初中重點與高中重點分別整理自教材；對照模式只顯示一次共同筆記，版本差異會標明。','完整筆記顯示所有重點；概念總覽只顯示分支關係。−／＋調整比例，白色畫布可橫向捲動。','點初／高頁碼查看本節教材原文文字。圖解為學習示意，沒有延伸講解頁面。','純筆記模式隱藏操作區；按退出或 Escape 返回。列印依目前版本與章節範圍產生清晰的閱讀稿。','快捷鍵 M 返回總圖；F 全屏；Escape 關閉原文或退出截圖模式。'].forEach(t=>body.append(node('p',t)));
});}
function connect(n,parent,left,color){n.dataset.parent=parent;n.dataset.side=left?'L':'R';n.dataset.color=color;}
function drawLines(){
  const stage=$('treeStage'),svg=$('treeLines');if(!stage||!svg)return;
  const r=stage.getBoundingClientRect(),scale=r.width/stage.offsetWidth;if(!scale)return;
  svg.setAttribute('viewBox',`0 0 ${stage.offsetWidth} ${stage.offsetHeight}`);svg.replaceChildren();
  const pos=n=>{const b=n.getBoundingClientRect();return{x:(b.left-r.left)/scale,y:(b.top-r.top)/scale,w:b.width/scale,h:b.height/scale};};
  stage.querySelectorAll('[data-parent]').forEach(n=>{const parent=$(n.dataset.parent);if(!parent)return;const a=pos(parent),b=pos(n),left=n.dataset.side==='L';const x=left?a.x:a.x+a.w,end=left?b.x+b.w:b.x,y=a.y+a.h/2,ey=b.y+b.h/2,mid=(x+end)/2;
    const p=document.createElementNS('http://www.w3.org/2000/svg','path');p.setAttribute('d',`M ${x} ${y} H ${mid} V ${ey} H ${end}`);p.setAttribute('stroke',n.dataset.color);p.setAttribute('fill','none');p.setAttribute('stroke-opacity','.57');p.setAttribute('stroke-width','1.45');svg.append(p);
  });
}
function figure(section){
  const id=section.id;let caption='',labels=[];
  if(id==='2.1'){caption='包含關係';labels=['AI 人工智能','ML 機器學習','DL 深度學習','LLM 大型語言模型'];}
  else if(id==='2.3'){caption='生命週期概括';labels=['定義問題','資料準備','訓練與調參','獨立測試','部署','監察與重訓'];}
  else if(id==='3.1'){caption='自回歸生成示意';labels=['先前序列','候選機率','選取 Token','加入序列再預測'];}
  else if(id==='3.5'){caption='有證據的回答';labels=['文件','檢索相關段落','依據內容生成','來源核對'];}
  else if(id==='5.4'){caption='應對順序';labels=['停止參與','不轉發','保存必要證據','求助'];}
  else if(id==='5.7'){caption='主張的證據關係';labels=['主張','支持證據','原始來源','限制與不確定性'];}
  else if(id!=='2.5')return null;
  const f=node('figure',null,'mini-figure');f.append(node('figcaption',id==='2.5'?'混淆矩陣：列為實際，欄為預測':caption));
  if(id==='2.5'){
    const table=node('table');const rows=[['實際／預測','正例','負例'],['正例','TP 找對','FN 漏報'],['負例','FP 誤報','TN 排除正確']];
    rows.forEach((row,i)=>{const tr=node('tr');row.forEach((text,j)=>tr.append(node(i===0||j===0?'th':'td',text,(i===1&&j===2)||(i===2&&j===1)?'error':'')));table.append(tr);});f.append(table);
  }else{const band=node('div',null,id==='2.1'?'relation-bands':'relation-strip');labels.forEach((t,i)=>band.append(node('span',id==='2.1'?t:`${i+1}. ${t}`)));f.append(band);}
  f.append(node('div','依本節筆記繪製；用作關係或流程示意。','caption'));return f;
}
function chapterTree(section,index,left){
  const notes=notesFor(section),color=palette[index%palette.length],chapter=node('div',null,'tree-chapter');chapter.style.setProperty('--tc',color);chapter.style.setProperty('--tt',color+'14');
  const sec=button('',()=>setHash(state.module,section.id),'tree-section');sec.id='sec-'+section.id;sec.append(node('span',section.id,'secno'),node('span',state.grade==='senior'?section.seniorTitle:section.title),node('small',`${notes.length} 條重點 · 放大`));
  if(section.priority)sec.append(node('span','R1 優先重點','priority'));connect(sec,'treeRoot',left,color);
  const groups=node('div',null,'tree-groups');
  [...new Set(notes.map(n=>n.group))].forEach((name,gi)=>{
    const group=node('div',null,'tree-group'),label=button(name,()=>{if(state.overview){state.overview=false;render();}},'tree-group-name');label.id=`g-${section.id}-${gi}`;connect(label,sec.id,left,color);
    const leaves=node('div',null,'tree-leaves');
    if(gi===0){const fig=figure(section);if(fig)leaves.append(fig);}
    notes.filter(n=>n.group===name).forEach((n,ni)=>{
      const leaf=node('div',null,'tree-leaf');leaf.id=`n-${section.id}-${gi}-${ni}`;connect(leaf,label.id,left,color);
      const body=node('div',null,'leaf-body');body.append(node('span',n.title+'：','leaf-title'),node('span',n.text,'leaf-text'));
      const sources=node('div',null,'leaf-sources');
      if(state.grade==='compare')sources.append(node('span',n.kind==='common'?'共同重點':n.kind==='junior'?'初中重點':'高中重點','grade-label'+(n.kind==='senior'?' high':'')));
      n.grades.forEach(g=>{const b=button(`${g==='junior'?'初':'高'} p.${pageRange(g,section.id)}`,()=>showSource(g,section.id));b.setAttribute('aria-label',`${g==='junior'?'初中':'高中'}本節教材原文 ${section.id}`);sources.append(b);});
      body.append(sources);leaf.append(body);leaves.append(leaf);
    });group.append(label,leaves);groups.append(group);
  });chapter.append(sec,groups);return chapter;
}
function render(){
  const m=currentModule();document.title=`${m.label}｜R1 重點筆記樹`;$('brand').textContent=m.english+' / R1';$('eyebrow').textContent=`MODULE 0${m.id} / 重點筆記樹`;
  $('title').textContent=m.id===3&&state.grade==='senior'?'大型語言模型與 Transformer 架構':m.title;
  $('intro').textContent=`${m.sections[0].id}–${m.sections.at(-1).id} 完整收錄 · 整理後重點 · 可截圖複習`;
  $('modules').replaceChildren();const first=node('a','模組一');first.href=location.protocol==='file:'?'https://ai-module1-mindmap.vercel.app/':'/';$('modules').append(first);
  DATA.modules.forEach(mod=>{const b=button(mod.label,()=>setHash(mod.id,null));b.setAttribute('aria-pressed',state.module===mod.id);$('modules').append(b);});
  document.querySelectorAll('[data-grade]').forEach(b=>{b.classList.toggle('active',b.dataset.grade===state.grade);b.setAttribute('aria-pressed',b.dataset.grade===state.grade);});
  $('sections').replaceChildren();const all=button('模組全圖',()=>setHash(m.id,null));all.setAttribute('aria-pressed',!state.section);$('sections').append(all);
  m.sections.forEach(s=>{const b=button(`${s.id} ${(state.grade==='senior'?s.seniorTitle:s.title)}`,()=>setHash(m.id,s.id));b.setAttribute('aria-pressed',state.section===s.id);$('sections').append(b);});
  $('detailed').setAttribute('aria-pressed',!state.overview);$('overview').setAttribute('aria-pressed',state.overview);
  const selected=m.sections.find(s=>s.id===state.section);const wrap=node('div',null,'tree-wrap'+(state.clean?' clean':''));wrap.id='treeWrap';
  const stage=node('div',null,'tree-stage'+(selected?' focused':'')+(state.overview?' overview':''));stage.id='treeStage';stage.style.zoom=state.zoom;
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.id='treeLines';svg.classList.add('tree-lines');svg.setAttribute('aria-hidden','true');stage.append(svg);
  const root=node('div',null,'tree-root');root.id='treeRoot';root.append(node('span',m.label),node('br'),node('span',m.id===2?'機器學習':m.id===3?'大型語言模型':'數據與倫理'),node('small',m.english),node('small','R1 · v5.1'));
  if(selected){const side=node('div',null,'tree-side');side.append(chapterTree(selected,m.sections.indexOf(selected),false));stage.append(root,side);}
  else{const left=node('div',null,'tree-side tree-left'),right=node('div',null,'tree-side'),split=Math.floor(m.sections.length/2);m.sections.forEach((s,i)=>(i<split?left:right).append(chapterTree(s,i,i<split)));stage.append(left,root,right);}
  wrap.append(stage);$('view').replaceChildren(wrap);$('status').textContent=`${(selected?[selected]:m.sections).reduce((sum,s)=>sum+notesFor(s).length,0)} 條重點`;
  $('fit').textContent=Math.round(state.zoom*100)+'%';document.body.classList.toggle('clean',state.clean);$('exitClean').hidden=!state.clean;$('exitClean').style.display=state.clean?'block':'none';
  resizeObserver?.disconnect();if(typeof ResizeObserver!=='undefined'){resizeObserver=new ResizeObserver(drawLines);resizeObserver.observe(stage);}
  requestAnimationFrame(drawLines);
}
function setZoom(value){state.zoom=Math.max(.35,Math.min(1.5,value));$('fit').textContent=Math.round(state.zoom*100)+'%';$('treeStage').style.zoom=state.zoom;requestAnimationFrame(drawLines);}
function preparePrint(){
  const m=currentModule(),host=$('print-content');host.replaceChildren();const selected=m.sections.filter(s=>!state.section||s.id===state.section);
  selected.forEach(s=>{const chapter=node('article',null,'print-section');chapter.append(node('h1',m.label+' · 重點筆記'),node('h2',s.id+' '+(state.grade==='senior'?s.seniorTitle:s.title)),node('p',`${state.grade==='junior'?'初中重點':state.grade==='senior'?'高中重點':'初高中對照'} · 依 R1 v5.1 教材整理，非逐字抄錄`,'source-meta'));let group='';notesFor(s).forEach(n=>{if(n.group!==group){group=n.group;chapter.append(node('h3',group));}const p=node('p',null,'print-note');p.append(node('strong',n.title+'：'),document.createTextNode(n.text),node('br'),node('small',(state.grade==='compare'?(n.kind==='common'?'共同重點':n.kind==='junior'?'初中重點':'高中重點')+' · ':'')+n.grades.map(g=>(g==='junior'?'初':'高')+' p.'+pageRange(g,s.id)).join('／')));chapter.append(p);});const fig=figure(s);if(fig)chapter.append(fig);host.append(chapter);});
}
async function fullscreen(){
  if(document.body.classList.contains('presentation')){document.body.classList.remove('presentation');$('fullscreen').textContent='全屏 F';return;}
  try{if(document.fullscreenElement)await document.exitFullscreen();else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();else throw Error('unavailable');}catch{document.body.classList.add('presentation');$('fullscreen').textContent='退出投影模式';}
}
document.querySelectorAll('[data-grade]').forEach(b=>b.addEventListener('click',()=>{state.grade=b.dataset.grade;try{localStorage.setItem('r1-revision-grade',state.grade);}catch{}render();}));
$('mapBtn').addEventListener('click',()=>setHash(state.module,null));$('helpBtn').addEventListener('click',help);$('closePopup').addEventListener('click',closePopup);
$('popup').addEventListener('click',e=>{if(e.target===$('popup'))closePopup();});
$('detailed').addEventListener('click',()=>{state.overview=false;render();});$('overview').addEventListener('click',()=>{state.overview=true;render();});
$('clean').addEventListener('click',()=>{state.clean=true;render();});$('exitClean').addEventListener('click',()=>{state.clean=false;render();});
$('minus').addEventListener('click',()=>setZoom(state.zoom-.1));$('plus').addEventListener('click',()=>setZoom(state.zoom+.1));$('fit').addEventListener('click',()=>setZoom(1));
$('print').addEventListener('click',()=>{preparePrint();window.print();});$('fullscreen').addEventListener('click',fullscreen);
window.addEventListener('beforeprint',preparePrint);window.addEventListener('afterprint',()=>$('print-content').replaceChildren());
document.addEventListener('fullscreenchange',()=>$('fullscreen').textContent=document.fullscreenElement?'退出全屏':'全屏 F');
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){closePopup();if(state.clean){state.clean=false;render();}return;}
  if(!$('popup').hidden){if(e.key==='Tab'){const items=[...$('popup').querySelectorAll('button,a[href]')];if(e.shiftKey&&document.activeElement===items[0]){e.preventDefault();items.at(-1)?.focus();}else if(!e.shiftKey&&document.activeElement===items.at(-1)){e.preventDefault();items[0]?.focus();}}return;}
  if(e.metaKey||e.ctrlKey||e.altKey||e.repeat||e.target.closest('input,textarea,select,[contenteditable]'))return;
  if(e.key.toLowerCase()==='m')setHash(state.module,null);if(e.key.toLowerCase()==='f')fullscreen();
});
window.addEventListener('resize',drawLines);window.addEventListener('hashchange',()=>{readHash();render();});
document.fonts?.ready.then(drawLines);readHash();render();
