import test from 'node:test';
import assert from 'node:assert/strict';
import {BLOCKS,LIMITS,newBlock,blank,example,validateProject,insertBlock,deleteBlock,patchBlock,findBlock,createRuntime,javaScriptView,editData,references,updateKey} from '../assets/code-blocks-core.mjs';
import {projectId} from '../shared/form-rank-core.mjs';
const b=newBlock;
test('all block types validate and all built-in examples round-trip',()=>{
 for(const name of Object.keys(BLOCKS)){const p=blank();p.start.push(b(name));assert.deepEqual(validateProject(JSON.parse(JSON.stringify(p))),p);}
 for(const name of ['hello','move','count','reflex','shopping','keyboard','ask','account']){const p=example(name);assert.deepEqual(validateProject(JSON.parse(JSON.stringify(p))),p);}
});
test('insert/reorder/nest/cross-stack/delete without mutating project, reject self nesting',()=>{
 const p=blank(),r=b('repeat'),a=b('print',{value:'A'}),c=b('print',{value:'B'});
 p.start=[a,r,c];const next=insertBlock(p,{stack:'start',parent:r.id,branch:'body',index:0},null,a.id);
 assert.deepEqual(p.start.map(x=>x.id),[a.id,r.id,c.id]);assert.equal(next.start[0].body[0].id,a.id);
 const moved=insertBlock(next,{stack:'click',index:0},null,c.id);assert.equal(moved.click[0].id,c.id);
 assert.throws(()=>insertBlock(moved,{stack:'start',parent:r.id,branch:'body',index:0},null,r.id),/자기 자신/);
 const out=patchBlock(moved,a.id,'value','New');assert.equal(findBlock(out,a.id).block.fields.value,'New');assert.equal(findBlock(moved,a.id).block.fields.value,'A');
 assert.equal(findBlock(deleteBlock(out,r.id),a.id),null);
});
test('reject unknown type, duplicate ids, malformed fields, oversized and overly deep programs',()=>{
 const p=blank();p.start=[{...b('print'),type:'eval'}];assert.throws(()=>validateProject(p));
 const a=b('print');p.start=[a,a];assert.throws(()=>validateProject(p),/유효하지 않은/);
 p.start=[b('color',{value:'url(javascript:bad)'})];assert.throws(()=>validateProject(p));
 p.start=Array.from({length:LIMITS.blocks+1},()=>b('print'));assert.throws(()=>validateProject(p));
 let child=b('print');for(let i=0;i<10;i++)child=b('repeat',{}, {body:[child]});p.start=[child];assert.throws(()=>validateProject(p));
});
test('execution computes repeat, variables, conditions, output, and movement',async()=>{
 const logs=[],statuses=[];let now=0;
 const rt=createRuntime({clock:()=>now,delay:async ms=>{now+=ms},random:()=>.5,onLog:v=>logs.push(v),onStatus:s=>statuses.push(s)});
 await rt.start({version:1,start:[b('set',{name:'x',value:'0'}),b('repeat',{value:'3'},{body:[b('change',{name:'x',value:'2'})]}),b('if',{left:'@x',op:'>=',right:'6'},{body:[b('print',{value:'@x'})],otherwise:[b('print',{value:'wrong'})]}),b('random',{name:'r',min:'1',max:'5'}),b('timer'),b('wait',{value:'320'}),b('elapsed',{name:'time'}),b('position',{x:'10',y:'20'}),b('move',{value:'20'}),b('turn',{value:'90'}),b('move',{value:'10'})],click:[]});
 assert.deepEqual(logs,['6']);assert.deepEqual(rt.state().variables,{x:6,r:3,time:320});assert.equal(rt.state().stage.x,30);assert.equal(rt.state().stage.y,30);assert.equal(statuses.at(-1),'실행 완료');
});
test('stage click script captures timer before modifying latch, repeated clicks handled',async()=>{
 let now=0;const rt=createRuntime({clock:()=>now,delay:async ms=>{now+=ms}});
 await rt.start({version:1,start:[b('timer'),b('set',{name:'클릭',value:'0'})],click:[b('elapsed',{name:'기록'}),b('set',{name:'클릭',value:'1'}),b('hide')]});
 now=247;assert.equal(await rt.click(),true);assert.equal(rt.state().variables['기록'],247);assert.equal(rt.state().variables['클릭'],1);assert.equal(await rt.click(),false);rt.stop();assert.equal(rt.state().active,false);
});
test('divide by zero and excessive repeat fail closed; program data is not evaluated',async()=>{
 const log=[],status=[];const rt=createRuntime({onLog:v=>log.push(v),onStatus:s=>status.push(s)});
 await rt.start({version:1,start:[b('print',{value:'<script>alert(1)</script>'}),b('change',{name:'x',op:'÷',value:'0'})],click:[]});
 assert.deepEqual(log,['<script>alert(1)</script>']);assert.match(status.at(-1),/0으로/);assert.equal(rt.state().active,false);
 await rt.start({version:1,start:[b('repeat',{value:'1001'},{body:[b('print')]})],click:[]});assert.match(status.at(-1),/반복 횟수/);
});
test('stop cancels waiting program, old run cannot mutate a new run',async()=>{
 const rt=createRuntime();const pending=rt.start({version:1,start:[b('wait',{value:'30000'}),b('set',{name:'old',value:'1'})],click:[]});
 rt.stop();await rt.start({version:1,start:[b('set',{name:'new',value:'2'})],click:[]});await pending;assert.deepEqual(rt.state().variables,{new:2});
});
test('JS learning preview escapes user literals and submode uses existing Code rank',()=>{
 const p=blank();p.start=[b('print',{value:'"\n<script>'}),b('if',{left:'@x',op:'<',right:'3'},{body:[b('say',{value:'yes'})],otherwise:[]})];const src=javaScriptView(p);
 assert.match(src,/vars\["x"\] < 3/);assert.ok(src.includes(JSON.stringify('"\n<script>')));assert.equal(projectId('/Formwheel/code-blocks.html'),'code');
});
test('legacy project migration retains all blocks and supports explicit data',()=>{
 const old={version:1,start:[b('set',{name:'점수',value:'2'})],click:[]};
 let p=validateProject(old);assert.deepEqual(p.start,old.start);assert.deepEqual(p.key,[]);assert.equal(p.keyCode,'Space');
 p=editData(p,'variables',null,{name:'점수',initial:'10'});p=editData(p,'lists',null,{name:'목록',items:['1','사과']});
 assert.deepEqual(p.variables,[{name:'점수',initial:'10'}]);assert.deepEqual(p.lists,[{name:'목록',items:['1','사과']}]);assert.deepEqual(validateProject(JSON.parse(JSON.stringify(p))),p);
 assert.throws(()=>editData(p,'variables',null,{name:'점수',initial:'5'}));assert.throws(()=>editData(p,'lists',null,{name:'목록',items:[]}));
});
test('rename updates variable and list references, refuses deletion while used',()=>{
 let p=blank();p.start=[b('set',{name:'점수',value:'1'}),b('print',{value:'@점수'}),b('listAdd',{list:'목록',value:'@점수'})];
 p=editData(p,'variables',null,{name:'점수',initial:'0'});p=editData(p,'lists',null,{name:'목록',items:[]});
 let n=editData(p,'variables','점수',{name:'점수2',initial:'5'});n=editData(n,'lists','목록',{name:'새 목록',items:['1']});
 assert.equal(n.start[0].fields.name,'점수2');assert.equal(n.start[1].fields.value,'@점수2');assert.equal(n.start[2].fields.value,'@점수2');assert.equal(n.start[2].fields.list,'새 목록');
 assert.equal(p.start[0].fields.name,'점수');assert.throws(()=>editData(n,'variables','점수2',null),/사용 중/);assert.throws(()=>editData(n,'lists','새 목록',null),/사용 중/);
 assert.deepEqual(references(n),{variables:['점수2'],lists:['새 목록']});
 n.start=[];assert.equal(editData(n,'lists','새 목록',null).lists.length,0);
});
test('list operations, order, one-based indexing, length, contains and join',async()=>{
 const p=blank();p.lists=[{name:'목록',items:['3','1']}];
 p.start=[b('listAdd',{value:'4'}),b('listInsert',{index:'2',value:'2'}),b('listReplace',{index:'1',value:'5'}),b('listDelete',{index:'3'}),b('listSort'),b('listReverse'),b('listGet',{index:'2',name:'항목'}),b('listLength',{name:'길이'}),b('listContains',{value:'2',name:'포함'}),b('listJoin',{separator:',',name:'문장'})];
 const rt=createRuntime();await rt.start(p);assert.deepEqual(rt.state().lists['목록'],[5,4,2]);assert.deepEqual(rt.state().variables,{'항목':4,'길이':3,'포함':1,'문장':'5,4,2'});
 p.start=[b('listClear')];await rt.start(p);assert.deepEqual(rt.state().lists['목록'],[]);assert.deepEqual(p.lists[0].items,['3','1']);
});
test('declared initial values and list items are reset each run; invalid list use fails closed',async()=>{
 const status=[];const rt=createRuntime({onStatus:s=>status.push(s)});const p=blank();p.variables=[{name:'점수',initial:'10'}];p.start=[b('change',{name:'점수',value:'2'})];
 await rt.start(p);assert.equal(rt.state().variables['점수'],12);await rt.start(p);assert.equal(rt.state().variables['점수'],12);
 p.start=[b('change'),b('resetVar')];await rt.start(p);assert.equal(rt.state().variables['점수'],10);
 p.start=[b('listGet')];await rt.start(p);assert.match(status.at(-1),/리스트를 만들어/);
 p.lists=[{name:'목록',items:['1']}];p.start=[b('listGet',{index:'0'})];await rt.start(p);assert.match(status.at(-1),/1부터/);
});
test('math, logic, text and new motion blocks',async()=>{
 const rt=createRuntime();const p=blank();p.start=[b('calculate',{name:'계산',left:'2',op:'^',right:'3'}),b('math',{name:'반올림',op:'반올림',value:'3.5'}),b('compare',{name:'비교',left:'@계산',op:'>',right:'7'}),b('logic',{name:'논리',left:'@비교',op:'그리고',right:'1'}),b('not',{name:'반대',value:'@논리'}),b('textJoin',{name:'문자',left:'세',right:'닷'}),b('textLength',{name:'길이',value:'@문자'}),b('textGet',{name:'글자',value:'@문자',index:'2'}),b('textContains',{name:'포함',value:'@문자',search:'닷'}),b('point',{value:'90'}),b('shift',{x:'4',y:'5'}),b('positionGet',{name:'좌표',axis:'y'}),b('size',{value:'200'})];await rt.start(p);
 assert.deepEqual(rt.state().variables,{'계산':8,'반올림':4,'비교':1,'논리':1,'반대':0,'문자':'세닷','길이':2,'글자':'닷','포함':1,'좌표':5});assert.equal(rt.state().stage.size,200);assert.equal(rt.state().stage.angle,90);
});
test('keyboard event starts only for selected key, survives export, moves block across scripts',async()=>{
 let p=updateKey(blank(),'ArrowRight');p.key=[b('move',{value:'20'})];p.start=[b('position')];const rt=createRuntime();await rt.start(p);assert.equal(await rt.keyPress('Space'),false);assert.equal(await rt.keyPress('ArrowRight'),true);assert.equal(rt.state().stage.x,20);rt.stop();assert.equal(await rt.keyPress('ArrowRight'),false);
 p=insertBlock(p,{stack:'click',index:0},null,p.key[0].id);assert.equal(p.key.length,0);assert.equal(p.click.length,1);assert.throws(()=>updateKey(p,'invalid'));
});
test('ask block stores real supplied string, stop cancels pending input',async()=>{
 let requested='';const rt=createRuntime({requestInput:async(q)=>{requested=q;return '파란색';}});await rt.start(example('ask'));assert.equal(requested,'좋아하는 색은?');assert.equal(rt.state().variables['답'],'파란색');
 const controller=createRuntime({requestInput:(q,s)=>new Promise((resolve,reject)=>s.addEventListener('abort',()=>reject(Error('STOP')),{once:true}))});const run=controller.start(example('ask'));controller.stop();await run;assert.equal(controller.state().active,false);
});
test('while completes and stop-all terminates forever loop without later writes',async()=>{
 const rt=createRuntime({delay:async()=>{}});const p=blank();p.start=[b('set',{name:'x',value:'0'}),b('while',{left:'@x',op:'<',right:'3'},{body:[b('change',{name:'x',value:'1'})]}),b('forever',{}, {body:[b('stopAll')]}),b('set',{name:'bad',value:'1'})];
 await rt.start(p);assert.equal(rt.state().variables.x,3);assert.equal(Object.hasOwn(rt.state().variables,'bad'),false);
});
test('all added blocks produce visible learning JS; data definitions reject malformed/excess values',()=>{
 for(const type of Object.keys(BLOCKS)){const p=blank();p.start=[b(type)];const js=javaScriptView(p);assert.ok(js.split('\n').some(line=>line.startsWith('  ')&&line.trim()!==''),type);}
 const p=blank();p.lists=[{name:'bad',items:Array(501).fill('x')}];assert.throws(()=>validateProject(p));p.lists=[];p.variables=[{name:' bad ',initial:'0'}];assert.throws(()=>validateProject(p));
});

import {blocksFromJavaScript} from '../assets/code-blocks-js.mjs';
test('supported JavaScript generated view can round-trip examples without executing source',()=>{
 for(const name of ['hello','move','count','shopping','keyboard','ask','account','reflex']){
  const a=example(name), b=blocksFromJavaScript(javaScriptView(a));
  assert.equal(javaScriptView(b),javaScriptView(a),name);
 }
});
test('editable JavaScript subset actually runs as blocks and shows typed live data',async()=>{
 const p=blocksFromJavaScript('let score=0; const fruit=["apple","pear"]; score += 2; fruit.push(score); if (score >= 2) { console.log(score); }');
 const log=[],runtime=createRuntime({onLog:v=>log.push(v)});
 await runtime.start(p);assert.deepEqual(log,['2']);assert.equal(runtime.state().variables.score,2);assert.deepEqual(runtime.state().lists.fruit,['apple','pear',2]);
 const exported=javaScriptView(p),again=blocksFromJavaScript(exported);assert.equal(javaScriptView(again),exported);
});
test('unsupported code, duplicate declarations, numeric string loss and malicious JS are rejected atomically',()=>{
 for(const src of ['fetch("https://example.invalid");','let x=0; x=window.location;','let x=1; let x=2;','let x="2";','let x=0; console.log("2");','console.log("a"); eval("x");','let x=0; if(x==0){ console.log("yes");','function arbitrary(){}','let x=0; x=Number(1)*Number(2); window.alert("x");'])
  assert.throws(()=>blocksFromJavaScript(src),/줄:|유효하지|입력값/);
});
