/* FORM CONCEPT MAP #088 — curated relationships, no tracking or storage writes. */
(() => {
  'use strict';
  const routes = [
    ['함수와 최대·최소', [
      ['m1_coordinate','좌표평면','점의 위치를 그래프로 읽어요.'],
      ['m2_linear','일차함수','좌표 위에서 함수의 변화를 읽어요.'],
      ['m3_quad','이차함수','직선에서 포물선으로 확장해요.'],
      ['quadratic','이차함수의 최대·최소','꼭짓점과 대칭축으로 최대·최소를 판단해요.'],
      ['c1_der','미분계수와 도함수','변화율을 함수로 나타내요.'],
      ['c1_extrema','함수의 극대·극소','도함수의 부호 변화로 극값을 찾고, 구간의 최대·최소는 끝점도 비교해요.']]],
    ['함수의 연결', [
      ['function','함수의 뜻과 그래프','입력과 출력의 대응을 이해해요.'],
      ['composition','합성함수','한 함수의 출력을 다음 함수의 입력으로 써요.'],
      ['inverse','역함수','일대일 대응에서 입력과 출력을 되돌려요.']]],
    ['수와 식', [
      ['m1_expression','문자와 식','수량을 문자로 나타내요.'],
      ['m2_poly','식의 계산','동류항과 분배법칙을 적용해요.'],
      ['m3_factor','인수분해','다항식을 인수의 곱으로 나타내요.'],
      ['m3_equation','이차방정식','인수분해 등을 이용해 해를 구해요.'],
      ['quadrel','이차방정식과 이차함수','방정식의 실근을 그래프의 교점과 연결해요.']]],
    ['확률과 경우의 수', [
      ['count','합의 법칙과 곱의 법칙','경우의 수를 체계적으로 세어요.'],
      ['permutation','순열과 조합','순서를 고려하는지 구분해요.'],
      ['p_basic','확률','가능한 경우를 바탕으로 확률을 구해요.'],
      ['p_cond','조건부확률','주어진 조건에 맞게 표본공간을 좁혀요.']]],
    ['원소·원자·화학 결합', [
      ['s2_element','원소','물질을 구성하는 원소의 의미를 알아요.'],
      ['s2_atom','원자와 분자','원자는 원자핵과 전자로 이루어져요.'],
      ['hs_i1_periodic','원소의 규칙성','원자번호 순서와 전자 배치로 주기율표의 규칙성을 이해해요.'],
      ['hs_c_bond','화학 결합','원자가 전자와 결합의 관계를 이해해요.'],
      ['s3_reaction','화학 반응','반응 전후 원자의 종류와 수가 보존돼요.']]],
    ['생명과 순환', [
      ['s1_cell','세포','생물의 기본 단위에서 출발해요.'],
      ['s2_digest','소화','영양소를 흡수할 수 있는 형태로 분해해요.'],
      ['s2_blood','혈액','혈액이 산소와 영양소 등을 운반해요.'],
      ['s2_circulation','순환','심장과 혈관을 통해 혈액이 순환해요.'],
      ['s2_resp','호흡','산소 공급과 에너지 획득을 연결해요.'],
      ['s2_excrete','배설','대사 과정에서 생긴 노폐물을 몸 밖으로 내보내요.']]],
    ['운동과 에너지', [
      ['s1_force','힘','물체의 운동이나 모양을 변화시킬 수 있어요.'],
      ['s3_motion','운동과 에너지','운동을 속력과 에너지로 표현해요.'],
      ['hs_p_motion','운동 법칙','힘과 가속도의 관계를 정량화해요.'],
      ['hs_p_work','일과 에너지','힘이 한 일과 에너지 변화를 연결해요.']]],
    ['전기와 자기', [
      ['s2_charge','전하','전기적 상호작용을 이해해요.'],
      ['s2_current','전류와 전압','전하의 이동과 전위차를 연결해요.'],
      ['s2_magnet','자기','전류 주변에서 생기는 자기장을 이해해요.'],
      ['hs_p_magnet','전류와 자기장','전기와 자기의 관계를 더 깊이 탐구해요.']]]
  ];
  const chemistry = 4;
  const atomTopics = new Set(['s2_element','s2_atom','hs_i1_periodic','hs_c_bond','s3_reaction']);
  const el = (tag, text, cls) => {
    const x=document.createElement(tag);
    if(text!==undefined)x.textContent=text;
    if(cls)x.className=cls;
    return x;
  };
  const lessonUrl = id => './edu.html?topic='+encodeURIComponent(id);
  const style = document.createElement('style');
  style.textContent = `
  .fcm{--fcm-line:#9bbeb2;--fcm-shade:#e8f5ef;--fcm-text:#163e34;color:inherit}
  .fcm[data-dark]{--fcm-line:#547c85;--fcm-shade:#163c46;--fcm-text:#e5f7f3}
  .fcm select,.fcm button,.fcm a.fcm-action{font:inherit;min-height:44px;border:1px solid var(--fcm-line);border-radius:12px;padding:10px 12px;color:var(--fcm-text);background:var(--fcm-shade);text-decoration:none;cursor:pointer}
  .fcm select{width:100%;margin:6px 0 12px}.fcm h3{margin:12px 0 8px}.fcm p{margin:6px 0;line-height:1.6;overflow-wrap:anywhere}
  .fcm ol{list-style:none;padding:0;margin:12px 0}.fcm li{position:relative;padding:0 0 12px 22px;border-left:2px solid var(--fcm-line);margin-left:8px}
  .fcm li:last-child{border-left-color:transparent;padding-bottom:0}.fcm li::before{content:'';position:absolute;left:-6px;top:19px;width:10px;height:10px;border-radius:50%;background:var(--fcm-line)}
  .fcm li button{width:100%;text-align:left;display:flex;gap:8px;align-items:center;justify-content:space-between;flex-wrap:wrap}
  .fcm li button[aria-pressed=true]{outline:2px solid var(--fcm-line);outline-offset:2px;font-weight:750}
  .fcm small{font-size:.82rem;color:inherit}.fcm li p{font-size:.88rem;margin:5px 0 0}
  .fcm-detail{padding:14px;border:1px solid var(--fcm-line);border-radius:15px;background:var(--fcm-shade);color:var(--fcm-text)}
  .fcm-actions{display:flex;align-items:stretch;gap:8px;flex-wrap:wrap;margin-top:12px}.fcm-actions>*{display:inline-flex;align-items:center;justify-content:center;max-width:100%;white-space:normal}
  .fcm :focus-visible{outline:3px solid #468eae;outline-offset:3px}.fcm[hidden]{display:none!important}
  `;
  document.head.append(style);
  function link(id, label, open) {
    if(open){const b=el('button',label,'fcm-action');b.type='button';b.onclick=()=>open(id);return b;}
    const a=el('a',label,'fcm-action');a.href=lessonUrl(id);return a;
  }
  function mount(root, opts={}) {
    if(!root)return;
    root.classList.add('fcm');
    if(opts.atom)root.dataset.dark='';
    const allowed=opts.atom?[chemistry]:routes.map((_,i)=>i);
    const label=el('label','개념 지도 선택');const select=el('select');select.id=root.id+'-route';label.htmlFor=select.id;
    const list=el('ol'), detail=el('section',undefined,'fcm-detail');
    detail.setAttribute('aria-label','선택한 개념');detail.setAttribute('aria-live','polite');
    let route=allowed[0], selected=0;
    const getTitle=n=>opts.title?.(n[0])||n[1];
    const getProgress=id=>opts.progress?.(id);
    for(const i of allowed){const o=el('option',routes[i][0]);o.value=String(i);select.append(o);}
    if(allowed.length>1)root.append(label,select);
    root.append(list,detail);
    function render(){
      const nodes=routes[route][1];list.replaceChildren();
      nodes.forEach((n,i)=>{
        const li=el('li'), b=el('button');b.type='button';b.setAttribute('aria-pressed',String(i===selected));b.append(el('span',getTitle(n)));
        const p=getProgress(n[0]);if(p)b.append(el('small',p.done===p.total?'완료':p.done+'/'+p.total+'문제'));
        b.onclick=()=>{selected=i;render();list.children[i].querySelector('button').focus();};
        li.append(b,el('p',n[2]));list.append(li);
      });
      const n=nodes[selected], actions=el('div',undefined,'fcm-actions');
      detail.replaceChildren(el('h3',getTitle(n)),el('p',opts.concept?.(n[0])||n[2]));
      const p=getProgress(n[0]);if(p)detail.append(el('p', '학습 진행: '+p.done+'/'+p.total+'문제 완료'));
      actions.append(link(n[0],'EDU 학습 열기',opts.open));
      if(!opts.atom&&atomTopics.has(n[0])){const a=el('a','Atom에서 원소 탐구','fcm-action');a.href='./atom.html#atom-study';actions.append(a);}
      detail.append(actions);
    }
    select.onchange=()=>{route=Number(select.value);selected=0;render();};
    if(opts.atom){route=chemistry;selected=2;}
    render();
    return {refresh:render};
  }
  function related(root,id,opts={}){
    if(!root)return;
    root.classList.add('fcm');root.replaceChildren();
    const matches=routes.filter(r=>r[1].some(n=>n[0]===id));
    root.hidden=!matches.length;
    if(root.hidden)return;
    root.append(el('h3','연결된 개념'));
    for(const [name,nodes] of matches){
      const i=nodes.findIndex(n=>n[0]===id), group=el('div',undefined,'fcm-actions');
      if(i>0)group.append(link(nodes[i-1][0],'앞 개념 · '+(opts.title?.(nodes[i-1][0])||nodes[i-1][1]),opts.open));
      if(i+1<nodes.length)group.append(link(nodes[i+1][0],'다음 개념 · '+(opts.title?.(nodes[i+1][0])||nodes[i+1][1]),opts.open));
      root.append(el('p',name),group);
    }
    if(atomTopics.has(id)){const a=el('a','Atom 원소 학습실 열기','fcm-action');a.href='./atom.html#atom-study';const row=el('div',undefined,'fcm-actions');row.append(a);root.append(row);}
  }
  window.FormConceptMap={mount,related,routes};
})();