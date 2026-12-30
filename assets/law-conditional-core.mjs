// Conditional clauses are evaluated on entered tiles, not arbitrary JavaScript.
export const CONDITIONS=Object.freeze({thrust:'추진판을 밟으면',water:'물길을 밟으면',key:'기록 조각을 모으면',switch:'스위치를 밟으면',even:'짝수 번째로 이동하면',portal:'전이구를 밟으면',danger:'위험 표식을 밟으면'});
export const EFFECTS=Object.freeze({lose:'패배한다',open:'차단벽이 열린다',close:'차단벽이 닫힌다',freeze:'물길이 굳어진다',melt:'물길이 흐른다',boost:'추진판이 켜진다',stop:'추진판이 꺼진다',connect:'전이구가 연결된다'});
const make=(name,hint,rows,conditions,effects,budget,mask=0)=>{
 const width=rows[0].length;if(rows.some(x=>x.length!==width))throw Error('board '+name);
 const tiles=rows.join('').split(''),keys=tiles.flatMap((x,i)=>x==='*'?[i]:[]),portals=tiles.flatMap((x,i)=>x==='O'?[i]:[]);
 return {name,hint,width,height:rows.length,tiles,start:tiles.indexOf('S'),exit:tiles.indexOf('X'),keys,portals,conditions,effects,budget,mask};
};
export const CONDITIONAL_LEVELS=[
 make('추진판을 밟으면','처음에는 추진판이 패배를 일으킵니다. 두 결과 블록을 바꿔 차단벽을 여세요.',['#########','#S.>.G.X#','#..W#####','#########'],['thrust','water'],['lose','open'],1),
 make('수집의 조건','기록 조각을 모아 물길을 굳히세요. 위험 표식은 밟지 마세요.',['#########','#S.*.W.X#','##!######','#########'],['key','danger'],['lose','freeze'],1),
 make('짝수의 함정','짝수 이동에는 추진판이 켜지게 하고, 스위치에 적힌 패배 조건을 피해 가세요.',['#########','#S..>~.X#','#A#######','#########'],['even','switch'],['lose','boost'],1),
 make('전이 개방','전이구에 들어설 때 연결되어 반대편으로 이동하도록 문장을 조립하세요.',['#########','#S.O#..X#','#####.###','#...O...#','#########'],['portal','danger'],['lose','connect'],1),
 make('연쇄 작동','스위치로 추진판을 켜고, 기록 조각으로 차단벽을 여세요. 위험 표식과 패배를 피하세요.',['#############','#S.AE>~.*GX##','#####.!######','#############'],['switch','key','danger'],['lose','boost','open'],1),
 make('모든 결과의 역설','추진판의 힘이 필요한 빈틈을 건넌 뒤, 중간 법칙 작성소(E)에서도 재개정할 수 있어요. 두 번째 추진판에서는 꺼져야 합니다. 패배는 위험 표식과 연결하세요.',['#############','#S.AE>~.*v.X#','#########!###','#############'],['switch','key','danger'],['lose','boost','stop'],2)
];
const D={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]},ARROWS={'>':'right','<':'left','^':'up',v:'down'};
const pos=(l,p,dir,n=1)=>{const [dx,dy]=D[dir],x=p%l.width+dx*n,y=Math.floor(p/l.width)+dy*n;return x<0||x>=l.width||y<0||y>=l.height?-1:y*l.width+x};
export const initial=l=>({pos:l.start,mask:l.mask,keys:0,moves:0,revisions:0,rules:[...l.effects],won:false,lost:false});
export function arrange(l,s,rules){
 if(s.won||s.lost||!['S','E'].includes(l.tiles[s.pos])||!Array.isArray(rules)||rules.length!==l.effects.length||[...rules].sort().join()!==[...l.effects].sort().join())return null;
 if(rules.join()===s.rules.join())return s;
 if(s.revisions>=l.budget)return null;
 return {...s,rules:[...rules],revisions:s.revisions+1};
}
const enter=(l,p,mask)=>l.tiles[p]&&l.tiles[p]!=='#'&&l.tiles[p]!=='~'&&(l.tiles[p]!=='G'||mask&1)&&(l.tiles[p]!=='W'||mask&2);
export function advance(l,s,dir){
 if(s.won||s.lost||!Object.hasOwn(D,dir))return null;
 let p=pos(l,s.pos,dir),mask=s.mask,keys=s.keys,lost=false;const moves=s.moves+1;
 if(!enter(l,p,mask))return null;
 const events=new Set(moves%2===0?['even']:[]),visited=new Set();
 function visit(cell){
  if(visited.has(cell))return;visited.add(cell);const ch=l.tiles[cell],k=l.keys.indexOf(cell);
  if(ARROWS[ch])events.add('thrust');if(ch==='W')events.add('water');if(ch==='A')events.add('switch');if(ch==='O')events.add('portal');if(ch==='!')events.add('danger');
  if(k>=0&&!(keys&(1<<k))){keys|=1<<k;events.add('key');}
 }
 const triggered=new Set();
 function evaluate(){
  l.conditions.forEach((c,i)=>{if(!events.has(c)||triggered.has(c))return;triggered.add(c);
    switch(s.rules[i]){case 'lose':lost=true;break;case 'open':mask|=1;break;case 'close':mask&=~1;break;case 'freeze':mask|=2;break;case 'melt':mask&=~2;break;case 'boost':mask|=4;break;case 'stop':mask&=~4;break;case 'connect':mask|=8;break;}
  });
 }
 visit(p);evaluate();if(!lost&&ARROWS[l.tiles[p]]&&mask&4){
   let n=pos(l,p,ARROWS[l.tiles[p]]);if(l.tiles[n]==='~')n=pos(l,p,ARROWS[l.tiles[p]],2);
   if(enter(l,n,mask)){p=n;visit(p);evaluate();}
 }
 if(!lost&&l.tiles[p]==='O'&&mask&8&&l.portals.length===2){p=l.portals.find(n=>n!==p);visit(p);evaluate();}
 return {...s,pos:p,mask,keys,moves,lost,won:!lost&&p===l.exit&&keys===(1<<l.keys.length)-1,events:[...events]};
}
const permutations=a=>a.length<=1?[a]:a.flatMap((x,i)=>permutations(a.filter((_,j)=>i!==j)).map(r=>[x,...r]));
export function solveConditional(l){
 const first=initial(l),q=[{s:first,actions:[]}],seen=new Set();
 for(let i=0;i<q.length;i++){const {s,actions}=q[i];if(s.won)return {s,actions};
 for(const rules of ['S','E'].includes(l.tiles[s.pos])?permutations(l.effects):[s.rules]){
 const r=rules.join()===s.rules.join()?s:arrange(l,s,rules);if(!r)continue;
 for(const dir of Object.keys(D)){const n=advance(l,r,dir);if(!n||n.lost)continue;const key=[n.pos,n.mask,n.keys,n.moves%2,n.revisions,n.rules.join()].join('/');
 if(seen.has(key))continue;seen.add(key);q.push({s:n,actions:[...actions,{rules,dir}]});}
 }}
 return null;
}
