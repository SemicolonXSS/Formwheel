const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const api=require('../ctf-real/missions.js');
const root=path.resolve(__dirname,'..');
const makeStorage=()=>{const values=new Map([['fw-ctf-progress-v1','["old"]'],['fw-ctf-real-interactive-v1:mintmarket','{"stage":5}']]);return {values,getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v)}};
test('21 independent objectives, three per site, total points 4550',()=>{
 assert.equal(api.sites.length,7);assert.equal(api.missions.length,21);
 assert.equal(new Set(api.missions.map(m=>m.id)).size,21);
 for(const s of api.sites)assert.deepEqual(api.missions.filter(m=>m.site===s.id).map(m=>m.points),[100,200,350]);
 const storage=makeStorage();assert.deepEqual(api.summary(storage),{solved:0,total:21,points:0,maxPoints:4550});
 const flags=[];
 for(const m of [...api.missions].reverse()){
  const before=api.summary(storage);
  m.steps.forEach((t,i)=>{
   assert.equal(api.submit(storage,m.id,i,[]).ok,false);
   assert.equal(api.submit(storage,m.id,i,t.picks).ok,true);
   if(i<m.steps.length-1)assert.equal(api.summary(storage).points,before.points);
   assert.equal(api.submit(storage,m.id,i,t.picks).ok,false);
  });
  assert.equal(api.summary(storage).points,before.points+m.points);
  flags.push(api.flag(storage,m.id));
 }
 assert.equal(new Set(flags).size,21);
 assert.deepEqual(api.summary(storage),{solved:21,total:21,points:4550,maxPoints:4550});
 assert.equal(storage.getItem('fw-ctf-progress-v1'),'["old"]');assert.equal(storage.getItem('fw-ctf-real-interactive-v1:mintmarket'),'{"stage":5}');
});
test('market first mission rewards only after 5M virtual won; independent followup',()=>{
 const storage=makeStorage(),m=api.getMission('mintmarket-1');
 for(let i=0;i<5;i++){assert.ok(api.submit(storage,m.id,i,m.steps[i].picks).ok);assert.equal(api.revenue(storage,m.id),1000000*(i+1));}
 assert.equal(api.summary(storage).points,100);
 assert.equal(api.stageOf(storage,'mintmarket-2'),0);
});
test('invalid progress, stale clicks and failed writes cannot award points',()=>{
 const s=makeStorage(),m=api.missions[0];
 for(const value of [-1,999,1.5,'2',null]){s.setItem(api.key(m.id),JSON.stringify(value));assert.equal(api.stageOf(s,m.id),0)}
 assert.equal(api.submit(s,m.id,1,m.steps[0].picks).reason,'stale');
 assert.equal(api.submit({getItem:()=>null,setItem(){throw Error('storage')}},m.id,0,m.steps[0].picks).reason,'storage');
 assert.equal(api.summary(s).points,0);
});
test('active sites share mission UI, link back and stay isolated',()=>{
 for(const site of api.sites){
  const html=fs.readFileSync(path.join(root,'ctf-real',site.id+'.html'),'utf8');
  assert.match(html,/connect-src 'none'/);assert.match(html,/form-action 'none'/);assert.match(html,/missions-ui\.js/);assert.match(html,/id="mission-root"/);assert.match(html,/\.\.\/CTF\.html/);
  assert.doesNotMatch(html,/id="legacy-heading"|id="list"|src="\.\/data\.js"|src="\.\/interactive\.js"/);
 }
 for(const file of ['missions.js','missions-ui.js'])assert.doesNotMatch(fs.readFileSync(path.join(root,'ctf-real',file),'utf8'),/\bfetch\s*\(|XMLHttpRequest|WebSocket|innerHTML|document\.write|firebase/i);
});
test('DOM harness: all 21 independent missions award automatic points and dashboard reflects them',()=>{
 class E{
  constructor(tag){this.tagName=tag;this.children=[];this.attrs={};this.dataset={};this.textContent=''}
  append(...items){this.children.push(...items)}
  replaceChildren(...items){this.children=items}
  setAttribute(k,v){this.attrs[k]=v}
  querySelectorAll(sel){const out=[],c=sel.slice(1);const visit=n=>{if((n.className||'').split(' ').includes(c))out.push(n);n.children.forEach(visit)};visit(this);return out}
  focus(){}
 }
 const storage=makeStorage(),src=fs.readFileSync(path.join(root,'ctf-real/missions-ui.js'),'utf8');
 function page(site,num){
  const ids=Object.fromEntries(['solved','points','progress','brand','url','title','tagline','other','mission-root','site-cards','legacy-notice'].map(k=>[k,new E('div')]));
  const body=new E('body');if(site)body.dataset.site=site;
  const context={window:{FWCTFMissions:api,localStorage:storage,addEventListener(){}},document:{body,createElement:t=>new E(t),getElementById:k=>ids[k]},URL,URLSearchParams,location:{href:'https://example.invalid/'+(site||'CTF')+'.html',search:num?'?mission='+num:''},history:{replaceState(){}}};
  vm.runInNewContext(src,context);return ids;
 }
 for(const m of api.missions){
  const ids=page(m.site,m.number),host=ids['mission-root'];const before=api.summary(storage).points;
  for(const t of m.steps){
   for(const pick of t.picks)host.querySelectorAll('.ix-option')[t.options.findIndex(o=>o.id===pick)].onclick();
   host.querySelectorAll('.ix-primary')[0].onclick();
  }
  assert.equal(host.querySelectorAll('.ix-flag').length,1,m.id);
  assert.equal(api.summary(storage).points,before+m.points);
  assert.equal(page(m.site,m.number)['mission-root'].querySelectorAll('.ix-flag').length,1);
 }
 const dash=page();assert.equal(dash.solved.textContent,'21 / 21');assert.match(dash.points.textContent,/4,550 P/);
 assert.equal(dash['site-cards'].querySelectorAll('.mission-link').length,21);
});
