import {challenges,evaluate,readProgress,saveProgress} from '../shared/code-counterexample.mjs';
const $=id=>document.getElementById(id);
const dialog=$('ce-dialog'), select=$('ce-stage'), answer=$('ce-input');
let storage;try{storage=window.localStorage}catch{}
let solved=readProgress(storage);
let current=challenges[0];
const display=v=>typeof v==='boolean'?(v?'True':'False'):String(v);
function progress(){
  $('ce-progress').textContent='해결 '+solved.size+' / '+challenges.length;
  for(const opt of select.options){const p=challenges.find(x=>x.id===opt.value);opt.textContent=(solved.has(p.id)?'✓ ':'')+p.level+' · '+p.title;}
}
for(const p of challenges){const opt=document.createElement('option');opt.value=p.id;select.append(opt);}
function render(){
  current=challenges.find(x=>x.id===select.value)||challenges[0];
  $('ce-prompt').textContent=current.prompt;
  $('ce-code').textContent=current.code;
  $('ce-label').textContent=current.input+' · 각 값 -1000~1000';
  $('ce-result').textContent='';$('ce-hint-text').textContent='';answer.value='';
  progress();
}
$('ce-open').addEventListener('click',()=>{for(const id of readProgress(storage))solved.add(id);progress();dialog.showModal();select.focus();});
$('ce-close').addEventListener('click',()=>dialog.close());
select.addEventListener('change',render);
$('ce-hint').addEventListener('click',()=>{$('ce-hint-text').textContent=current.hint;});
$('ce-next').addEventListener('click',()=>{select.selectedIndex=(select.selectedIndex+1)%challenges.length;render();});
$('ce-form').addEventListener('submit',e=>{
  e.preventDefault();
  const result=$('ce-result');try{
    const r=evaluate(current.id,answer.value);
    const detail='버그 코드 출력: '+display(r.actual)+' · 올바른 출력: '+display(r.expected);
    if(r.found){solved.add(current.id);const saved=saveProgress(storage,solved);progress();result.textContent='반례 발견! '+detail+'\n'+current.explain+(saved?'':'\n이 기기에 진행도를 저장하지 못했습니다.');}
    else result.textContent='같은 결과입니다. 다른 입력을 시도하세요.\n'+detail;
  }catch(err){result.textContent=err.message;}
});
render();
