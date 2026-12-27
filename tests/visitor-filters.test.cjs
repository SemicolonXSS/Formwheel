'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../assets/live-presence.js'),'utf8');
function core(){
 const c={};vm.runInNewContext(source.slice(source.indexOf('const visitorTypes='),source.indexOf('function visitorTypeControl('))+'\nglobalThis.kind=visitorKind;globalThis.matches=visitorMatchesType;globalThis.label=visitorKindLabel;',c);return c;
}
test('visitor type distinguishes account, guest and missing/unknown data',()=>{
 const {kind,label,matches}=core();
 assert.equal(kind({accountType:'account'}),'account');assert.equal(kind({accountType:'guest'}),'guest');
 for(const v of [{},{accountType:'legacy'},null,{accountType:false}]){
  assert.equal(kind(v),'unknown');assert.equal(label(v),'계정 유형 미확인');assert.equal(matches({v,visits:2},'account'),false);
 }
});
test('visitor quick filters include independent and combined repeat conditions',()=>{
 const {matches}=core();
 const records=[{v:{accountType:'account'},visits:1},{v:{accountType:'account'},visits:2},{v:{accountType:'guest'},visits:3},{v:{},visits:4}];
 for(const [key,count] of [['all',4],['account',2],['repeat',3],['account-repeat',1],['guest',1],['unknown',1]])assert.equal(records.filter(x=>matches(x,key)).length,count,key);
});
test('visitor filtering remains inside privileged details and CSV shares selected records',()=>{
 const guard=source.indexOf('if(!canPublish||!visitorDetailsReady)'),controls=source.indexOf('root.appendChild(visitorTypeControl'),filter=source.indexOf('let filtered=matchingQuery.filter');
 assert(guard>=0&&controls>guard&&filter>controls);
 assert.match(source,/visitorView\.type=key;visitorView\.page=0;renderVisitorAdmin\(\)/);
 assert.match(source,/\.\.\.filtered\.map\(\(x,i\)=>\[i\+1,visitorKindLabel\(x\.v\)/);
 assert.match(source,/v\[visitorKind\(x\.v\)\]\+\+/);
});
