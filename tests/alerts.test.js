'use strict';
const {test,before,after}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const express=require('express');
const {installAlerts,renderAlertsAdmin}=require('../alerts-routes');
let temp,server,base;const logs=[];let changes=0;
before(async()=>{temp=fs.mkdtempSync(path.join(os.tmpdir(),'primordial-alert-tests-'));const app=express();installAlerts(app,{publicDir:temp,password:'test-password',appendLog:entry=>logs.push(entry),onChange:()=>changes++});app.get('/',(req,res)=>res.send(renderAlertsAdmin(temp)));server=await new Promise(resolve=>{const s=app.listen(0,'127.0.0.1',()=>resolve(s));});base='http://127.0.0.1:'+server.address().port;});
after(async()=>{if(server)await new Promise(resolve=>server.close(resolve));if(temp)fs.rmSync(temp,{recursive:true,force:true});});
const post=(url,body)=>fetch(base+url,{method:'POST',body:new URLSearchParams(body),redirect:'manual'});
const valid={password:'test-password',title:'A message',message:'Take your time.',scope:'all',level:'info'};
test('new site serves an empty inbox with no-store headers',async()=>{const res=await fetch(base+'/alerts.json');assert.equal(res.status,200);assert.equal(res.headers.get('cache-control'),'no-store');assert.deepEqual(await res.json(),{version:1,alerts:[]});});
test('publishing requires password and valid fields',async()=>{assert.equal((await post('/alerts',{...valid,password:'wrong'})).status,401);for(const override of [{scope:'../../private'},{level:'script'},{title:' '},{message:'x'.repeat(8001)},{expires:'2020-01-01'},{expires:'2099-02-30'}])assert.equal((await post('/alerts',{...valid,...override})).status,400);assert.equal(fs.existsSync(path.join(temp,'alerts.json')),false);assert.equal(changes,0);});
test('create, display, hide and restore an alert without interpreting HTML or saving passwords',async()=>{const res=await post('/alerts',{...valid,title:'<script>bad()</script>',message:'<img src=x onerror=bad()>',scope:'direct.html',popup:'on',expires:'2099-12-31'});assert.equal(res.status,303);assert.equal(res.headers.get('location'),'/#alerts-admin');const data=await(await fetch(base+'/alerts.json')).json();const alert=data.alerts[0];assert.equal(alert.popup,true);assert.equal(alert.scope,'direct.html');assert.equal(alert.expiresAt,'2099-12-31T23:59:59.999Z');assert.match(alert.id,/^[a-f0-9-]+$/);const raw=fs.readFileSync(path.join(temp,'alerts.json'),'utf8');assert.ok(!raw.includes('test-password'));const html=await(await fetch(base+'/')).text();assert.ok(html.includes('&lt;script&gt;bad()&lt;/script&gt;'));assert.ok(!html.includes('<script>bad()'));assert.equal((await post('/alerts/'+alert.id+'/hide',{password:'wrong'})).status,401);assert.equal((await post('/alerts/'+alert.id+'/hide',{password:'test-password'})).status,303);assert.deepEqual((await(await fetch(base+'/alerts.json')).json()).alerts,[]);const saved=JSON.parse(fs.readFileSync(path.join(temp,'alerts.json'),'utf8')).alerts;assert.equal(saved.length,1);assert.equal(saved[0].hidden,true);assert.equal(saved[0].message,'<img src=x onerror=bad()>');const hiddenAdmin=await(await fetch(base+'/')).text();assert.ok(hiddenAdmin.includes('Restore alert'));assert.equal((await post('/alerts/'+alert.id+'/restore',{password:'test-password'})).status,303);assert.equal((await(await fetch(base+'/alerts.json')).json()).alerts[0].id,alert.id);assert.equal(logs.length,3);assert.equal(changes,3);assert.equal((await post('/alerts/'+alert.id+'/delete',{password:'test-password'})).status,404);assert.equal((await post('/alerts/missing/hide',{password:'test-password'})).status,404);});
test('manifest and offline shell refer to existing install assets',()=>{const publicDir=path.join(__dirname,'../public');const manifest=JSON.parse(fs.readFileSync(path.join(publicDir,'manifest.webmanifest')));assert.equal(manifest.start_url,'./index.html');assert.equal(manifest.display,'standalone');for(const icon of manifest.icons){const file=fs.readFileSync(path.join(publicDir,icon.src));assert.equal(file.readUInt32BE(16),Number(icon.sizes.split('x')[0]));assert.equal(file.readUInt32BE(20),Number(icon.sizes.split('x')[1]));}for(const page of ['index','ancient','direct','etc']){const html=fs.readFileSync(path.join(publicDir,page+'.html'),'utf8');assert.match(html,/rel="manifest"/);assert.match(html,/script\/alerts-pwa.js/);}});

test('alerts accept a separate URL, an optional label, and URL-only messages',async()=>{
 const html=await(await fetch(base+'/')).text();assert.ok(html.includes('name="url"'));assert.ok(html.includes('name="linkLabel"'));
 assert.equal((await post('/alerts',{...valid,message:'',url:'www.example.com/guide?chapter=2',linkLabel:'Read the guide'})).status,303);
 let alerts=(await(await fetch(base+'/alerts.json')).json()).alerts;const linked=alerts.at(-1);assert.equal(linked.url,'https://www.example.com/guide?chapter=2');assert.equal(linked.linkLabel,'Read the guide');assert.equal(linked.message,'');
 assert.equal((await post('/alerts',{...valid,url:'https://example.com/article'})).status,303);alerts=(await(await fetch(base+'/alerts.json')).json()).alerts;assert.equal(alerts.at(-1).linkLabel,'Open link');
});
test('invalid link protocols, credentials, and empty alerts are rejected',async()=>{
 for(const url of ['javascript:alert(1)','data:text/html,test','ftp://example.com/file','https://name:password@example.com/','https://bad host/'])assert.equal((await post('/alerts',{...valid,url})).status,400,url);
 assert.equal((await post('/alerts',{...valid,message:'',url:''})).status,400);
});
test('message URLs preserve surrounding punctuation and display plain text safely',()=>{
 const vm=require('node:vm');const script=fs.readFileSync(path.join(__dirname,'../public/script/alerts-pwa.js'),'utf8');const start=script.indexOf('  const text=message.textContent'),end=script.indexOf("  const summary=document.createElement('summary');",start);
 const input='Read (https://example.com/wiki/Test_(topic)). Also www.example.com/guide?x=1&y=2. <img src=x> javascript:bad()';
 const message={textContent:input,replaceChildren(fragment){this.children=fragment.children;}};
 const document={createDocumentFragment:()=>({children:[],append(...nodes){this.children.push(...nodes);}}),createTextNode:textContent=>({textContent}),createElement:tag=>({tag})};
 vm.runInNewContext(script.slice(start,end),{message,document,URL,SiteLinks:require('../public/script/site-links'),location:{href:'https://example.test/index.html'}});assert.equal(message.children.map(n=>n.textContent).join(''),input);
 const links=message.children.filter(n=>n.tag==='a');assert.equal(links.length,2);assert.equal(links[0].href,'https://example.com/wiki/Test_(topic)');assert.equal(links[1].href,'https://www.example.com/guide?x=1&y=2');for(const link of links){assert.equal(link.target,'_blank');assert.equal(link.rel,'noopener noreferrer');}
});

test('alert article URLs are saved as portable site-relative links',async()=>{
 const article='ancient.html?article=reading-entry-example-v2';
 for(const url of ['http://129.151.160.170:8082/'+article,'https://tsehla.github.io/primordial-chaos-spiritual-path/'+article,article]){
  assert.equal((await post('/alerts',{...valid,url})).status,303);
  const data=await(await fetch(base+'/alerts.json')).json();assert.equal(data.alerts.at(-1).url,'./'+article);
 }
});

test('publish removes private hosting addresses from all public alert fields before saving',async()=>{
 const privateURL='http://129.151.160.170:8082/ancient.html?article=reading-private-v2';
 assert.equal((await post('/alerts',{...valid,title:privateURL,message:'Read '+privateURL,url:privateURL,linkLabel:privateURL})).status,303);
 const saved=JSON.parse(fs.readFileSync(path.join(temp,'alerts.json'),'utf8')).alerts.at(-1);
 assert.equal(saved.url,'./ancient.html?article=reading-private-v2');
 assert.ok(saved.message.includes('https://tsehla.github.io/primordial-chaos-spiritual-path/ancient.html?article=reading-private-v2'));
 assert.ok(!JSON.stringify(saved).includes('129.151.160.170'));
 const script=fs.readFileSync(path.join(__dirname,'../public/script/site-links.js'),'utf8');assert.ok(!script.includes('129.151.160.170'));
});
