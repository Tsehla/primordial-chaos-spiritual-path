(() => {
'use strict';
const KEY='primordial-reader-v1', themes=['classic','paper','midnight','forest'];
let state={version:1,theme:'classic',size:18,width:800,motion:false,pages:{},pins:[]};
try { const saved=JSON.parse(localStorage.getItem(KEY)); if(saved && saved.version===1) state={...state,...saved}; } catch {}
const path=location.pathname.split('/').pop()||'index.html';
document.documentElement.classList.toggle('reader-home',path==='index.html');
const allowed=['index.html','ancient.html','direct.html','etc.html'];
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(state));}catch{status('Browser storage unavailable. Export a backup to keep your progress.');}};
function apply(){document.documentElement.dataset.readerTheme=themes.includes(state.theme)?state.theme:'classic';document.documentElement.style.setProperty('--reader-size',state.size+'px');document.documentElement.style.setProperty('--reader-width',state.width+'px');document.documentElement.classList.toggle('reader-still',state.motion);}
apply();
addEventListener('DOMContentLoaded',()=>{
// Linkify only text nodes; existing links, code, and interactive content stay intact.
const readingRoot=document.querySelector('body > section')||document.getElementById('content');
if(readingRoot){
 const walker=document.createTreeWalker(readingRoot,NodeFilter.SHOW_TEXT,{
  acceptNode(node){return node.parentElement.closest('a,script,style,code,pre,textarea,input,button,summary,[contenteditable]')?NodeFilter.FILTER_REJECT:/https?:\/\//i.test(node.nodeValue)?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_REJECT;}
 });
 const nodes=[];while(walker.nextNode())nodes.push(walker.currentNode);
 for(const node of nodes){
  const text=node.nodeValue,pattern=/https?:\/\/[^\s<>"\u201c\u201d]+/gi;
  const fragment=document.createDocumentFragment();let end=0;
  for(const match of text.matchAll(pattern)){
   let url=match[0].replace(/[.,;:!?\u3002\uFF0C\uFF1B\uFF01\uFF1F]+$/u,'');
   // Keep balanced brackets inside a URL, but exclude surrounding prose punctuation.
   for(const [open,close]of [['(',')'],['[',']'],['{','}']]){
    while(url.endsWith(close)&&url.split(close).length>url.split(open).length)url=url.slice(0,-1);
   }
   try{const parsed=new URL(url);if(!['http:','https:'].includes(parsed.protocol)||!parsed.hostname)continue;}catch{continue;}
   fragment.append(document.createTextNode(text.slice(end,match.index)));
   const link=document.createElement('a');link.href=url;link.textContent=url;link.target='_blank';link.rel='noopener noreferrer';link.className='reader-text-url';fragment.append(link);
   end=match.index+url.length;
  }
  if(end){fragment.append(document.createTextNode(text.slice(end)));node.replaceWith(fragment);}
 }
}

const versionGroups=[...document.querySelectorAll('body > section .reading-version-group')];
const entries=[...document.querySelectorAll('section details:not(.reading-version-group)')];
const hash=s=>{let n=2166136261;for(const c of s)n=Math.imul(n^c.charCodeAt(0),16777619);return(n>>>0).toString(36);};
const duplicates=new Map();
entries.forEach(d=>{if(d.dataset.readerId){if(!d.id)d.id='reading-'+d.dataset.readerId;return;}const title=d.querySelector('summary')?.textContent.trim()||'Entry';const base=hash(title),count=duplicates.get(base)||0;duplicates.set(base,count+1);d.dataset.readerId=base+'-'+count;if(!d.id)d.id='reading-'+d.dataset.readerId;});
const shell=document.createElement('div');shell.id='reader-ui';shell.innerHTML=`<button id="reader-launch" aria-expanded="false" aria-controls="reader-panel">☷ <span>Reader</span></button><aside id="reader-panel" aria-label="Reading tools" hidden><header><div><small>MAKE YOURSELF AT HOME</small><h2>Your reading space</h2></div><button id="reader-close" aria-label="Close reading tools">✕</button></header><nav aria-label="Site navigation"><a href="index.html">Home</a><a href="ancient.html">Ancient</a><a href="direct.html">Direct</a><a href="etc.html">Etc.</a></nav><label>Atmosphere<select id="reader-theme"><option value="classic">Classic · original experience</option><option value="paper">Paper · warm & light</option><option value="midnight">Midnight · quiet & dark</option><option value="forest">Forest · soft & grounded</option></select></label><p class="reader-hint">Classic keeps the original page styling and backgrounds.</p><label>Text size <input id="reader-size" type="range" min="16" max="26" step="1"></label><label>Reading width <input id="reader-width" type="range" min="560" max="1100" step="20"></label><label class="reader-check"><input id="reader-motion" type="checkbox"> Quiet backgrounds</label><section class="reader-group"><h3>Your place</h3><p id="reader-progress"></p><button id="reader-resume">Continue reading</button><button id="reader-read">Mark current entry as read</button><button id="reader-pin">Pin current entry</button><button id="reader-collapse">Collapse all entries</button></section><section class="reader-group"><h3>Pinned for later</h3><ul id="reader-pins"></ul></section><section class="reader-group"><h3>Take your place with you</h3><p class="reader-hint">Saved on this browser. Export a backup, then import it on another device or copy of this site. Import replaces your saved reader data.</p><button id="reader-export">Export backup</button><label class="reader-import">Import backup<input id="reader-import" type="file" accept="application/json,.json"></label></section><p id="reader-status" role="status" aria-live="polite"></p></aside>`;
document.body.append(shell);
const classicToolbar=document.createElement('nav');
classicToolbar.id='reader-classic-toolbar';
classicToolbar.setAttribute('aria-label','Home and reading tools');
shell.prepend(classicToolbar);
const homeLink=document.getElementById('home-nav');
if(homeLink)classicToolbar.append(homeLink);
classicToolbar.append(document.getElementById('reader-launch'));
const classicContinue=document.createElement('button');classicContinue.id='reader-classic-continue';classicContinue.type='button';classicContinue.textContent='Continue ↗';classicContinue.title='Return to your saved reading position';
classicContinue.onclick=()=>{if(entries.length){restore();return;}const last=Object.entries(state.pages).filter(([key,p])=>key!=='index.html'&&allowed.includes(key)&&(p.anchor||p.y)).sort((a,b)=>(b[1].updatedAt||0)-(a[1].updatedAt||0))[0];if(last){location.href=last[0]+'?resume=1';}else{toggle(true);status('Choose a reading path to begin.');}};
const classicPins=document.createElement('button');classicPins.id='reader-classic-pins';classicPins.type='button';classicPins.textContent='◇ Pins';classicPins.title='Open your pinned entries';classicPins.onclick=()=>{if(state.pins.length>5){openPinTable();return;}toggle(true);$('pins').scrollIntoView({block:'center'});};
classicToolbar.append(classicContinue,classicPins);

const $=id=>document.getElementById('reader-'+id);
window.readerStatus=msg=>{$('status').textContent=msg;};
const page=()=>state.pages[path]||(state.pages[path]={open:[],read:[],y:0});
let restoring=true,current=null;
versionGroups.forEach(group=>{const saved=page().groups?.[group.dataset.readingVersion];if(typeof saved==='boolean')group.open=saved;});
function articleVisible(d){return !d.hidden&&(!d.closest('.reading-version-group')||d.closest('.reading-version-group').open&&!d.closest('.reading-version-group').hidden);}
function revealArticle(d){const group=d.closest('.reading-version-group');if(group){group.hidden=false;group.open=true;}d.hidden=false;}
function updateVersionGroups(filtering=false){versionGroups.forEach(group=>{const articles=entries.filter(d=>d.closest('.reading-version-group')===group);const matches=articles.filter(d=>!d.hidden);group.querySelector('.reading-version-count').textContent=filtering?matches.length+' matching':articles.length+' '+(articles.length===1?'entry':'entries');if(filtering){if(group.dataset.beforeFilterOpen===undefined)group.dataset.beforeFilterOpen=String(group.open);group.hidden=!matches.length;if(matches.length)group.open=true;}else{group.hidden=false;if(group.dataset.beforeFilterOpen!==undefined){group.open=group.dataset.beforeFilterOpen==='true';delete group.dataset.beforeFilterOpen;}}let empty=group.querySelector('.reading-version-empty');if(!articles.length&&!empty){empty=document.createElement('p');empty.className='reading-version-empty';empty.textContent='No entries here yet. New submissions go to V2 by default.';group.querySelector('.reading-version-entries').append(empty);}if(empty)empty.hidden=articles.length>0;});}
updateVersionGroups();
versionGroups.forEach(group=>group.addEventListener('toggle',()=>{if(!restoring){page().groups=Object.fromEntries(versionGroups.map(g=>[g.dataset.readingVersion,g.open]));save();update();}}));

function currentEntry(){return entries.filter(d=>articleVisible(d)&&d.getBoundingClientRect().top<innerHeight*.55).at(-1)||entries.find(articleVisible);}
function entryPercent(d){return page().read.includes(d.dataset.readerId)?100:Math.max(0,Math.min(100,Number(page().percent?.[d.dataset.readerId])||0));}
function refreshPercents(){entries.forEach(d=>{const badge=d.querySelector('.reading-percent');if(!badge)return;const value=entryPercent(d);badge.textContent=page().read.includes(d.dataset.readerId)?'✓ Read':value+'%';badge.setAttribute('aria-label',page().read.includes(d.dataset.readerId)?'Marked as read':value+' percent scrolled');badge.dataset.complete=String(value===100);});}
function recordPercents(){const p=page();p.percent=p.percent||{};entries.forEach(d=>{if(!d.open||!articleVisible(d))return;const box=d.getBoundingClientRect(),summary=d.querySelector('summary').getBoundingClientRect();if(box.bottom<=0||summary.bottom>=innerHeight)return;const bodyHeight=Math.max(1,box.bottom-summary.bottom);const value=Math.round(Math.max(0,Math.min(1,(innerHeight-summary.bottom)/bodyHeight))*100);p.percent[d.dataset.readerId]=Math.max(Number(p.percent[d.dataset.readerId])||0,value);});refreshPercents();}
function update(){refreshPercents();current=currentEntry();const p=page();const count=entries.filter(d=>p.read.includes(d.dataset.readerId)).length;const sidebarMeter=document.getElementById('sidebar-progress');if(sidebarMeter){sidebarMeter.value=entries.length?count/entries.length*100:0;document.getElementById('sidebar-progress-label').textContent=entries.length?`${count} of ${entries.length} entries read`:'A fresh place to begin';const title=current?.querySelector('summary')?.dataset.readerTitle||current?.querySelector('summary')?.textContent.trim();document.getElementById('sidebar-current').textContent=title?'Your current entry: '+title:'Choose a path and make yourself at home.';document.getElementById('layout-resume').disabled=!entries.length;}
const meter=$('progress-meter');if(meter)meter.value=count;$('progress').textContent=entries.length?`${count} of ${entries.length} entries marked read · ${Math.round(scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight)*100)}% through page`:'Choose a reading path above.';for(const id of ['read','pin'])$(id).disabled=!current;$('collapse').disabled=!entries.length;}
function capture(){if(restoring)return;const p=page();p.updatedAt=Date.now();p.y=scrollY;p.open=entries.filter(d=>d.open).map(d=>d.dataset.readerId);const d=currentEntry();if(d){p.anchor=d.dataset.readerId;p.offset=scrollY-(d.getBoundingClientRect().top+scrollY);}p.groups=Object.fromEntries(versionGroups.map(g=>[g.dataset.readingVersion,g.open]));recordPercents();save();update();}
function restore(reveal=true){const p=page();entries.forEach(d=>d.open=p.open.includes(d.dataset.readerId));const anchor=entries.find(d=>d.dataset.readerId===p.anchor);if(reveal&&anchor)revealArticle(anchor);requestAnimationFrame(()=>{scrollTo(0,anchor&&articleVisible(anchor)?anchor.getBoundingClientRect().top+scrollY+(p.offset||0):anchor?0:p.y||0);restoring=false;update();});}
function pins(){const list=$('pins');list.replaceChildren();if(!state.pins.length){const li=document.createElement('li');li.textContent='Pin an entry to find it here.';list.append(li);}state.pins.slice(0,5).forEach(pin=>{const li=document.createElement('li'),a=document.createElement('a'),b=document.createElement('button');a.textContent=pin.title;a.href=pin.path+'#'+pin.id;b.textContent='×';b.setAttribute('aria-label','Remove pin: '+pin.title);b.onclick=()=>{state.pins=state.pins.filter(p=>p!==pin);save();pins();};li.append(a,b);list.append(li);});if(state.pins.length>5){const li=document.createElement('li'),button=document.createElement('button');button.type='button';button.textContent='View all '+state.pins.length+' pins ↗';button.onclick=openPinTable;li.append(button);list.append(li);}}
function openPinTable(){
 let dialog=document.getElementById('reader-pin-table');
 if(!dialog){dialog=document.createElement('dialog');dialog.id='reader-pin-table';dialog.innerHTML='<header><div><small>YOUR READING LIBRARY</small><h2>Pinned entries</h2></div><button type="button" aria-label="Close pinned entries">✕</button></header><label class="pin-table-search">Search pins<input type="search" placeholder="Find a pinned entry…"></label><div class="pin-table-scroll"><table><thead><tr><th>Article</th><th>Path</th><th>Progress</th><th><span class="pin-table-sr">Actions</span></th></tr></thead><tbody></tbody></table><p class="pin-table-empty" role="status" hidden>No matching pins.</p></div>';document.body.append(dialog);dialog.querySelector('header button').onclick=()=>dialog.close();dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});dialog.querySelector('input').oninput=render;}
 function render(){const tbody=dialog.querySelector('tbody');tbody.replaceChildren();const query=dialog.querySelector('input').value.toLowerCase();let count=0;state.pins.filter(pin=>pin.title.toLowerCase().includes(query)).forEach(pin=>{count++;const row=document.createElement('tr'),title=document.createElement('td'),section=document.createElement('td'),progress=document.createElement('td'),actions=document.createElement('td'),a=document.createElement('a'),remove=document.createElement('button');a.href=pin.path+'#'+pin.id;a.textContent=pin.title;a.onclick=()=>{dialog.close();if(!$('panel').hidden)toggle(false);};title.append(a);section.textContent=({'ancient.html':'Ancient','direct.html':'Direct','etc.html':'Reflections'}[pin.path]||'Home');const p=state.pages[pin.path],id=pin.id.replace(/^reading-/,'');progress.textContent=p?.read?.includes(id)?'✓ Read':Math.round(p?.percent?.[id]||0)+'%';remove.type='button';remove.textContent='Remove';remove.setAttribute('aria-label','Remove pin: '+pin.title);remove.onclick=()=>{state.pins=state.pins.filter(p=>p!==pin);save();pins();render();};actions.append(remove);row.append(title,section,progress,actions);tbody.append(row);});dialog.querySelector('.pin-table-empty').hidden=count>0;}
 dialog.querySelector('input').oninput=render;dialog.querySelector('input').value='';render();dialog.showModal();
}

const toggle=open=>{$('panel').hidden=!open;$('launch').setAttribute('aria-expanded',String(open));(open?$('close'):$('launch')).focus();};
$('launch').onclick=()=>toggle($('panel').hidden);$('close').onclick=()=>toggle(false);addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('panel').hidden)toggle(false);});
for(const name of ['theme','size','width','motion']){const el=$(name);if(name==='motion')el.checked=state.motion;else el.value=state[name];el.onchange=()=>{state[name]=name==='motion'?el.checked:name==='theme'?el.value:Number(el.value);apply();save();};}
$('resume').onclick=()=>{restore();toggle(false);};
$('read').onclick=()=>{const d=currentEntry();if(!d)return;const p=page();if(!p.read.includes(d.dataset.readerId))p.read.push(d.dataset.readerId);save();update();status('Entry marked as read.');};
$('pin').onclick=()=>{const d=currentEntry();if(!d)return;if(!state.pins.some(p=>p.path===path&&p.id===d.id))state.pins.push({path,id:d.id,title:(d.querySelector('summary').dataset.readerTitle||d.querySelector('summary').textContent.trim())});save();pins();status('Entry pinned.');};
$('collapse').onclick=()=>{entries.forEach(d=>d.open=false);capture();};
$('export').onclick=()=>{capture();const url=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='primordial-reading-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
$('import').onchange=async e=>{try{const file=e.target.files[0];if(!file)return;if(file.size>2000000)throw Error();const s=JSON.parse(await file.text());if(s.version!==1||!themes.includes(s.theme)||!Number.isFinite(s.size)||s.size<16||s.size>26||!Number.isFinite(s.width)||s.width<560||s.width>1100||typeof s.motion!=='boolean'||!Array.isArray(s.pins)||!s.pages||typeof s.pages!=='object')throw Error();const pages={};for(const [k,p]of Object.entries(s.pages)){if(!allowed.includes(k)||!p||!Array.isArray(p.open)||!Array.isArray(p.read)||![...p.open,...p.read].every(x=>typeof x==='string')||!Number.isFinite(p.y)||p.y<0||p.offset!==undefined&&!Number.isFinite(p.offset)||p.anchor!==undefined&&typeof p.anchor!=='string')throw Error();if(p.percent!==undefined&&(!p.percent||typeof p.percent!=='object'||Array.isArray(p.percent)||!Object.values(p.percent).every(v=>Number.isFinite(v)&&v>=0&&v<=100)))throw Error();pages[k]=p;}if(!s.pins.every(p=>p&&allowed.includes(p.path)&&typeof p.id==='string'&&/^reading-[a-z0-9-]+$/.test(p.id)&&typeof p.title==='string'))throw Error();state={version:1,theme:s.theme,size:s.size,width:s.width,motion:s.motion,pages,pins:s.pins};save();location.reload();}catch{status('Could not import this file. Choose a valid reader backup.');}finally{e.target.value='';}};
entries.forEach(d=>d.addEventListener('toggle',()=>{if(!restoring)capture();}));
let timer;addEventListener('scroll',()=>{clearTimeout(timer);timer=setTimeout(capture,250);},{passive:true});addEventListener('pagehide',capture);document.addEventListener('visibilitychange',()=>{if(document.hidden)capture();});
function followHash(){const requested=location.hash.slice(1)||new URL(location.href).searchParams.get('article');const d=entries.find(d=>d.id===requested);if(d){revealArticle(d);d.open=true;requestAnimationFrame(()=>d.scrollIntoView());return true;}return false;}
// The enhanced layout is separate from the original page and hidden in Classic.
const layout=document.createElement('div');layout.id='reading-layout';layout.innerHTML=`<header class="reading-topbar"><a class="reading-brand" href="index.html"><img class="reading-mark" src="./media/starry-void.svg" alt="" width="48" height="48"><span>Primordial Chaos<small>A SPACE TO EXPLORE</small></span></a><div class="reading-toplinks"><a href="ancient.html">Ancient</a><a href="direct.html">Direct</a><a href="etc.html">Etc.</a></div></header><aside class="reading-sidebar"><span class="reading-eyebrow">YOUR EXPLORATION</span><nav aria-label="Reading paths"><a href="index.html"><span>⌂</span> Home</a><a href="ancient.html"><span>01</span> Ancient path</a><a href="direct.html"><span>02</span> Direct / Short-cut</a><a href="etc.html"><span>03</span> Other reflections</a></nav><div class="reading-sidecard"><span class="reading-eyebrow">YOUR READING JOURNEY</span><strong>A little further,<br>each time.</strong><div class="reading-side-progress"><span id="sidebar-progress-label">Your place is saved</span><progress id="sidebar-progress" max="100" value="0" aria-label="Reading progress"></progress></div><p id="sidebar-current">Choose a path and make yourself at home.</p><button id="layout-resume">Continue reading <span aria-hidden="true">↗</span></button></div><div class="reading-sidebottom"><span class="reading-eyebrow">YOUR SPACE</span><button id="layout-pins"><span class="sidebar-tool-icon" aria-hidden="true">◇</span> Pinned entries <span class="sidebar-tool-arrow" aria-hidden="true">↗</span></button><button id="layout-settings"><span class="sidebar-tool-icon" aria-hidden="true">☷</span> Appearance & backup <span class="sidebar-tool-arrow" aria-hidden="true">↗</span></button><small><span aria-hidden="true">●</span> Saved on this browser</small></div></aside>`;
document.body.prepend(layout);
const atmosphere=document.createElement('div');atmosphere.id='reader-atmosphere';atmosphere.setAttribute('aria-hidden','true');document.body.prepend(atmosphere);
if(path==='index.html'){
 const menu=document.createElement('button');menu.id='reader-home-menu';menu.type='button';menu.textContent='☰ Menu';menu.setAttribute('aria-expanded','false');menu.setAttribute('aria-controls','reading-layout');
 const setMenu=open=>{document.documentElement.classList.toggle('reader-home-menu-open',open);menu.setAttribute('aria-expanded',String(open));menu.textContent=open?'✕ Close menu':'☰ Menu';};
 menu.onclick=()=>setMenu(!document.documentElement.classList.contains('reader-home-menu-open'));
 addEventListener('keydown',e=>{if(e.key==='Escape'&&document.documentElement.classList.contains('reader-home-menu-open')){setMenu(false);menu.focus();}});
 shell.append(menu);
}

layout.querySelectorAll('a').forEach(a=>{if(a.getAttribute('href')===path){a.setAttribute('aria-current','page');}});
document.getElementById('layout-resume').onclick=()=>{restore();};
document.getElementById('layout-pins').title='Pinned entries';document.getElementById('layout-pins').setAttribute('aria-label','Pinned entries');document.getElementById('layout-settings').title='Appearance and backup';document.getElementById('layout-settings').setAttribute('aria-label','Appearance and backup');
document.getElementById('layout-pins').onclick=()=>{if(state.pins.length>5){openPinTable();return;}toggle(true);$('pins').scrollIntoView({block:'center'});};
document.getElementById('layout-settings').onclick=()=>toggle(true);
const content=document.querySelector('body > section');
if(content){
 const eyebrow=document.createElement('div');eyebrow.className='reading-kicker';eyebrow.textContent='THE READING ROOM / '+({'ancient.html':'01 — ANCIENT','direct.html':'02 — DIRECT','etc.html':'03 — REFLECTIONS'}[path]||'EXPLORE');content.prepend(eyebrow);
 const tools=document.createElement('div');tools.className='reading-toolbar';tools.innerHTML=`<div><span class="reading-eyebrow">EXPLORE THE COLLECTION</span><p>${entries.length} entries · take them at your own pace</p></div><div class="reading-search-controls"><label class="reading-search"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/></svg><input type="search" placeholder="Search this collection" aria-label="Search entries"></label><label class="reading-filter"><input type="checkbox"><span class="reading-filter-icon" aria-hidden="true"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="m16 3 5 5-4 2-3 6-3-3-6 6m6-6-3-3 6-3 2-4Z"/></svg></span><span>Pinned only</span><span class="reading-filter-switch" aria-hidden="true"></span></label></div><p class="reading-search-status" role="status" hidden></p>`;
 if(versionGroups[0]||entries[0])content.insertBefore(tools,versionGroups[0]||entries[0]);else content.append(tools);
 const progressLabel=document.createElement('label');progressLabel.className='reading-progress-filter';const progressCaption=document.createElement('span');progressCaption.className='reading-filter-caption';progressCaption.textContent='Reading status';progressLabel.append(progressCaption);const progressSelect=document.createElement('select');progressSelect.setAttribute('aria-label','Filter by reading progress');for(const [value,label]of [['all','All progress'],['new','Not started'],['started','In progress'],['done','Finished / read']]){const option=document.createElement('option');option.value=value;option.textContent=label;progressSelect.append(option);}progressLabel.append(progressSelect);tools.querySelector('.reading-search-controls').append(progressLabel);
 const filter=()=>{const q=tools.querySelector('input[type=search]').value.toLocaleLowerCase().trim();const pinned=tools.querySelector('input[type=checkbox]').checked;let visible=0;entries.forEach(d=>{const pct=entryPercent(d),mode=progressSelect.value;const matchesProgress=mode==='all'||mode==='new'&&pct===0||mode==='started'&&pct>0&&pct<100||mode==='done'&&pct===100;const match=matchesProgress&&(!q||d.textContent.toLocaleLowerCase().includes(q))&&(!pinned||state.pins.some(p=>p.path===path&&p.id===d.id));d.hidden=!match;if(match)visible++;});const msg=tools.querySelector('.reading-search-status');updateVersionGroups(Boolean(q||pinned||progressSelect.value!=='all'));msg.hidden=!q&&!pinned&&progressSelect.value==='all';msg.textContent=visible?`${visible} matching entries`:'No matching entries. Try another search or turn off Pinned only.';};
 tools.addEventListener('input',filter);progressSelect.addEventListener('change',filter);
 entries.forEach((d,i)=>{
 const summary=d.querySelector('summary');summary.dataset.readerTitle=summary.textContent.trim();summary.dataset.readingNumber=String(i+1).padStart(2,'0');
 const titleSpan=document.createElement('span');titleSpan.className='reading-summary-title';while(summary.firstChild)titleSpan.append(summary.firstChild);summary.append(titleSpan);const badge=document.createElement('span');badge.className='reading-percent';summary.append(badge);const bar=document.createElement('div');bar.className='reading-entry-tools';const pin=document.createElement('button'),read=document.createElement('button');
 const refresh=()=>{const pinned=state.pins.some(p=>p.path===path&&p.id===d.id),done=page().read.includes(d.dataset.readerId);pin.textContent=pinned?'◆ Pinned':'◇ Pin entry';pin.setAttribute('aria-pressed',String(pinned));read.textContent=done?'✓ Read':'Mark as read';read.setAttribute('aria-pressed',String(done));d.classList.toggle('reading-done',done);};
 pin.onclick=()=>{const existing=state.pins.find(p=>p.path===path&&p.id===d.id);if(existing)state.pins=state.pins.filter(p=>p!==existing);else state.pins.push({path,id:d.id,title:summary.dataset.readerTitle||summary.textContent.trim()});save();pins();refresh();filter();};
 read.onclick=()=>{const p=page();p.read=p.read.includes(d.dataset.readerId)?p.read.filter(id=>id!==d.dataset.readerId):[...p.read,d.dataset.readerId];save();refresh();update();filter();};
 const share=document.createElement('button');share.type='button';share.textContent='↗ Share';share.setAttribute('aria-label','Share this article');
 share.onclick=async()=>{
  const url=new URL(location.href);url.searchParams.delete('from');url.searchParams.set('article',d.id);url.hash='';
  const original=share.textContent;
  try{
   if(!navigator.clipboard?.writeText)throw new Error('Clipboard unavailable');
   await navigator.clipboard.writeText(url.href);share.textContent='✓ Link copied';status('Article link copied. It opens this article directly.');
   setTimeout(()=>{share.textContent=original;},2000);
  }catch{
   // A selectable URL also works on browsers without clipboard permission.
   let dialog=document.getElementById('reader-share-dialog');
   if(!dialog){dialog=document.createElement('dialog');dialog.id='reader-share-dialog';dialog.innerHTML='<form method="dialog"><header><h2>Share this article</h2><button aria-label="Close share dialog">✕</button></header><p>This link opens the page and jumps directly to the article.</p><label>Article link<input type="url" readonly></label><button value="done">Done</button></form>';document.body.append(dialog);dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});}
   const input=dialog.querySelector('input');input.value=url.href;dialog.showModal();input.focus();input.select();
  }
 };
 bar.append(pin,read,share);summary.after(bar);refresh();d.addEventListener('toggle',refresh);
 const endTools=document.createElement('div');endTools.className='reading-end-tools';const reset=document.createElement('button');reset.type='button';reset.textContent='↺ Reset reading';
 reset.onclick=()=>{
  const title=summary.dataset.readerTitle||'this article';
  if(!window.confirm('Reset reading for “'+title+'”?\n\nThis clears its scroll percentage and read status, closes the article, and returns you to its beginning. Your pin will stay saved.'))return;
  const p=page();p.percent=p.percent||{};p.percent[d.dataset.readerId]=0;p.read=p.read.filter(id=>id!==d.dataset.readerId);d.open=false;p.open=p.open.filter(id=>id!==d.dataset.readerId);p.anchor=d.dataset.readerId;p.offset=0;p.updatedAt=Date.now();
  refresh();update();filter();
  if(!d.hidden){summary.focus({preventScroll:true});d.scrollIntoView({block:'start',behavior:'instant'});}
  p.y=scrollY;save();status('Reading reset for this article.');
 };
 endTools.append(reset);d.append(endTools);
 });
}

// Native dialog keeps zoom keyboard accessible and restores focus on close.
const viewer=document.createElement('dialog');viewer.id='reader-media-viewer';viewer.innerHTML=`<div class="media-heading"><div><strong>Image viewer</strong><p>Zoom for a closer look · scroll to explore</p></div><button type="button" data-media="close" aria-label="Close image viewer">✕</button></div><div class="media-stage"><img alt=""></div><div class="media-controls"><button type="button" data-media="out" aria-label="Zoom out">−</button><output aria-live="polite">100%</output><button type="button" data-media="in" aria-label="Zoom in">+</button><button type="button" data-media="fit">Fit</button><a target="_blank" rel="noopener noreferrer">Open original ↗</a></div>`;
document.body.append(viewer);
const preview=viewer.querySelector('img'),stage=viewer.querySelector('.media-stage');let scale=1,fitWidth=1;
function zoom(value){scale=Math.max(.5,Math.min(5,value));preview.style.width=Math.round(fitWidth*scale)+'px';viewer.querySelector('output').value=Math.round(scale*100)+'%';}
const fit=()=>{fitWidth=Math.min(preview.naturalWidth||stage.clientWidth,stage.clientWidth-32,(stage.clientHeight-32)*(preview.naturalWidth/preview.naturalHeight||1));zoom(1);};
viewer.querySelector('[data-media=close]').onclick=()=>viewer.close();
viewer.querySelector('[data-media=in]').onclick=()=>zoom(scale+.25);viewer.querySelector('[data-media=out]').onclick=()=>zoom(scale-.25);viewer.querySelector('[data-media=fit]').onclick=fit;
viewer.addEventListener('click',e=>{if(e.target===viewer)viewer.close();});
preview.onload=fit;preview.onerror=()=>{viewer.querySelector('output').value='Image could not load';};
addEventListener('resize',()=>{if(viewer.open)fit();});
document.querySelectorAll('body>section img').forEach((img,i)=>{
 const button=document.createElement('button');button.type='button';button.className='reader-image-zoom';button.textContent='⤢ Enlarge image';button.setAttribute('aria-label','Enlarge '+(img.alt||'image '+(i+1)));
 const open=()=>{preview.alt=img.alt||'Enlarged image';preview.src=img.currentSrc||img.src;viewer.querySelector('a').href=img.currentSrc||img.src;viewer.showModal();if(preview.complete)fit();};
 button.onclick=open;img.after(button);img.classList.add('reader-zoomable');img.addEventListener('click',e=>{e.preventDefault();open();});
});
// Print a separate document so exporting never changes saved reading positions.
function exportPDF(single){
 const source=document.querySelector('body>section')||document.getElementById('content');if(!source)return;
 const clone=source.cloneNode(true);
 clone.querySelectorAll('script,style,button,.reading-toolbar,.reading-entry-tools,.reading-end-tools,.reader-image-zoom,.reading-kicker,.reading-percent').forEach(el=>el.remove());
 const originalEntries=[...source.querySelectorAll('details:not(.reading-version-group)')];
 const pageURL=new URL(location.href);pageURL.hash='';pageURL.searchParams.delete('article');pageURL.searchParams.set('from','pdf');
 const articleURL=d=>{const url=new URL(pageURL);url.searchParams.set('article',d.id);return url.href;};
 clone.querySelectorAll('details:not(.reading-version-group)').forEach((d,i)=>{
  if((single&&originalEntries[i]!==single)||(!single&&originalEntries[i].hidden)){d.remove();return;}
  d.open=true;d.hidden=false;
  const returnLink=document.createElement('a');returnLink.href=articleURL(originalEntries[i]);returnLink.textContent='Read this article on the site ↗';returnLink.className='pdf-article-return';returnLink.target='_blank';returnLink.rel='noopener noreferrer';
  d.querySelector('summary')?.after(returnLink);
 });
 clone.querySelectorAll('.reading-version-group').forEach(group=>{if(!group.querySelector('details:not(.reading-version-group)'))group.remove();else{group.open=true;group.hidden=false;}});clone.querySelectorAll('.reading-version-count,.reading-version-empty').forEach(el=>el.remove());
 clone.querySelectorAll('*').forEach(el=>{el.removeAttribute('style');el.removeAttribute('onclick');});
 clone.querySelectorAll('img').forEach(img=>{img.src=new URL(img.getAttribute('src'),location.href).href;img.loading='eager';});
 clone.querySelectorAll('a[href]').forEach(a=>a.href=new URL(a.getAttribute('href'),location.href).href);
 clone.querySelectorAll('video,audio,iframe,embed,object').forEach(media=>{const src=media.currentSrc||media.src||media.data||media.querySelector('source')?.src;if(src){const a=document.createElement('a');a.href=new URL(src,location.href).href;a.textContent='Media attachment: '+a.href;media.replaceWith(a);}else media.remove();});
 const frame=document.createElement('iframe');frame.title='PDF print preview';frame.style.cssText='position:fixed;width:1px;height:1px;left:-9999px;border:0';
 document.body.append(frame);const doc=frame.contentDocument;
 doc.open();doc.write('<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Primordial Chaos — Reading collection</title><style>@page{size:A4;margin:20mm 18mm}*{box-sizing:border-box}body{font:11pt/1.65 Georgia,serif;color:#26332f;background:white;margin:0;overflow-wrap:anywhere}header{border-bottom:1px solid #9bab9d;padding-bottom:12pt;margin-bottom:22pt;font:9pt system-ui,sans-serif;letter-spacing:.12em;color:#566b5c}h1{font-size:28pt;line-height:1.15;letter-spacing:-.03em;margin:0 0 16pt}h2{font-size:18pt}details{display:block;border-top:1px solid #d2d9d0;padding-top:14pt;margin-top:20pt}summary{display:block;list-style:none;font-size:14pt;line-height:1.4;font-weight:bold;break-after:avoid;margin-bottom:14pt}summary::marker{content:""}p{margin:0 0 12pt;padding:0;border:0;box-shadow:none;background:transparent;color:inherit}img{display:block;max-width:100%;max-height:230mm;object-fit:contain;height:auto;margin:12pt auto;break-inside:avoid}a{color:#385c50;text-decoration:underline;font-size:10pt}code{font:10pt monospace;background:#f1f3ee;padding:1pt 3pt}ul{padding-left:18pt}section{width:100%;margin:0;padding:0}.pdf-page-return{display:block;margin-top:10pt;letter-spacing:0;font:10pt system-ui,sans-serif}.pdf-article-return{display:block;margin:-5pt 0 16pt;font:9pt system-ui,sans-serif;break-before:avoid;break-after:avoid}footer{border-top:1px solid #d2d9d0;margin-top:24pt;padding-top:10pt;font:8pt system-ui,sans-serif;color:#617065}button,canvas{display:none}</style></head><body></body></html>');doc.close();
 const header=doc.createElement('header');header.textContent='PRIMORDIAL CHAOS / READING COLLECTION';
 const back=doc.createElement('a');back.href=single?articleURL(single):pageURL.href;back.textContent=single?'Back to this article on the site ↗':'Back to this page on the site ↗';back.className='pdf-page-return';back.target='_blank';back.rel='noopener noreferrer';header.append(back);
 doc.body.append(header,doc.importNode(clone,true));
 const footer=doc.createElement('footer');footer.textContent='Exported '+new Date().toLocaleDateString()+' · ';const sourceLink=doc.createElement('a');sourceLink.href=single?articleURL(single):pageURL.href;sourceLink.target='_blank';sourceLink.rel='noopener noreferrer';sourceLink.textContent='Return to '+(single?'this article':'this page')+' on the site';footer.append(sourceLink);doc.body.append(footer);
 const pending=[...doc.images].filter(img=>!img.complete).map(img=>new Promise(resolve=>{img.onload=resolve;img.onerror=resolve;}));
 status('Preparing print layout. Select “Save as PDF” in the print dialog.');
 Promise.race([Promise.all(pending),new Promise(resolve=>setTimeout(resolve,8000))]).then(()=>{frame.contentWindow.addEventListener('afterprint',()=>frame.remove(),{once:true});frame.contentWindow.focus();frame.contentWindow.print();});
}
const pdfButton=document.createElement('button');pdfButton.type='button';pdfButton.textContent='Export page to PDF';pdfButton.onclick=()=>exportPDF();$('export').before(pdfButton);
entries.forEach(d=>{const button=document.createElement('button');button.type='button';button.textContent='Export entry to PDF';button.onclick=()=>exportPDF(d);d.querySelector('.reading-entry-tools')?.append(button);});

// Reader settings use the same atmosphere as the page.
const panel=$('panel');
const appearance=document.createElement('section');appearance.className='reader-appearance';appearance.setAttribute('aria-label','Appearance');
const appearanceTitle=document.createElement('h3');appearanceTitle.textContent='Make it yours';appearance.append(appearanceTitle);
const themeLabel=$('theme').closest('label'),themeHint=themeLabel.nextElementSibling;
themeLabel.before(appearance);appearance.append(themeLabel,themeHint);
for(const id of ['size','width','motion'])appearance.append($(id).closest('label'));
const themeCards=document.createElement('div');themeCards.className='reader-theme-cards';themeCards.setAttribute('role','group');themeCards.setAttribute('aria-label','Choose atmosphere');
for(const theme of themes){const button=document.createElement('button');button.type='button';button.dataset.theme=theme;button.innerHTML='<span aria-hidden="true"></span>';button.append(document.createTextNode(theme[0].toUpperCase()+theme.slice(1)));button.setAttribute('aria-pressed',String(state.theme===theme));button.onclick=()=>{$('theme').value=theme;$('theme').dispatchEvent(new Event('change'));};themeCards.append(button);}
themeLabel.after(themeCards);themeLabel.classList.add('reader-theme-select');
$('theme').addEventListener('change',()=>{themeCards.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.theme===state.theme)));});
for(const [id,unit]of [['size','px'],['width','px']]){const input=$(id),label=input.closest('label'),value=document.createElement('output');value.htmlFor=input.id;value.value=input.value+' '+unit;label.insertBefore(value,input);input.addEventListener('input',()=>{value.value=input.value+' '+unit;state[id]=Number(input.value);apply();save();});}
$('motion').closest('label').classList.add('reader-motion-setting');
const progress=document.createElement('progress');progress.id='reader-progress-meter';progress.max=entries.length||1;progress.value=page().read.length;progress.setAttribute('aria-label','Entries marked as read');$('progress').before(progress);
const actions=document.createElement('div');actions.className='reader-place-actions';$('resume').before(actions);for(const id of ['resume','read','pin','collapse'])actions.append($(id));
$('resume').textContent='Continue where you left off ↗';$('read').textContent='✓ Mark as read';$('pin').textContent='◇ Pin entry';$('collapse').textContent='Collapse all';
const backup=$('export').closest('section');backup.classList.add('reader-backup');backup.querySelector('h3').textContent='Keep your space';
const importLabel=$('import').closest('label');importLabel.firstChild.textContent='↑ Import backup';
const importHint=document.createElement('small');importHint.textContent='Choose a saved .json file';importLabel.insertBefore(importHint,$('import'));
const statusNode=$('status');statusNode.textContent='Settings saved automatically on this browser.';
panel.querySelectorAll('nav a').forEach(a=>{if(a.getAttribute('href')===path)a.setAttribute('aria-current','page');});

// Give the title its own fixed row; only the controls below it scroll.
const panelBody=document.createElement('div');panelBody.className='reader-panel-body';
for(const child of [...panel.children])if(child.tagName!=='HEADER')panelBody.append(child);
panel.append(panelBody);
// Collapse navigation without losing access to the site header.
const sidebar=layout.querySelector('.reading-sidebar');sidebar.id='reading-navigation';
sidebar.querySelectorAll('nav a').forEach(a=>{const label=document.createElement('span');label.className='sidebar-nav-label';for(const node of [...a.childNodes])if(node.nodeType===Node.TEXT_NODE)label.append(node);a.append(label);a.title=label.textContent.trim();a.setAttribute('aria-label',label.textContent.trim());});

const sidebarToggle=document.createElement('button');sidebarToggle.id='reading-sidebar-toggle';sidebarToggle.type='button';sidebarToggle.setAttribute('aria-controls',sidebar.id);
const brandGroup=document.createElement('div');brandGroup.className='reading-brand-group';const topbar=layout.querySelector('.reading-topbar'),brand=topbar.querySelector('.reading-brand');brand.before(brandGroup);brandGroup.append(brand);shell.append(sidebarToggle);
const brandLogo=brand.querySelector('.reading-mark');
if(brandLogo){
 const logoButton=document.createElement('button');logoButton.type='button';logoButton.id='reading-logo-info';logoButton.setAttribute('aria-label','About the Primordial Chaos logo');brand.before(logoButton);logoButton.append(brandLogo);
 const logoToast=document.createElement('div');logoToast.id='reading-logo-toast';logoToast.setAttribute('role','status');logoToast.hidden=true;logoToast.innerHTML='<strong>A starry void</strong><p>A dark void, scattered stars, and a blue halo — a symbol of primordial space, possibility, and exploration.</p>';shell.append(logoToast);
 logoButton.setAttribute('aria-describedby',logoToast.id);
 let logoTimer;
 const showLogoToast=()=>{clearTimeout(logoTimer);logoToast.hidden=false;const rect=logoButton.getBoundingClientRect();logoToast.style.left=Math.max(12,Math.min(innerWidth-292,rect.left))+'px';logoToast.style.top=(rect.bottom+14)+'px';};
 const hideLogoToast=()=>{clearTimeout(logoTimer);logoToast.hidden=true;};
 logoButton.addEventListener('mouseenter',showLogoToast);logoButton.addEventListener('mouseleave',()=>{logoTimer=setTimeout(hideLogoToast,250);});logoToast.addEventListener('mouseenter',()=>clearTimeout(logoTimer));logoToast.addEventListener('mouseleave',hideLogoToast);
 logoButton.addEventListener('focus',showLogoToast);logoButton.addEventListener('blur',hideLogoToast);logoButton.onclick=()=>{showLogoToast();logoTimer=setTimeout(hideLogoToast,5500);};
 document.addEventListener('pointerdown',e=>{if(!logoButton.contains(e.target)&&!logoToast.contains(e.target))hideLogoToast();});addEventListener('keydown',e=>{if(e.key==='Escape')hideLogoToast();});addEventListener('resize',hideLogoToast);addEventListener('scroll',hideLogoToast,{passive:true});
}

function setSidebar(collapsed){document.documentElement.classList.toggle('reader-sidebar-collapsed',collapsed);sidebarToggle.setAttribute('aria-expanded',String(!collapsed));sidebarToggle.setAttribute('aria-label',collapsed?'Expand navigation':'Collapse navigation');sidebarToggle.title=collapsed?'Expand navigation':'Collapse navigation';sidebarToggle.innerHTML='<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+(collapsed?'m8 6 6 6-6 6':'m15 6-6 6 6 6')+'"/></svg>';sidebar.inert=false;try{localStorage.setItem(KEY+'-sidebar',String(collapsed));}catch{}}
let collapsed=false;try{collapsed=localStorage.getItem(KEY+'-sidebar')==='true';}catch{}setSidebar(collapsed);sidebarToggle.onclick=()=>setSidebar(!document.documentElement.classList.contains('reader-sidebar-collapsed'));
// Clear, consistently drawn shortcuts with keyboard-friendly rail labels.
const railSvg=path=>'<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="'+path+'"/></svg>';
sidebar.querySelector('nav a[href="index.html"]>span').innerHTML=railSvg('m3 10 9-7 9 7M5 9v11h14V9M10 20v-7h4v7');
document.querySelector('#layout-pins .sidebar-tool-icon').innerHTML=railSvg('m16 3 5 5-4 2-3 6-3-3-6 6m6-6-3-3 6-3 2-4Z');
document.querySelector('#layout-settings .sidebar-tool-icon').innerHTML=railSvg('M4 7h16M4 17h16M8 4v6M16 14v6');
const railTip=document.createElement('div');railTip.id='reader-rail-tooltip';railTip.setAttribute('role','tooltip');railTip.hidden=true;shell.append(railTip);
const hideRailTip=()=>{railTip.hidden=true;};
for(const control of [...sidebar.querySelectorAll('nav a,.reading-sidebottom button'),sidebarToggle]){
 const show=()=>{if(!document.documentElement.classList.contains('reader-sidebar-collapsed'))return;railTip.textContent=control.getAttribute('aria-label')||control.title;const rect=control.getBoundingClientRect();railTip.hidden=false;railTip.style.left=(rect.right+12)+'px';railTip.style.top=Math.max(8,Math.min(innerHeight-44,rect.top+(rect.height-32)/2))+'px';};
 control.addEventListener('mouseenter',show);control.addEventListener('mouseleave',hideRailTip);control.addEventListener('focus',show);control.addEventListener('blur',hideRailTip);control.addEventListener('click',hideRailTip);
}
sidebar.addEventListener('scroll',hideRailTip,{passive:true});addEventListener('resize',hideRailTip);addEventListener('keydown',e=>{if(e.key==='Escape')hideRailTip();});
let sidebarScrollTimer;
try{sidebar.scrollTop=Number(localStorage.getItem(KEY+'-sidebar-scroll'))||0;}catch{}
sidebar.addEventListener('scroll',()=>{clearTimeout(sidebarScrollTimer);sidebarScrollTimer=setTimeout(()=>{try{localStorage.setItem(KEY+'-sidebar-scroll',String(sidebar.scrollTop));}catch{}},150);},{passive:true});

const important=document.getElementById('important-btn'),noteBox=document.getElementById('popup-box');
if(important&&noteBox){
 const noteDialog=document.createElement('dialog');noteDialog.id='reader-note-dialog';noteDialog.setAttribute('aria-labelledby','reader-note-title');
 const noteHeader=document.createElement('header');noteHeader.className='reader-note-header';const heading=noteBox.querySelector('h2');heading.id='reader-note-title';const close=document.getElementById('popup-close');noteHeader.append(heading,close);
 const noteBody=document.createElement('div');noteBody.className='reader-note-body';while(noteBox.firstChild)noteBody.append(noteBox.firstChild);noteBox.append(noteHeader,noteBody);noteDialog.append(noteBox);document.body.append(noteDialog);
 // Original pages install their own click handlers during DOMContentLoaded.
 queueMicrotask(()=>{important.onclick=()=>noteDialog.showModal();close.onclick=()=>noteDialog.close();});
 noteDialog.addEventListener('click',e=>{if(e.target===noteDialog)noteDialog.close();});
 const intro=important.closest('p');if(intro){intro.classList.add('reading-introduction');intro.after(important);intro.querySelectorAll(':scope > br').forEach(br=>br.remove());}
}

// Home uses one compact navigation bar in every atmosphere.
if(path==='index.html'){
 document.documentElement.classList.remove('reader-home-menu-open');
 document.getElementById('reader-home-menu')?.remove();
 sidebarToggle.remove();
 classicPins.onclick=()=>openPinTable();
}
addEventListener('hashchange',followHash);pins();if(followHash()){restoring=false;update();}else restore(new URL(location.href).searchParams.get('resume')==='1');
});
function status(msg){if(window.readerStatus)window.readerStatus(msg);}
})();
