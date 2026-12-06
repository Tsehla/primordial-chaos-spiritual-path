(function(root){
'use strict';
const pages=['index.html','ancient.html','direct.html','etc.html'];
function internalPath(value){
 const text=String(value).trim();
 const relative=text.replace(/^\.\//,'').replace(/^\//,'');
 if(pages.some(page=>relative===page||relative.startsWith(page+'?')||relative.startsWith(page+'#')))return relative;
 let url;try{url=new URL(text);}catch{return null;}
 if(!['http:','https:'].includes(url.protocol)||url.username||url.password)return null;
 let page;
 if(url.origin==='https://tsehla.github.io'&&url.pathname.startsWith('/primordial-chaos-spiritual-path/'))page=url.pathname.slice('/primordial-chaos-spiritual-path/'.length);
 if(!pages.includes(page))return null;
 return page+url.search+url.hash;
}
function resolve(value,base){
 const internal=internalPath(value);
 const url=new URL(internal?'./'+internal:value,base);
 if(!['http:','https:'].includes(url.protocol)||url.username||url.password)throw Error('Invalid link');
 return url.href;
}
const api={internalPath,resolve};
if(typeof module==='object'&&module.exports)module.exports=api;else root.SiteLinks=api;
})(typeof globalThis==='object'?globalThis:this);
