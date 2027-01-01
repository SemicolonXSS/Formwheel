import {LEVELS} from './slide-levels.mjs';
export const DIRS=[[-0,-1],[-1,0],[0,1],[1,0]];
export function prepare(m){
 const cells=[...m.b],keys=cells.map((c,i)=>c==='K'||/[1-6]/.test(c)?i:-1).filter(i=>i>=0);
 const numbered=m.id>=201;
 return {...m,cells,keys,numbered,exact:m.id>=251,bounce:m.id>=201,initial:[m.s,0,0],goal:cells.indexOf('E'),full:numbered?keys.length:(1<<keys.length)-1};
}
export function advance(m,s,d){
 let [p,k,g]=s;const n=m.n;
 function near(p,d){const [dx,dy]=DIRS[d];const x=p%n+dx,y=Math.floor(p/n)+dy;return x>=0&&x<n&&y>=0&&y<n?y*n+x:-1}
 function blocked(q,d){const c=m.cells[q];return q<0||c==='W'||((c==='G'||c==='A')&&!g)||(c==='C'&&g)||('^<v>'.includes(c)&&'^<v>'.indexOf(c)!==d)}
 if(m.bounce&&blocked(near(p,d),d)) d=(d+2)%4;
 let clear=false,trap=false,moved=false;
 while(!blocked(near(p,d),d)){
  p=near(p,d);moved=true;const c=m.cells[p];
  if(m.numbered){if(Number(c)===k+1)k++}else if(c==='K')k|=1<<m.keys.indexOf(p);
  if(c==='X'){[p,k,g]=m.initial;trap=true;break}
  if(!m.exact&&c==='E'&&k===m.full){clear=true;break}
  if(c==='P'||c==='Q'){p=m.cells.findIndex((v,i)=>v===c&&i!==p);break}
  if(c==='S'){g=1-g;break}
  if(c==='B')break;
 }
 if(m.exact&&p===m.goal&&k===m.full)clear=true;
 return {state:[p,k,g],clear,trap,moved};
}
export function solve(m,s=m.initial){
 const q=[[s,[]]],seen=new Set([s.join(',')]);for(const [v,path] of q){for(let d=0;d<4;d++){const x=advance(m,v,d);if(x.clear)return [...path,d];const key=x.state.join(',');if(!seen.has(key)){seen.add(key);q.push([x.state,[...path,d]])}}}return null;
}
export {LEVELS};
export function transform(level,rotation,mirror){
 const n=level.n,move=(p)=>{let x=p%n,y=Math.floor(p/n);if(mirror)x=n-1-x;for(let r=0;r<rotation;r++)[x,y]=[n-1-y,x];return y*n+x};
 const board=Array(n*n);[...level.b].forEach((c,i)=>{if('^<v>'.includes(c)){let d='^<v>'.indexOf(c);if(mirror&&d%2)d=(d+2)%4;d=(d-rotation+4)%4;c='^<v>'[d]}board[move(i)]=c});
 return {...level,b:board.join(''),s:move(level.s)};
}
