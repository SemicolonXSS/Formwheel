'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
test('early diagnostic recording stops safely after FW12 handoff',()=>{
 const source=read('index.html').match(/<script>\s*\/\* Capture early JavaScript errors[\s\S]*?<\/script>/)[0].replace(/^<script>|<\/script>$/g,'');
 const handlers={},window={addEventListener:(type,fn)=>handlers[type]=fn};vm.runInNewContext(source,{window});
 handlers.unhandledrejection({reason:new Error('before FW12')});assert.equal(window.__fwEarlyErrors.length,1);
 window.__fwEarlyErrors=null;assert.doesNotThrow(()=>handlers.unhandledrejection({reason:new Error('after FW12')}));
});
test('Hub preloads exactly the scripts actually used',()=>{
 const html=read('index.html');
 for(const [,url] of html.matchAll(/<link rel="preload" href="([^"]+)" as="script">/g))assert.ok(html.includes('src="'+url+'"'),url);
});
test('language aliases retain attribution and destination hash',()=>{
 for(const lang of ['de','es','fr','pt']){
  const source=read('about-'+lang+'.html').match(/<script>(.*?)<\/script>/)[1];
  let destination,stored;vm.runInNewContext(source,{location:{search:'?utm_source=chatgpt&fwTheme=mint',hash:'#horizon-game',replace:url=>destination=url},localStorage:{setItem:(key,value)=>stored=[key,value]}});
  assert.equal(destination,'./?utm_source=chatgpt&fwTheme=mint#horizon-game');assert.deepEqual(stored,['formwheel.language',lang]);
 }
});

test('local consolidated routes preserve attribution and fixed destination parameters',()=>{
 const names=['time-travel','time-capsule','skill-atlas','signal-board','seed-link','save-vault','request','replay-trace','performance-dna','passport','optical-chaos-v4','optical-chaos-v3','optical-chaos-v2','mood-router','micro-patch','festival','event-calendar','comfort-mode','anniversary-40-50'];
 for(const name of names){
  const html=read(name+'.html'),source=html.match(/<script>(.*?)<\/script>/)[1],fixed=html.match(/<meta http-equiv="refresh" content="0;url=([^"]+)"/)[1];
  const href='https://semicolonxss.github.io/Formwheel/'+name+'.html?utm_source=chatgpt&chapter=99&settings=wrong#incoming',location=new URL(href);
  let dest;vm.runInNewContext(source,{URL,URLSearchParams,location:{href,search:location.search,hash:location.hash,replace:value=>dest=new URL(value)}});
  const target=new URL(fixed,href);assert.equal(dest.pathname,target.pathname,name);assert.equal(dest.searchParams.get('utm_source'),'chatgpt',name);for(const [key,value] of target.searchParams)assert.equal(dest.searchParams.get(key),value,name);if(target.hash)assert.equal(dest.hash,target.hash,name);
  if(name==='mood-router'){assert.equal(dest.pathname,'/Formwheel/explore.html');assert.ok(read('explore.html').includes('id="mood-router"'));}
 }
});
