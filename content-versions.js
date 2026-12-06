'use strict';
const crypto = require('crypto');
const VERSIONS = ['v2', 'v1'];
const TITLES = {v2:'V2 — Current collection',v1:'V1 — Earlier collection'};
const marker = (version,edge) => `<!-- reading-version:${version}:${edge} -->`;
function versionGroup(version,content='') {
  return `<details class="reading-version-group" data-reading-version="${version}"${version==='v2'?' open':''}>\n<summary class="reading-version-summary"><span class="reading-version-name">${TITLES[version]}</span><span class="reading-version-count"></span></summary>\n<div class="reading-version-entries">\n${marker(version,'start')}\n${content}\n${marker(version,'end')}\n</div>\n</details>\n`;
}
function ensureVersionGroups(html) {
  if (VERSIONS.every(v=>html.includes(marker(v,'start'))&&html.includes(marker(v,'end')))) return html;
  const section=/<section\b[^>]*>([\s\S]*?)<\/section>/i.exec(html);
  if(!section)throw new Error('Choose a reading page with a section (Ancient, Direct, or Etc.).');
  const body=section[1],first=body.search(/<details\b/i),last=body.toLowerCase().lastIndexOf('</details>');
  const prefix=first<0?body:body.slice(0,first),legacy=first<0?'':body.slice(first,last+10),suffix=first<0?'':body.slice(last+10);
  if(first>=0&&last<first)throw new Error('Unclosed article details in target page.');
  const opening=section[0].slice(0,section[0].indexOf('>')+1);
  const replacement=opening+prefix+versionGroup('v2')+versionGroup('v1',legacy)+suffix+'</section>';
  return html.slice(0,section.index)+replacement+html.slice(section.index+section[0].length);
}
function insertVersionedEntry(html,entry,{parent='v2',position='top',id=crypto.randomUUID()}={}) {
  if(!['v1','v2','both'].includes(parent))throw new Error('Invalid parent collection.');
  if(!['top','bottom'].includes(position))throw new Error('Invalid insertion position.');
  if(!/^[a-z0-9-]+$/i.test(id))throw new Error('Invalid article identifier.');
  let result=ensureVersionGroups(html);
  for(const version of parent==='both'?VERSIONS:[parent]){
    const start=marker(version,'start'),end=marker(version,'end');
    const tagged=entry.replace(/<details\b/i,`<details data-reader-id="entry-${id}-${version}"`);
    if(tagged===entry)throw new Error('Expected an article details element.');
    if(position==='top')result=result.replace(start,start+'\n'+tagged);
    else result=result.replace(end,tagged+'\n'+end);
  }
  return result;
}
module.exports={ensureVersionGroups,insertVersionedEntry};
