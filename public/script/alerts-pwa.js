(() => {
'use strict';
let installPrompt=null;
addEventListener('beforeinstallprompt',event=>{event.preventDefault();installPrompt=event;});
addEventListener('DOMContentLoaded',()=>{
 const ui=document.getElementById('reader-ui');if(!ui)return;
 const page=location.pathname.split('/').pop()||'index.html';
 const SEEN_KEY='primordial-alerts-seen-v1';let seen=[];
 try{const stored=JSON.parse(localStorage.getItem(SEEN_KEY));if(Array.isArray(stored))seen=stored.filter(id=>typeof id==='string').slice(-1000);}catch{}
 const HIDDEN_KEY='primordial-alerts-hidden-v1';let hiddenAlerts=[];let showHidden=false;try{const stored=JSON.parse(localStorage.getItem(HIDDEN_KEY));if(Array.isArray(stored))hiddenAlerts=stored.filter(id=>typeof id==='string').slice(-1000);}catch{}
 const saveHidden=()=>{try{localStorage.setItem(HIDDEN_KEY,JSON.stringify(hiddenAlerts.slice(-1000)));}catch{}};
 let alerts=[],loadError=false,currentPopup=null,mode='inbox';const expandedAlerts=new Set();
 const saveSeen=()=>{try{localStorage.setItem(SEEN_KEY,JSON.stringify(seen.slice(-1000)));}catch{}};
 const markSeen=id=>{if(!seen.includes(id)){seen.push(id);saveSeen();}updateBadge();};
 const button=document.createElement('button');button.id='reader-alerts-button';button.type='button';button.setAttribute('aria-label','Open alerts');button.innerHTML='<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></svg><span>Alerts</span><span class="alert-unread-badge" hidden></span>';
 (document.getElementById('reader-classic-toolbar')||ui).append(button);
 const dialog=document.createElement('dialog');dialog.id='reader-alerts-dialog';dialog.setAttribute('aria-labelledby','alerts-title');dialog.innerHTML='<header><div><small>YOUR READING SPACE</small><h2 id="alerts-title">Alerts & messages</h2></div><button type="button" class="alerts-close" aria-label="Close alerts">✕</button></header><div class="alerts-actions"><span class="alerts-count"></span><button type="button" class="alerts-mark-all">Mark all as read</button></div><div class="alerts-body"></div><footer><span>Messages from this site</span><button type="button" class="alerts-view-all" hidden>View all alerts</button></footer>';
 document.body.append(dialog);
 const hiddenToggle=document.createElement('button');hiddenToggle.type='button';hiddenToggle.className='alerts-show-hidden';hiddenToggle.hidden=true;hiddenToggle.setAttribute('aria-pressed','false');hiddenToggle.onclick=()=>{showHidden=!showHidden;renderInbox();};dialog.querySelector('footer').append(hiddenToggle);

 function relevant(includeHidden=false){return alerts.filter(a=>(includeHidden||!hiddenAlerts.includes(a.id))&&(a.scope==='all'||a.scope===page)&&(!a.expiresAt||new Date(a.expiresAt).getTime()>Date.now())).slice().reverse();}
 function updateBadge(){const count=relevant().filter(a=>!seen.includes(a.id)).length;const badge=button.querySelector('.alert-unread-badge');badge.hidden=!count;badge.textContent=count>99?'99+':String(count);button.setAttribute('aria-label',count?`Open alerts, ${count} unread`:'Open alerts');}
 function card(alert,expanded=false){
  const article=document.createElement('details');article.open=expanded||expandedAlerts.has(alert.id);article.addEventListener('toggle',()=>{if(article.open)expandedAlerts.add(alert.id);else expandedAlerts.delete(alert.id);});article.className='site-alert';article.dataset.level=alert.level;article.dataset.unread=String(!seen.includes(alert.id));
  const meta=document.createElement('div');meta.className='site-alert-meta';const tag=document.createElement('span');tag.textContent=({info:'Information',important:'Important',warning:'Notice'}[alert.level]||'Information');const date=document.createElement('time');date.dateTime=alert.createdAt;date.textContent=new Date(alert.createdAt).toLocaleDateString();meta.append(tag,date);
  const title=document.createElement('h3');title.textContent=alert.title;
  const message=document.createElement('p');message.className='site-alert-message';message.textContent=alert.message;
  // Preserve prose punctuation while recognizing HTTP(S) and www links.
  const text=message.textContent,fragment=document.createDocumentFragment();let end=0;
  for(const match of text.matchAll(/\b(?:https?:\/\/|www\.)[^\s<>"'\u201c\u201d]+/gi)){
   let raw=match[0].replace(/[.,;:!?\u3002\uFF0C]+$/u,'');
   for(const [open,close]of [['(',')'],['[',']'],['{','}']])while(raw.endsWith(close)&&raw.split(close).length>raw.split(open).length)raw=raw.slice(0,-1);
   const href=/^www\./i.test(raw)?'https://'+raw:raw;
   try{const parsed=new URL(href);if(!['http:','https:'].includes(parsed.protocol)||!parsed.hostname)continue;}catch{continue;}
   fragment.append(document.createTextNode(text.slice(end,match.index)));const a=document.createElement('a');a.href=SiteLinks.resolve(href,location.href);a.textContent=raw;a.target='_blank';a.rel='noopener noreferrer';fragment.append(a);end=match.index+raw.length;
  }
  if(end){fragment.append(document.createTextNode(text.slice(end)));message.replaceChildren(fragment);}
  const summary=document.createElement('summary');summary.className='site-alert-summary';const chevron=document.createElement('span');chevron.className='site-alert-chevron';chevron.setAttribute('aria-hidden','true');chevron.textContent='+';const hide=document.createElement('button');hide.type='button';hide.className='site-alert-hide';const isHidden=hiddenAlerts.includes(alert.id);hide.textContent=isHidden?'Restore':'Hide';hide.setAttribute('aria-label',(isHidden?'Restore alert: ':'Hide alert: ')+alert.title);article.dataset.hidden=String(isHidden);
  hide.onclick=event=>{event.preventDefault();event.stopPropagation();if(hiddenAlerts.includes(alert.id))hiddenAlerts=hiddenAlerts.filter(id=>id!==alert.id);else hiddenAlerts.push(alert.id);saveHidden();if(currentPopup===alert.id)currentPopup=null;updateBadge();renderInbox();if(!hiddenToggle.hidden)hiddenToggle.focus();};
  summary.append(meta,title,hide,chevron);const content=document.createElement('div');content.className='site-alert-content';content.append(message);article.append(summary,content);
  if(typeof alert.url==='string'){try{const url=new URL(SiteLinks.resolve(alert.url,location.href));if(['http:','https:'].includes(url.protocol)&&!url.username&&!url.password){const link=document.createElement('a');link.className='site-alert-link';link.href=url.href;link.target='_blank';link.rel='noopener noreferrer';link.textContent=(typeof alert.linkLabel==='string'&&alert.linkLabel.trim()?alert.linkLabel:'Open link')+' ↗';content.append(link);}}catch{}}

  if(!seen.includes(alert.id)){const read=document.createElement('button');read.type='button';read.textContent='Mark as read';read.onclick=()=>{markSeen(alert.id);article.dataset.unread='false';read.remove();dialog.querySelector('.alerts-count').textContent=relevant().filter(a=>!seen.includes(a.id)).length+' unread';};content.append(read);}
  return article;
 }
 function renderInbox(){mode='inbox';if(currentPopup){markSeen(currentPopup);currentPopup=null;}const body=dialog.querySelector('.alerts-body');body.replaceChildren();const list=relevant(showHidden);const hiddenCount=relevant(true).filter(a=>hiddenAlerts.includes(a.id)).length;hiddenToggle.hidden=hiddenCount===0;hiddenToggle.textContent=showHidden?'Hide hidden alerts':'Show hidden ('+hiddenCount+')';hiddenToggle.setAttribute('aria-pressed',String(showHidden));dialog.querySelector('#alerts-title').textContent='Alerts & messages';dialog.querySelector('.alerts-count').textContent=relevant().filter(a=>!seen.includes(a.id)).length+' unread';dialog.querySelector('.alerts-mark-all').hidden=!list.length;dialog.querySelector('.alerts-view-all').hidden=true;
  if(list.length)list.forEach(a=>body.append(card(a)));else{const empty=document.createElement('p');empty.className='alerts-empty';empty.textContent=loadError?'Messages could not be loaded. Check your connection and reopen Alerts to retry.':'You’re all caught up. New messages from this site will appear here.';body.append(empty);}
 }
 button.onclick=()=>{showHidden=false;renderInbox();dialog.showModal();load(false).then(()=>{if(dialog.open&&mode==='inbox')renderInbox();});};
 dialog.querySelector('.alerts-close').onclick=()=>dialog.close();dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});dialog.addEventListener('close',()=>{if(currentPopup){markSeen(currentPopup);currentPopup=null;}});
 dialog.querySelector('.alerts-mark-all').onclick=()=>{relevant().forEach(a=>markSeen(a.id));renderInbox();};dialog.querySelector('.alerts-view-all').onclick=renderInbox;
 async function load(autoPopup){
  try{const response=await fetch('./alerts.json',{cache:'no-store'});if(!response.ok)throw Error();const data=await response.json();if(!Array.isArray(data.alerts))throw Error();alerts=data.alerts.filter(a=>a&&a.hidden!==true&&typeof a.id==='string'&&typeof a.title==='string'&&typeof a.message==='string'&&['all','index.html','ancient.html','direct.html','etc.html'].includes(a.scope)&&Number.isFinite(Date.parse(a.createdAt))&&(!a.expiresAt||Number.isFinite(Date.parse(a.expiresAt))));loadError=false;}catch{loadError=true;}
  updateBadge();
  const popup=relevant().find(a=>a.popup===true&&!seen.includes(a.id));
  if(autoPopup&&popup&&!document.querySelector('dialog[open]')&&document.visibilityState==='visible'){mode='popup';hiddenToggle.hidden=true;currentPopup=popup.id;dialog.querySelector('#alerts-title').textContent='A message for you';dialog.querySelector('.alerts-body').replaceChildren(card(popup,true));dialog.querySelector('.alerts-count').textContent='New announcement';dialog.querySelector('.alerts-mark-all').hidden=true;dialog.querySelector('.alerts-view-all').hidden=false;dialog.showModal();}
 }
 setTimeout(()=>load(true),1200);addEventListener('online',()=>load(false));document.addEventListener('visibilitychange',()=>{if(!document.hidden)load(false);});
 // Install entry remains available for browsers that use a manual install menu.
 const installSection=document.createElement('section');installSection.className='reader-app-install';installSection.innerHTML='<h3>Your space, one tap away</h3><p>Install the reading app. Reading pages are cached for offline use; media attachments need a connection.</p><button type="button">↓ Install app</button><p class="reader-install-status" role="status"></p>';
 const panelBody=document.querySelector('.reader-panel-body');if(panelBody)panelBody.insertBefore(installSection,document.getElementById('reader-status'));
 const installButton=installSection.querySelector('button'),installStatus=installSection.querySelector('.reader-install-status');
 const installed=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
 function updateInstalled(){if(installed()){installButton.textContent='✓ App installed';installButton.disabled=true;}}
 updateInstalled();addEventListener('appinstalled',()=>{installPrompt=null;installButton.textContent='✓ App installed';installButton.disabled=true;installStatus.textContent='Your reading space is ready.';});
 installButton.onclick=async()=>{
  if(installPrompt){const prompt=installPrompt;installPrompt=null;try{await prompt.prompt();const result=await prompt.userChoice;installStatus.textContent=result.outcome==='accepted'?'Installation requested. Follow your browser’s instructions.':'You can install later from this button or your browser menu.';}catch{installStatus.textContent='Use your browser’s Install app or Add to Home Screen option.';}return;}
  installStatus.textContent=!isSecureContext?'Installation requires HTTPS on the published site, or localhost during development.':/iphone|ipad|ipod/i.test(navigator.userAgent)?'In Safari, tap Share, then Add to Home Screen and open as a web app.':'Use your browser menu → Install app / Install page as app / Add to Home Screen. If unavailable, this browser may not support installation.';
 };
 if('serviceWorker' in navigator&&isSecureContext){navigator.serviceWorker.register('./sw.js').then(()=>{installStatus.textContent='Offline reading becomes available after the app files finish downloading.';}).catch(()=>{installStatus.textContent='Offline setup could not finish. Reconnect and reload to try again.';});}
});
})();
