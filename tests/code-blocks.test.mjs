import test from 'node:test';
import assert from 'node:assert/strict';
import {BLOCKS,LIMITS,newBlock,blank,example,validateProject,insertBlock,deleteBlock,patchBlock,findBlock,createRuntime,javaScriptView} from '../assets/code-blocks-core.mjs';
import {projectId} from '../shared/form-rank-core.mjs';
const b=newBlock;
test('all block types validate and all built-in examples round-trip',()=>{
 for(const name of Object.keys(BLOCKS)){const p=blank();p.start.push(b(name));assert.deepEqual(validateProject(JSON.parse(JSON.stringify(p))),p);}
 for(const name of ['hello','move','count','reflex']){const p=example(name);assert.deepEqual(validateProject(JSON.parse(JSON.stringify(p))),p);}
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
