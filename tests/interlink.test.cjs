const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const core=import('../shared/interlink-core.mjs');
const storage=(data={})=>({getItem:k=>data[k]??null,setItem:(k,v)=>data[k]=v,removeItem:k=>delete data[k]});
test('six current hub ecosystems form all 15 pairs, in both directions, using real opt-in pages',async()=>{
 const {groups,routes,projects,begin,steps,getRoute,routesFor}=await core;
 assert.equal(groups.length,6);assert.equal(routes.length,15);
 assert.equal(new Set(routes.map(r=>r.steps.map(s=>projects[s.project].group).sort().join('-'))).size,15);
 for(const group of groups){
  assert.equal(routesFor(group).length,5);
  for(const r of routesFor(group)){
   const s=begin(r.id,group);assert.equal(projects[steps(getRoute(s.route),s.reverse)[0].project].group,group);
  }
 }
 for(const p of Object.values(projects)){
  const html=fs.readFileSync(path.resolve(__dirname,'..',p.path),'utf8');assert.match(html,/src="\.\/shared\/interlink-page\.mjs"/);
 }
 const hub=fs.readFileSync(path.resolve(__dirname,'../index.html'),'utf8');
 assert.match(hub,/href="\.\/nexus\.html#interlink"/);
 assert.equal(begin('bogus','EDU'),null);assert.equal(begin('edu-create','LAB'),null);
});
test('actual safe local data is carried with notes, with no source mutation or repeat advancement',async()=>{
 const {begin,advance,read,write,KEY,metricLabels}=await core;
 const sessionData={},session=storage(sessionData);
 const gameData={'formwheel-loop-v2':JSON.stringify({enabled:Array.from({length:16},(_,i)=>i%4===0),bpm:128}),'fw-polyrhythm-best':'420'};
 const game=storage(gameData),before=JSON.stringify(gameData);
 const route=begin('create-play','CREATE');assert.equal(write(session,route),true);
 assert.equal(advance(read(session),'poly','wrong project',game),null);
 const next=advance(read(session),'loop','  four repeating beats  ',game);assert.equal(write(session,next),true);
 assert.deepEqual(read(session).entries,[{project:'loop',note:'four repeating beats',metrics:{bpm:128,steps:4}}]);
 assert.equal(advance(read(session),'loop','again',game),null);
 const finished=advance(read(session),'poly','comparison',game);assert.equal(write(session,finished),true);
 assert.equal(read(session).step,2);assert.deepEqual(metricLabels('poly',finished.entries[1].metrics),['최고 점수: 420']);
 assert.equal(advance(read(session),'poly','again',game),null);
 assert.equal(JSON.stringify(gameData),before);
 assert.equal(write(session,null),true);assert.equal(read(session),null);assert.equal(sessionData[KEY],undefined);
});
test('blocked storage, malformed routes, forged metrics, and empty records fail safely',async()=>{
 const {begin,advance,decode,metricsFor,read,write,KEY}=await core;
 const blocked={getItem(){throw Error('blocked')},setItem(){throw Error('blocked')},removeItem(){throw Error('blocked')}};
 assert.equal(read(blocked),null);assert.equal(write(blocked,begin('edu-play','EDU')),false);assert.equal(write(blocked,null),false);
 assert.deepEqual(metricsFor('edu',blocked),{});assert.deepEqual(metricsFor('poly',storage()),{});
 const s=begin('edu-create','EDU');
 assert.equal(advance(s,'edu','x'.repeat(281),storage()),null);
 assert.equal(decode({...s,step:1,entries:[{project:'loop',note:'x',metrics:{}}]}),null);
 assert.equal(read(storage({[KEY]:'not json'})),null);
 const tampered=decode({...s,step:1,entries:[{project:'edu',note:'ok',metrics:{solved:-7,score:500}}]});
 assert.deepEqual(tampered.entries[0].metrics,{});
 assert.deepEqual(metricsFor('loop',storage({'formwheel-loop-v2':'{"enabled":[true],"bpm":100}'})),{});
 assert.deepEqual(metricsFor('nexus',storage()),{});
});
