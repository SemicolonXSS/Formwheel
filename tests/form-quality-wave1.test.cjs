'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name+'.html'),'utf8');
function appScript(name){
 let blocks=[...read(name).matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)].filter(m=>!(/\bsrc\s*=/i.test(m[1])||/ld\+json/i.test(m[1])));
 if(name==='sudoku')blocks=blocks.filter(m=>/\bid="sudoku-classic-app"/.test(m[1]));
 assert.equal(blocks.length,1,name+' must have one complete standalone app script');
 return blocks[0][2];
}
class Element{
 constructor(tag='div',value=''){this.tagName=tag;this.value=value;this.children=[];this.hidden=false;this.disabled=false;this.readOnly=false;this.checked=false;this.style={};this.listeners={};this.textContent='';this.parentElement={hidden:false};this.selectionStart=0;this.selectionEnd=0;this.maxLength=3000;const classes=new Set();this.classList={add(name){classes.add(name)},toggle(name,on){if(on)classes.add(name);else classes.delete(name)},contains(name){return classes.has(name)}}}
 addEventListener(type,fn){(this.listeners[type]??=[]).push(fn)}
 dispatchEvent(event){event.target=this;for(const fn of this.listeners[event.type]||[])fn(event);this['on'+event.type]?.(event);return true}
 click(){this.dispatchEvent({type:'click'})}
 append(...els){for(const el of els){if(typeof el==='string')this.textContent+=el;else this.children.push(el)}if(this.tagName==='select'&&this.children.length&&!this.value)this.value=String(this.children[0].value)}
 appendChild(el){this.append(el);return el}
 add(el){this.append(el)}
 replaceChildren(...els){this.children=[];this.textContent='';if(this.tagName==='select')this.value='';this.append(...els)}
 setAttribute(){}
 focus(){}
 setRangeText(text,start,end){this.value=this.value.slice(0,start)+text+this.value.slice(end);this.selectionStart=this.selectionEnd=start+text.length}
 querySelectorAll(tag){return this.children.flatMap(c=>[...(c.tagName===tag?[c]:[]),...c.querySelectorAll(tag)])}
 set selectedIndex(i){this.value=String(this.children[i]?.value??'')}
 get selectedIndex(){return this.children.findIndex(c=>String(c.value)===String(this.value))}
}
function harness(name,{now=new Date(2026,11,19,6,59,0).getTime(),storage={},storageWritesFail=false}={}){
 const clock={now},data=new Map(Object.entries(storage)),ids={};
 const defaults=name==='typing'?{mode:'general',lang:'ko',level:'easy',duration:'60',snippet:'',answer:'',customText:''}:name==='alarm'?{time:'07:00',mode:'',difficulty:'2'}:{difficulty:'normal'};
 for(const [id,value] of Object.entries(defaults))ids[id]=new Element(['mode','lang','level','duration','snippet','difficulty'].includes(id)?'select':'input',value);
 const el=id=>ids[id]??=(new Element());
 if(name==='typing')el('repeat').checked=true;
 const document=new Element(),window=new Element();document.getElementById=el;document.createElement=tag=>new Element(tag);document.createDocumentFragment=()=>new Element();document.querySelectorAll=()=>Object.values(ids).filter(x=>['input','select'].includes(x.tagName)).concat(name==='alarm'?el('days').querySelectorAll('input'):[]);document.hidden=false;
 class FakeDate extends Date{constructor(...args){super(...(args.length?args:[clock.now]))}static now(){return clock.now}}
 let seq=0;const intervals=new Map();
 const context=vm.createContext({document,window,URLSearchParams,location:{search:''},Option:function(txt,value){const e=new Element('option',String(value));e.textContent=txt;return e},Date:FakeDate,performance:{now:()=>clock.now-now},localStorage:{getItem:key=>data.get(key)??null,setItem:(key,value)=>{if(storageWritesFail)throw new Error('quota');data.set(key,value)},removeItem:key=>{if(storageWritesFail)throw new Error('denied');data.delete(key)}},setInterval:fn=>{const k=++seq;intervals.set(k,fn);return k},clearInterval:k=>intervals.delete(k),setTimeout:()=>++seq,clearTimeout(){},confirm:()=>true,console,Event:function(type,props={}){return {type,...props}}});
 vm.runInContext(appScript(name),context,{filename:name+'.html'});
 return {el,clock,data,document,window,run:code=>vm.runInContext(code,context),tick:()=>{for(const fn of [...intervals.values()])fn()}};
}
const event=(el,type,props={})=>el.dispatchEvent({type,preventDefault(){},...props});
test('Typing inline JS parses and the rank tracker is outside the example string',()=>{
 assert.doesNotThrow(()=>new vm.Script(appScript('typing')));
 const html=read('typing');assert.match(html,/<\/script>\s*<script type="module" src="\.\/shared\/form-rank-tracker\.mjs"><\/script>/);
});
test('Typing IME begins elapsed time, commits once, supports touch repeat and ignores uncommitted text at deadline',()=>{
 const h=harness('typing'),{el,clock,tick}=h;
 el('mode').value='custom';event(el('mode'),'change');el('customText').value='한글';event(el('customText'),'input');el('duration').value='30';event(el('duration'),'change');
 const a=el('answer');event(a,'compositionstart');clock.now+=2000;a.value='ㅎ';event(a,'input',{isComposing:true});tick();
 assert.equal(el('remaining').textContent,'28초');assert.equal(el('progress').textContent,'0%');assert.equal(el('speed').textContent,0);assert.equal(a.readOnly,false);
 event(a,'keydown',{key:'Enter',isComposing:false});assert.equal(el('enterCount').textContent,0);
 a.value='한글';event(a,'compositionend');event(a,'input');assert.equal(el('progress').textContent,'100%');assert.equal(el('speed').textContent,60);assert.equal(a.readOnly,true);assert.equal(el('repeatNext').hidden,false);
 el('repeatNext').click();assert.equal(a.value,'');assert.equal(a.readOnly,false);assert.equal(el('enterCount').textContent,0);assert.equal(el('remaining').textContent,'28초');
 a.value='한';event(a,'input');clock.now+=1000;event(a,'compositionstart');a.value='한글';event(a,'input',{isComposing:true});clock.now+=29000;tick();
 assert.equal(a.disabled,true);assert.equal(a.value,'한');assert.equal(el('repeatNext').hidden,true);assert.equal(el('remaining').textContent,'0초');assert.match(el('status').textContent,/시간이 끝났/);
 assert.equal(el('speed').textContent,6); // 3 committed correct code points over 30 seconds.
});
test('Typing does not save absurd one-frame scores or accept a late input before the interval tick',()=>{
 const h=harness('typing'),{el,clock,data}=h;
 el('mode').value='custom';event(el('mode'),'change');el('customText').value='A';event(el('customText'),'input');
 const answer=el('answer');event(answer,'beforeinput',{inputType:'insertText'});answer.value='A';event(answer,'input');
 assert.equal(el('speed').textContent,0);assert.equal(data.has('fw-typing-lab-best-v1'),false);
 el('restart').click();el('duration').value='30';event(el('duration'),'change');event(answer,'beforeinput',{inputType:'insertText'});clock.now+=31000;answer.value='A';event(answer,'input');
 assert.equal(answer.value,'');assert.equal(answer.disabled,true);assert.equal(el('progress').textContent,'0%');assert.equal(data.has('fw-typing-lab-best-v1'),false);
});
test('Typing can change a selected example without disabling repeat mode',()=>{
 const {el}=harness('typing');el('mode').value='python';event(el('mode'),'change');
 assert.equal(el('repeat').checked,true);assert.equal(el('next').disabled,false);
 const old=el('snippet').value;el('answer').value='x';event(el('answer'),'input');el('next').click();
 assert.notEqual(el('snippet').value,old);assert.equal(el('repeat').checked,true);assert.equal(el('answer').value,'');assert.equal(el('remaining').textContent,'60초');
});
test('Typing code indentation allows keyboard focus to move after Escape',()=>{
 const {el}=harness('typing');el('mode').value='python';event(el('mode'),'change');
 const a=el('answer');let blocked=false;const key=(k,props={})=>{blocked=false;event(a,'keydown',{key:k,preventDefault(){blocked=true},...props});return blocked};
 assert.equal(key('Tab'),true);assert.equal(a.value,'    ');
 key('Escape');assert.equal(key('Tab'),false);assert.equal(a.value,'    ');
 assert.equal(key('Tab'),true);assert.equal(a.value,'        ');assert.equal(key('Tab',{shiftKey:true}),false);
});
test('Typing preserves unreadable best-record data until the user explicitly clears it',()=>{
 const key='fw-typing-lab-best-v1',raw='{broken';const {el,clock,data}=harness('typing',{storage:{[key]:raw}});
 assert.match(el('best').textContent,/읽을 수 없/);
 el('mode').value='custom';event(el('mode'),'change');el('customText').value='AB';event(el('customText'),'input');
 const a=el('answer');a.value='A';event(a,'input');clock.now+=2000;a.value='AB';event(a,'input');
 assert.equal(data.get(key),raw);assert.match(el('best').textContent,/읽을 수 없/);
 el('clearBest').click();assert.equal(data.has(key),false);
});
test('Typing reports best-record save and clear failures instead of silently succeeding',()=>{
 const {el,clock,data}=harness('typing',{storageWritesFail:true});
 el('mode').value='custom';event(el('mode'),'change');el('customText').value='AB';event(el('customText'),'input');
 const a=el('answer');a.value='A';event(a,'input');clock.now+=2000;a.value='AB';event(a,'input');
 assert.match(el('best').textContent,/저장하지 못/);assert.equal(data.size,0);
 el('clearBest').click();assert.match(el('best').textContent,/초기화하지 못/);
});
test('Typing keeps other valid best records while saving a new valid result',()=>{
 const key='fw-typing-lab-best-v1',previous={'general-ko-easy-60':{cpm:100,accuracy:95}};
 const {el,clock,data}=harness('typing',{storage:{[key]:JSON.stringify(previous)}});
 el('mode').value='custom';event(el('mode'),'change');el('customText').value='AB';event(el('customText'),'input');
 const a=el('answer');a.value='A';event(a,'input');clock.now+=2000;a.value='AB';event(a,'input');
 const saved=JSON.parse(data.get(key));assert.deepEqual(saved['general-ko-easy-60'],previous['general-ko-easy-60']);
 assert.equal(Object.keys(saved).length,2);assert.match(el('best').textContent,/60타\/분/);
});
test('Alarm maze can be solved by actual movement controls',()=>{
 const h=harness('alarm'),{el}=h;el('mode').value='1';el('test').click();
 for(const arrow of ['↓','↓','↓','→','→','→'])el('board').children.find(b=>b.textContent===arrow).click();
 assert.equal(el('game').hidden,true);assert.match(el('status').textContent,/미션 완료/);
});
test('Alarm fires once after missing the minute; snooze and cancel follow absolute time',()=>{
 const h=harness('alarm'),{el,clock,window,tick,run}=h;el('mode').value='6';el('arm').click();
 assert.match(el('scheduled').textContent,/다음 예약/);assert.equal(run('next'),new Date(2026,11,19,7).getTime());
 clock.now=new Date(2026,11,19,7,5).getTime();event(window,'pageshow');assert.equal(el('game').hidden,false);
 assert.equal(run('next'),new Date(2026,11,20,7).getTime());el('snooze').click();assert.equal(el('game').hidden,true);
 clock.now+=299999;tick();assert.equal(el('game').hidden,true);clock.now++;tick();assert.equal(el('game').hidden,false);
 el('stop').click();tick();assert.equal(el('game').hidden,true);
 el('cancel').click();clock.now+=86400000;tick();assert.equal(el('game').hidden,true);assert.equal(el('scheduled').hidden,true);
});
test('Alarm skips unselected days and rejects malformed time',()=>{
 const h=harness('alarm');assert.equal(h.run("nextAlarmAt(Date.now(),'07:00',[1])"),new Date(2026,11,21,7).getTime());
 assert.equal(h.run("nextAlarmAt(Date.now(),'25:00',[1])"),0);assert.equal(h.run("nextAlarmAt(Date.now(),'07:00',[])"),0);
});
function independentCount(board){
 const rows=Array.from({length:9},()=>new Set()),cols=Array.from({length:9},()=>new Set()),boxes=Array.from({length:9},()=>new Set()),b=board.slice();
 const indices=i=>[Math.floor(i/9),i%9,Math.floor(i/27)*3+Math.floor(i%9/3)];
 for(let i=0;i<81;i++)if(b[i]){const [r,c,k]=indices(i),n=b[i];if(rows[r].has(n)||cols[c].has(n)||boxes[k].has(n))return 0;rows[r].add(n);cols[c].add(n);boxes[k].add(n)}
 function visit(){let pick=-1,opts=[];for(let i=0;i<81;i++)if(!b[i]){const [r,c,k]=indices(i),choices=[1,2,3,4,5,6,7,8,9].filter(n=>!rows[r].has(n)&&!cols[c].has(n)&&!boxes[k].has(n));if(!choices.length)return 0;if(pick===-1||choices.length<opts.length){pick=i;opts=choices}if(opts.length===1)break}if(pick===-1)return 1;let count=0;const [r,c,k]=indices(pick);for(const n of opts){b[pick]=n;rows[r].add(n);cols[c].add(n);boxes[k].add(n);count+=visit();b[pick]=0;rows[r].delete(n);cols[c].delete(n);boxes[k].delete(n);if(count>=2)break}return count}
 return visit();
}
test('Sudoku generator produces valid unique puzzles at all five difficulties, verified independently',()=>{
 const prefix=appScript('sudoku').split('function save()')[0].replace(/^\s*\(\(\)=>\{/,''),ctx=vm.createContext({document:{getElementById(){}}});vm.runInContext(prefix,ctx);
 for(const level of ['beginner','easy','normal','hard','expert']){
  const game=vm.runInContext('generate('+JSON.stringify(level)+')',ctx);
  assert.equal(independentCount(game.solved),1);assert.equal(independentCount(game.p),1);assert.ok(game.p.every((n,i)=>n===0||n===game.solved[i]));
 }
 assert.equal(vm.runInContext('solve(Array(81).fill(1)).count',ctx),0);
});
test('Sudoku recovers valid progress, ignoring malformed undo snapshots and preserving wrong guesses',()=>{
 const first=harness('sudoku'),key='formwheel-sudoku-v1',save=JSON.parse(first.data.get(key));const idx=save.puzzle.indexOf(0);assert.ok(idx>=0);
 const wrong=save.solution[idx]%9+1;save.values[idx]=wrong;save.finished=true;
 save.history=[null,{values:[1],notes:[]},{values:save.puzzle.slice(),notes:Array.from({length:81},()=>[])}];
 const restored=harness('sudoku',{storage:{[key]:JSON.stringify(save)}});assert.match(restored.el('status').textContent,/이어서/);
 restored.el('undo').click();assert.equal(JSON.parse(restored.data.get(key)).values[idx],0);restored.el('undo').click();assert.equal(JSON.parse(restored.data.get(key)).history.length,0);
});
test('Sudoku backs up an invalid save before opening another puzzle',()=>{
 const key='formwheel-sudoku-v1',raw=JSON.stringify({puzzle:Array(81).fill(1),solution:Array(81).fill(1),values:Array(81).fill(1),difficulty:'normal'});
 const restored=harness('sudoku',{storage:{[key]:raw}});const backup=[...restored.data.entries()].find(([k])=>k.startsWith(key+'-recovery-'));assert.equal(backup?.[1],raw);assert.match(restored.el('status').textContent,/백업/);
});
