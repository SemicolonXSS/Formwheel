import {blocksFromJavaScript} from './code-blocks-js.mjs?v=1';
import {BLOCKS,LIMITS,KEYS,references,editData,updateKey,blank,newBlock,validateProject,findBlock,targetList,insertBlock,deleteBlock,patchBlock,example,createRuntime,javaScriptView} from './code-blocks-core.mjs?v=4';
import {readCurrentAccount,onAccountIdentityChange} from './code-blocks-account.mjs?v=3';
import {worldFrom,validateWorld,unpack,pack,sprite,worldExample,createWorldRuntime} from './code-blocks-world.mjs?v=4';
const $=id=>document.getElementById(id),KEY='fw-code-blocks-v1';
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e};
const button=(text,fn,cls)=>{const b=el('button',cls,text);b.type='button';b.addEventListener('click',fn);return b};
let world=null,sceneIndex=0,spriteIndex=0;
let project=blank(),raw=null,storageAvailable=true,conflict=false,corrupt=false,stack='start',target={stack:'start',index:0},moving=null,dragging=null,activeBlock=null,history=[],category='움직임',focusedField=null,accountTicket=0,accountLabel='로그인 확인을 누르거나 계정 블록을 실행하세요.';
const message=text=>{$('save-state').textContent=text};
try{raw=localStorage.getItem(KEY);if(raw!==null){try{const loaded=unpack(JSON.parse(raw));world=loaded.world;project=world?world.scenes[0].sprites[0].script:loaded.project;message('저장된 프로젝트를 복원했어요.')}catch{corrupt=true;message('기존 저장 파일을 읽을 수 없어요. 원본은 보존합니다. 새 프로젝트를 내려받거나 복구하세요.')}}else{project=blank();message('자유 코딩 · 빈 프로젝트에서 블록을 추가하거나 예제를 선택하세요.')}}catch{storageAvailable=false;project=blank();message('브라우저 저장소가 차단되어 있어요. 내보내기로 프로젝트를 보관하세요.')}
function packed(){return pack(project,world);}
function syncWorld(){if(world)world.scenes[sceneIndex].sprites[spriteIndex].script=project;}
function selectObject(si,oi){stopEditing();sceneIndex=si;spriteIndex=oi;project=world.scenes[si].sprites[oi].script;stack='start';target={stack,index:project.start.length};moving=null;render();}
function remember(){history.push(packed());if(history.length>30)history.shift();}
function restore(raw){const loaded=unpack(raw);world=loaded.world;sceneIndex=spriteIndex=0;project=world?world.scenes[0].sprites[0].script:loaded.project;stack='start';target={stack,index:project.start.length};}
function persist(){
 if(corrupt){message('손상된 기존 저장본을 보호하고 있어요. 내보내기로 현재 프로젝트를 보관하세요.');return false;}
 try{const live=localStorage.getItem(KEY);if(live!==raw){conflict=true;message('다른 탭에서 저장한 내용이 있어 자동 덮어쓰지 않았어요. 현재 프로젝트를 내보낸 뒤 새로고침하세요.');return false;}
 const next=JSON.stringify(packed());localStorage.setItem(KEY,next);raw=next;storageAvailable=true;conflict=false;message('✓ 이 기기에 저장했어요.');return true;
 }catch{storageAvailable=false;message('저장 실패. 작업은 유지 중입니다. 내보내기로 파일을 보관하세요.');return false;}}
function stopEditing(){if(runtime.state().active)runtime.stop('편집하여 실행을 정지했어요.');}
function commit(next,{save=true,redraw=true,recordHistory=true}={}){const clean=validateProject(next);stopEditing();if(recordHistory)remember();project=clean;syncWorld();moving=null;if(save)persist();if(redraw)render();else{syncDatalists();$('undo').disabled=!history.length;$('generated').textContent=javaScriptView(project);}}
function loadProject(next){if((world||project.start.length||project.click.length||project.key.length||project.variables.length||project.lists.length)&&!confirm('현재 블록을 교체할까요? 실행 취소로 이전 프로젝트를 복원할 수 있어요.'))return false;stopEditing();remember();restore(next);persist();render();return true;}
function getTarget(){try{const a=targetList(project,target);return{...target,index:Math.min(a.length,Math.max(0,target.index??a.length))}}catch{return{stack,index:(project[stack]||[]).length}}}
function selectTarget(t){target={...t};if(moving){const id=moving;try{const n=insertBlock(project,target,null,id);moving=null;commit(n);return}catch(e){message(e.message);moving=null;render();return}}render();}
function add(type,t=getTarget()){try{if(!world&&(['sendSignal','switchScene'].includes(type)||t.stack==='signal'))world=worldFrom(project);const spec=BLOCKS[type],fields={};if(spec.fields.list&&project.lists.length)fields.list=project.lists[0].name;if(spec.fields.name&&project.variables.length)fields.name=project.variables[0].name;const n=insertBlock(project,t,newBlock(type,fields));target={...t,index:t.index+1};commit(n);}catch(e){message(e.message)}}
function moveTo(id,t){try{const n=insertBlock(project,t,null,id);target={...t};commit(n);}catch(e){message(e.message)}}
function dropSlot(t){const b=button(t.parent?'여기에 추가 +':'＋ 여기에 추가',()=>selectTarget(t),'drop');const s=getTarget();const same=s.stack===t.stack&&s.parent===t.parent&&s.branch===t.branch&&s.index===t.index;b.classList.toggle('selected',same);b.setAttribute('aria-pressed',String(same));b.dataset.index=String(t.index);b.dataset.parent=t.parent||'';b.dataset.branch=t.branch||'';b.addEventListener('dragover',e=>{if(!dragging||dragging.reference)return;e.preventDefault();e.dataTransfer.dropEffect=dragging.id?'move':'copy';b.classList.add('drag-over')});b.addEventListener('dragleave',()=>b.classList.remove('drag-over'));b.addEventListener('drop',e=>{e.preventDefault();b.classList.remove('drag-over');const d=dragging;dragging=null;if(!d||d.reference)return;if(d.id)moveTo(d.id,t);else if(BLOCKS[d.type])add(d.type,t)});return b}
function dragStart(e,d){dragging=d;try{e.dataTransfer.effectAllowed=d.id?'move':'copy';e.dataTransfer.setData('text/plain',d.id||d.type||d.reference?.name||'')}catch{}}
const categories=['전체','이벤트','움직임','모양','제어','시간','변수','리스트','연산','판단','글자','입력','출력','계정'];
const catIcons={'전체':'▦','이벤트':'⚑','움직임':'↗','모양':'◉','제어':'↻','시간':'◷','변수':'x','리스트':'☷','연산':'＋','판단':'◇','글자':'Aa','입력':'↳','출력':'▤','계정':'♙'};
function setCategory(next){category=next;renderPalette();renderData();}
function renderPalette(){
 const cats=$('categories');cats.replaceChildren();
 for(const c of categories){const count=Object.values(BLOCKS).filter(x=>x.category===c).length;const btn=button('',()=>setCategory(c),'category-tab '+c);btn.dataset.category=c;btn.setAttribute('aria-pressed',String(category===c));btn.append(el('span','cat-icon',catIcons[c]),el('span','cat-name',c),el('span','cat-count',String(c==='전체'?Object.keys(BLOCKS).length:c==='이벤트'?4+count:count)));cats.append(btn);}
 const root=$('palette');root.replaceChildren();
 if(category==='이벤트'){const section=el('section');section.append(el('h3','','이벤트 스크립트'));const grid=el('div','palette-grid');for(const [key,label] of [['start','🟢 실행할 때'],['click','👆 오브젝트 클릭할 때'],['key','⌨ 키를 눌렀을 때'],['signal','📨 신호를 받았을 때']])grid.append(button(label,()=>{stack=key;target={stack,index:(project[stack]||[]).length};render();},'palette-block 이벤트'));section.append(grid);for(const type of ['sendSignal','switchScene']){const b=button(BLOCKS[type].label,()=>add(type),'palette-block 이벤트');b.dataset.type=type;grid.append(b);}root.append(section);return;}
 const groups=new Map();for(const [type,spec] of Object.entries(BLOCKS)){if(category!=='전체'&&spec.category!==category)continue;if(!groups.has(spec.category))groups.set(spec.category,[]);groups.get(spec.category).push([type,spec])}
 for(const [c,blocks] of groups){const section=el('section');section.append(el('h3','',c));const grid=el('div','palette-grid');for(const [type,spec] of blocks){const b=button('',()=>add(type),'palette-block '+c);b.dataset.type=type;b.draggable=true;b.append(el('span','',spec.label),el('span','', '+'));b.setAttribute('aria-label',spec.label+' 블록 추가');b.addEventListener('dragstart',e=>dragStart(e,{type}));b.addEventListener('dragend',()=>dragging=null);grid.append(b);}section.append(grid);root.append(section);}}
function syncDatalists(){const refs=references(project);for(const [id,values] of [['variable-names',refs.variables],['list-names',refs.lists],['value-refs',refs.variables.map(n=>'@'+n)]])$(id).replaceChildren(...values.map(v=>{const o=el('option');o.value=v;return o}));}
function referenceValue(ref,key){if(ref.kind==='lists'){if(key!=='list')throw Error('리스트 이름 입력칸에만 넣을 수 있어요.');return ref.name;}if(key==='list')throw Error('리스트를 선택해 주세요.');return key==='name'?ref.name:'@'+ref.name;}
function putReference(ref,field=focusedField){try{if(!field||!findBlock(project,field.id))throw Error('먼저 블록 입력칸을 선택하세요.');const b=findBlock(project,field.id).block;const f=BLOCKS[b.type].fields[field.key];if(!f||f.options)throw Error('값을 입력할 수 있는 칸을 선택하세요.');commit(patchBlock(project,field.id,field.key,referenceValue(ref,field.key)));message('값을 입력칸에 넣었어요.');}catch(e){message(e.message)}}
function textField(label,value='',multi=false){const wrap=el('label','data-field',label),input=el(multi?'textarea':'input');if(multi){input.rows=3;input.maxLength=120000;}else{input.type='text';input.maxLength=240;}input.value=value;wrap.append(input);return [wrap,input];}
function renderData(){
 syncDatalists();const root=$('data-editor');root.hidden=!['변수','리스트','계정'].includes(category);root.replaceChildren();if(root.hidden)return;
 if(category==='계정'){const hd=el('div','data-heading');hd.append(el('strong','','Formwheel ID'),el('span','pill','읽기 전용'));root.append(hd,el('p','hint','현재 로그인한 내 계정만 사용합니다. Google 이름, 이메일, UID, 인증 토큰은 블록에 제공하지 않아요. 닉네임 미설정 시 회원, 비로그인 시 게스트로 표시됩니다.'));
 const status=el('p','account-status',accountLabel);status.id='account-state';const check=button('내 로그인 확인',async()=>{const ticket=++accountTicket;accountLabel='확인 중…';status.textContent=accountLabel;check.disabled=true;const result=await readCurrentAccount({nickname:true});if(ticket!==accountTicket)return;accountLabel=result.state==='member'?'로그인됨 · '+(result.nicknameState==='unavailable'?'닉네임 확인 불가':result.nickname):result.state==='guest'?'게스트 · 로그인하지 않았어요.':'로그인 상태를 확인할 수 없어요.';const live=$('account-state');if(live)live.textContent=accountLabel;check.disabled=false;},'data-create primary');const links=el('div','account-links');for(const [href,label] of [['./','허브에서 로그인'],['./profile.html','내 닉네임 설정']]){const a=el('a','',label);a.href=href;links.append(a);}root.append(status,check,links);return;}

 const kind=category==='변수'?'variables':'lists',isList=kind==='lists',items=project[kind];
 const heading=el('div','data-heading');heading.append(el('strong','',isList?'내 리스트':'내 변수'),el('span','pill',items.length+'/'+LIMITS.data));root.append(heading);
 const [nameLabel,nameInput]=textField('이름');nameInput.maxLength=40;nameInput.placeholder=isList?'예: 장바구니':'예: 점수';nameInput.id='data-name';
 const [valueLabel,valueInput]=textField(isList?'초기 항목 (한 줄에 하나)':'초기값',isList?'':'0',isList);valueInput.id='data-initial';
 const create=button(isList?'＋ 리스트 만들기':'＋ 변수 만들기',()=>{try{const name=nameInput.value.trim(),entry=isList?{name,items:valueInput.value===''?[]:valueInput.value.split('\n')}:{name,initial:valueInput.value};commit(editData(project,kind,null,entry));}catch(e){message(e.message)}},'data-create primary');
 root.append(nameLabel,valueLabel,create);if(!items.length)root.append(el('p','hint',isList?'리스트를 만들면 항목 추가·삭제·읽기 블록에서 사용할 수 있어요.':'변수를 만들면 초기값이 실행 시작 때 복원돼요.'));
 for(const item of items){const card=el('details','data-card');const sum=el('summary');sum.append(el('strong','',item.name),el('small','',isList?item.items.length+'개 항목':'초기값 '+item.initial));card.append(sum);
 const chip=button(isList?'☷ '+item.name:'● @'+item.name,()=>putReference({kind,name:item.name}),'data-chip '+category);chip.draggable=true;chip.addEventListener('dragstart',e=>dragStart(e,{reference:{kind,name:item.name}}));chip.addEventListener('dragend',()=>dragging=null);
 const [nl,ni]=textField('이름',item.name);ni.maxLength=40;const [vl,vi]=textField(isList?'초기 항목':'초기값',isList?item.items.join('\n'):item.initial,isList);
 const apply=button('적용',()=>{try{const n=ni.value.trim(),entry=isList?{name:n,items:vi.value===''?[]:vi.value.split('\n')}:{name:n,initial:vi.value};commit(editData(project,kind,item.name,entry));}catch(e){message(e.message)}});
 const del=button('삭제',()=>{try{commit(editData(project,kind,item.name,null))}catch(e){message(e.message)}});
 const bar=el('div','data-buttons');bar.append(apply,del);card.append(chip,nl,vl,bar);root.append(card);}
}
function stackView(list,parent=null,branch=null){const view=el('div','stack');for(let i=0;i<=list.length;i++){
 const dest={stack,parent,branch,index:i};view.append(dropSlot(dest));if(i===list.length)break;
 const b=list[i],spec=BLOCKS[b.type],card=el('article','block '+spec.category);card.dataset.blockId=b.id;card.dataset.blockType=b.type;card.classList.toggle('running',activeBlock===b.id);card.classList.toggle('moving',moving===b.id);
 const head=el('div','block-head'),title=el('div','block-title');title.draggable=true;title.append(el('span','','⠿'),el('span','',spec.label));title.addEventListener('dragstart',e=>dragStart(e,{id:b.id}));title.addEventListener('dragend',()=>dragging=null);head.append(title);
 const controls=el('div','block-controls');const up=button('↑',()=>moveTo(b.id,{...dest,index:i-1}));up.disabled=i===0;up.setAttribute('aria-label',spec.label+' 위로');const down=button('↓',()=>moveTo(b.id,{...dest,index:i+2}));down.disabled=i===list.length-1;down.setAttribute('aria-label',spec.label+' 아래로');const mv=button(moving===b.id?'취소':'이동',()=>{moving=moving===b.id?null:b.id;render()});mv.setAttribute('aria-label',spec.label+' 위치 이동');const del=button('×',()=>{try{commit(deleteBlock(project,b.id))}catch(e){message(e.message)}});del.setAttribute('aria-label',spec.label+' 삭제');controls.append(up,down,mv,del);head.append(controls);card.append(head);
 if(Object.keys(spec.fields).length){const fields=el('div','block-fields');for(const [key,desc] of Object.entries(spec.fields)){const label=el('label','',desc.label);let input;if(desc.options){input=el('select');for(const option of desc.options){const o=el('option','',option);o.value=option;input.append(o);}}else{input=el('input');input.type='text';input.maxLength=LIMITS.text;input.spellcheck=false;}input.value=b.fields[key];input.dataset.field=key;if(!desc.options){input.setAttribute('list',key==='name'?'variable-names':key==='list'?'list-names':'value-refs');input.addEventListener('focus',()=>{focusedField={id:b.id,key};});input.addEventListener('dragover',e=>{if(dragging?.reference){e.preventDefault();e.dataTransfer.dropEffect='copy'}});input.addEventListener('drop',e=>{if(!dragging?.reference)return;e.preventDefault();const ref=dragging.reference;dragging=null;putReference(ref,{id:b.id,key});});}input.setAttribute('aria-label',spec.label+' '+desc.label);let edited=false;input.addEventListener('focus',()=>{edited=false});input.addEventListener(desc.options?'change':'input',()=>{try{commit(patchBlock(project,b.id,key,input.value),{redraw:false,recordHistory:!edited});edited=true}catch(e){message(e.message);render()}});label.append(input);fields.append(label);}card.append(fields);}
 for(const child of spec.branches||[]){const container=el('div','branch');container.append(el('span','branch-label',child==='otherwise'?'아니면':'실행할 블록'));container.append(stackView(b[child],b.id,child));card.append(container);}view.append(card);
 }return view}
function countBlocks(list){return list.reduce((total,b)=>total+1+(BLOCKS[b.type].branches||[]).reduce((n,k)=>n+countBlocks(b[k]),0),0)}
function render(){renderWorld();target=getTarget();for(const btn of document.querySelectorAll('[data-stack]'))btn.setAttribute('aria-pressed',String(btn.dataset.stack===stack));
 $('workspace').replaceChildren(el('div','hat',stack==='start'?'🟢 실행할 때':stack==='click'?'👆 오브젝트 클릭할 때':stack==='signal'?'📨 신호를 받았을 때':'⌨ 키를 눌렀을 때'),stackView(project[stack]||[]));
 $('target-status').textContent=moving?'이동할 위치를 선택하세요.':target.parent?'추가할 위치: 선택한 블록 안':'추가할 위치: '+(target.index===(project[stack]||[]).length?'맨 아래':(target.index+1)+'번째');
 $('count').textContent=(countBlocks(project.start)+countBlocks(project.click)+countBlocks(project.key)+countBlocks(project.signal||[]))+'개 · 실행 '+project.start.length+' / 클릭 '+project.click.length+' / 키 '+project.key.length;$('key-config').hidden=stack!=='key';$('event-key').value=project.keyCode;$('signal-config').hidden=stack!=='signal';$('signal-name').value=project.signalName||'시작';
 $('undo').disabled=!history.length;$('generated').textContent=javaScriptView(project);renderData();}
function renderWorld(){if(!world&&!singleRuntime.state().active){$('stage').querySelectorAll('.world-sprite,.world-speech').forEach(n=>n.remove());$('sprite').hidden=false;}const root=$('world-editor');if(!root)return;root.replaceChildren();
 if(!world){root.append(button('＋ 여러 오브젝트·장면 사용',()=>{remember();world=worldFrom(project);persist();render();},'primary'));return;}
 const scene=world.scenes[sceneIndex],obj=scene.sprites[spriteIndex];
 const select=(items,index,fn,label)=>{const wrap=el('label','world-field',label),sel=el('select');for(const [i,item] of items.entries()){const o=el('option','',item.name);o.value=String(i);sel.append(o);}sel.value=String(index);sel.addEventListener('change',()=>fn(Number(sel.value)));wrap.append(sel);return wrap;};
 root.append(select(world.scenes,sceneIndex,i=>selectObject(i,0),'장면'),select(scene.sprites,spriteIndex,i=>selectObject(sceneIndex,i),'오브젝트'));
 const edit=(mutate,si=sceneIndex,oi=spriteIndex)=>{try{const next=validateWorld(structuredClone(world));mutate(next);const validated=validateWorld(next);remember();stopEditing();world=validated;selectObject(si,oi);persist();}catch(e){message(e.message)}};
 const addScene=button('＋ 장면',()=>{let i=world.scenes.length+1;while(world.scenes.some(s=>s.name==='장면 '+i))i++;edit(w=>w.scenes.push({name:'장면 '+i,sprites:[sprite('오브젝트 1')]}),world.scenes.length,0);});
 const addSprite=button('＋ 오브젝트',()=>{let i=scene.sprites.length+1;while(scene.sprites.some(s=>s.name==='오브젝트 '+i))i++;edit(w=>{const o=sprite('오브젝트 '+i);o.x=Math.max(-180,Math.min(180,-100+40*scene.sprites.length));w.scenes[sceneIndex].sprites.push(o);},sceneIndex,scene.sprites.length);});
 const rename=button('이름 변경',()=>{const n=prompt('오브젝트 이름',obj.name);if(n!==null)edit(w=>w.scenes[sceneIndex].sprites[spriteIndex].name=n.trim());});
 const renameScene=button('장면 이름 변경',()=>{const n=prompt('장면 이름 (전환 블록도 확인하세요)',scene.name);if(n!==null)edit(w=>w.scenes[sceneIndex].name=n.trim());});
 const del=button('오브젝트 삭제',()=>{if(scene.sprites.length>1&&confirm('선택한 오브젝트의 스크립트도 삭제할까요?'))edit(w=>w.scenes[sceneIndex].sprites.splice(spriteIndex,1),sceneIndex,0);});
 const delScene=button('장면 삭제',()=>{if(world.scenes.length>1&&confirm('선택한 장면과 오브젝트를 삭제할까요?'))edit(w=>w.scenes.splice(sceneIndex,1),0,0);});
 addScene.disabled=world.scenes.length>=4;addSprite.disabled=scene.sprites.length>=6;del.disabled=scene.sprites.length===1;delScene.disabled=world.scenes.length===1;
 root.append(addScene,addSprite,rename,renameScene,del,delScene);
}
function runtimeUpdate(s){const sprite=$('sprite'),st=s.stage||{};sprite.hidden=st.visible===false;sprite.style.left=(50+((st.x??0)/400)*100)+'%';sprite.style.top=(50+((st.y??0)/300)*100)+'%';sprite.style.transform='translate(-50%,-50%) rotate('+(st.angle??0)+'deg) scale('+((st.size??100)/100)+')';sprite.style.background=st.color||'#16a085';
 const bubble=$('speech');bubble.hidden=!(st.visible!==false&&st.speech);bubble.textContent=st.speech||'';bubble.style.left=Math.max(18,Math.min(82,50+((st.x??0)/400)*100))+'%';bubble.style.top=Math.max(28,50+((st.y??0)/300)*100-10)+'%';
 $('position').textContent='X '+Math.round(st.x??0)+' · Y '+Math.round(st.y??0);$('stop').disabled=!s.active;$('run').disabled=s.active;
 monitor({active:s.active,scene:null,objects:[{name:'내 오브젝트',...s}]});
 }
// Display exact runtime values, typed list entries and per-object changes; no writes to runtime data.
let monitorState=null,monitorScope='',monitorPrevious=new Map(),monitorChanged=new Set(),monitorIndex=0;
const describe=v=>typeof v==='string'?(v===''?'(빈 문자열)':v):String(v);
const typeLabel=v=>typeof v==='number'?'숫자':typeof v==='boolean'?'참/거짓':'문자열';
const sameVal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function monitor(s){
 const scope=s.scene===null?'single':'scene:'+s.scene;
 if(scope!==monitorScope){monitorScope=scope;monitorIndex=0;monitorPrevious.clear();monitorChanged.clear();}
 if(s.active&&!monitorState?.active){monitorPrevious.clear();monitorChanged.clear();}
 let next=new Map(),changed=new Set();
 for(const [i,o] of s.objects.entries()){
  for(const [k,v] of Object.entries(o.variables||{})){const key=i+':v:'+k;next.set(key,v);if(!monitorPrevious.has(key)||!sameVal(v,monitorPrevious.get(key)))changed.add(key);}
  for(const [k,v] of Object.entries(o.lists||{})){const key=i+':l:'+k;next.set(key,[...v]);if(!monitorPrevious.has(key)||!sameVal(v,monitorPrevious.get(key)))changed.add(key);}
 }
 if(changed.size)monitorChanged=changed;
 for(const key of monitorChanged)if(!next.has(key))monitorChanged.delete(key);
 monitorPrevious=next;monitorState=s;renderMonitor();
}
function renderMonitor(){
 if(!monitorState)return;
 const {objects,scene,active}=monitorState,chooser=$('inspect-object'),label=$('inspect-object-label');
 if(monitorIndex>=objects.length)monitorIndex=0;
 label.hidden=scene===null||objects.length<2;
 const names=objects.map((o,i)=>i+':'+o.name).join('|');if(chooser.dataset.names!==names){chooser.dataset.names=names;chooser.replaceChildren(...objects.map((o,i)=>{const opt=el('option','',o.name||'오브젝트 '+(i+1));opt.value=String(i);return opt}));}
 chooser.value=String(monitorIndex);const o=objects[monitorIndex]||{};
 $('inspect-context').textContent=(active?'실행 중':'실행 결과')+(scene===null?'':' · 장면 '+(scene+1)+' · '+(o.name||'오브젝트'));
 const filter=$('inspect-search').value.trim().toLocaleLowerCase('ko'),onlyChanged=$('inspect-changed').checked;
 const matches=(kind,k)=>k.toLocaleLowerCase('ko').includes(filter)&&(!onlyChanged||monitorChanged.has(monitorIndex+':'+kind+':'+k));
 const mark=(node,kind,k)=>{const changed=monitorChanged.has(monitorIndex+':'+kind+':'+k);node.classList.toggle('inspect-new',changed);};
 const rows=Object.entries(o.variables||{}).filter(([k])=>matches('v',k)).map(([k,v])=>{const row=el('div'),val=el('dd','',describe(v));val.title=typeLabel(v);const name=el('dt','',k);name.append(el('small','inspect-type',' · '+typeLabel(v)));row.append(name,val);mark(row,'v',k);return row});
 if(!rows.length){const row=el('div');row.append(el('dt','','아직 없음'),el('dd','',filter||onlyChanged?'조건에 맞는 변수 없음':'블록 실행 후 표시'));rows.push(row)}
 $('variables').replaceChildren(...rows);
 const root=$('runtime-lists'),folded=new Set([...root.querySelectorAll('details:not([open])')].filter(x=>x.dataset.scope===monitorScope+':'+monitorIndex).map(x=>x.dataset.name));
 const cards=Object.entries(o.lists||{}).filter(([k])=>matches('l',k)).map(([k,items])=>{const card=el('details','list-monitor');card.dataset.name=k;card.dataset.scope=monitorScope+':'+monitorIndex;card.open=!folded.has(k);const sum=el('summary','',k+' · '+items.length+'개');const ol=el('ol');for(const value of items){const li=el('li','',describe(value));li.title=typeLabel(value);ol.append(li);}card.append(sum,ol);mark(card,'l',k);return card;});
 root.replaceChildren(...(cards.length?cards:[el('p','hint',filter||onlyChanged?'조건에 맞는 리스트 없음':'리스트 항목이 여기에 표시됩니다.')]));
}
$('inspect-object').addEventListener('change',()=>{monitorIndex=Number($('inspect-object').value)||0;renderMonitor();});
$('inspect-search').addEventListener('input',renderMonitor);$('inspect-changed').addEventListener('change',renderMonitor);
let pendingAnswer=false;
function requestInput(question,signal){return new Promise((resolve,reject)=>{if(pendingAnswer||signal.aborted){reject(Error('동시에 여러 질문을 할 수 없어요.'));return;}pendingAnswer=true;const form=$('answer-form'),input=$('answer');$('question').textContent=question;input.value='';form.hidden=false;form.scrollIntoView({block:'nearest'});input.focus();const cleanup=()=>{pendingAnswer=false;form.hidden=true;form.removeEventListener('submit',submit);signal.removeEventListener('abort',abort)};const submit=e=>{e.preventDefault();const value=input.value;cleanup();resolve(value)};const abort=()=>{cleanup();reject(Error('STOP'))};form.addEventListener('submit',submit);signal.addEventListener('abort',abort,{once:true});});}
const runtimeOptions={onUpdate:runtimeUpdate,onClear:()=>$('output').replaceChildren(),requestInput,readAccount:readCurrentAccount,onLog:value=>{const log=$('output');log.append(el('li','',value));while(log.children.length>200)log.firstElementChild.remove();log.scrollTop=log.scrollHeight;},onStatus:(status,id)=>{activeBlock=id;$('runtime-state').textContent=status;for(const c of $('workspace').querySelectorAll('[data-block-id]'))c.classList.toggle('running',c.dataset.blockId===id)}};
const singleRuntime=createRuntime(runtimeOptions);
const worldRuntime=createWorldRuntime({...runtimeOptions,onUpdate:s=>{const root=$('stage');root.querySelectorAll('.world-sprite,.world-speech').forEach(n=>n.remove());$('sprite').hidden=true;$('speech').hidden=true;for(const [i,o] of s.objects.entries()){const st=o.stage;if(!st||!st.visible)continue;const btn=button('➤',()=>worldRuntime.click(i),'sprite world-sprite');btn.setAttribute('aria-label',o.name);btn.title=o.name;btn.style.left=(50+st.x/4)+'%';btn.style.top=(50+st.y/3)+'%';btn.style.background=st.color;btn.style.transform='translate(-50%,-50%) rotate('+st.angle+'deg) scale('+st.size/100+')';root.append(btn);if(st.speech){const bubble=el('div','speech world-speech',o.name+': '+st.speech);bubble.style.left=Math.max(18,Math.min(82,50+st.x/4))+'%';bubble.style.top=Math.max(28,40+st.y/3)+'%';root.append(bubble);}}$('position').textContent='실행 장면 '+(s.scene+1);$('stop').disabled=!s.active;$('run').disabled=s.active;monitor(s);}});
const runtime={state:()=>world?worldRuntime.state():singleRuntime.state(),stop:m=>world?worldRuntime.stop(m):singleRuntime.stop(m),start:async p=>{if(world)return worldRuntime.start(world,sceneIndex);$('stage').querySelectorAll('.world-sprite,.world-speech').forEach(n=>n.remove());return singleRuntime.start(p);},click:()=>singleRuntime.click(),keyPress:k=>world?worldRuntime.keyPress(k):singleRuntime.keyPress(k),clearAccountData:()=>{singleRuntime.clearAccountData();worldRuntime.clearAccountData();}};
onAccountIdentityChange(()=>{accountTicket++;accountLabel='계정이 변경되었어요. 다시 확인하세요.';runtime.clearAccountData();if(category==='계정')renderData();});
for(const key of KEYS){const option=el('option','',key==='Space'?'스페이스':key.startsWith('Arrow')?({'ArrowUp':'↑','ArrowDown':'↓','ArrowLeft':'←','ArrowRight':'→'})[key]:key);option.value=key;$('event-key').append(option);}
$('signal-name').addEventListener('change',()=>{try{commit({...project,signal:project.signal||[],signalName:$('signal-name').value.trim()});}catch(e){message(e.message);render();}});
$('event-key').addEventListener('change',()=>commit(updateKey(project,$('event-key').value)));
document.addEventListener('keydown',event=>{if(event.repeat||event.ctrlKey||event.altKey||event.metaKey||event.target instanceof HTMLInputElement||event.target instanceof HTMLTextAreaElement||event.target instanceof HTMLSelectElement||event.target?.isContentEditable)return;const key=event.code==='Space'?'Space':event.key.length===1?event.key.toLowerCase():event.key;if(runtime.state().active&&(world?world.scenes[worldRuntime.state().scene].sprites.some(o=>o.script.key.length&&o.script.keyCode===key):project.key.length&&key===project.keyCode)){event.preventDefault();runtime.keyPress(key);}});
for(const btn of document.querySelectorAll('[data-stack]'))btn.addEventListener('click',()=>{stack=btn.dataset.stack;target={stack,index:(project[stack]||[]).length};render()});
$('run').addEventListener('click',()=>{const focused=document.activeElement;if(focused instanceof HTMLInputElement||focused instanceof HTMLSelectElement)focused.blur();$('output').replaceChildren();runtime.start(project).catch(e=>message(e.message))});
$('stop').addEventListener('click',()=>runtime.stop());$('sprite').addEventListener('click',()=>runtime.click());$('show-stage').addEventListener('click',()=>$('work-panel').scrollIntoView({block:'start',behavior:'smooth'}));
$('clear-log').addEventListener('click',()=>$('output').replaceChildren());
$('undo').addEventListener('click',()=>{if(!history.length)return;stopEditing();restore(history.pop());moving=null;target={stack,index:(project[stack]||[]).length};persist();render()});
$('save').addEventListener('click',persist);$('new').addEventListener('click',()=>loadProject(blank()));
$('load-example').addEventListener('click',()=>{const key=$('examples').value;if(key==='world'){const w=worldExample();loadProject(pack(w.scenes[0].sprites[0].script,w));}else if(key)loadProject(example(key));else message('먼저 예제를 선택하세요.')});
$('download').addEventListener('click',()=>{const blob=new Blob([JSON.stringify(packed(),null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=el('a');a.href=url;a.download='formwheel-project.fwblocks';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);message('프로젝트 파일을 내려받았어요.')});
$('import').addEventListener('click',()=>$('import-file').click());$('import-file').addEventListener('change',async()=>{const field=$('import-file'),file=field.files?.[0];try{if(!file)return;if(file.size>1500000)throw Error('프로젝트 파일이 너무 커요.');const imported=JSON.parse(await file.text());unpack(imported);loadProject(imported);}catch(e){message('불러오기 실패: '+e.message)}finally{field.value=''}});
$('copy-code').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(javaScriptView(project));message('JavaScript 학습용 코드를 복사했어요.')}catch{const range=document.createRange();range.selectNodeContents($('generated'));getSelection().removeAllRanges();getSelection().addRange(range);message('코드를 선택했어요. 복사 단축키를 눌러 주세요.')}});
$('edit-js').addEventListener('click',()=>{const source=$('js-source');source.value=javaScriptView(project);source.focus();$('js-import-state').textContent='현재 오브젝트의 코드를 복사했습니다. 수정 후 변환하세요. 일부 블록은 역변환을 지원하지 않습니다.';});
$('js-to-blocks').addEventListener('click',()=>{try{const next=blocksFromJavaScript($('js-source').value);if(!confirm(world?'현재 오브젝트의 블록만 교체할까요? 실행 취소할 수 있어요.':'현재 블록을 교체할까요? 실행 취소할 수 있어요.'))return;
 if(!world&&(next.signal||[...next.start,...next.click,...next.key].some(function hasWorld(b){return ['sendSignal','switchScene'].includes(b.type)||(BLOCKS[b.type].branches||[]).some(k=>b[k].some(hasWorld));}))){stopEditing();remember();const w=worldFrom(next);restore(pack(next,w));persist();render();}
 else{commit(next);}
 $('js-import-state').textContent='✓ JavaScript를 블록으로 변환했습니다. 저장 상태를 위에서 확인하세요.';
 }catch(error){$('js-import-state').textContent='변환하지 않았어요 · '+error.message;}});
window.addEventListener('storage',e=>{if(e.key===KEY&&e.newValue!==raw){conflict=true;message('다른 탭에서 저장한 내용이 있어요. 현재 작업을 보호하기 위해 자동 덮어쓰지 않습니다.')}});
renderPalette();target={stack,index:(project[stack]||[]).length};render();
