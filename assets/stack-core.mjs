export const WIDTH=9,HEIGHT=18;
const immutable=xs=>Object.freeze(xs.map(s=>Object.freeze(s.map(Object.freeze))));
export const BASIC=immutable([[[0,0],[1,0],[2,0],[3,0]],[[0,0],[1,0],[0,1],[1,1]],[[0,0],[1,0],[2,0],[1,1]],[[0,0],[0,1],[0,2],[1,2]],[[1,0],[1,1],[1,2],[0,2]],[[1,0],[2,0],[0,1],[1,1]],[[0,0],[1,0],[1,1],[2,1]]]);
export const MIXED=immutable([[[0,0],[1,0],[2,0]],[[0,0],[1,0],[0,1]],[[0,0],[1,0],[0,1],[1,1]],[[0,0],[1,0],[2,0],[1,1],[1,2]],[[0,0],[0,1],[0,2],[1,2]],[[0,0],[1,0],[1,1],[2,1],[2,2]],[[0,0],[1,0],[2,0],[3,0]]]);
export function game(random=Math.random,variant='basic'){const s={board:Array.from({length:HEIGHT},()=>Array(WIDTH).fill(0)),score:0,lines:0,combo:0,level:1,over:false,bag:[],next:null,piece:null,random,variant,shapes:variant==='mixed'?MIXED:BASIC};spawn(s);return s;}
function draw(s){if(!s.bag.length){s.bag=s.shapes.map((_,i)=>i);for(let i=s.bag.length-1;i>0;i--){const j=Math.min(i,Math.floor(s.random()*(i+1)));[s.bag[i],s.bag[j]]=[s.bag[j],s.bag[i]];}}return s.bag.pop();}
function spawn(s){const id=s.next??draw(s);s.next=draw(s);const cells=s.shapes[id];s.piece={id,cells,x:Math.floor((WIDTH-1-Math.max(...cells.map(p=>p[0])))/2),y:0};if(!fits(s,s.piece))s.over=true;}
export function fits(s,p){return p.cells.every(([x,y])=>{x+=p.x;y+=p.y;return x>=0&&x<WIDTH&&y>=0&&y<HEIGHT&&!s.board[y][x];});}
export function translate(s,dx,dy){if(s.over)return false;const p={...s.piece,x:s.piece.x+dx,y:s.piece.y+dy};if(!fits(s,p))return false;s.piece=p;return true;}
export function rotate(s){if(s.over)return false;const raw=s.piece.cells.map(([x,y])=>[-y,x]),minX=Math.min(...raw.map(c=>c[0])),minY=Math.min(...raw.map(c=>c[1])),cells=raw.map(([x,y])=>[x-minX,y-minY]);for(const dx of [0,-1,1,-2,2])for(const dy of [0,-1]){const p={...s.piece,cells,x:s.piece.x+dx,y:s.piece.y+dy};if(fits(s,p)){s.piece=p;return true;}}return false;}
export function landing(s){let p={...s.piece};while(fits(s,{...p,y:p.y+1}))p.y++;return p;}
export function lock(s){if(s.over)return 0;for(const [x,y] of s.piece.cells)s.board[s.piece.y+y][s.piece.x+x]=s.piece.id+1;const kept=s.board.filter(row=>row.some(v=>!v)),removed=HEIGHT-kept.length;s.board=[...Array.from({length:removed},()=>Array(WIDTH).fill(0)),...kept];if(removed){s.combo++;s.score+=(removed*removed*100+(s.combo-1)*50)*s.level;s.lines+=removed;s.level=1+Math.floor(s.lines/8);}else{s.combo=0;}spawn(s);return removed;}
export function step(s,manual=false){if(s.over)return false;if(translate(s,0,1)){if(manual)s.score++;return true;}lock(s);return false;}
export function drop(s){if(s.over)return 0;const p=landing(s),distance=p.y-s.piece.y;s.score+=distance*2;s.piece=p;lock(s);return distance;}
