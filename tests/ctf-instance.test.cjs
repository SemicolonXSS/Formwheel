const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { webcrypto } = require('node:crypto');
const root = path.resolve(__dirname, '..');
const script = fs.readFileSync(path.join(root, 'ctf-labs/instance.js'), 'utf8');
function api() {
  const data = new Map();
  const context = vm.createContext({ crypto: webcrypto, localStorage: {
    getItem: k => data.get(k) ?? null, setItem: (k,v) => data.set(k,v), removeItem: k => data.delete(k)
  }});
  vm.runInContext(script, context);
  return context.FWCTFInstance;
}
test('60 separate pages map to unchanged problem numbers', () => {
  const ctf = fs.readFileSync(path.join(root, 'CTF.html'), 'utf8');
  const numbers = Object.values(JSON.parse(ctf.match(/const questionNumbers=(\{[^;]+\});/)[1])).sort((a,b)=>a-b);
  assert.deepEqual(numbers, Array.from({length:60},(_,i)=>i+1));
  for(const n of numbers) {
    const html = fs.readFileSync(path.join(root,'ctf-labs',String(n).padStart(3,'0')+'.html'),'utf8');
    assert.match(html,new RegExp('data-question="'+n+'"'));
    assert.match(html,new RegExp('CTF\\.html\\?que='+n+'["&]'));
    assert.match(html,/id="evidence-source"/);
    assert.match(html,/id="workspace" hidden/);
    assert.match(html,/connect-src 'none'/);
    assert.match(html,/noindex,nofollow/);
  }
  assert.match(ctf,/ctf-labs\/instance\.js/);
  assert.match(ctf,/id="instance-start"/);
});
test('random instance IDs are scoped to each problem, and replacing invalidates old ID', () => {
  const a=api(); const r=a.start(33); const other=a.start(32);
  assert.match(r.token,/^[a-f0-9]{32}$/); assert.notEqual(r.token,other.token);
  assert.equal(a.match(32,r.token),null); assert.ok(a.match(33,r.token));
  const next=a.start(33);assert.notEqual(next.token,r.token); assert.equal(a.match(33,r.token),null);
  assert.equal(a.path(33,next.token),'ctf-labs/033.html#instance='+next.token);
  assert.throws(()=>a.start(61)); assert.throws(()=>a.path(1,'bad'));
});
test('30-minute expiry and bounded extension', () => {
  const a=api(), now=1000, r=a.start(1,now);
  const limit=now+1800000;
  assert.equal(r.expiresAt,limit);assert.ok(a.match(1,r.token,limit-1));assert.equal(a.match(1,r.token,limit),null);
  assert.equal(a.extend(1,r.token,now).expiresAt,limit+900000);
  assert.equal(a.extend(1,r.token,now).expiresAt,limit+1800000);
  assert.equal(a.extend(1,r.token,now),null);
  assert.equal(a.clock(limit, now),'30:00');assert.equal(a.clock(limit,limit+1),'00:00');
});
test('workspace notes and line markers persist only for the matching session', () => {
  const a=api(), r=a.start(5);assert.equal(a.save(5,'invalid',{notes:'no'}),null);
  a.save(5,r.token,{notes:'practice',draft:'draft',marked:[1,1,3,-1,1000]});
  let stored=a.read(5);assert.equal(stored.notes,'practice');assert.equal(stored.draft,'draft');assert.equal(JSON.stringify(stored.marked),'[1,3]');
  assert.equal(a.stop(5,r.token),true);assert.equal(a.read(5),null);
  stored=a.start(5);assert.equal(stored.notes,'');assert.equal(stored.marked.length,0);
});
test('lab title, prompt and inert evidence match the original CTF data', () => {
  const ctf=fs.readFileSync(path.join(root,'CTF.html'),'utf8');
  const rawText=ctf.match(/const raw=(\[[\s\S]*?\n\]);/)[1];
  const nums=JSON.parse(ctf.match(/const questionNumbers=(\{[^;]+\});/)[1]);
  const raw=vm.runInNewContext(rawText);
  const escape=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
  for(const [id,category,difficulty,title,prompt,evidence] of raw){
    const html=fs.readFileSync(path.join(root,'ctf-labs',String(nums[id]).padStart(3,'0')+'.html'),'utf8');
    assert.ok(html.includes('<h1>'+escape(title)+'</h1>'),id+' title');
    assert.ok(html.includes('<p>'+escape(prompt)+'</p>'),id+' prompt');
    assert.ok(html.includes('<pre id="evidence-source" hidden>'+escape(evidence)+'</pre>'),id+' evidence');
  }
});
