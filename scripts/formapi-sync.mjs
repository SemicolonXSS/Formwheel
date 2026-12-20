import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import vm from 'node:vm';
const source=readFileSync('assets/app.js','utf8');
const block=source.match(/const projects = \[([\s\S]*?)\n\];/)?.[1];
assert.ok(block,'Missing catalog');
// Match the same project array as the Hub release guard, including quoted keys.
const catalog=vm.runInNewContext('['+block+']',Object.create(null),{timeout:1000});
assert.ok(Array.isArray(catalog));
const projects=Array.from(catalog,p=>({name:p.name,category:p.category,url:p.url,...(p.mergedInto?{mergedInto:p.mergedInto}:{})}));
assert.ok(projects.length);
assert.equal(projects.length,catalog.length);
assert.equal(new Set(projects.map(p=>p.name)).size,projects.length);
assert.ok(projects.every(p=>typeof p.name==='string'&&typeof p.category==='string'&&typeof p.url==='string'));
const byName=new Map(projects.map(p=>[p.name,p]));
for(const p of projects)if(p.mergedInto)assert.ok(byName.has(p.mergedInto)&&p.name!==p.mergedInto&&!byName.get(p.mergedInto).mergedInto,'Invalid merger: '+p.name);
assert.ok(projects.every(p=>new URL(p.url).origin==='https://semicolonxss.github.io'));
const calendar=readFileSync('calendar.html','utf8');
const events=JSON.parse(calendar.match(/const events=(\[.*?\]);function validDate/s)[1]);
assert.ok(events.length && events.every(e=>e.category==='formwheel' && typeof e.title==='string' && /^\d{4}-\d{2}-\d{2}$/.test(e.date)));
assert.equal(new Set(events.map(e=>e.id)).size,events.length);
const files={'api/v1/projects.json':{version:'1.2',mode:'static',complete:true,source:'assets/app.js projects array',projects},'api/v1/events.json':{version:'1.2',mode:'static',source:'calendar.html official events',events}};
for(const [path,data] of Object.entries(files)){
 const expected=JSON.stringify(data,null,2)+'\n';
 if(process.argv.includes('--check'))assert.equal(readFileSync(path,'utf8'),expected,path+' stale');
 else writeFileSync(path,expected);
}
console.log('Validated '+projects.length+' projects and '+events.length+' official events');
