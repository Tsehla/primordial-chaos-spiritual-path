'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {internalPath,resolve}=require('../public/script/site-links');
const article='ancient.html?article=reading-entry-075d20b2-f3e2-420a-a715-93971462757a-v2#reading-entry';
const server='http://129.151.160.170:8082/';
const pages='https://tsehla.github.io/primordial-chaos-spiritual-path/';
test('article links follow the reader between both hosts and preserve query and fragment',()=>{
 for(const source of [pages+article,article,'./'+article,'/'+article]){
  assert.equal(internalPath(source),article);
  for(const base of [server,pages])assert.equal(resolve(source,base+'direct.html'),base+article);
 }
});
test('external links and other GitHub projects retain their destination',()=>{
 for(const url of ['https://example.com/ancient.html','https://tsehla.github.io/another-project/ancient.html','http://129.151.160.170:8082/media/file.pdf'])assert.equal(resolve(url,pages),url);
 for(const url of ['javascript:alert(1)','https://user:password@example.com/'])assert.throws(()=>resolve(url,pages));
});
