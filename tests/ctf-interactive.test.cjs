const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const api=require('../ctf-real/interactive.js');
const data=require('../ctf-real/data.js');
const root=path.resolve(__dirname,'..');
test('all seven fictional sites have interactive missions and distinct flags',()=>{
 assert.deepEqual(Object.keys(api.configs).sort(),data.sites.map(s=>s.id).sort());
 const flags=[];
 for(const [id,c] of Object.entries(api.configs)){
  let state=api.initially();
  assert.equal(api.flag(id,state),null);
  for(const t of c.steps){
   assert.equal(api.submit(id,state,[]).ok,false);
   assert.equal(api.submit(id,state,[...t.picks,'unknown']).ok,false);
   const next=api.submit(id,state,t.picks);
   assert.equal(next.ok,true);state=next.state;
  }
  assert.equal(api.points(id,state),c.goal);
  flags.push(api.flag(id,state));
  assert.equal(api.submit(id,state,[]).ok,false);
 }
 assert.equal(new Set(flags).size,7);
});
test('market earns exactly five million fictional won from five catalog-matched orders',()=>{
 let s=api.initially();
 for(const t of api.configs.mintmarket.steps){
  const p=api.points('mintmarket',s);
  assert.equal(api.submit('mintmarket',s,[t.picks[0]]).ok,false);
  s=api.submit('mintmarket',s,t.picks).state;
  assert.equal(api.points('mintmarket',s)-p,1000000);
 }
 assert.equal(api.points('mintmarket',s),5000000);
});
test('invalid stored states are reset and legacy content remains independent',()=>{
 for(const id of Object.keys(api.configs)){
  for(const val of [-1,1.5,999,'2',null])assert.deepEqual(api.valid(id,{stage:val}),{stage:0});
  const html=fs.readFileSync(path.join(root,'ctf-real',id+'.html'),'utf8');
  assert.match(html,/missions\.js/);assert.match(html,/interactive\.css/);
  assert.match(html,/connect-src 'none'/);assert.match(html,/form-action 'none'/);
  assert.doesNotMatch(html,/src="\.\/data\.js"|src="\.\/site\.js"|src="\.\/interactive\.js"/);
 }
 const js=fs.readFileSync(path.join(root,'ctf-real/interactive.js'),'utf8');
 assert.doesNotMatch(js,/\b(?:fetch|eval)\s*\(|XMLHttpRequest|WebSocket|innerHTML|document\.write|firebase/i);
 assert.doesNotMatch(js,/fw-ctf-progress-v1/);
});
test('DOM harness: all seven missions render, respond to clicks, persist and reset',()=>{
 const vm=require('node:vm');
 const source=fs.readFileSync(path.join(root,'ctf-real/interactive.js'),'utf8');
 class Element{
  constructor(tag){this.tagName=tag;this.children=[];this.attrs={};this.dataset={};this.textContent=''}
  append(...nodes){this.children.push(...nodes)}
  replaceChildren(...nodes){this.children=nodes}
  setAttribute(k,v){this.attrs[k]=v}
  before(node){this.parent.children.splice(this.parent.children.indexOf(this),0,node)}
  querySelectorAll(sel){const c=sel.slice(1),found=[];const visit=e=>{if((e.className||'').split(' ').includes(c))found.push(e);e.children.forEach(visit)};visit(this);return found}
  focus(){}
 }
 for(const [id,config] of Object.entries(api.configs)){
  const parent=new Element('main'), heading=new Element('h2');heading.parent=parent;parent.append(heading);
  const state=new Map();
  const body=new Element('body');body.dataset.site=id;
  const document={body,createElement:t=>new Element(t),getElementById:k=>k==='legacy-heading'?heading:null};
  const context={document,localStorage:{getItem:k=>state.get(k)||null,setItem:(k,v)=>state.set(k,v)},confirm:()=>true};
  vm.runInNewContext(source,context);
  let host=parent.children[0];
  for(const t of config.steps){
   for(const pick of t.picks)host.querySelectorAll('.ix-option')[t.options.findIndex(o=>o.id===pick)].onclick();
   host.querySelectorAll('.ix-primary')[0].onclick();
  }
  assert.equal(host.querySelectorAll('.ix-flag').length,1,id);
  assert.equal(JSON.parse([...state.values()][0]).stage,config.steps.length);
  parent.children=[heading];
  vm.runInNewContext(source,context);
  host=parent.children[0];
  assert.equal(host.querySelectorAll('.ix-flag').length,1,id+' reload');
  host.querySelectorAll('.ix-reset')[0].onclick();
  assert.equal(host.querySelectorAll('.ix-flag').length,0,id+' reset');
 }
});
