import {blank,validateProject,createRuntime,newBlock} from './code-blocks-core.mjs?v=4';
export const WORLD_LIMITS={scenes:4,sprites:6,signals:128,transitions:32};
const nameOk=n=>typeof n==='string'&&n.trim()===n&&n.length>0&&n.length<=40&&!/[\u0000-\u001f]/.test(n);
export function sprite(name,script=blank()){return{name,script,x:0,y:0};}
export function worldFrom(project){return{scenes:[{name:'장면 1',sprites:[sprite('오브젝트 1',project)]}]};}
export function validateWorld(w){
 if(!w||!Array.isArray(w.scenes)||!w.scenes.length||w.scenes.length>WORLD_LIMITS.scenes)throw Error('장면은 1~4개까지 가능합니다.');
 const names=new Set();return{scenes:w.scenes.map(scene=>{
  if(!scene||!nameOk(scene.name)||names.has(scene.name)||!Array.isArray(scene.sprites)||!scene.sprites.length||scene.sprites.length>WORLD_LIMITS.sprites)throw Error('장면 이름 또는 오브젝트 수를 확인하세요.');
  names.add(scene.name);const sprites=new Set();return{name:scene.name,sprites:scene.sprites.map(o=>{
   if(!o||!nameOk(o.name)||sprites.has(o.name)||!Number.isFinite(o.x)||!Number.isFinite(o.y)||Math.abs(o.x)>180||Math.abs(o.y)>120)throw Error('오브젝트 이름 또는 위치를 확인하세요.');
   sprites.add(o.name);return{name:o.name,x:o.x,y:o.y,script:validateProject(o.script)};
  })};})};
}
export function unpack(raw){const project=validateProject(raw);return{project,world:raw.world===undefined?null:validateWorld(raw.world)};}
export function pack(project,world){return world?{...validateProject(world.scenes[0].sprites[0].script),world:validateWorld(world)}:validateProject(project);}
export function worldExample(){const a=blank(),b=blank(),c=blank();a.start=[newBlock('say',{value:'클릭하면 친구에게 신호!'})];a.click=[newBlock('sendSignal',{value:'반가워'})];b.signalName='반가워';b.signal=[newBlock('say',{value:'신호 받았어요!'}),newBlock('wait',{value:'500'}),newBlock('switchScene',{value:'장면 2'})];c.start=[newBlock('say',{value:'다음 장면 도착!'})];return {scenes:[{name:'장면 1',sprites:[{name:'보내는 친구',x:-80,y:0,script:a},{name:'받는 친구',x:80,y:0,script:b}]},{name:'장면 2',sprites:[sprite('주인공',c)]}]};}
// One runtime per object. Signals are dispatched to all matching receivers in FIFO
// order; each receiver is serialized. Scene generations invalidate prior events.
export function createWorldRuntime(options={}){
 let world=null,runtimes=[],states=[],active=false,sceneIndex=0,generation=0,signals=0,transitions=0,queues=[],draining=[],sceneQueued=false,started=0;
 const clock=options.clock||(()=>performance.now());
 const state=()=>({active,scene:sceneIndex,objects:states.map((s,i)=>({name:world?.scenes[sceneIndex]?.sprites[i]?.name,...s}))});
 const update=()=>options.onUpdate?.(state());
 function stop(message='실행 정지'){generation++;active=false;for(const r of runtimes)r.stop(message);queues=[];draining=[];sceneQueued=false;update();options.onStatus?.(message,null);}
 function fail(message){stop('오류: '+message);}
 function dispatch(signal,g){if(g!==generation||!active)return;if(++signals>WORLD_LIMITS.signals||clock()-started>180000){fail('신호 실행 한도에 도달했어요.');return;}for(let i=0;i<runtimes.length;i++){if(world.scenes[sceneIndex].sprites[i].script.signalName!==signal)continue;queues[i].push(signal);if(!draining[i]){draining[i]=true;queueMicrotask(async()=>{while(g===generation&&queues[i]?.length){await runtimes[i].receive(queues[i].shift());}if(g===generation)draining[i]=false;});}}}
 function switchScene(name,g){if(g!==generation||!active||sceneQueued)return;const next=world.scenes.findIndex(s=>s.name===name);if(next<0){fail('장면을 찾을 수 없어요.');return;}if(++transitions>WORLD_LIMITS.transitions){fail('장면 전환 한도에 도달했어요.');return;}sceneQueued=true;queueMicrotask(()=>{if(g===generation&&active)enter(next);});}
 function enter(index){generation++;const g=generation;for(const r of runtimes)r.stop();sceneIndex=index;sceneQueued=false;active=true;const sprites=world.scenes[index].sprites;states=sprites.map(()=>({}));queues=sprites.map(()=>[]);draining=sprites.map(()=>false);
 runtimes=sprites.map((o,i)=>createRuntime({...options,keepAlive:true,initialStage:{x:o.x,y:o.y},onUpdate:s=>{if(g!==generation)return;states[i]=s;update()},onLog:v=>{if(g===generation)options.onLog?.(v)},onClear:()=>{if(g===generation)options.onClear?.()},onStatus:(status,id)=>{if(g!==generation)return;if(status.startsWith('오류:'))fail(status.slice(4));else if(status==='실행 완료'){stop(status);}else options.onStatus?.(status,id)},onSignal:s=>dispatch(s,g),onScene:n=>switchScene(n,g)}));
 for(let i=0;i<runtimes.length&&g===generation;i++)runtimes[i].start(sprites[i].script).catch(e=>{if(g===generation)fail(e.message)});update();
 }
 function start(w,index=0){const next=validateWorld(w);stop();world=next;signals=transitions=0;started=clock();enter(index>=0&&index<world.scenes.length?index:0);}
 function clearAccountData(){let changed=false;for(const r of runtimes)if(r.clearAccountData())changed=true;if(changed){stop('계정이 변경되어 실행 기록을 지웠어요.');states=[];options.onClear?.();update();}return changed;}
 return{start,stop,state,click:i=>runtimes[i]?.click(),keyPress:key=>Promise.all(runtimes.map(r=>r.keyPress(key))),clearAccountData};
}
