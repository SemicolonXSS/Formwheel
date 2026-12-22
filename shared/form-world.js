/* FORM WORLD: local-only mission progression. No account, analytics or rewards. */
(function(root,factory){
  const api=factory(); if(typeof module==='object'&&module.exports)module.exports=api;
  else {root.FormWorld=api; if(typeof document!=='undefined')api.install(root);}
})(typeof globalThis==='undefined'?this:globalThis,function(){
  'use strict';
  const prefix='fw-world-v1:event:';
  const rows=[
    ['edu','EDU','학습의 숲','EDU','edu.html','edu.correct',3,[], '일반 학습 문제 3개 정답'],
    ['create','CREATE','리듬 공방','LOOP','loop.html','loop.save',1,[], '소리가 켜진 편곡을 저장'],
    ['play','PLAY','민트 차고','FORM PARKING','parking.html','parking.clear',1,[], '주차 스테이지 1개 성공'],
    ['connect','CONNECT','두 글자 마을','TWO','two.html','two.turn',6,[], '로컬 모드에서 유효한 두 글자 메시지 6회 전송'],
    ['lab','LAB','실험 초원','Random Lab','random-lab.html','lab.finish',1,[], 'DAILY EXPERIMENTS에서 40점 이상 획득',40],
    ['system','SYSTEM','시간 정원','Calendar','calendar.html','calendar.add',1,[], '새 일정을 추가하고 저장'],
    ['typing','EDU','문자의 다리','Typing Lab','typing.html','typing.complete',1,['edu','create'],'문장 1회 완성'],
    ['prompt','CREATE','아이디어 공방','PROMPT','Prompt.html','prompt.local',1,['create','play'],'로컬 모드로 프롬프트 개선 1회 실행'],
    ['sudoku','PLAY','숫자 성채','Sudoku','sudoku.html','sudoku.complete',1,['play','connect'],'스도쿠 퍼즐 1개 정답 완성'],
    ['two','CONNECT','화합 광장','TWO','two.html','two.challenge',1,['connect','lab'],'새 로컬 협동 미션 12회 전송 및 P1·P2·P3 모두 참여'],
    ['fork','LAB','선택의 연구소','FORK LAB','fork-lab.html','fork.finish',1,['lab','system'],'A/B 실험에서 디자인 선택 1회 기록'],
    ['alarm','SYSTEM','시계탑','ALARM','alarm.html','alarm.win',1,['system','edu'],'미션 체험 버튼으로 알람 미션 1회 성공'],
    ['gate1','GATE','지식과 창작 관문',null,null,null,0,['typing','prompt'],'두 탐험을 합류'],
    ['gate2','GATE','도전과 교류 관문',null,null,null,0,['sudoku','two'],'두 탐험을 합류'],
    ['gate3','GATE','실험과 시스템 관문',null,null,null,0,['fork','alarm'],'두 탐험을 합류'],
    ['secret','SECRET','별빛 차고','FORM PARKING','parking.html','parking.stars',1,['gate2','gate3'],'별 3개로 주차 성공',3,true],
    ['final','GATE','세계의 중심',null,null,null,0,['gate1','gate2','gate3'],'세 종합 관문을 연결']
  ];
  const nodes=rows.map(([id,region,name,project,path,event,goal,requires,mission,min=1,secret=false])=>Object.freeze({id,region,name,project,path,event,goal,requires:Object.freeze(requires),mission,min,secret}));
  const byId=new Map(nodes.map(n=>[n.id,n]));
  function counts(storage){
    const out=Object.create(null);
    for(let i=0;i<storage.length;i++){
      const k=storage.key(i);
      if(typeof k!=='string'||!k.startsWith(prefix))continue;
      const [id,nonce,...extra]=k.slice(prefix.length).split(':');
      const n=byId.get(id);
      if(!n||!n.event||!nonce||extra.length||storage.getItem(k)!=='1')continue;
      out[id]=Math.min(n.goal,(out[id]||0)+1);
    }
    return out;
  }
  function snapshot(storage){
    const c=counts(storage),result=Object.create(null);
    for(const n of nodes){
      const unlocked=n.requires.every(id=>result[id]?.complete);
      const visible=unlocked||(!n.secret&&n.requires.some(id=>result[id]?.complete));
      const count=c[n.id]||0;
      result[n.id]={count,unlocked,visible,complete:unlocked&&(n.goal===0||count>=n.goal)};
    }
    return result;
  }
  function record(storage,id,event,value,nonce){
    const n=byId.get(id);
    if(!n||n.event!==event||!Number.isFinite(value)||value<n.min||typeof nonce!=='string'||!/^[a-zA-Z0-9-]{1,100}$/.test(nonce))return false;
    const s=snapshot(storage)[id]; if(!s.unlocked||s.complete)return false;
    const key=prefix+id+':'+nonce;
    if(storage.getItem(key)!==null)return false;
    storage.setItem(key,'1');return true;
  }
  function install(w){
    const id=new URLSearchParams(w.location.search).get('fw-world');
    const n=byId.get(id);
    if(!n?.event||!w.location.pathname.endsWith('/'+n.path))return;
    let status;const refresh=()=>{
      if(!status)return;
      try{const s=snapshot(w.localStorage)[id];status.textContent=!s.unlocked?'아직 잠긴 미션입니다.':s.complete?'미션 완료! 지도에서 다음 갈래를 확인하세요.':n.mission+' · '+s.count+'/'+n.goal;}
      catch{status.textContent='미션 저장소를 사용할 수 없어요. 기존 프로젝트는 그대로 이용할 수 있어요.';}
    };
    function mount(){
      const bar=w.document.createElement('aside');bar.setAttribute('aria-label','FORM WORLD 미션');
      bar.style.cssText='position:relative;box-sizing:border-box;margin:8px auto;padding:10px 14px;max-width:900px;background:#13382f;color:#e3fff6;border:1px solid #65d4b3;border-radius:12px;font:14px system-ui;overflow-wrap:anywhere;display:flex;flex-wrap:wrap;align-items:center;gap:10px';
      const link=w.document.createElement('a');link.href=new URL('world.html',w.location.href).href;link.textContent='← WORLD 지도';link.style.cssText='color:#b3ffe4;font-weight:700;padding:12px;display:inline-block';
      status=w.document.createElement('span');status.setAttribute('role','status');bar.append(link,status);w.document.body.prepend(bar);refresh();
    }
    if(w.document.readyState==='loading')w.document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
    w.addEventListener('storage',refresh);w.addEventListener('pageshow',refresh);
    // Only successful project callbacks call this API. Never modify project storage.
    w.FormWorldMission={record(event,value=1){try{record(w.localStorage,id,event,value,w.crypto.randomUUID());refresh()}catch{if(status)status.textContent='탐험 기록 저장 실패 · 프로젝트 기록에는 영향이 없어요.';}}};
  }
  return Object.freeze({nodes:Object.freeze(nodes),prefix,snapshot,record,install});
});
