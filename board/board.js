"use strict";
/* Formwheel Board: local 2-player classical board games, no Firebase writes. */
(function(){
const $=id=>document.getElementById(id);
const tabs=[...document.querySelectorAll("[data-game]")];
const title=$("game-title"),turnText=$("turn"),scoreEl=$("score"),boardEl=$("board"),tip=$("tip");
const sizeWrap=$("size-wrap"),sizeInput=$("board-size"),passBtn=$("pass"),undoBtn=$("undo"),claimBtn=$("claim");
const modal=$("promotion"),promoOptions=$("promotion-options");
const descriptions={
 chess:{title:"♟ 체스",note:"체스 표준 규칙의 왕 안전, 캐슬링, 앙파상, 폰 승격, 체크메이트와 무승부 판정을 적용합니다. 시간제한·합의 무승부는 이 버전에 없습니다.",
 rules:[
 "백이 먼저 둡니다. 자신의 차례에 자기 기물 하나를 합법적인 칸으로 이동합니다. 상대 기물이 있는 칸으로 이동하면 잡습니다.",
 "킹은 주변 한 칸, 퀸은 가로·세로·대각선, 룩은 가로·세로, 비숍은 대각선, 나이트는 ㄱ자(2칸+1칸)로 움직입니다. 나이트는 다른 말을 뛰어넘습니다.",
 "폰은 앞으로 한 칸(첫 이동은 두 칸까지) 움직이고, 대각선 앞 한 칸의 적을 잡습니다. 끝 줄에 닿으면 퀸·룩·비숍·나이트 중 하나로 승격합니다.",
 "조건이 맞으면 킹과 룩을 함께 움직이는 캐슬링이 가능합니다. 적 폰의 첫 두 칸 전진 직후에는 앙파상으로 잡을 수 있습니다.",
 "자기 킹을 공격받는 상태로 두는 수는 금지입니다. 공격받은 상태가 체크, 체크를 벗어날 수 없으면 체크메이트로 승패가 결정됩니다.",
 "체크가 아니면서 합법적인 수가 하나도 없다면 스테일메이트 무승부입니다. 같은 위치 3번 반복/50수 규칙은 무승부를 주장할 수 있고, 5번 반복/75수 규칙과 기물 부족은 자동 판정합니다."
 ]},
 go:{title:"⚫ 바둑",note:"이 버전은 흑 선공, 덤 6.5집, 중국식 면적 계산의 간이 자동 계가입니다. 동형반복(슈퍼코)을 막으며 자살수는 금지합니다. 사석을 따로 합의·제거하는 기능이 없어 공식 대국 점수와 다를 수 있습니다.",
 rules:[
 "검은 돌이 먼저 둡니다. 차례마다 바둑판 선의 교차점 한 곳에 돌 하나를 놓습니다. 놓은 돌은 이동하지 않습니다.",
 "돌 또는 연결된 돌 무리는 상하좌우에 비어 있는 교차점(활로)이 있어야 살아 있습니다. 대각선은 연결로 세지 않습니다.",
 "상대 돌 무리의 마지막 활로를 없애면 그 무리의 돌을 모두 잡아 판에서 제거합니다. 잡아내지 못하면서 자기 돌의 활로를 없애는 자살수는 금지됩니다.",
 "이전에 나온 돌 배치와 완전히 같은 상태를 다시 만드는 수는 둘 수 없습니다(동형반복 금지).",
 "둘 곳이 없거나 쉬고 싶으면 패스할 수 있습니다. 두 플레이어가 연속해서 패스하면 대국을 종료합니다.",
 "간이 중국식 점수는 자기 돌 수 + 자기 돌만 둘러싼 빈 교차점 수입니다. 백에 덤 6.5집을 더해 높은 쪽이 승리합니다. 대국 종료 전에는 상대 사석을 정리한 상태여야 정확한 계산에 가깝습니다."
 ]},
 omok:{title:"⚪ 오목",note:"이 버전은 자유룰(프리스타일 오목)입니다. 흑의 3·3, 4·4 등 금수가 없고 6목 이상도 승리로 인정합니다. 렌주 대회 규칙과는 다릅니다.",
 rules:[
 "흑이 먼저 두고 백과 번갈아 빈 교차점에 돌을 하나씩 놓습니다.",
 "놓은 돌은 움직이거나 제거하지 않습니다.",
 "가로, 세로, 대각선 어느 방향으로든 자기 돌을 연속해서 다섯 개 이상 놓으면 즉시 이깁니다.",
 "이 게임은 흑의 금수를 적용하지 않는 자유룰입니다. 육목 이상도 승리합니다.",
 "판이 가득 차도록 승자가 없으면 무승부입니다."
 ]},
 connect4:{title:"🔵 커넥트 포",note:"7열 6행 판에 말을 아래부터 놓는 4목 게임입니다.",rules:["빨강과 노랑이 번갈아 열을 누르면 말이 가장 아래 빈 칸에 놓입니다.","가로·세로·대각선으로 4개를 먼저 연결하면 승리합니다.","모든 칸이 차면 무승부입니다."]},
 dots16:{title:"✦ 16점 게임",note:"세미콜론이 만든 4×4 창작 보드게임. 마지막 점을 사용하는 사람이 패배합니다.",rules:["파랑과 주황이 번갈아 착수합니다.","한 점에 X를 표시하거나, 가로 또는 세로로 이어진 2~4개의 점에 직선을 그립니다.","대각선 금지. 선의 시작점·끝점·중간점 모두 아직 사용하지 않은 점이어야 합니다.","이미 사용한 점은 누구도 다시 사용할 수 없습니다.","마지막 남은 점을 없애는 사람이 패배합니다. 무승부는 없습니다."]},
 territory:{title:"🏰 영토 쟁탈전 · 전략전",note:"두 전투 합산 점수로 승패를 정합니다. 같은 판에서 각자 한 번씩 선공을 맡아 선공 보너스 없이 경쟁합니다.",rules:["1전은 파랑, 2전은 주황 선공. 각 전투에서 양측 10수씩 둡니다.","요새와 상하좌우로 연결된 영토에서만 빈 칸을 점령할 수 있습니다.","연결된 내 땅 2칸이 적 땅에 인접하면 공격해서 점령합니다. 방어 강화된 땅은 3칸이 필요합니다.","연결된 가로·세로 내 영토를 누르면 방어 강화(한 수 사용). 자기 요새를 누르면 패스합니다. 요새는 점령 불가.","보급이 끊긴 땅은 공격·확장과 점수에서 제외됩니다. 다시 연결하면 회복됩니다.","보급된 일반 칸 1점, ◆ 거점 2점, ★ 중앙 3점. 2전 합산 점수가 높은 쪽 승리, 동점은 무승부."]},
 checkers:{title:"🔴 체커",note:"미국식 체커: 일반 말은 전진, 킹은 양방향 이동합니다. 잡을 수 있으면 반드시 잡아야 하며 연속 잡기도 적용됩니다.",
 rules:["빨강이 먼저 둡니다. 어두운 칸의 말을 대각선 앞으로 한 칸 옮깁니다.","상대 말을 뛰어넘어 잡을 수 있으면 반드시 잡아야 합니다.","잡은 뒤 다시 잡을 수 있으면 같은 말로 연속 잡아야 합니다.","상대 끝줄에 도착하면 킹으로 승격해 앞뒤로 이동합니다. 승격한 턴에는 연속 잡기가 종료됩니다.","상대의 말이 없어지거나 상대가 둘 수 없으면 승리합니다."]},
 ultra:{title:"▦ 울트라 틱택토",note:"3겹 729칸. 작은 판·중간 판·전체 판의 무승부는 해당 영역만 초기화합니다.",rules:["작은 3×3에서 3목을 만들면 중간 판의 한 칸을 획득합니다. 중간 판에서 3목을 만들면 전체 판의 한 칸을 획득합니다.","전체 판에서 3목을 만드는 플레이어가 최종 승리합니다.","착수한 중간 칸 번호가 상대의 다음 큰 판, 착수한 작은 칸 번호가 다음 중간 판을 정합니다. 이미 획득한 판이면 해당 단계에서 자유롭게 선택합니다.","작은 판이 무승부면 그 9칸만 초기화, 중간 판이 무승부면 그 아래 81칸, 전체 판이 무승부면 전체 729칸을 초기화합니다. 차례는 넘어갑니다.","큰 판→중간 판→작은 판을 확대해서 선택하세요. 전체 화면으로도 플레이할 수 있습니다."]},
 ttt:{title:"❎ 틱택토",note:"3×3 격자에서 가로·세로·대각선 3개를 먼저 연결하면 이깁니다.",
 rules:["X가 먼저 빈 칸에 표시합니다.","X와 O가 번갈아 빈 칸 하나를 선택합니다.","가로·세로·대각선으로 3개를 잇는 쪽이 승리합니다.","9칸이 가득 찰 때까지 아무도 잇지 못하면 무승부입니다."]},
 othello:{title:"◉ 오델로",note:"8×8 표준 오델로의 뒤집기·강제 패스·최종 돌 수 판정을 적용합니다. 모서리에서 시작하지 않으며 흑이 선공합니다.",
 rules:[
 "8×8 판 중앙 네 칸에 흑 2개와 백 2개를 대각선으로 놓고, 흑이 먼저 둡니다.",
 "가로, 세로, 대각선으로 상대 돌 한 개 이상을 사이에 두고 자기 돌로 끝을 막는 빈 칸에만 둘 수 있습니다.",
 "수를 두면 새 돌과 원래 자기 돌 사이에 일직선으로 끼인 상대 돌을 모두 뒤집습니다. 여러 방향에서 동시에 뒤집을 수 있습니다.",
 "합법적으로 둘 자리가 없는 플레이어는 자동으로 패스합니다. 둘 곳이 있는데 임의로 패스할 수는 없습니다.",
 "양쪽 모두 둘 수 없거나 판이 꽉 차면 종료합니다. 내 색 돌이 더 많은 쪽이 이깁니다."
 ]}
};
descriptions["ultra-free"]={...descriptions.ultra,title:"▦ 울트라 틱택토 · 자유 배치",note:"3겹 729칸. 매 턴 열려 있는 모든 빈 칸에 자유롭게 배치할 수 있습니다.",rules:descriptions.ultra.rules.map((rule,i)=>i===2?"상대의 착수 위치와 관계없이 아직 획득되지 않은 큰 판·중간 판의 빈 칸 어디든 자유롭게 둡니다.":rule)};
const isUltra=type=>type==="ultra"||type==="ultra-free";
let dots16Mode="fair";
let game="chess",state=null,history=[],selected=-1,promotionMoves=null,notice="",replaying=false;
let botEnabled=false,botActing=false,botTimer=null,botVersion=0;
const botDifficulty=$("bot-difficulty"),botToggle=$("bot-toggle"),botStatus=$("bot-status");
function botCancel(){clearTimeout(botTimer);botTimer=null;botVersion++;}
function botModeOff(){
  botEnabled=false;botCancel();
  botToggle.textContent="🤖 봇 대전 시작";botToggle.setAttribute("aria-pressed","false");
  botStatus.textContent="현재: 로컬 2인 대전";
}
function botBlocked(){return botEnabled&&!botActing&&!replaying&&state?.t===-1;}
function botSchedule(){
  botCancel();
  if(!botEnabled||replaying||online()?.isOnline()||!state||state.t!==-1||state.done||state.draw||(game==="chess"&&chessStatus().done))return;
  const version=botVersion;
  botStatus.textContent="🤖 봇이 생각 중…";
  botTimer=setTimeout(()=>{
    if(version!==botVersion||!botEnabled||online()?.isOnline()||state.t!==-1)return;
    botActing=true;
    try{botPlay()}catch(e){console.error("Board bot error",e);botStatus.textContent="봇 오류 · 새 게임으로 다시 시도해 주세요.";}
    finally{botActing=false;}
  },350);
}
function botChoice(items,score){
  if(!items.length)return null;
  const ranked=items.map(x=>({x,v:score(x)+Math.random()*0.25})).sort((a,b)=>b.v-a.v);
  const d=botDifficulty.value;
  if(d==="easy")return ranked[Math.floor(Math.random()*ranked.length)].x;
  if(d==="normal")return ranked[Math.floor(Math.random()*Math.min(3,ranked.length))].x;
  return ranked[0].x;
}
function lineStrength(b,i,color,n){
  const r=Math.floor(i/n),c=i%n;
  let best=0;
  for(const [dr,dc] of [[1,0],[0,1],[1,1],[1,-1]]){
    let count=1,open=0;
    for(const sign of [-1,1]){
      let rr=r+dr*sign,cc=c+dc*sign;
      while(inBounds(rr,cc,n)&&b[rr*n+cc]===color){count++;rr+=dr*sign;cc+=dc*sign;}
      if(inBounds(rr,cc,n)&&b[rr*n+cc]===0)open++;
    }
    best=Math.max(best,count>=5?100000:count*count*(open+1));
  }
  return best;
}
function botPlay(){
  if(!state||state.done||!botEnabled||online()?.isOnline())return;
  if(game==="omok"){
    const b=state.board,empty=b.map((v,i)=>v===0?i:-1).filter(i=>i>=0);
    const nearby=empty.filter(i=>{const r=Math.floor(i/15),c=i%15;for(let dr=-2;dr<=2;dr++)for(let dc=-2;dc<=2;dc++){const rr=r+dr,cc=c+dc;if(inBounds(rr,cc,15)&&b[rr*15+cc]!==0)return true;}return false;});
    const options=nearby.length?nearby:[112];
    const move=botChoice(options,i=>{
      const attack=lineStrength(b,i,-1,15),defend=lineStrength(b,i,1,15);
      return (attack>=100000?1e7:0)+(defend>=100000?1e6:0)+attack*1.25+defend+ (7-Math.hypot(Math.floor(i/15)-7,i%15-7))*0.2;
    });
    if(move!==null)omokMove(move);
  }else if(game==="othello"){
    const legal=othelloLegal(-1),corners=new Set([0,7,56,63]);
    const move=botChoice(legal,i=>{
      const flip=othelloFlips(state.board,i,-1).length;
      const r=Math.floor(i/8),c=i%8;
      const edge=r===0||r===7||c===0||c===7;
      const tmp=state.board.slice();tmp[i]=-1;othelloFlips(state.board,i,-1).forEach(q=>tmp[q]=-1);
      return (corners.has(i)?1000:0)+(edge?20:0)+flip*2;
    });
    if(move!==null)othelloMove(move);
  }else if(game==="chess"){
    const legal=chessLegal(state);
    const val={p:1,n:3,b:3.2,r:5,q:9,k:0};
    const move=botChoice(legal,m=>{
      const target=state.b[m[1]],piece=state.b[m[0]];
      const next=applyChess(state,m);
      const check=inCheck(next,1);
      const replies=chessLegal(next);
      const wins=check&&!replies.length;
      const center=3.5-Math.abs((m[1]&7)-3.5)+3.5-Math.abs((m[1]>>4)-3.5);
      return (wins?100000:0)+(target!=="."?(val[target.toLowerCase()]||0)*12:0)+(m[2]?70:0)+(check?4:0)+center*.4+(m[3]==="castle"?8:0)-(attacked(next,m[1],1)?(val[piece.toLowerCase()]||0)*5:0);
    });
    if(move)chessMove(move);
  }else if(game==="connect4"){
    const moves=c4Legal(state.board);
    const move=botChoice(moves,c=>{
      const pos=c4Target(state.board,c),b=state.board.slice();b[pos]=-1;
      if(c4Win(b,pos,-1))return 10000;
      b[pos]=1;if(c4Win(b,pos,1))return 1000;
      return 5-Math.abs(c-3);
    });
    if(move!==null)c4Move(move);
  }else if(game==="dots16"){
    if(state.fair&&state.setup<2){dots16CommitPick(Math.floor(Math.random()*16),Math.random()<.5?0:1);return;}
    const move=dots16Bot(state.mask,botDifficulty.value);
    if(move)dots16Move(move.from,move.to);
  }else if(game==="territory"){
    const moves=state.strategy?territoryOptions(state):territoryLegal(state.board,-1);
    const move=state.strategy?territoryBot(state,botDifficulty.value):botChoice(moves,i=>territoryNeighbors(i).filter(q=>state.board[q]===1).length*3+2-Math.abs(Math.floor(i/5)-2));
    if(move!==null)territoryMove(move);
  }else if(game==="checkers"){
    const opts=checkerLegal(state),choice=botChoice(opts,m=>{
      const b=state.board,rr=Math.floor(m.to/8);
      return (m.capture>=0?50:0)+(Math.abs(b[m.from])===1&&(rr===7)?35:0)+(3.5-Math.abs(m.to%8-3.5))*2;
    });
    if(choice)checkerMove(choice);
  }else if(isUltra(game)){
    const moves=ultraLegal(state);
    const move=botChoice(moves,i=>{const n=ultraStep(state,i);const m=Math.floor(i/9),o=Math.floor(i/81);return (n.done?1e6:0)+(n.outer[o]===-1&&state.outer[o]===0?1000:0)+(n.middle[m]===-1&&state.middle[m]===0?100:0)+(i%9===4?3:0);});
    if(move!==null)ultraMove(move);
  }else if(game==="ttt"){
    const empties=state.board.map((v,i)=>v===0?i:-1).filter(i=>i>=0);
    const wins=i=>{const b=state.board.slice();b[i]=-1;return tttWinner(b)===-1;};
    const blocks=i=>{const b=state.board.slice();b[i]=1;return tttWinner(b)===1;};
    const move=botChoice(empties,i=>(wins(i)?1000:0)+(blocks(i)?100:0)+(i===4?12:0)+([0,2,6,8].includes(i)?4:0));
    if(move!==null)tttMove(move);
  }else if(game==="go"){
    const n=state.n,b=state.board;
    const candidates=[];
    for(let i=0;i<b.length;i++){
      if(b[i])continue;
      const r=Math.floor(i/n),c=i%n;
      let local=0;
      for(const [dr,dc] of [[-1,0],[1,0],[0,-1],[0,1]]){const rr=r+dr,cc=c+dc;if(inBounds(rr,cc,n)&&b[rr*n+cc])local++;}
      const snapshot=history.length,old=state,oldNotice=notice;
      // Evaluate legal moves without changing the live board.
      const copy=b.slice();copy[i]=-1;let captures=0;
      const seen=new Set();
      for(const [dr,dc] of [[-1,0],[1,0],[0,-1],[0,1]]){
        const rr=r+dr,cc=c+dc;if(!inBounds(rr,cc,n))continue;
        const at=rr*n+cc;if(copy[at]!==1||seen.has(at))continue;
        const group=makeGoGroup(copy,n,at);group.stones.forEach(q=>seen.add(q));
        if(group.liberties===0){captures+=group.stones.length;group.stones.forEach(q=>copy[q]=0);}
      }
      if(makeGoGroup(copy,n,i).liberties===0)continue;
      if(history.some(x=>x.board&&x.n===n&&x.board.join(",")===copy.join(","))||b.join(",")===copy.join(","))continue;
      candidates.push({i,score:captures*12+local*2+(n/2-Math.hypot(r-(n-1)/2,c-(n-1)/2))*.3+Math.random()});
    }
    const chosen=botChoice(candidates,x=>x.score);
    if(chosen)goMove(chosen.i);else goPass();
  }
  if(botEnabled&&!state.done)botStatus.textContent="🤖 봇 대전 중 · "+botDifficulty.selectedOptions[0].textContent;
}
botToggle.addEventListener("click",()=>{
  if(online()?.isOnline()){botStatus.textContent="온라인 방에서는 봇을 사용할 수 없어요.";return;}
  if(botEnabled){botModeOff();render();return;}
  botEnabled=true;botToggle.textContent="✕ 봇 대전 종료";botToggle.setAttribute("aria-pressed","true");
  reset(game);
  botStatus.textContent="봇과 대전 시작! 당신이 선공이에요.";
  // Return the player to the game after starting from the opponent panel.
  // Programmatic heading focus also puts keyboard and screen-reader users back at the board.
  title.tabIndex=-1;
  title.focus({preventScroll:true});
  title.closest(".play-area").scrollIntoView({block:"start",behavior:"instant"});
});

const online=()=>window.FormwheelBoardOnline;
const requestOnline=action=>{
 if(replaying||!online()?.isOnline())return false;
 online().submit(action);
 return true;
};
const onlineBlocked=()=>botBlocked()||(!replaying&&online()?.isOnline()&&!online().canMove());
const clone=o=>JSON.parse(JSON.stringify(o));
const dirs8=[[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];
const inBounds=(r,c,n)=>r>=0&&c>=0&&r<n&&c<n;
function initial(type,classicOnline=false) {
 if(type==="go")return {board:Array(Number(sizeInput.value)**2).fill(0),n:Number(sizeInput.value),t:1,passes:0,captures:{black:0,white:0},done:false,last:-1};
 if(type==="connect4")return {board:Array(42).fill(0),n:7,t:1,done:false,winner:0,last:-1};
 if(type==="territory")return territoryStart();
 if(type==="dots16")return !classicOnline&&dots16Mode==="fair"?dots16FairStart():{n:4,mask:0,t:1,done:false,winner:0,moves:[]};
 if(type==="checkers"){const b=Array(64).fill(0);for(let r=0;r<8;r++)for(let c=0;c<8;c++)if((r+c)%2===1){if(r<3)b[r*8+c]=-1;if(r>4)b[r*8+c]=1;}return {board:b,n:8,t:1,done:false,winner:0,last:-1,forced:-1};}
 if(isUltra(type))return ultraStart(type==="ultra-free");
 if(type==="ttt")return {board:Array(9).fill(0),n:3,t:1,done:false,winner:0,last:-1};
 if(type==="omok")return {board:Array(225).fill(0),n:15,t:1,done:false,winner:0,last:-1};
 if(type==="othello"){const b=Array(64).fill(0);b[3*8+3]=-1;b[4*8+4]=-1;b[3*8+4]=1;b[4*8+3]=1;return {board:b,n:8,t:1,done:false,last:-1};}
 return chessStart();
}
function reset(type,classicOnline=false){
 botCancel();
 if(!isUltra(type))document.body.classList.remove("ultra-fullscreen");
 ultraView=[0,0];
 game=type;state=initial(type,classicOnline);history=[];selected=-1;promotionMoves=null;notice="";
 modal.hidden=true;
 tabs.forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.game===game)));
 title.textContent=descriptions[game].title;
 $("rule-title").textContent=descriptions[game].title+" 규칙";
 const list=$("rule-list");list.replaceChildren();
 (game==="dots16"&&state.fair?["각자 장애물 위치 하나와 ○ 또는 ×를 몰래 선택하고 동시에 공개합니다. 겹치면 장애물은 하나만 놓습니다.","기호가 같으면 파랑 선공, 다르면 주황 선공입니다. 한 점에 X를 치거나 가로·세로로 이어진 빈 점 2~4개에 직선을 긋습니다.","이미 사용한 점이나 장애물은 지나거나 다시 사용하지 못합니다.","마지막 남은 점을 사용한 사람이 패배합니다. 무승부는 없습니다.","종이에 4×4점을 그리고 각자 위치와 기호를 몰래 써서 동시에 공개하면 같은 규칙으로 플레이할 수 있습니다."]:descriptions[game].rules).forEach(s=>{const li=document.createElement("li");li.textContent=s;list.append(li);});
 $("rule-note").textContent=game==="dots16"&&state.fair?"비밀 선택을 공개하기 전에는 어느 쪽도 승리를 보장할 수 없습니다. 공개 후에는 기존처럼 전략으로 경쟁합니다. 기존 온라인 방과 전술 훈련은 클래식 규칙을 유지합니다.":descriptions[game].note;
 sizeWrap.hidden=game!=="go";passBtn.hidden=game!=="go";
 render();
}
function save(){history.push(clone(state));notice="";}
function marker(val){return val===1?"흑":"백";}
function pushScore(parts){scoreEl.replaceChildren();parts.forEach(s=>{const span=document.createElement("span");span.textContent=s;scoreEl.append(span);});}
function render(){
 if(replaying)return;
 dots16CancelDrag(true);
 if(botEnabled&&online()?.isOnline())botModeOff();
 botSchedule();
 undoBtn.disabled=history.length===0||!!online()?.isOnline()||(game==="dots16"&&state.fair&&state.moves.length===0);
 passBtn.disabled=game!=="go"||state.done||!!onlineBlocked();
 claimBtn.hidden=true;
 $("opening-panel").hidden=game!=="chess";
 $("ultra-controls").hidden=!isUltra(game);
 $("dots16-controls").hidden=game!=="dots16";
 $("dots16-mode-wrap").hidden=game!=="dots16";
 $("dots16-mode").disabled=!!online()?.isOnline();
 if(game==="dots16")$("dots16-mode").value=state.fair?"fair":"classic";
 boardEl.className=game==="go"?"go-board":game==="omok"?"omok-board":"";
 const chessCoordinates=game==="chess";
 boardEl.parentElement?.classList.toggle("chess-coordinates",chessCoordinates);
 for(const id of ["chess-ranks","chess-files"]){const labels=$(id);if(labels)labels.hidden=!chessCoordinates;}
 const previous=[...boardEl.children].indexOf(document.activeElement);
 const renderers={chess:renderChess,go:renderGo,omok:renderOmok,checkers:renderCheckers,connect4:renderConnect4,territory:renderTerritory,dots16:renderDots16,ultra:renderUltra,"ultra-free":renderUltra,ttt:renderTTT,othello:renderOthello};
 renderers[game]();
 if(previous>=0){
  const cells=[...boardEl.children];
  const next=cells[previous]?.disabled?cells.find((c,i)=>i>=previous&&!c.disabled)||cells.find(c=>!c.disabled):cells[previous];
  (next||$("new-game")).focus({preventScroll:true});
 }
}
function appendGrid(n,cell){
 boardEl.style.gridTemplateColumns="repeat("+n+",minmax(0,1fr))";
 boardEl.style.gridTemplateRows="repeat("+n+",minmax(0,1fr))";
 boardEl.replaceChildren();
 const frag=document.createDocumentFragment();
 for(let i=0;i<n*n;i++)frag.append(cell(i));
 boardEl.append(frag);
}
function node(tag,cl,txt){const el=document.createElement(tag);if(cl)el.className=cl;if(txt!==undefined)el.textContent=txt;return el;}
function piece(nodeEl,val,klass="disk"){
 if(!val)return;nodeEl.append(node("span",klass+" "+(val===1?"black":"white")));
}
function makeGoGroup(b,n,point) {
 const color=b[point],stack=[point],seen=new Set([point]),libs=new Set();
 while(stack.length){
  const p=stack.pop(),r=Math.floor(p/n),c=p%n;
  for(const [dr,dc] of [[-1,0],[1,0],[0,-1],[0,1]]){
   const rr=r+dr,cc=c+dc;if(!inBounds(rr,cc,n))continue;
   const idx=rr*n+cc;
   if(b[idx]===0)libs.add(idx);
   else if(b[idx]===color&&!seen.has(idx)){seen.add(idx);stack.push(idx);}
  }
 }
 return {stones:[...seen],liberties:libs.size};
}
function goMove(at){
 if(onlineBlocked()||state.done||!Number.isInteger(at)||at<0||at>=state.board.length||state.board[at])return;
 const n=state.n,b=state.board.slice(),who=state.t;
 b[at]=who;
 let captured=0,scanned=new Set();
 const r=Math.floor(at/n),c=at%n;
 for(const [dr,dc] of [[-1,0],[1,0],[0,-1],[0,1]]){
  const rr=r+dr,cc=c+dc;if(!inBounds(rr,cc,n))continue;
  const p=rr*n+cc;if(b[p]!==-who||scanned.has(p))continue;
  const g=makeGoGroup(b,n,p);g.stones.forEach(v=>scanned.add(v));
  if(g.liberties===0){captured+=g.stones.length;g.stones.forEach(v=>b[v]=0);}
 }
 if(makeGoGroup(b,n,at).liberties===0){tip.textContent="자살수는 둘 수 없어요.";return;}
 if(history.some(h=>h.board&&h.n===n&&h.board.join(",")===b.join(",")) || state.board.join(",")===b.join(",")){
   tip.textContent="동형반복 금지: 이전과 같은 돌 배치로 돌아갈 수 없어요.";return;
 }
 if(requestOnline({kind:"place",index:at}))return;
 save();state.board=b;state.t=-who;state.passes=0;state.last=at;
 state.captures[who===1?"black":"white"]+=captured;
 if(captured)notice=marker(who)+"이 "+captured+"개 돌을 잡았어요.";
 render();
}
function goArea(){
 const {board:b,n}=state;let black=b.filter(v=>v===1).length,white=b.filter(v=>v===-1).length,neutral=0;
 const seen=new Set();
 for(let start=0;start<b.length;start++){
  if(b[start]!==0||seen.has(start))continue;
  const region=[start],touch=new Set();seen.add(start);
  for(let k=0;k<region.length;k++){
   const at=region[k],r=Math.floor(at/n),c=at%n;
   for(const [dr,dc] of [[-1,0],[1,0],[0,-1],[0,1]]){
    const rr=r+dr,cc=c+dc;if(!inBounds(rr,cc,n))continue;
    const q=rr*n+cc;
    if(b[q]===0&&!seen.has(q)){seen.add(q);region.push(q);}
    else if(b[q])touch.add(b[q]);
   }
  }
  if(touch.size===1){if(touch.has(1))black+=region.length;else white+=region.length;}
  else neutral+=region.length;
 }
 return {black,white:white+6.5,neutral};
}
function goPass(){
 if(onlineBlocked()||game!=="go"||state.done)return;
 if(requestOnline({kind:"pass"}))return;
 save();state.passes++;state.t=-state.t;state.last=-1;
 if(state.passes===2){state.done=true;notice="양쪽이 연속 패스하여 계가했어요. 사석 판정은 포함되지 않습니다.";}
 else notice="패스했어요. 다음 차례로 넘어갑니다.";
 render();
}
function renderGo(){
 const a=state.done?goArea():null;
 turnText.textContent=a?(a.black>a.white?"흑 승리":a.black<a.white?"백 승리":"무승부")+" · 흑 "+a.black+" / 백 "+a.white+" (덤 6.5 포함)":marker(state.t)+" 차례";
 const {n,board:b}=state;
 pushScore(["흑 잡은 돌 "+state.captures.black,"백 잡은 돌 "+state.captures.white,"연속 패스 "+state.passes+"/2",state.done?"간이 계가 완료":n+"×"+n+" 바둑판"]);
 tip.textContent=notice||"빈 교차점을 눌러 착수하세요. 흑이 먼저 두며, 두 번 연속 패스하면 계가합니다.";
 const stars=n===9?[2,4,6]:n===13?[3,6,9]:[3,9,15];
 appendGrid(n,i=>{
  const r=Math.floor(i/n),c=i%n;
  const cl=["go-cell",r===0?"top-edge":"",r===n-1?"bottom-edge":"",c===0?"left-edge":"",c===n-1?"right-edge":"",state.last===i?"last-move":""].filter(Boolean).join(" ");
  const btn=node("button",cl);btn.type="button";
  btn.setAttribute("aria-label",(r+1)+"행 "+(c+1)+"열 "+(b[i]===0?"빈 점":marker(b[i])+"돌"));
  if(stars.includes(r)&&stars.includes(c))btn.append(node("i","star"));
  if(b[i])piece(btn,b[i],"stone");
  btn.disabled=state.done||b[i]!==0||!!onlineBlocked();
  btn.addEventListener("click",()=>goMove(i));return btn;
 });
}
function win5(b,i,color,n){
 const r=Math.floor(i/n),c=i%n;
 for(const [dr,dc] of [[1,0],[0,1],[1,1],[1,-1]]){
  let count=1;
  for(const sign of [-1,1]){
   let rr=r+dr*sign,cc=c+dc*sign;
   while(inBounds(rr,cc,n)&&b[rr*n+cc]===color){count++;rr+=dr*sign;cc+=dc*sign;}
  }
  if(count>=5)return true;
 }
 return false;
}
function omokMove(i){
 if(onlineBlocked()||state.done||!Number.isInteger(i)||i<0||i>=state.board.length||state.board[i])return;
 if(requestOnline({kind:"place",index:i}))return;
 save();state.board[i]=state.t;state.last=i;
 if(win5(state.board,i,state.t,15)){state.winner=state.t;state.done=true;}
 else if(state.board.every(Boolean)){state.done=true;}
 else state.t=-state.t;
 render();
}
function renderOmok(){
 turnText.textContent=state.done?(state.winner?marker(state.winner)+" 승리!":"무승부 · 판이 가득 찼어요."):marker(state.t)+" 차례";
 pushScore(["15×15 자유룰","흑 선공","5개 이상 연속이면 승리"]);
 tip.textContent="바둑판 선의 교차점을 눌러 돌을 놓으세요. 가로·세로·대각선 5개 이상을 연결하면 승리합니다.";
 appendGrid(15,i=>{
  const r=Math.floor(i/15),c=i%15;
  const cl=["omok-cell",r===0?"top-edge":"",r===14?"bottom-edge":"",c===0?"left-edge":"",c===14?"right-edge":"",state.last===i?"last-move":""].filter(Boolean).join(" ");
  const btn=node("button",cl);btn.type="button";
  btn.setAttribute("aria-label",(r+1)+"행 "+(c+1)+"열 "+(state.board[i]===0?"빈 교차점":marker(state.board[i])+"돌"));
  if([3,7,11].includes(r)&&[3,7,11].includes(c))btn.append(node("i","star"));
  if(state.board[i])piece(btn,state.board[i],"stone");
  btn.disabled=state.done||state.board[i]!==0||!!onlineBlocked();
  btn.addEventListener("click",()=>omokMove(i));return btn;
 });
}
function othelloFlips(b,i,who){
 if(b[i]!==0)return [];
 const r=Math.floor(i/8),c=i%8,found=[];
 for(const [dr,dc] of dirs8){
  let rr=r+dr,cc=c+dc;const chain=[];
  while(inBounds(rr,cc,8)&&b[rr*8+cc]===-who){chain.push(rr*8+cc);rr+=dr;cc+=dc;}
  if(chain.length&&inBounds(rr,cc,8)&&b[rr*8+cc]===who)found.push(...chain);
 }
 return found;
}
function othelloLegal(who){const out=[];for(let i=0;i<64;i++)if(othelloFlips(state.board,i,who).length)out.push(i);return out;}
function othelloMove(i){
 if(onlineBlocked()||state.done||!Number.isInteger(i)||i<0||i>=state.board.length)return;
 const flips=othelloFlips(state.board,i,state.t);if(!flips.length)return;
 if(requestOnline({kind:"place",index:i}))return;
 save();state.board[i]=state.t;flips.forEach(p=>state.board[p]=state.t);
 state.last=i;const next=-state.t;
 if(othelloLegal(next).length)state.t=next;
 else if(othelloLegal(state.t).length)notice=marker(next)+"은 둘 곳이 없어 자동 패스했습니다.";
 else{state.done=true;notice="양쪽 모두 둘 수 없어 종료되었습니다.";}
 render();
}
function renderOthello(){
 const black=state.board.filter(v=>v===1).length,white=state.board.filter(v=>v===-1).length;
 turnText.textContent=state.done?(black===white?"무승부":(black>white?"흑":"백")+" 승리!") : marker(state.t)+" 차례";
 pushScore(["흑 "+black+"개","백 "+white+"개","놓을 수 있는 칸은 점으로 표시"]);
 tip.textContent=notice||"상대 돌을 한 개 이상 뒤집을 수 있는 위치만 선택할 수 있어요.";
 const can=new Set(state.done?[]:othelloLegal(state.t));
 appendGrid(8,i=>{
  const r=Math.floor(i/8),c=i%8,btn=node("button","square "+((r+c)%2?"dark":"light")+(state.last===i?" last-move":""));
  btn.type="button";btn.style.fontSize="0";btn.style.background=(r+c)%2?"#29764e":"#348657";
  btn.setAttribute("aria-label",(r+1)+"행 "+(c+1)+"열 "+(state.board[i]===0?"빈 칸":marker(state.board[i])+"돌"));
  piece(btn,state.board[i]);
  if(can.has(i))btn.append(node("span","legal-dot"));
  btn.disabled=state.done||!can.has(i)||!!onlineBlocked();
  btn.addEventListener("click",()=>othelloMove(i));return btn;
 });
}


function c4Target(b,c){if(!Number.isInteger(c)||c<0||c>=7)return -1;for(let r=5;r>=0;r--)if(b[r*7+c]===0)return r*7+c;return -1;}
function c4Legal(b){return Array.from({length:7},(_,i)=>i).filter(c=>c4Target(b,c)>=0);}
function c4Win(b,i,who){const r=Math.floor(i/7),c=i%7;for(const [dr,dc] of [[0,1],[1,0],[1,1],[1,-1]]){let n=1;for(const sign of [-1,1]){let rr=r+dr*sign,cc=c+dc*sign;while(rr>=0&&rr<6&&cc>=0&&cc<7&&b[rr*7+cc]===who){n++;rr+=dr*sign;cc+=dc*sign;}}if(n>=4)return true;}return false;}
function c4Move(c){if(onlineBlocked()||state.done)return;const i=c4Target(state.board,c);if(i<0)return;if(requestOnline({kind:"connect4",index:c}))return;save();const t=state.t;state.board[i]=t;state.last=i;if(c4Win(state.board,i,t)){state.done=true;state.winner=t;}else if(state.board.every(Boolean))state.done=true;else state.t=-t;render();}
function renderConnect4(){
 const b=state.board;turnText.textContent=state.done?(state.winner?(state.winner===1?"빨강":"노랑")+" 승리!":"무승부"):(state.t===1?"빨강":"노랑")+" 차례";
 pushScore(["빨강 "+b.filter(x=>x===1).length,"노랑 "+b.filter(x=>x===-1).length,"4개 연결 승리"]);tip.textContent="원하는 열을 눌러 말을 떨어뜨리세요.";
 boardEl.style.gridTemplateColumns="repeat(7,minmax(0,1fr))";boardEl.style.gridTemplateRows="repeat(6,minmax(0,1fr))";boardEl.replaceChildren();
 for(let i=0;i<42;i++){const c=i%7,v=b[i],btn=node("button","square",v?"●":"○");btn.type="button";btn.style.cssText="background:#245fbd;color:"+(v===1?"#ff526c":v===-1?"#ffe56b":"#b9d4ff")+";font-size:clamp(19px,5vw,53px);font-weight:900";btn.disabled=state.done||c4Target(b,c)<0||!!onlineBlocked();btn.setAttribute("aria-label",(c+1)+"번째 열");btn.onclick=()=>c4Move(c);boardEl.append(btn);}
}
function territoryNeighbors(i){const r=Math.floor(i/5),c=i%5,out=[];for(const [dr,dc] of [[-1,0],[1,0],[0,-1],[0,1]]){const rr=r+dr,cc=c+dc;if(inBounds(rr,cc,5))out.push(rr*5+cc);}return out;}
function territoryLegal(b,who){const out=[];for(let i=0;i<25;i++)if(!b[i]&&territoryNeighbors(i).some(q=>b[q]===who))out.push(i);return out;}
function territoryClassicMove(i){if(state.done||onlineBlocked()||!territoryLegal(state.board,state.t).includes(i))return;if(requestOnline({kind:"territory",index:i}))return;save();state.board[i]=state.t;state.last=i;state.t=-state.t;const a=territoryLegal(state.board,1),b=territoryLegal(state.board,-1);if(!a.length&&!b.length){state.done=true;const p=state.board.filter(v=>v===1).length,q=state.board.filter(v=>v===-1).length;state.winner=p===q?0:p>q?1:-1;}else if(!territoryLegal(state.board,state.t).length){state.t=-state.t;notice="상대가 둘 곳이 없어 차례를 넘겼어요.";}render();}
function renderTerritoryClassic(){
 const b=state.board,legal=territoryLegal(b,state.t);turnText.textContent=state.done?(state.winner?(state.winner===1?"파랑":"주황")+" 승리!":"무승부"):(state.t===1?"파랑":"주황")+" 차례";
 pushScore(["파랑 "+b.filter(v=>v===1).length+"칸","주황 "+b.filter(v=>v===-1).length+"칸"]);tip.textContent=notice||"내 영토의 상하좌우에 붙은 빈 칸을 점령하세요.";
 appendGrid(5,i=>{const v=b[i],btn=node("button","square",i===0?"🏰":i===24?"🏯":v?"■":"·");btn.type="button";btn.style.cssText="font-size:clamp(19px,5vw,48px);font-weight:900;background:"+(v===1?"#5da5fa":v===-1?"#ffac63":legal.includes(i)?"#eaf3ed":"#d5ddd8")+";color:#18344f;border:1px solid #ffffff90";btn.disabled=state.done||!legal.includes(i)||!!onlineBlocked();btn.setAttribute("aria-label",(Math.floor(i/5)+1)+"행 "+(i%5+1)+"열");btn.onclick=()=>territoryClassicMove(i);return btn;});
}

/* TERRITORY STRATEGY ENGINE BEGIN
 * Both legs have identical starting positions and exactly 10 turns per side.
 * The starting player is reversed in leg 2. A reserved first action (home
 * fortress index 0, illegal in classic) explicitly identifies the new replay.
 */
function territoryStart(leg=1,total=[0,0]){
 const b=Array(25).fill(0);b[0]=1;b[24]=-1;
 return {strategy:true,board:b,fortified:Array(25).fill(false),n:5,t:leg===1?1:-1,leg,ply:0,total:total.slice(),done:false,winner:0,last:-1};
}
function territorySupply(b,who){
 const home=who===1?0:24,seen=new Set([home]),queue=[home];
 for(let k=0;k<queue.length;k++)for(const q of territoryNeighbors(queue[k]))if(b[q]===who&&!seen.has(q)){seen.add(q);queue.push(q);}
 return seen;
}
function territoryValue(i){return i===12?3:i===6||i===18?2:1;}
function territoryScore(s){return [1,-1].map(w=>[...territorySupply(s.board,w)].reduce((a,i)=>a+territoryValue(i),0));}
function territoryAction(s,i,supply=territorySupply(s.board,s.t)){
 if(s.done||!Number.isInteger(i)||i<0||i>=25)return "";
 const home=s.t===1?0:24;
 if(i===home)return "pass";
 if(i===0||i===24)return "";
 const v=s.board[i],adj=territoryNeighbors(i).filter(q=>supply.has(q)).length;
 if(!v&&adj)return "expand";
 if(v===s.t&&supply.has(i)&&!s.fortified[i])return "fortify";
 if(v===-s.t&&adj>=(s.fortified[i]?3:2))return "capture";
 return "";
}
function territoryOptions(s){const supply=territorySupply(s.board,s.t);return s.board.map((_,i)=>i).filter(i=>territoryAction(s,i,supply));}
function territoryStep(s,i){
 const action=territoryAction(s,i);if(!action)return null;
 const n={...s,board:s.board.slice(),fortified:s.fortified.slice(),total:s.total.slice(),last:i,ply:s.ply+1,t:-s.t};
 if(action==="fortify")n.fortified[i]=true;
 if(action==="expand"||action==="capture"){n.board[i]=s.t;n.fortified[i]=false;}
 if(n.ply===20){
  const sc=territoryScore(n);n.total=n.total.map((v,j)=>v+sc[j]);
  if(n.leg===1)return territoryStart(2,n.total);
  n.done=true;n.winner=Math.sign(n.total[0]-n.total[1]);
 }
 return n;
}
function territoryBot(s,level){
 const opts=territoryOptions(s);if(!opts.length)return null;
 const evalState=(n,w)=>{
  const score=n.done?n.total:territoryScore(n).map((v,j)=>v+n.total[j]);
  return w*(score[0]-score[1])+(n.done?100*n.winner*w:0);
 };
 const rank=opts.map(i=>{
  const n=territoryStep(s,i),action=territoryAction(s,i);
  let v=evalState(n,s.t)+(action==="pass"?-1:action==="capture"?.8:action==="expand"?.4:0);
  if(level==="hard"&&!n.done&&n.leg===s.leg){
   const replies=territoryOptions(n);v=Math.min(...replies.map(j=>evalState(territoryStep(n,j),s.t)))+.15*v;
  }
  return {i,v};
 }).sort((a,b)=>b.v-a.v);
 if(level==="easy")return opts[Math.floor(Math.random()*opts.length)];
 const top=level==="normal"?rank.slice(0,3):rank.filter(x=>x.v===rank[0].v);
 return top[Math.floor(Math.random()*top.length)].i;
}
/* TERRITORY STRATEGY ENGINE END */
function territoryMove(i){
 if(!state.strategy)return territoryClassicMove(i);
 if(state.done||onlineBlocked())return;
 if(state.pendingStart){
  if(i!==0)return;
  if(requestOnline({kind:"territory",index:0}))return;
  save();state.pendingStart=false;render();return;
 }
 const next=territoryStep(state,i);if(!next)return;
 if(requestOnline({kind:"territory",index:i}))return;
 const leg=state.leg;save();state=next;
 if(state.leg!==leg)notice="2전 시작! 주황이 선공입니다. 1전 점수는 합산됩니다.";
 render();
}
function renderTerritory(){
 if(!state.strategy)return renderTerritoryClassic();
 const b=state.board,legal=state.pendingStart?[0]:territoryOptions(state),sc=territoryScore(state);
 const blue=territorySupply(b,1),orange=territorySupply(b,-1);
 turnText.textContent=state.done?(state.winner?(state.winner===1?"파랑":"주황")+" 승리!":"무승부"):state.pendingStart?"파랑 요새를 눌러 전략전 시작":(state.leg+"전 · "+(state.t===1?"파랑":"주황")+" 차례 · "+(state.ply+1)+"/20수");
 pushScore(["이번 전투 "+sc[0]+" : "+sc[1],"합산 "+state.total[0]+" : "+state.total[1],state.done?"종료":"각자 10수"]);
 tip.textContent=notice||(state.pendingStart?"파랑이 자기 요새를 눌러 새 규칙으로 시작합니다.":"＋ 점령 · ⚔ 공격 · ⛨ 강화 · 요새 패스 · ◆ 2점 / ★ 3점 · 어두운 땅은 보급 끊김");
 appendGrid(5,i=>{
  const v=b[i],can=legal.includes(i),a=state.pendingStart?(i===0?"start":""):territoryAction(state,i),supplied=v===1?blue.has(i):v===-1?orange.has(i):true;
  const sym=i===0?"🏰":i===24?"🏯":state.fortified[i]?"⛨":i===12?"★":i===6||i===18?"◆":v?"■":"·";
  const btn=node("button","square",sym+(can&&a==="capture"?"⚔":""));btn.type="button";
  btn.style.cssText="font-size:clamp(17px,4vw,38px);font-weight:900;background:"+(v===1?"#5da5fa":v===-1?"#ffac63":can?"#eaf3ed":"#d5ddd8")+";color:#18344f;border:2px solid "+(can?"#147b57":"#ffffff90")+";opacity:"+(supplied?1:.43);
  btn.disabled=state.done||!can||!!onlineBlocked();btn.setAttribute("aria-label",(Math.floor(i/5)+1)+"행 "+(i%5+1)+"열 · "+({start:"전략전 시작",expand:"점령",capture:"공격",fortify:"강화",pass:"패스"}[a]||"선택 불가")+(supplied?"":" · 보급 끊김"));btn.onclick=()=>territoryMove(i);return btn;
 });
}

/* DOTS16 ENGINE BEGIN */
function dots16Segment(from,to){
 if(!Number.isInteger(from)||!Number.isInteger(to)||from<0||to<0||from>15||to>15)return null;
 if(from===to)return {from,to,mask:1<<from};
 const row=Math.floor(from/4)===Math.floor(to/4),col=from%4===to%4;
 if(!row&&!col)return null;
 const a=Math.min(from,to),b=Math.max(from,to),stride=row?1:4;let mask=0;
 for(let i=a;i<=b;i+=stride)mask|=1<<i;
 return {from:a,to:b,mask};
}
const dots16All=[];
for(let i=0;i<16;i++)for(let j=i;j<16;j++){const m=dots16Segment(i,j);if(m)dots16All.push({...m,count:m.mask.toString(2).replace(/0/g,"").length});}
function dots16Legal(mask){return dots16All.filter(m=>!(mask&m.mask));}
function dots16Step(s,from,to){
 if(s.fair&&s.setup<2)return null;
 const m=dots16Segment(from,to);if(!m||s.done||s.mask&m.mask)return null;
 const mask=s.mask|m.mask,done=mask===65535;
 return {...s,mask,t:-s.t,done,winner:done?-s.t:0,moves:[...s.moves,{from:m.from,to:m.to,who:s.t}]};
}
// Misère: if no points remain, the preceding mover lost. The player to
// move has already won. Memoized exact solver covers every 16-bit mask.
const dots16Memo=new Int8Array(65536);dots16Memo[65535]=1;
function dots16Winning(mask){
 if(dots16Memo[mask])return dots16Memo[mask]===1;
 for(const m of dots16All)if(!(mask&m.mask)&&!dots16Winning(mask|m.mask)){dots16Memo[mask]=1;return true;}
 dots16Memo[mask]=-1;return false;
}
function dots16Bot(mask,level){
 const legal=dots16Legal(mask);if(!legal.length)return null;
 const winning=legal.filter(m=>!dots16Winning(mask|m.mask));
 const pool=level==="easy"||level==="normal"&&Math.random()<.4?legal:winning.length?winning:legal;
 return pool[Math.floor(Math.random()*pool.length)];
}
// Both players secretly choose one of 16 points and one of two symbols.
function dots16FairStart(){return {n:4,fair:true,setup:0,choices:[],blocks:0,mask:0,t:1,done:false,winner:0,moves:[]};}
function dots16FairPick(s,i,sign){
 if(!s.fair||s.setup>=2||!Number.isInteger(i)||i<0||i>=16||![0,1].includes(sign))return null;
 const choices=[...s.choices,{i,sign}];
 if(choices.length===1)return {...s,choices,setup:1,t:-1};
 const [a,b]=choices,blocks=(1<<a.i)|(1<<b.i);
 return {...s,choices,setup:2,blocks,mask:blocks,t:a.sign===b.sign?1:-1};
}
/* DOTS16 ENGINE END */
function dots16Move(from,to){
 if(game!=="dots16"||onlineBlocked())return;
 const n=dots16Step(state,from,to);if(!n){notice=state.fair&&state.setup<2?"장애물은 빈 점 하나에만 놓을 수 있어요.":"가로·세로의 아직 사용하지 않은 점만 연결할 수 있어요.";render();return;}
 if(requestOnline({kind:"dots16",from,to}))return;
 save();state=n;selected=-1;render();
}
function dots16Select(i){
 if(game!=="dots16"||state.done||onlineBlocked()||state.mask&(1<<i))return;
 if(state.fair&&state.setup<2){selected=i;notice="";render();return;}
 if(selected<0){selected=i;notice="밝게 표시된 점을 누르거나 드래그하면 직선, 같은 점을 다시 누르면 X.";render();return;}
 dots16Move(selected,i);
}
// A drag is a provisional input only. The engine and online adapter still
// validate every committed segment, including its interior points.
let dots16Pointer=null,dots16SuppressClick=false,dots16ClickTimer=null;
function dots16CellAt(e){
 const cell=document.elementFromPoint(e.clientX,e.clientY)?.closest("[data-dot16]");
 return cell&&boardEl.contains(cell)?Number(cell.dataset.dot16):-1;
}
function dots16ClearPreview(){
 boardEl.querySelectorAll(".dot16-preview-link").forEach(el=>el.remove());
 boardEl.querySelectorAll(".dot16-preview,.dot16-invalid").forEach(el=>el.classList.remove("dot16-preview","dot16-invalid"));
}
function dots16CancelDrag(suppress=false){
 const pointer=dots16Pointer;
 dots16Pointer=null;
 if(pointer){
  if(suppress||pointer.dragged){clearTimeout(dots16ClickTimer);dots16SuppressClick=true;dots16ClickTimer=setTimeout(()=>dots16SuppressClick=false,400);}
  dots16ClearPreview();
  if(boardEl.hasPointerCapture?.(pointer.id))boardEl.releasePointerCapture(pointer.id);
  if(pointer.dragged&&game==="dots16")tip.textContent=pointer.tip;
 }
}
function dots16LegalPreview(from,to){
 const seg=dots16Segment(from,to);
 return seg&&from!==to&&!(state.mask&seg.mask)?seg:null;
}
function dots16ShowPreview(pointer,to){
 if(pointer.to===to)return;
 pointer.to=to;
 dots16ClearPreview();
 const cells=boardEl.children;
 cells[pointer.from]?.classList.add("dot16-preview");
 if(to<0||to===pointer.from){tip.textContent="다른 빈 점으로 끌어 직선을 그으세요. 판 밖에서 놓으면 취소됩니다.";return;}
 const seg=dots16LegalPreview(pointer.from,to);
 if(!seg){
  cells[to]?.classList.add("dot16-invalid");
  tip.textContent="가로·세로의 아직 사용하지 않은 점만 연결할 수 있어요. 놓아도 착수되지 않습니다.";
  return;
 }
 const stride=Math.floor(seg.from/4)===Math.floor(seg.to/4)?1:4;
 for(let i=seg.from;i<=seg.to;i+=stride){
  cells[i].classList.add("dot16-preview");
  if(i<seg.to)cells[i].append(node("span","dot16-link dot16-preview-link "+(stride===1?"right":"down")+" "+(state.t===1?"blue":"orange")));
 }
 tip.textContent=((seg.to-seg.from)/stride+1)+"개 점 연결 · 손을 떼면 선을 확정합니다.";
}
boardEl.addEventListener("pointerdown",e=>{
 if(game!=="dots16"||state.done||(state.fair&&state.setup<2)||onlineBlocked()||!e.isPrimary||e.button!==0)return;
 const cell=e.target.closest("[data-dot16]");if(!cell||cell.disabled)return;
 // Reset suppression on each new gesture; keyboard-generated clicks are
 // never suppressed. Capture only after motion, so normal taps still click.
 dots16CancelDrag(true);
 clearTimeout(dots16ClickTimer);dots16SuppressClick=false;
 dots16Pointer={id:e.pointerId,from:Number(cell.dataset.dot16),x:e.clientX,y:e.clientY,dragged:false,to:null,initialState:state,tip:tip.textContent};
});
window.addEventListener("pointermove",e=>{
 const pointer=dots16Pointer;if(!pointer||pointer.id!==e.pointerId)return;
 if(game!=="dots16"||state!==pointer.initialState||onlineBlocked()){dots16CancelDrag(true);return;}
 if(!pointer.dragged&&Math.hypot(e.clientX-pointer.x,e.clientY-pointer.y)<6)return;
 if(!pointer.dragged){pointer.dragged=true;try{boardEl.setPointerCapture(e.pointerId);}catch{}}
 dots16ShowPreview(pointer,dots16CellAt(e));
 if(e.cancelable)e.preventDefault();
},{passive:false});
window.addEventListener("pointercancel",e=>{if(dots16Pointer?.id===e.pointerId)dots16CancelDrag(true);});
boardEl.addEventListener("lostpointercapture",e=>{if(e.target===boardEl&&dots16Pointer?.id===e.pointerId)dots16CancelDrag(true);});
window.addEventListener("blur",()=>dots16CancelDrag(true));
window.addEventListener("pointerup",e=>{
 const pointer=dots16Pointer;if(!pointer||pointer.id!==e.pointerId)return;
 const to=dots16CellAt(e),dragged=pointer.dragged||to>=0&&to!==pointer.from;
 dots16CancelDrag();
 if(!dragged)return;
 // A drag ending on its start or outside the board cancels, rather than
 // accidentally acting like a tap. Touch-generated clicks are also ignored.
 clearTimeout(dots16ClickTimer);dots16SuppressClick=true;dots16ClickTimer=setTimeout(()=>dots16SuppressClick=false,400);
 if(game!=="dots16"||state!==pointer.initialState||onlineBlocked()||to<0||to===pointer.from)return;
 if(!dots16LegalPreview(pointer.from,to)){
  notice="가로·세로의 아직 사용하지 않은 점만 연결할 수 있어요.";render();return;
 }
 selected=-1;dots16Move(pointer.from,to);
});
boardEl.addEventListener("keydown",e=>{
 if(game==="dots16"&&e.key==="Escape"&&dots16Pointer){e.preventDefault();dots16CancelDrag(true);}
});
$("dots16-cross").addEventListener("click",()=>{if(game==="dots16"&&selected>=0)dots16Move(selected,selected);});
$("dots16-cancel").addEventListener("click",()=>{if(game==="dots16"){selected=-1;notice="";render();}});
$("dots16-mode").addEventListener("change",()=>{if(game==="dots16"&&!online()?.isOnline()){dots16Mode=$("dots16-mode").value;reset(game);}});
function dots16CommitPick(i,sign){
 if(game!=="dots16"||onlineBlocked())return;
 const n=dots16FairPick(state,i,sign);if(!n)return;
 state=n;selected=-1;notice="";render();
}
for(const sign of [0,1])$("dots16-sign-"+sign).addEventListener("click",()=>dots16CommitPick(selected,sign));
function renderDots16(){
 boardEl.className="dots16-board";
 const remaining=16-state.mask.toString(2).replace(/0/g,"").length;
 turnText.textContent=state.fair&&state.setup<2?(state.t===1?"파랑":"주황")+" · 비밀 장애물 선택":state.done?(state.winner===1?"파랑":"주황")+" 승리! 마지막 점을 사용한 "+(state.winner===1?"주황":"파랑")+" 패배":(state.t===1?"파랑":"주황")+" 차례";
 pushScore(state.fair?["남은 점 "+remaining,"비밀 선택 "+state.setup+" / 2",state.setup===2?"기호 "+state.choices.map(c=>c.sign===0?"○":"×").join(" · ")+" · "+(state.choices[0].sign===state.choices[1].sign?"파랑":"주황")+" 선공":"공개 전에는 선택한 위치·기호가 숨겨집니다.","마지막 점은 패배"]:["남은 점 "+remaining+" / 16","착수 "+state.moves.length+"수","마지막 점은 패배"]);
 const locked=state.done||!!onlineBlocked();
 const setup=state.fair&&state.setup<2;
 $("dots16-secret").hidden=!setup;
 for(const sign of [0,1])$("dots16-sign-"+sign).disabled=locked||selected<0;
 $("dots16-cross").hidden=setup;$("dots16-cross").disabled=setup||locked||selected<0;$("dots16-cancel").disabled=locked||selected<0;
 tip.textContent=notice||(state.fair&&state.setup<2?"상대가 화면을 보지 않게 하세요. 점 하나를 선택하고 ○ 또는 ×를 눌러 확정한 뒤 기기를 넘겨주세요. 두 선택을 모두 확정하면 공개합니다.":"한 점에서 다른 점까지 드래그하고 손을 떼면 직선이 확정됩니다. 두 점을 차례로 누르거나, 같은 점을 두 번 눌러 X 표시도 할 수 있어요.");
 const mark=Array(16).fill(null),links=Array.from({length:16},()=>[]);
 for(const m of state.moves){
  const seg=dots16Segment(m.from,m.to);const stride=m.from===m.to?1:Math.floor(m.from/4)===Math.floor(m.to/4)?1:4;
  for(let i=m.from;i<=m.to;i+=stride){mark[i]=m;if(i<m.to)links[i].push({dir:stride===1?"right":"down",who:m.who});}
 }
 appendGrid(4,i=>{
  const blocked=!!(state.fair&&(state.blocks&(1<<i))),used=!!mark[i],available=!setup&&!locked&&selected>=0&&!!dots16LegalPreview(selected,i),b=node("button","dot16-cell"+(selected===i?" selected":"")+(available?" dot16-available":""));b.type="button";b.dataset.dot16=i;b.disabled=locked||used||blocked;
  b.setAttribute("aria-label",(Math.floor(i/4)+1)+"행 "+(i%4+1)+"열 "+(blocked?"장애물":used?"사용됨":selected===i?"선택됨":"빈 점"));
  for(const l of links[i])b.append(node("span","dot16-link "+l.dir+" "+(l.who===1?"blue":"orange")));
  const m=mark[i],dot=node("span","dot16-mark"+(blocked?" blocked":m?" used "+(m.who===1?"blue":"orange"):""),blocked?"□":m&&m.from===m.to?"×":"");
  b.append(dot);b.onclick=e=>{if(!dots16SuppressClick||e.detail===0)dots16Select(i);};return b;
 });
}

/* American-style checkers: forced captures and chained jumps (same local and online engine). */
function checkerLegal(s){
 const b=s.board,out=[],captures=[];
 for(let i=0;i<64;i++){
  const p=b[i];if(!p||Math.sign(p)!==s.t||(s.forced>=0&&i!==s.forced))continue;
  const r=Math.floor(i/8),c=i%8,drs=Math.abs(p)===2?[-1,1]:[s.t===1?-1:1];
  for(const dr of drs)for(const dc of [-1,1]){
   const rr=r+dr,cc=c+dc;if(!inBounds(rr,cc,8))continue;
   const mid=rr*8+cc,farR=r+2*dr,farC=c+2*dc;
   if(b[mid]===0&&s.forced<0)out.push({from:i,to:mid,capture:-1});
   if(Math.sign(b[mid])===-s.t&&inBounds(farR,farC,8)&&b[farR*8+farC]===0)
    captures.push({from:i,to:farR*8+farC,capture:mid});
  }
 }
 return captures.length?captures:(s.forced>=0?[]:out);
}
function checkerMove(m){
 if(onlineBlocked()||state.done)return;
 const valid=checkerLegal(state).find(q=>q.from===m.from&&q.to===m.to&&q.capture===m.capture);
 if(!valid)return;
 if(requestOnline({kind:"checkers",from:valid.from,to:valid.to}))return;
 save();
 const b=state.board,p=b[m.from];b[m.from]=0;b[m.to]=p;
 if(m.capture>=0)b[m.capture]=0;
 const promoted=Math.abs(p)===1&&(state.t===1?Math.floor(m.to/8)===0:Math.floor(m.to/8)===7);
 if(promoted)b[m.to]=2*state.t;
 state.last=m.to;selected=-1;state.forced=-1;
 if(m.capture>=0&&!promoted){
   state.forced=m.to;
   if(checkerLegal(state).some(q=>q.capture>=0)){selected=m.to;notice="연속 잡기! 같은 말을 다시 움직이세요.";render();return;}
   // No further capture: clear the forced-piece lock before switching turns.
   state.forced=-1;
 }
 state.t=-state.t;
 if(!checkerLegal(state).length||!state.board.some(v=>Math.sign(v)===state.t)){state.done=true;state.winner=-state.t;}
 render();
}
function renderCheckers(){
 const b=state.board,legal=checkerLegal(state);
 turnText.textContent=state.done?(state.winner===1?"빨강 승리!":"검정 승리!"):(state.t===1?"빨강":"검정")+" 차례";
 pushScore(["빨강 "+b.filter(v=>v>0).length+"개","검정 "+b.filter(v=>v<0).length+"개",legal.some(m=>m.capture>=0)?"잡기 필수":"대각선 이동"]);
 tip.textContent=notice||"말을 누른 후 이동할 어두운 칸을 선택하세요. 잡을 수 있으면 반드시 잡아야 합니다.";
 const targets=new Set(legal.filter(m=>m.from===selected).map(m=>m.to));
 appendGrid(8,i=>{
  const r=Math.floor(i/8),c=i%8,p=b[i],btn=node("button","square "+((r+c)%2?"dark":"light")+(selected===i?" selected":"")+(targets.has(i)?" target":""));
  btn.type="button";btn.setAttribute("aria-label",(r+1)+"행 "+(c+1)+"열 "+(p?(p>0?"빨강":"검정")+(Math.abs(p)===2?" 킹":" 말"):"빈 칸"));
  if(p){const disk=node("span","disk",Math.abs(p)===2?"★":"");disk.style.cssText="width:77%;height:77%;border-radius:50%;display:grid;place-items:center;color:#fff;font-size:clamp(12px,3vw,27px);font-weight:900;background:"+(p>0?"#d83c55":"#252b39")+";border:3px solid #ffffff70;box-shadow:0 2px 5px #0005";btn.append(disk);}
  btn.disabled=state.done||!!onlineBlocked()||(r+c)%2===0;
  btn.onclick=()=>{
   if(onlineBlocked()||state.done)return;
   if(b[i]&&Math.sign(b[i])===state.t){if(legal.some(m=>m.from===i)){selected=i;render();}return;}
   const m=legal.find(q=>q.from===selected&&q.to===i);if(m)checkerMove(m);
  };
  return btn;
 });
}
function tttWinner(b){
 for(const a of [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]]){
  if(b[a[0]]&&b[a[0]]===b[a[1]]&&b[a[1]]===b[a[2]])return b[a[0]];
 }return 0;
}
function tttMove(i){
 if(onlineBlocked()||state.done||!Number.isInteger(i)||i<0||i>=9||state.board[i]!==0)return;
 if(requestOnline({kind:"ttt",index:i}))return;
 save();state.board[i]=state.t;state.last=i;
 state.winner=tttWinner(state.board);
 state.done=!!state.winner||state.board.every(Boolean);
 if(!state.done)state.t=-state.t;
 render();
}
function renderTTT(){
 turnText.textContent=state.done?(state.winner?(state.winner===1?"X":"O")+" 승리!":"무승부"):(state.t===1?"X":"O")+" 차례";
 pushScore(["3×3 판","X 선공","3개 연결하면 승리"]);
 tip.textContent="빈 칸을 눌러 X 또는 O를 놓으세요.";
 appendGrid(3,i=>{
  const btn=node("button","square "+((Math.floor(i/3)+i%3)%2?"dark":"light"),state.board[i]===1?"X":state.board[i]===-1?"O":"");
  btn.type="button";btn.style.fontSize="clamp(28px,9vw,90px)";btn.style.fontWeight="900";
  btn.style.color=state.board[i]===1?"#b32643":"#173c9c";
  btn.disabled=state.done||state.board[i]!==0||!!onlineBlocked();
  btn.setAttribute("aria-label",(Math.floor(i/3)+1)+"행 "+(i%3+1)+"열 "+(state.board[i]===0?"빈 칸":state.board[i]===1?"X":"O"));
  btn.onclick=()=>tttMove(i);return btn;
 });
}

/* ULTRA ENGINE BEGIN */
function ultraStart(free=false){return {free,n:27,board:Array(729).fill(0),middle:Array(81).fill(0),outer:Array(9).fill(0),t:1,done:false,winner:0,last:-1,forceO:-1,forceM:-1,resets:0,resetLabel:""};}
function ultraLine(b){for(const [a,c,d] of [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]])if(b[a]&&b[a]===b[c]&&b[a]===b[d])return b[a];return 0;}
function ultraValid(s,i){
 if(!Number.isInteger(i)||i<0||i>=729||s.done||s.board[i])return false;
 const o=Math.floor(i/81),m=Math.floor(i/9)%9,j=o*9+m;
 return !s.outer[o]&&!s.middle[j]&&(s.forceO<0||s.forceO===o)&&(s.forceM<0||s.forceM===m);
}
function ultraLegal(s){return Array.from({length:729},(_,i)=>i).filter(i=>ultraValid(s,i));}
function ultraStep(s,i){
 if(!ultraValid(s,i))return null;
 const n={...s,board:s.board.slice(),middle:s.middle.slice(),outer:s.outer.slice(),last:i,t:-s.t,resetLabel:""};
 const o=Math.floor(i/81),m=Math.floor(i/9)%9,c=i%9,j=o*9+m;
 n.board[i]=s.t;
 const leaf=n.board.slice(j*9,j*9+9),w=ultraLine(leaf);
 if(w){
  n.middle[j]=w;const mid=n.middle.slice(o*9,o*9+9),mw=ultraLine(mid);
  if(mw){
   n.outer[o]=mw;const ow=ultraLine(n.outer);
   if(ow){n.done=true;n.winner=ow;}
   else if(n.outer.every(Boolean)){n.board.fill(0);n.middle.fill(0);n.outer.fill(0);n.resets++;n.resetLabel="전체 판 무승부 · 전체 초기화";n.forceO=-1;n.forceM=-1;return n;}
  }else if(mid.every(Boolean)){n.middle.fill(0,o*9,o*9+9);n.board.fill(0,o*81,o*81+81);n.resets++;n.resetLabel="중간 판 무승부 · 81칸 초기화";}
 }else if(leaf.every(Boolean)){n.board.fill(0,j*9,j*9+9);n.resets++;n.resetLabel="작은 판 무승부 · 9칸 초기화";}
 n.forceO=n.free||n.outer[m]?-1:m;
 n.forceM=n.forceO<0||n.middle[m*9+c]?-1:c;
 return n;
}
/* ULTRA ENGINE END */
let ultraView=[0,0];
function ultraMove(i){
 if(!isUltra(game)||onlineBlocked())return;
 const n=ultraStep(state,i);if(!n)return;
 if(requestOnline({kind:game,index:i}))return;
 save();state=n;const local=Math.floor(i/9)*9;const next=(n.free?ultraLegal(n).find(q=>q>=local&&q<local+9):undefined)??ultraLegal(n)[0];ultraView=next===undefined?[Math.floor(i/81),Math.floor(i/9)%9]:[Math.floor(next/81),Math.floor(next/9)%9];render();
}
const ultraSymbol=v=>v===1?"X":v===-1?"O":"";
function renderUltra(){
 boardEl.className="ultra-board";
 boardEl.style.gridTemplateColumns="";boardEl.style.gridTemplateRows="";
 boardEl.replaceChildren();
 const s=state,allowed=ultraLegal(s),locked=!!onlineBlocked();
 const validOuter=o=>!s.outer[o]&&(s.forceO<0||s.forceO===o);
 const validMid=(o,m)=>validOuter(o)&&!s.middle[o*9+m]&&(s.forceM<0||s.forceM===m);
 const o=ultraView[0];
 const m=ultraView[1],k=o*81+m*9;
 turnText.textContent=s.done?ultraSymbol(s.winner)+" 최종 승리!":ultraSymbol(s.t)+" 차례 · "+(s.free?"자유 배치":(s.forceO<0?"큰 판 자유 선택":"큰 판 "+(s.forceO+1))+" / "+(s.forceM<0?"중간 판 자유 선택":"중간 판 "+(s.forceM+1)));
 pushScore([s.free?"자유 배치 · 729칸":"3단계 · 729칸","X 큰 판 "+s.outer.filter(x=>x===1).length+" · O "+s.outer.filter(x=>x===-1).length,"초기화 "+s.resets+"회","착수 "+history.length+"수"]);
 tip.textContent=s.resetLabel||(s.free?"자유 배치: 획득되지 않은 작은 판의 빈 칸 어디든 선택할 수 있습니다.":"1. 큰 판 → 2. 중간 판 → 3. 작은 판. 금색이 현재 선택 가능한 영역입니다.");
 const panel=(title,subtitle)=>{const p=node("section","ultra-panel");p.append(node("h3","",title),node("p","ultra-sub",subtitle));const grid=node("div","ultra-grid");p.append(grid);boardEl.append(p);return grid;};
 const mark=(label,v,selected,active,fn)=>{const b=node("button","ultra-cell "+(v===1?"ultra-x":v===-1?"ultra-o":active?"ultra-open":"")+(selected?" ultra-selected":""),v?ultraSymbol(v):label);b.type="button";b.disabled=!active;b.onclick=fn;return b;};
 const preview=(b,values)=>{const tiny=node("span","ultra-preview");for(const v of values)tiny.append(node("i",v===1?"mini-x":v===-1?"mini-o":"",ultraSymbol(v)||"·"));b.append(tiny)};
 const big=panel("1 · 전체 판","큰 판 3개를 연결하면 승리");
 for(let a=0;a<9;a++){const b=mark(String(a+1),s.outer[a],a===o,validOuter(a)&&!s.done,()=>{ultraView=[a,s.forceO===a&&s.forceM>=0?s.forceM:0];renderUltra();});b.setAttribute("aria-label","큰 판 "+(a+1)+(s.outer[a]?" "+ultraSymbol(s.outer[a])+" 획득":""));b.disabled=false;if(!s.outer[a])preview(b,s.middle.slice(a*9,a*9+9));big.append(b);}
 const mid=panel("2 · 큰 판 "+(o+1),"작은 판 3개를 연결해 획득");
 for(let b=0;b<9;b++){const btn=mark(String(b+1),s.middle[o*9+b],b===m,validMid(o,b)&&!s.done,()=>{ultraView[1]=b;renderUltra();});btn.setAttribute("aria-label","중간 판 "+(b+1)+(s.middle[o*9+b]?" "+ultraSymbol(s.middle[o*9+b])+" 획득":""));btn.disabled=false;if(!s.middle[o*9+b])preview(btn,s.board.slice(o*81+b*9,o*81+b*9+9));mid.append(btn);}
 const leaf=panel("3 · 작은 판 "+(o+1)+"-"+(m+1),validMid(o,m)?"빈 칸을 눌러 3목 만들기":"현재 착수 불가 · 관전 중");
 for(let c=0;c<9;c++){const b=mark(String(c+1),s.board[k+c],false,allowed.includes(k+c)&&!locked,()=>ultraMove(k+c));b.dataset.ultraIndex=k+c;b.setAttribute("aria-label","작은 판 "+(c+1)+(s.board[k+c]?" "+ultraSymbol(s.board[k+c]):" 빈 칸"));leaf.append(b);}
 $("ultra-fullscreen").textContent=document.body.classList.contains("ultra-fullscreen")?"전체화면 닫기":"⛶ 전체화면";
}
$("ultra-fullscreen").addEventListener("click",()=>{if(isUltra(game)){document.body.classList.toggle("ultra-fullscreen");renderUltra();}});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&document.body.classList.contains("ultra-fullscreen")){document.body.classList.remove("ultra-fullscreen");renderUltra();}});

/* Chess: 0x88 board; filtered legal moves prevent king exposure. */
const glyph={K:"♔",Q:"♕",R:"♖",B:"♗",N:"♘",P:"♙",k:"♚",q:"♛",r:"♜",b:"♝",n:"♞",p:"♟︎",".":""};
const cd={n:[-33,-31,-18,-14,14,18,31,33],b:[-17,-15,15,17],r:[-16,-1,1,16],k:[-17,-16,-15,-1,1,15,16,17]};
const on=i=>i>=0&&i<128&&!(i&0x88);
const side=p=>!p||p==="."?0:p===p.toUpperCase()?1:-1;
const square=i=>"abcdefgh"[i&7]+(8-(i>>4));
const idx=s=>(8-Number(s[1]))*16+"abcdefgh".indexOf(s[0]);
function chessStart(){
 const b=Array(128).fill("."),fen="rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR";
 fen.split("/").forEach((row,r)=>{let col=0;for(const p of row){if(/[1-8]/.test(p))col+=Number(p);else b[r*16+col++]=p;}});
 return {b,t:1,c:15,ep:-1,half:0,full:1,done:false,draw:"",last:null};
}
function attacked(s,target,by){
 for(let f=0;f<128;f++){
  if(!on(f)||side(s.b[f])!==by)continue;
  const p=s.b[f].toLowerCase();
  if(p==="p"){if(target===f-16*by-1||target===f-16*by+1)return true;continue;}
  for(const d of (cd[p]||cd.k)){
   for(let t=f+d;on(t);t+=d){
    if(t===target)return true;
    if(s.b[t]!=="."||p==="n"||p==="k")break;
   }
  }
 }
 return false;
}
function inCheck(s,w=s.t){return attacked(s,s.b.indexOf(w===1?"K":"k"),-w);}
function applyChess(s,m){
 const [f,t,promo,flag]=m,b=s.b.slice(),p=b[f],taken=b[t];let rights=s.c;
 b[f]=".";b[t]=promo?(s.t===1?promo.toUpperCase():promo):p;
 if(flag==="ep")b[t+16*s.t]=".";
 if(flag==="castle"){
  const rf=t>f?f+3:f-4,rt=t>f?f+1:f-1;
  b[rt]=b[rf];b[rf]=".";
 }
 if(p==="K")rights&=~3;
 if(p==="k")rights&=~12;
 const rb={119:1,112:2,7:4,0:8};
 if(p.toLowerCase()==="r")rights&=~(rb[f]||0);
 if(taken.toLowerCase()==="r")rights&=~(rb[t]||0);
 return {b,t:-s.t,c:rights,ep:p.toLowerCase()==="p"&&Math.abs(t-f)===32?(t+f)/2:-1,half:p.toLowerCase()==="p"||taken!=="."||flag==="ep"?0:s.half+1,full:s.full+(s.t===-1?1:0),done:false,draw:"",last:[f,t]};
}
function pseudo(s){
 const result=[];
 for(let f=0;f<128;f++){
  if(!on(f)||side(s.b[f])!==s.t)continue;
  const p=s.b[f].toLowerCase();
  const add=(t,flag="")=>{
   if(s.b[t].toLowerCase()==="k")return;
   if(p==="p"&&((t>>4)===0||(t>>4)===7))for(const q of ["q","r","b","n"])result.push([f,t,q,flag]);
   else result.push([f,t,"",flag]);
  };
  if(p==="p"){
   const t=f-16*s.t;
   if(on(t)&&s.b[t]==="."){
    add(t);const twice=t-16*s.t;
    if((f>>4)===(s.t===1?6:1)&&s.b[twice]===".")add(twice);
   }
   for(const d of [-1,1]){
    const u=t+d;if(!on(u))continue;
    if(side(s.b[u])===-s.t)add(u);
    else if(u===s.ep&&s.b[u]==="."&&s.b[u+16*s.t]===(s.t===1?"p":"P"))add(u,"ep");
   }
  }else{
   for(const d of (cd[p]||cd.k))for(let t=f+d;on(t);t+=d){
    if(side(s.b[t])===s.t)break;
    add(t);
    if(s.b[t]!=="."||p==="n"||p==="k")break;
   }
   const home=s.t===1?116:4,rook=s.t===1?"R":"r",bits=s.t===1?[1,2]:[4,8];
   if(p==="k"&&f===home&&!inCheck(s)){
    if((s.c&bits[0])&&s.b[f+3]===rook&&s.b[f+1]==="."&&s.b[f+2]==="."&&!attacked(s,f+1,-s.t)&&!attacked(s,f+2,-s.t))add(f+2,"castle");
    if((s.c&bits[1])&&s.b[f-4]===rook&&s.b[f-1]==="."&&s.b[f-2]==="."&&s.b[f-3]==="."&&!attacked(s,f-1,-s.t)&&!attacked(s,f-2,-s.t))add(f-2,"castle");
   }
  }
 }
 return result;
}
function chessLegal(s){return pseudo(s).filter(m=>!inCheck(applyChess(s,m),s.t));}
function positionKey(s){
 let effective=-1;
 if(s.ep>=0&&chessLegal(s).some(m=>m[3]==="ep"))effective=s.ep;
 return s.b.join("")+":"+s.t+":"+s.c+":"+effective;
}
function insufficient(s){
 const pcs=[];for(let i=0;i<128;i++)if(on(i)&&s.b[i]!=="."&&s.b[i].toLowerCase()!=="k")pcs.push([s.b[i].toLowerCase(),((i>>4)+(i&7))%2]);
 return pcs.length===0||(pcs.length===1&&["b","n"].includes(pcs[0][0]))||(pcs.every(p=>p[0]==="b")&&new Set(pcs.map(p=>p[1])).size===1);
}
function chessStatus(){
 const moves=chessLegal(state),check=inCheck(state),k=positionKey(state);
 const repeats=history.filter(p=>p.b&&positionKey(p)===k).length+1;
 if(!moves.length)return {done:true,text:check?(state.t===1?"흑":"백")+" 승리 · 체크메이트":"무승부 · 스테일메이트",claim:"",moves};
 if(insufficient(state))return {done:true,text:"무승부 · 체크메이트에 필요한 기물 부족",claim:"",moves};
 if(state.half>=150||repeats>=5)return {done:true,text:"무승부 · "+(state.half>=150?"75수":"같은 위치 5번 반복")+" 규칙",claim:"",moves};
 return {done:false,text:(state.t===1?"백":"흑")+" 차례"+(check?" · 체크!":""),claim:repeats>=3?"같은 위치 3회 반복":state.half>=100?"50수 규칙":"",moves};
}
function chessMove(m){
 if(!replaying&&(onlineBlocked()||state.draw||chessStatus().done||!chessLegal(state).some(q=>q.every((v,i)=>v===m[i]))))return;
 if(requestOnline({kind:"chess",from:m[0],to:m[1],promotion:m[2]||""})){promotionMoves=null;modal.hidden=true;return;}
 save();state=applyChess(state,m);selected=-1;promotionMoves=null;modal.hidden=true;render();
}
function clickChess(i){
 const st=chessStatus();if(st.done||state.draw||onlineBlocked()||!modal.hidden)return;
 if(side(state.b[i])===state.t){selected=selected===i?-1:i;notice="";render();return;}
 const opts=st.moves.filter(m=>m[0]===selected&&m[1]===i);
 if(opts.length>1){
  promotionMoves=opts;promoOptions.replaceChildren();
  const pieces={q:"퀸",r:"룩",b:"비숍",n:"나이트"};
  opts.forEach(m=>{const p=state.t===1?m[2].toUpperCase():m[2],btn=node("button","",glyph[p]);btn.type="button";btn.title=pieces[m[2]];btn.setAttribute("aria-label",pieces[m[2]]+" 승격");btn.addEventListener("click",()=>{if(promotionMoves?.includes(m))chessMove(m)});promoOptions.append(btn);});
  modal.hidden=false;promoOptions.querySelector("button")?.focus();return;
 }
 if(opts.length===1){chessMove(opts[0]);return;}
 notice="합법적인 이동 칸을 선택하세요.";render();
}
function renderChess(){
 const st=chessStatus(),isDone=st.done||!!state.draw,valid=st.moves;
 turnText.textContent=state.draw||st.text;
 claimBtn.hidden=!st.claim||isDone;
 claimBtn.textContent="무승부 주장 · "+st.claim;
 pushScore(["수순 "+state.full+(state.t===-1?"...":"."),"백 ♔ · 흑 ♚","노란색: 선택한 말 / 초록색: 합법 이동"]);
 tip.textContent=notice||(isDone?"새 게임으로 다시 시작할 수 있습니다.":"이동할 말을 누르고 초록색 표시된 칸을 누르세요. 백이 먼저 둡니다.");
 const targets=new Set(valid.filter(m=>m[0]===selected).map(m=>m[1]));
 boardEl.style.gridTemplateColumns="repeat(8,minmax(0,1fr))";
 boardEl.style.gridTemplateRows="repeat(8,minmax(0,1fr))";
 boardEl.replaceChildren();const frag=document.createDocumentFragment();
 for(let j=0;j<64;j++){
  const i=Math.floor(j/8)*16+j%8,p=state.b[i];
  const cls="square "+((Math.floor(j/8)+j%8)%2?"dark":"light")+(selected===i?" selected":"")+(targets.has(i)?" target":"")+(p!=="."?" occupied":"");
  const btn=node("button",cls);btn.type="button";btn.setAttribute("aria-label",square(i)+" "+(p==="."?"빈 칸":p));
  if(p!==".")btn.append(node("span",side(p)===1?"piece-white":"piece-black",glyph[p]));
  btn.disabled=isDone||!!onlineBlocked();btn.addEventListener("click",()=>clickChess(i));frag.append(btn);
 }
 boardEl.append(frag);
 renderChessOpening(st);
}
/* CHESS OPENING ANALYSIS BEGIN */
function openingKey(s){
 const rows=[];for(let r=0;r<8;r++)rows.push(s.b.slice(r*16,r*16+8).join("").replace(/\.+/g,m=>String(m.length)));
 const ep=s.ep>=0&&chessLegal(s).some(m=>m[3]==="ep")?square(s.ep):"-";
 return rows.join("/")+" "+(s.t===1?"w":"b")+" "+s.c+" "+ep;
}
function openingUci(before,after){
 if(!after.last||!before.b)return null;
 const [from,to]=after.last,p=before.b[from],v=after.b[to];
 // A draw claim may create a history snapshot without a move.
 if(after.t===before.t||!p||p===".")return null;
 return square(from)+square(to)+(p.toLowerCase()==="p"&&v.toLowerCase()!=="p"?v.toLowerCase():"");
}
function openingIndex(rows){
 const positions=new Map(),entries=rows.map(([eco,name,key,uci,san])=>({eco,name,key,uci:uci.split(" "),san:san.split(" ")}));
 for(const e of entries){if(!positions.has(e.key))positions.set(e.key,[]);positions.get(e.key).push(e);}
 return {entries,positions};
}
function openingAnalysis(index,snapshots){
 let moves=[],last=null,current=null;
 for(let i=1;i<snapshots.length;i++){
  const before=snapshots[i-1],s=snapshots[i],uci=openingUci(before,s);if(!uci)continue;
  moves.push(uci);
  if(moves.length>48){current=null;continue;}
  const hits=index.positions.get(openingKey(s))||[];
  const exact=hits.find(h=>h.uci.length===moves.length&&h.uci.every((v,j)=>v===moves[j]));
  const best=exact||hits.slice().sort((a,b)=>a.uci.length-b.uci.length||a.eco.localeCompare(b.eco)||a.name.localeCompare(b.name))[0];
  current=best?{entry:best,ply:moves.length,transposed:!exact}:null;
  if(current)last=current;
 }
 const currentState=snapshots.at(-1),prefixes=[moves];
 if(current?.transposed)prefixes.push(current.entry.uci);
 const next=new Map();
 if(moves.length<=48){
  const legal=new Set(chessLegal(currentState).map(m=>square(m[0])+square(m[1])+m[2]));
  for(const e of index.entries)for(const prefix of prefixes){
   if(e.uci.length<=prefix.length||!prefix.every((v,j)=>v===e.uci[j]))continue;
   const move=e.uci[prefix.length];if(!legal.has(move))continue;
   const candidate={uci:move,san:e.san[prefix.length],name:e.name,eco:e.eco,depth:e.uci.length-prefix.length};
   const prior=next.get(move);if(!prior||candidate.depth<prior.depth)next.set(move,candidate);
  }
 }
 const firstOrder=["e2e4","d2d4","g1f3","c2c4"];const priority=m=>moves.length?0:(firstOrder.includes(m.uci)?firstOrder.indexOf(m.uci):4);
 return {moves,last,current,next:[...next.values()].sort((a,b)=>priority(a)-priority(b)||a.depth-b.depth||a.san.localeCompare(b.san)).slice(0,8)};
}
const openingNames=[
 ["Italian Game","이탈리안 게임","f7 약점과 중앙을 압박하고 킹사이드 캐슬링을 준비합니다."],
 ["Ruy Lopez","루이 로페츠 (스페인 게임)","c6 나이트를 압박해 e5 폰을 간접적으로 겨냥합니다. 중앙과 기물 전개가 중요합니다."],
 ["Sicilian Defense","시실리안 디펜스","흑이 c폰으로 비대칭 중앙 싸움을 만듭니다. 백은 전개와 중앙, 흑은 퀸사이드 반격을 노립니다."],
 ["French Defense","프렌치 디펜스","흑은 e6·d5로 중앙을 공격합니다. c5 돌파와 밝은색 비숍의 전개를 살펴보세요."],
 ["Caro-Kann Defense","카로칸 디펜스","흑이 c6·d5로 중앙을 견고하게 받치고 비숍 전개를 준비합니다."],
 ["Queen's Gambit","퀸스 갬빗","백이 c4로 d5 중앙 폰에 도전합니다. 중앙 통제와 기물 전개가 핵심입니다."],
 ["King's Indian Defense","킹스 인디언 디펜스","흑은 피앙케토와 캐슬링 후 중앙을 압박하며 반격을 준비합니다."],
 ["English Opening","잉글리시 오프닝","백의 c4로 d5를 견제하며 유연한 기물 전개를 노립니다."],
 ["Scandinavian Defense","스칸디나비안 디펜스","흑이 d5로 e4에 즉시 도전합니다. 퀸 전개로 생기는 템포를 주의하세요."],
 ["Vienna Game","비엔나 게임","백이 Nc3로 중앙을 지키고 f4 전개를 유연하게 준비할 수 있습니다."],
 ["London System","런던 시스템","백이 Bf4·e3 등으로 안정적인 전개와 중앙 통제를 노립니다."],
 ["Scotch Game","스카치 게임","백이 d4로 중앙을 빠르게 열어 기물 활동을 노립니다."],
 ["Petrov's Defense","페트로프 디펜스","흑이 Nf6로 e4 폰을 즉시 공격하며 중앙을 대칭적으로 다룹니다."],
 ["Four Knights Game","포 나이츠 게임","양쪽 나이트가 중앙으로 전개되는 균형 잡힌 오프닝입니다."],
 ["Pirc Defense","피르츠 디펜스","흑은 중앙을 직접 점령하기보다 기물로 백의 중앙을 견제합니다."],
 ["King's Gambit","킹스 갬빗","백이 f폰을 제시해 중앙과 공격 기회를 만들지만 킹 안전에 주의해야 합니다."],
 ["Czech Defense","체코 디펜스","중앙의 유연성과 기물 전개를 살펴보세요."]];
function openingLabel(name){
 const family=openingNames.find(([english])=>name.startsWith(english));
 return family?{name:family[1]+" · "+name,tip:family[2]}:{name,tip:"중앙 장악, 기물 전개, 킹 안전을 확인하세요. 변화수는 실제 승률이나 엔진 평가가 아니라 이름이 붙은 오프닝 수순입니다."};
}
/* CHESS OPENING ANALYSIS END */
const openingPanel=$("opening-panel");
let chessOpeningIndex=null,openingLoading=false,openingFailed=false;
async function loadChessOpenings(){
 if(chessOpeningIndex||openingLoading)return;
 openingLoading=true;openingFailed=false;renderOpeningStatus();
 try{
  const files=await fetch("./openings-manifest.json?v=20261230",{cache:"force-cache"}).then(r=>{if(!r.ok)throw Error("manifest");return r.json()});
  if(!Array.isArray(files.files)||!files.files.every(f=>/^opening-[a-e][1-9]\.json$/.test(f.file)))throw Error("manifest");
  const batches=await Promise.all(files.files.map(async f=>{const r=await fetch("./"+f.file+"?v=20261230",{cache:"force-cache"});if(!r.ok)throw Error("opening data");const x=await r.json();if(!Array.isArray(x)||x.length!==f.count)throw Error("opening count");return x;}));
  chessOpeningIndex=openingIndex(batches.flat());
 }catch{openingFailed=true;}finally{openingLoading=false;renderOpeningStatus();}
}
function renderOpeningStatus(){if(game==="chess"&&state?.b&&openingPanel.open)renderChessOpening(chessStatus());}
openingPanel.addEventListener("toggle",()=>{if(openingPanel.open&&game==="chess"){void loadChessOpenings();renderOpeningStatus();}});
function renderChessOpening(st){
 if(!openingPanel.open)return;
 const status=$("opening-status"),moves=$("opening-moves"),next=$("opening-next"),name=$("opening-name"),tip=$("opening-tip");
 name.textContent="";moves.textContent="";next.replaceChildren();tip.textContent="";
 $("opening-retry").hidden=!openingFailed;
 if(!chessOpeningIndex){if(!openingLoading&&!openingFailed){void loadChessOpenings();}status.textContent=openingFailed?"오프닝 자료를 불러오지 못했습니다. 다시 시도하세요.":openingLoading?"오프닝 자료 불러오는 중…":"분석을 시작하려면 패널을 다시 열어 주세요.";return;}
 const result=openingAnalysis(chessOpeningIndex,[...history,state]);
 const duringOnline=!!online()?.isOnline()&&!st.done&&!state.draw;
 status.textContent=chessOpeningIndex.entries.length.toLocaleString("ko-KR")+"개 오프닝 수순 · "+result.moves.length+"반수";
 if(result.last){
  const {entry,ply,transposed}=result.last,info=openingLabel(entry.name);
  name.textContent=entry.eco+" · "+info.name;
  status.textContent+=(result.current?" · 현재 위치 일치":" · 마지막 일치 "+ply+"반수")+(transposed?" · 수순 전환":"");
  if(!duringOnline)tip.textContent=info.tip;
 }else{name.textContent=result.moves.length?"등록된 오프닝 없음":"시작 위치 · 첫 수를 두세요.";}
 moves.textContent=result.moves.map((m,i)=>(i%2===0?(Math.floor(i/2)+1)+". ":"")+m).join(" ");
 if(duringOnline){tip.textContent="온라인 대국 중에는 오프닝 이름만 표시합니다. 변화수와 전략은 대국 종료 후 확인할 수 있어요.";return;}
 if(st.done||state.draw){next.append(node("li","","대국 종료 · 마지막으로 확인된 오프닝을 복기할 수 있습니다."));return;}
 if(!result.next.length){next.append(node("li","","현재 위치와 이어지는 등록 변화수가 없습니다."));return;}
 for(const c of result.next)next.append(node("li","",c.san+" ("+c.uci+") · "+c.eco+" "+c.name));
}
$("opening-retry").onclick=()=>void loadChessOpenings();
boardEl.addEventListener("keydown",e=>{
 const delta={ArrowLeft:-1,ArrowRight:1,ArrowUp:-1,ArrowDown:1};
 if(!Object.hasOwn(delta,e.key)||e.altKey||e.ctrlKey||e.metaKey)return;
 const cells=[...boardEl.children],i=cells.indexOf(document.activeElement),n=game==="chess"?8:state.n;
 if(i<0||!n)return;
 e.preventDefault();const step=delta[e.key]*(e.key==="ArrowUp"||e.key==="ArrowDown"?n:1);
 for(let j=i+step;j>=0&&j<cells.length;j+=step){if(Math.abs(step)===1&&Math.floor(j/n)!==Math.floor(i/n))break;if(!cells[j].disabled){cells[j].focus();break;}}
});
tabs.forEach(b=>b.addEventListener("click",()=>{if(!online()?.isOnline())reset(b.dataset.game);}));
$("new-game").addEventListener("click",()=>{if(!online()?.isOnline())reset(game);});
undoBtn.addEventListener("click",()=>{
 if(!history.length||online()?.isOnline())return;
 botCancel();
 if(botEnabled){while(history.length>1&&history.at(-1).t===-1)history.pop();}
 state=history.pop();selected=-1;promotionMoves=null;modal.hidden=true;notice="직전 수를 되돌렸어요.";render();
});
passBtn.addEventListener("click",goPass);
sizeInput.addEventListener("change",()=>{if(game==="go"&&!online()?.isOnline())reset("go");});
claimBtn.addEventListener("click",()=>{
 if(game!=="chess")return;
 const st=chessStatus();if(onlineBlocked()||state.draw||!st.claim||st.done)return;
 if(requestOnline({kind:"claim"}))return;
 save();state.draw="무승부 · "+st.claim;render();
});
function cancelPromotion(){promotionMoves=null;modal.hidden=true;boardEl.querySelector(".selected")?.focus();}
$("cancel-promotion").addEventListener("click",cancelPromotion);
modal.addEventListener("keydown",e=>{if(e.key==="Escape"){e.preventDefault();cancelPromotion();}else if(e.key==="Tab"){const buttons=[...modal.querySelectorAll("button")];const first=buttons[0],last=buttons.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}});
/* BOARD ONLINE REGISTRY BEGIN — public manifest and room/action contract. */
const onlineModes=Object.freeze([
 {id:"chess",label:"체스",defaultSize:8,sizes:[8],colors:["백","흑"],kinds:["chess","claim"]},
 {id:"go",label:"바둑",defaultSize:9,sizes:[9,13,19],colors:["흑","백"],kinds:["place","pass"]},
 {id:"omok",label:"오목",defaultSize:15,sizes:[15],colors:["흑","백"],kinds:["place"]},
 {id:"othello",label:"오델로",defaultSize:8,sizes:[8],colors:["흑","백"],kinds:["place"]},
 {id:"checkers",label:"체커",defaultSize:8,sizes:[8],colors:["빨강","검정"],kinds:["checkers"]},
 {id:"ttt",label:"틱택토",defaultSize:3,sizes:[3],colors:["X","O"],kinds:["ttt"]},
 {id:"ultra",label:"울트라 틱택토",defaultSize:27,sizes:[27],colors:["X","O"],kinds:["ultra"]},
 {id:"ultra-free",label:"울트라 틱택토 · 자유 배치",defaultSize:27,sizes:[27],colors:["X","O"],kinds:["ultra-free"]},
 {id:"connect4",label:"커넥트 포",defaultSize:7,sizes:[7],colors:["빨강","노랑"],kinds:["connect4"]},
 {id:"dots16",label:"16점 게임",defaultSize:4,sizes:[4],colors:["파랑","주황"],kinds:["dots16"]},
 {id:"territory",label:"영토 쟁탈전",defaultSize:5,sizes:[5],colors:["파랑","주황"],kinds:["territory"]}
].map(m=>Object.freeze({...m,sizes:Object.freeze(m.sizes),colors:Object.freeze(m.colors),kinds:Object.freeze(m.kinds)})));
const onlineMode=id=>onlineModes.find(m=>m.id===id)||null;
const onlineSize=(id,size)=>onlineMode(id)?.sizes.includes(size)===true;
function validOnlineShape(id,size,a){
 const m=onlineMode(id);
 if(!m||!onlineSize(id,size)||!a||typeof a!=="object"||Array.isArray(a)||!m.kinds.includes(a.kind))return false;
 const integer=(x,max)=>Number.isInteger(x)&&x>=0&&x<max;
 const fields={place:["index"],chess:["from","to","promotion"],checkers:["from","to"],dots16:["from","to"],ttt:["index"],ultra:["index"],"ultra-free":["index"],connect4:["index"],territory:["index"],pass:[],claim:[]}[a.kind];
 if(Object.keys(a).some(k=>!["kind","uid","sequence",...fields].includes(k)))return false;
 if(a.kind==="place")return integer(a.index,size*size);
 if(a.kind==="chess")return integer(a.from,128)&&integer(a.to,128)&&!(a.from&0x88)&&!(a.to&0x88)&&/^(|q|r|b|n)$/.test(a.promotion??"");
 if(a.kind==="checkers")return integer(a.from,64)&&integer(a.to,64);
 if(a.kind==="dots16")return integer(a.from,16)&&integer(a.to,16)&&(Math.floor(a.from/4)===Math.floor(a.to/4)||a.from%4===a.to%4);
 if(a.kind==="connect4")return integer(a.index,size);
 if(a.kind==="ttt"||a.kind==="territory"||(a.kind==="ultra"||a.kind==="ultra-free"))return integer(a.index,size*size);
 return true;
}
/* BOARD ONLINE REGISTRY END */

/* Adapter: replay only validated actions, in strict order, through the existing rules. */
window.FormwheelBoardBridge=Object.freeze({
  load(type,size,actions,hostUid,guestUid,live=false){
    if(!onlineSize(type,size)||!Array.isArray(actions)||actions.length>(type==="dots16"?16:1200))return false;
    replaying=true;
    try{
      if(type==="go"){
        sizeInput.value=String(size);
      }
      reset(type,true);
      if(type==="territory"){
        const marker=actions[0]?.kind==="territory"&&actions[0]?.index===0;
        if(marker||(!actions.length&&live))state.pendingStart=true;
        else {const b=Array(25).fill(0);b[0]=1;b[24]=-1;state={board:b,n:5,t:1,done:false,winner:0,last:-1};title.textContent="🏰 영토 쟁탈전 · 기존 방";$("rule-title").textContent="영토 쟁탈전 · 기존 규칙";$("rule-note").textContent="기존 방: 이전 영토 규칙을 유지합니다.";$("rule-list").replaceChildren(...["내 땅에 인접한 빈 칸을 점령합니다.","둘 곳이 없으면 차례를 넘기고, 양측 모두 둘 곳이 없으면 땅이 많은 쪽이 승리합니다."].map(t=>node("li","",t)));}
      }
      for(const a of actions){
        if(!validOnlineShape(type,size,a)||(a.sequence!==undefined&&a.sequence!==history.length)||((type==="dots16"||isUltra(type))&&a.sequence!==history.length))throw Error("invalid action");
        if(a.kind==="place"&&(!Number.isInteger(a.index)||a.index<0||a.index>=state.board.length))throw Error("place outside board");
        if((state.done||state.draw)||(game==="chess"&&chessStatus().done))throw Error("action after game ended");
        const expected=state.t===1?hostUid:guestUid;
        if(!expected||a.uid!==expected)throw Error("wrong player turn");
        const before=history.length;
        if(a.kind==="chess"&&game==="chess"){
          const move=chessLegal(state).find(m=>m[0]===a.from&&m[1]===a.to&&(m[2]||"")===(a.promotion||""));
          if(!move)throw Error("illegal chess move");
          chessMove(move);
        }else if(a.kind==="place"&&Number.isInteger(a.index)&&game==="go")goMove(a.index);
        else if(a.kind==="place"&&Number.isInteger(a.index)&&game==="omok")omokMove(a.index);
        else if(a.kind==="place"&&Number.isInteger(a.index)&&game==="othello")othelloMove(a.index);
        else if(a.kind==="checkers"&&game==="checkers"){
          const move=checkerLegal(state).find(m=>m.from===a.from&&m.to===a.to);
          if(!move)throw Error("illegal checkers move");
          checkerMove(move);
        }else if(a.kind==="ttt"&&game==="ttt")tttMove(a.index);
        else if(isUltra(game)&&a.kind===game)ultraMove(a.index);
        else if(a.kind==="connect4"&&game==="connect4")c4Move(a.index);
        else if(a.kind==="territory"&&game==="territory")territoryMove(a.index);
        else if(a.kind==="dots16"&&game==="dots16")dots16Move(a.from,a.to);
        else if(a.kind==="pass"&&game==="go")goPass();
        else if(a.kind==="claim"&&game==="chess"&&chessStatus().claim){save();state.draw="무승부 · "+chessStatus().claim;}
        else throw Error("wrong action type");
        if(history.length!==before+1)throw Error("illegal action rejected");
      }
      notice="";
      return true;
    }catch(err){
      console.warn("Board replay rejected",err);
      notice="잘못된 온라인 수순이 감지되었습니다.";
      return false;
    }finally{
      replaying=false;selected=game==="checkers"&&state?.forced>=0?state.forced:-1;promotionMoves=null;modal.hidden=true;render();
    }
  },
  onlineModes,onlineMode,onlineSize,validOnlineShape,
  getTurn:()=>state?.t||1,
  getStatus:()=>({done:!!state?.done||!!state?.draw||(game==="chess"&&chessStatus().done),game,size:game==="chess"?8:state.n}),
  render:()=>render(),
  resetLocal:()=>{botModeOff();reset(game)}
});
/* BOARD TACTICS ENGINE BEGIN — pure puzzle definitions and legal-engine checks. */
const tacticsFixtures=[
 {game:"chess",name:"바보 체크메이트",moves:["f2f3","e7e5","g2g4"],hint:"흑 퀸이 열린 대각선을 이용하세요.",why:"퀸 h4가 백 킹의 탈출과 방어를 모두 봉쇄합니다."},
 {game:"chess",name:"스칼라 메이트",moves:["e2e4","e7e5","f1c4","b8c6","d1h5","g8f6"],hint:"퀸과 비숍이 함께 공격하는 약한 폰을 보세요.",why:"Qxf7#처럼 퀸을 비숍이 보호하면 흑 킹은 잡을 수도 피할 수도 없습니다."},
 {game:"chess",name:"백랭크",fen:"6k1/5ppp/8/8/8/8/8/4R1K1",t:1,hint:"상대 킹은 자기 폰에 막혀 있어요.",why:"마지막 줄을 룩으로 공격하면 킹이 탈출할 공간이 없습니다."},
 {game:"ttt",name:"즉시 3목",immediate:true,moves:[0,4,1,7],hint:"첫 행에 X가 두 개 있어요.",why:"즉시 승리할 수 있다면 먼저 승리하세요."},
 {game:"ttt",name:"패배 막기",moves:[0,4,8,1],hint:"상대 O가 중앙과 위쪽을 연결하려고 해요.",why:"B3을 막아 최선의 결과인 무승부를 지킬 수 있습니다."},
 {game:"ttt",name:"O의 반격",immediate:true,moves:[0,3,1,4,8],hint:"O가 한 수로 완성할 수 있는 줄이 있나요?",why:"승리하는 수를 선택하면 상대의 다음 위협을 막을 필요가 없습니다."},
 {game:"connect4",name:"가로 완성",moves:[0,6,1,6,2,5],hint:"맨 아래 빨강 세 개를 보세요.",why:"바로 옆 열에 떨어뜨려 가로 4목을 완성합니다."},
 {game:"connect4",name:"세로 완성",moves:[3,0,3,1,3,2],hint:"빨강 세 개가 같은 열에 쌓였어요.",why:"같은 열에 넣으면 세로 4목이 됩니다."},
 {game:"connect4",name:"노랑의 기회",moves:[0,4,0,5,1,6,1],hint:"노랑의 오른쪽 전선을 확인하세요.",why:"노랑도 즉시 4목을 만드는 수로 승리할 수 있습니다."},
 {game:"dots16",name:"한 점 남기기",free:[0,1,2],hint:"마지막 한 점을 상대에게 남기세요.",why:"이웃한 두 점을 지우면 상대가 마지막 점을 사용해야 합니다."},
 {game:"dots16",name:"세로로 공략",free:[3,7,11],hint:"이번엔 세로줄을 이용하세요.",why:"세로 두 점을 지워 상대에게 마지막 점을 남기는 것이 필승입니다."},
 {game:"dots16",name:"분리된 후보",free:[0,1,2,4,8],hint:"남은 점의 배치를 분석하고 상대가 필패하는 상태를 만드세요.",why:"전체 16비트 상태를 정확히 탐색해 상대가 이길 수 없는 수만 정답으로 인정합니다."}
];
function tacticsState(p){
 if(p.game==="chess"){
  let s=chessStart();
  if(p.fen){s.b.fill(".");p.fen.split("/").forEach((row,r)=>{let c=0;for(const q of row){if(/[1-8]/.test(q))c+=Number(q);else s.b[r*16+c++]=q;}});s.c=0;s.t=p.t;}
  else for(const q of p.moves){const m=chessLegal(s).find(m=>m[0]===idx(q.slice(0,2))&&m[1]===idx(q.slice(2,4)));if(!m)throw Error("invalid tactics chess move");s=applyChess(s,m);}
  return s;
 }
 if(p.game==="dots16")return {mask:65535^p.free.reduce((m,i)=>m|1<<i,0),t:1};
 let b=Array(p.game==="ttt"?9:42).fill(0),t=1;
 for(const m of p.moves){const i=p.game==="ttt"?m:c4Target(b,m);if(i<0||b[i])throw Error("invalid tactics move");b[i]=t;if(p.game==="ttt"?tttWinner(b):c4Win(b,i,t))throw Error("finished tactics position");t=-t;}
 return {b,t};
}
function tacticsTTT(b,t){
 const w=tttWinner(b);if(w)return w*t;if(b.every(Boolean))return 0;
 return Math.max(...b.flatMap((v,i)=>{if(v)return [];const n=b.slice();n[i]=t;return [-tacticsTTT(n,-t)];}));
}
function tacticsChoices(p,s){
 if(p.game==="chess"){const legal=chessLegal(s);return {legal,good:legal.filter(m=>{const n=applyChess(s,m);return inCheck(n)&&!chessLegal(n).length;})};}
 if(p.game==="dots16"){const legal=dots16Legal(s.mask).map(m=>[m.from,m.to]);return {legal,good:legal.filter(m=>!dots16Winning(s.mask|dots16Segment(...m).mask))};}
 if(p.game==="connect4"){const legal=c4Legal(s.b);return {legal,good:legal.filter(c=>{const b=s.b.slice(),i=c4Target(b,c);b[i]=s.t;return c4Win(b,i,s.t);})};}
 const legal=s.b.flatMap((v,i)=>v?[]:[i]),values=legal.map(i=>{const b=s.b.slice();b[i]=s.t;return -tacticsTTT(b,-s.t);}),best=Math.max(...values);
 return {legal,good:p.immediate?legal.filter(i=>{const b=s.b.slice();b[i]=s.t;return tttWinner(b)===s.t;}):legal.filter((_,i)=>values[i]===best),best};
}
function tacticsEqual(a,b){return JSON.stringify(a)===JSON.stringify(b);}
function tacticsLabel(p,m){
 if(p.game==="chess")return square(m[0])+ " → "+square(m[1])+(m[2]?" ("+m[2]+")":"");
 if(p.game==="connect4")return (m+1)+"열";
 const coord=i=>String.fromCharCode(65+i%(p.game==="ttt"?3:4))+(Math.floor(i/(p.game==="ttt"?3:4))+1);
 return p.game==="ttt"?coord(m):m[0]===m[1]?coord(m[0])+" X":coord(m[0])+"–"+coord(m[1]);
}
/* BOARD TACTICS ENGINE END */
let tacticIndex=0,tacticSelected=-1,tacticFinished=false,tacticSolved=new Set();
function renderTactics(){
 const p=tacticsFixtures[tacticIndex],s=tacticsState(p),opts=tacticsChoices(p,s),board=$("tactical-board"),gameName={chess:"체스",ttt:"틱택토",connect4:"커넥트 포",dots16:"16점 게임"}[p.game];
 const turn=p.game==="chess"?(s.t===1?"백":"흑"):p.game==="ttt"?(s.t===1?"X":"O"):p.game==="connect4"?(s.t===1?"빨강":"노랑"):"내 차례";
 $("tactical-title").textContent=gameName+" · "+p.name;
 $("tactical-progress").textContent=(tacticIndex+1)+"/"+tacticsFixtures.length+" · 해결 "+tacticSolved.size+"개";
 $("tactical-goal").textContent=turn+" · "+(p.game==="chess"?"한 수 체크메이트":p.game==="connect4"?"지금 4목 완성":p.game==="dots16"?"필승 수 찾기 (마지막 점 사용 시 패배)":p.immediate?"지금 3목 완성":"최선의 수 찾기");
 board.replaceChildren();board.style.gridTemplateColumns="repeat("+(p.game==="chess"?8:p.game==="ttt"?3:p.game==="connect4"?7:4)+",minmax(0,1fr))";
 function attempt(move){if(tacticFinished)return;if(!opts.legal.some(m=>tacticsEqual(m,move))){$("tactical-feedback").textContent="합법적인 수를 선택하세요.";return;}
  if(opts.good.some(m=>tacticsEqual(m,move))){tacticSolved.add(tacticIndex);tacticFinished=true;$("tactical-feedback").textContent="정답! "+tacticsLabel(p,move)+" · "+p.why;renderTactics();}
  else{$("tactical-feedback").textContent="다른 수를 생각해 보세요. 판은 그대로예요.";tacticSelected=-1;renderTactics();}
 }
 function cell(i,label,text,cls,action,disabled){const b=node("button",cls,text);b.type="button";b.dataset.tacticCell=i;b.setAttribute("aria-label",label);b.disabled=tacticFinished||disabled;b.addEventListener("click",action);board.append(b);}
 if(p.game==="chess")for(let j=0;j<64;j++){const i=Math.floor(j/8)*16+j%8,v=s.b[i];cell(i,square(i)+" "+(v==="."?"빈 칸":v),glyph[v],"tac-chess "+((Math.floor(j/8)+j%8)%2?"dark":"light")+(tacticSelected===i?" picked":""),()=>{if(side(v)===s.t){tacticSelected=i;renderTactics();return;}const m=opts.legal.find(m=>m[0]===tacticSelected&&m[1]===i);if(m)attempt(m);else $("tactical-feedback").textContent="합법적인 이동 칸을 선택하세요.";},false);}
 else if(p.game==="ttt")s.b.forEach((v,i)=>cell(i,tacticsLabel(p,i),v===1?"X":v===-1?"O":"·","tac-ttt",()=>attempt(i),!!v));
 else if(p.game==="connect4")s.b.forEach((v,i)=>cell(i,(i%7+1)+"열",v===1?"🔴":v===-1?"🟡":"○","tac-c4",()=>attempt(i%7),!opts.legal.includes(i%7)));
 else for(let i=0;i<16;i++){const used=!!(s.mask&(1<<i));cell(i,tacticsLabel(p,[i,i]),used?"×":tacticSelected===i?"🔵":"●","tac-dots"+(used?" used":""),()=>{if(tacticSelected<0){tacticSelected=i;renderTactics();return;}const m=[Math.min(tacticSelected,i),Math.max(tacticSelected,i)];attempt(m);},used);}
 $("tactical-cross").hidden=p.game!=="dots16";$("tactical-cross").disabled=tacticSelected<0||tacticFinished;
 $("tactical-cross").onclick=()=>attempt([tacticSelected,tacticSelected]);
 $("tactical-hint").onclick=()=>{$("tactical-feedback").textContent=p.hint;};
 $("tactical-answer").onclick=()=>{$("tactical-feedback").textContent="정답 예시: "+tacticsLabel(p,opts.good[0])+" · "+p.why;};
}
function changeTactics(i){tacticIndex=(i+tacticsFixtures.length)%tacticsFixtures.length;tacticSelected=-1;tacticFinished=false;$("tactical-picker").value=String(tacticIndex);$("tactical-feedback").textContent="";renderTactics();}
tacticsFixtures.forEach((p,i)=>{const e=node("option","",({chess:"체스",ttt:"틱택토",connect4:"커넥트 포",dots16:"16점 게임"}[p.game])+" · "+p.name);e.value=i;$("tactical-picker").append(e);});
$("tactical-picker").onchange=e=>changeTactics(Number(e.target.value));
$("tactical-next").onclick=()=>changeTactics(tacticIndex+1);
$("tactical-prev").onclick=()=>changeTactics(tacticIndex-1);
$("tactical-reset").onclick=()=>changeTactics(tacticIndex);
renderTactics();

const requestedMode=new URLSearchParams(location.search).get("fwBoardMode");
const mode=onlineMode(requestedMode);
if(mode?.id==="go")sizeInput.value=String(mode.defaultSize);
reset(mode?.id||"chess");
})();