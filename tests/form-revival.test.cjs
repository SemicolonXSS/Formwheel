// Deterministic UI-state tests using a small DOM double. Browser smoke tests are separate.
const {test}=require('node:test'), assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
class Element{
 constructor(tag='div'){this.tagName=tag;this.children=[];this.value='';this.disabled=false;this.hidden=false;this.attrs={};this.textContent='';this.className='';this.style={};this.classList={toggle(){},remove(){}}}
 append(...items){this.children.push(...items)} replaceChildren(...items){this.children=items;this.textContent=''} add(item){this.append(item)} setAttribute(k,v){this.attrs[k]=v} addEventListener(){}
 get firstChild(){return this.children[0]} click(){if(!this.disabled)this.onclick?.()}
}
function harness(path,prefix,fragment,defaults={}){
 const html=fs.readFileSync(path,'utf8'),start=html.indexOf(fragment);assert.ok(start>=0);
 const script=html.slice(start).match(/<script>([\s\S]*?)<\/script>/)[1];
 const els=new Map(),store=new Map(),timers=new Map();let tid=0;
 const get=id=>{if(!els.has(id)){const e=new Element();e.value=defaults[id]??'';els.set(id,e)}return els.get(id)};
 const localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)};
 const document={getElementById:get,createElement:t=>new Element(t),createTextNode:s=>s,addEventListener(){}};
 const ctx={document,localStorage,Intl,Date,Math,Number,JSON,Set,Object,Array,window:{},navigator:{},location:{origin:'https://test',pathname:'/test'},Option:function(t,v){this.text=t;this.value=v},confirm:()=>true,setTimeout:(f)=>{timers.set(++tid,f);return tid},clearTimeout:i=>timers.delete(i),setInterval:()=>0,clearInterval(){}};
 function run(){vm.runInNewContext(script,ctx,{timeout:1000})}
 function flush(){const values=[...timers.values()];timers.clear();values.forEach(f=>f())}
 run();return {get:id=>get(prefix+id),store,flush,run};
}
test('8 experiment modes, deterministic daily, completion and stop',()=>{
 const h=harness('random-lab.html','de-','id="daily-experiments"',{'de-level':'1','de-mode':'daily'}),g=h.get;
 for(const mode of ['color','reverse','number','gravity','memory','fake','pattern','rule']){
  g('mode').value=mode;g('start').click();h.flush();assert.ok(g('options').children.length>=3,mode);g('options').children[0].click();g('stop').click();h.flush();assert.equal(g('options').children.length,0);
 }
 g('mode').value='daily';g('start').click();let cue=g('cue').textContent;g('stop').click();g('start').click();assert.equal(g('cue').textContent,cue);
 for(let i=0;i<5;i++){h.flush();g('options').children[0].click();h.flush()}
 assert.match(g('cue').textContent,/실험 완료/);assert.ok(h.store.has('fw-daily-experiments-v1'));assert.equal(g('share').disabled,false);
});
test('Studio preserves independent storage and validates shares; scene restore',()=>{
 const h=harness('loop.html','ls-','id="loop-studio"',{'ls-scene':'0'}),g=h.get;
 g('length').value='32';g('length').onchange();
 const first=()=>g('tracks').children[0], grid=()=>first().children[2];
 const settings=first().children[1],period=settings.children[0].children[1];period.value='32';period.onchange();grid().children[20].click();assert.equal(grid().children[20].attrs['aria-pressed'],'true');
 g('store-scene').click();g('clear').click();assert.equal(grid().children[20].attrs['aria-pressed'],'false');g('load-scene').click();assert.equal(grid().children[20].attrs['aria-pressed'],'true');
 g('save').click();g('export').click();assert.equal(JSON.parse(g('code').value).length,32);g('code').value='{}';g('import').click();assert.match(g('status').textContent,/지원하지 않는/);assert.equal(h.store.has('formwheel-loop-v2'),false);
});
test('Arena: readiness, ballot, three rounds, team averages and history',()=>{
 const h=harness('party.html','arena-','id="form-arena"',{'arena-count':'4','arena-format':'team','arena-rounds':'3'}),g=h.get;
 g('create').click();for(let i=0;i<4;i++)g('players').children[i].children.at(-1).click();g('actions').children[0].click();
 for(let j=0;j<3;j++){
  for(let i=0;i<4;i++){const select=g('votes').children[i].children[0].children.at(-1);select.value=String(j);select.onchange()}
  g('actions').children[0].click();g('actions').children[1].click();
  for(let i=0;i<4;i++){const input=g('results').children[i+1].children[0].children.at(-1);input.value=String(70+i)}
  g('actions').children[0].click();
 }
 assert.match(g('phase').textContent,/대회 완료/);assert.match(g('results').children[0].textContent,/TEAM B 216/);assert.equal(JSON.parse(h.store.get('fw-form-arena-v1')).completed.length,3);assert.equal(JSON.parse(h.store.get('fw-form-arena-history-v1')).length,1);
});
