import test from 'node:test';
import assert from 'node:assert/strict';
import {catalog,checkLink,approvedRedirect,mapLimited,summarize,isSafeBrowserRequest} from '../scripts/project-health.mjs';
const base='https://semicolonxss.github.io/Formwheel/';
const project={name:'One',url:base+'one.html',category:'game'};
const src=p=>'const projects = '+JSON.stringify(p,null,2)+';';
test('catalog restricts exact active owner projects and excludes retired/merged/protected',()=>{
 const rows=catalog(src([project,{...project,name:'Old',retired:true},{...project,name:'Merged',mergedInto:'One'},{...project,name:'Blitz',url:base+'blitz.html'},{...project,name:'Protected',url:base+'IWannaGetTheFlag.html'}]));
 assert.deepEqual(rows,[project]);assert.throws(()=>catalog(src([{...project,url:'https://other.example/one'}])));assert.throws(()=>catalog(src([{...project,url:base+'one.html?secret=1'}])));
 assert.ok(!approvedRedirect(base+'Blitz.html',[project]));assert.ok(!approvedRedirect('https://other.example/',[project]));assert.ok(approvedRedirect(project.url,[project]));
});
const mocked=(statuses,seen)=>async(url,opt)=>{seen.push([url,opt.method,opt.redirect]);const item=statuses.shift();if(item instanceof Error)throw item;return new Response(null,{status:item.code??item,headers:item.location?{location:item.location}:{}})};
test('404 HEAD is not a confirmed broken link before GET; real 404/410 is separate',async()=>{
 for(const [sequence,want]of [[[404,200],'ok'],[[404,404],'not-found'],[[405,410],'not-found'],[[403],'blocked'],[[429],'blocked'],[[503],'server-error'],[[new Error('network')],'network-error']]){
  const seen=[],v=await checkLink(project,[project],mocked(sequence,seen));assert.equal(v.status,want);assert.equal(seen[0][1],'HEAD');assert.ok(seen.every(s=>s[2]==='manual'));if(want==='not-found')assert.equal(v.method,'GET');
 }
});
test('manual redirect follows an exact approved catalog route only',async()=>{
 const second={name:'Two',url:base+'two.html',category:'game'};let seen=[];
 assert.equal((await checkLink(project,[project,second],mocked([{code:302,location:second.url},200],seen))).status,'ok');assert.equal(seen.length,2);
 seen=[];assert.equal((await checkLink(project,[project],mocked([{code:302,location:'https://other.example/'}],seen))).status,'redirect-unapproved');assert.equal(seen.length,1);
});
test('bounded collection preserves project order and reports status categories',async()=>{
 let running=0,max=0;const rows=await mapLimited([1,2,3,4],2,async n=>{max=Math.max(max,++running);await new Promise(r=>setTimeout(r,4));running--;return{n,status:n%2?'ok':'blocked'}});
 assert.deepEqual(rows.map(r=>r.n),[1,2,3,4]);assert.equal(max,2);assert.deepEqual(summarize(rows),{ok:2,blocked:2});
});
test('current active catalog supplies actual sweep targets; no hardcoded fixed count',()=>{const rows=catalog();assert.ok(rows.length>=1);assert.equal(new Set(rows.map(x=>x.url)).size,rows.length);assert.ok(rows.every(x=>!/(blitz|iwannagettheflag)/i.test(x.url)))});

test('browser routing denies writes, external tracking, unauthorized navigation, and protected assets',()=>{
 const allow=(url,method='GET',navigation=false)=>isSafeBrowserRequest({url,method,navigation},[project]);
 assert.ok(allow(project.url+'?utm_source=chatgpt','GET',true));
 assert.ok(!allow(project.url,'GET',true));assert.ok(!allow(base+'other.html?utm_source=chatgpt','GET',true));
 assert.ok(!allow(project.url+'?utm_source=chatgpt','POST',true));
 assert.ok(!allow('https://formwheel.firebaseio.com/data.json'));assert.ok(!allow('https://identitytoolkit.googleapis.com/v1'));
 assert.ok(!allow('https://www.google-analytics.com/collect'));assert.ok(!allow(base+'Blitz/assets/main.js'));
 assert.ok(allow('https://www.gstatic.com/firebasejs/10.0.0/firebase-app.js'));
 assert.ok(!allow('https://www.gstatic.com/firebasejs/10.0.0/firebase-app.js','GET',true));
 assert.ok(allow(base+'assets/app.js'));
});
