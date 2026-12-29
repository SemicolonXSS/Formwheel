const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const code=fs.readFileSync(__dirname+'/../board/board.js','utf8');
const helpers=code.slice(code.indexOf('function territoryNeighbors'),code.indexOf('function territoryLegal'));
const engine=code.slice(code.indexOf('function territoryStart'),code.indexOf('/* TERRITORY STRATEGY ENGINE END */'));
const E=vm.runInNewContext('const inBounds=(r,c,n)=>r>=0&&r<n&&c>=0&&c<n;'+helpers+engine+';({territoryStart,territorySupply,territoryScore,territoryAction,territoryOptions,territoryStep,territoryBot})');
const {territoryStart:start,territoryScore:score,territoryAction:action,territoryOptions:options,territoryStep:step,territoryBot:bot}=E;
const plain=x=>JSON.parse(JSON.stringify(x));
test('expand, fortify, attack, protected fortresses, supply',()=>{
 let s=start();assert.equal(action(s,1),'expand');assert.equal(action(s,24),'');assert.equal(action(s,12),'');
 s=step(s,1);s=step(s,23);assert.equal(action(s,1),'fortify');s=step(s,1);assert.equal(s.fortified[1],true);
 s=start();s.board[1]=s.board[5]=s.board[7]=1;s.board[6]=-1;assert.equal(action(s,6),'capture');s.fortified[6]=true;assert.equal(action(s,6),'');s.board[2]=1;assert.equal(action(s,6),'capture');assert.equal(step(s,6).fortified[6],false);
 s=start();s.board[12]=1;assert.deepEqual(plain(score(s)),[1,1]);assert.equal(action(s,12),'');s.board[1]=s.board[6]=s.board[7]=1;assert.deepEqual(plain(score(s)),[8,1]);assert.equal(action(s,12),'fortify');
});
test('20 turns per leg, reversed starting side, no early finish, actual draw',()=>{
 let s=start(),counts=[[0,0],[0,0]];for(let i=0;i<40;i++){counts[s.leg-1][s.t===1?0:1]++;s=step(s,s.t===1?0:24);if(i===19){assert.equal(s.leg,2);assert.equal(s.t,-1);assert.deepEqual(plain(s.total),[1,1]);}}
 assert.deepEqual(counts,[[10,10],[10,10]]);assert.equal(s.done,true);assert.equal(s.winner,0);assert.deepEqual(plain(s.total),[2,2]);assert.equal(step(s,0),null);
});
test('paired strategic random games: symmetry, limits, nontrivial results',()=>{
 let seed=3456;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
 let first=[0,0,0],matches=[0,0,0],captures=0,fortifies=0;function choose(s){const a=options(s);return a[Math.floor(rand()*a.length)];}
 for(let k=0;k<3000;k++){
  let s=start(),counts=[[0,0],[0,0]];
  for(let i=0;i<40;i++){const who=s.t,leg=s.leg,move=choose(s);const a=action(s,move);if(a==='capture')captures++;if(a==='fortify')fortifies++;counts[leg-1][who===1?0:1]++;s=step(s,move);assert.ok(s);if(i===19)first[Math.sign(s.total[0]-s.total[1])+1]++;}
  assert.deepEqual(counts,[[10,10],[10,10]]);assert.ok(s.done);matches[s.winner+1]++;
 }
 assert.ok(matches[0]>500&&matches[2]>500);assert.ok(matches[1]<1000);assert.ok(captures>100&&fortifies>100);
 console.log({singleLegOrangeDrawBlue:first,matchOrangeDrawBlue:matches,captures,fortifies});
});
test('exact color+rotation symmetry of legal choices and scoring',()=>{
 let s=start();for(let i=0;i<19;i++){const a=options(s),m=a.find(i=>action(s,i)==='expand')??a[0];const mirror={...s,board:s.board.slice().reverse().map(v=>-v),fortified:s.fortified.slice().reverse(),t:-s.t,total:s.total.slice().reverse()};
 assert.deepEqual(plain(options(mirror)).sort((a,b)=>a-b),plain(a.map(i=>24-i)).sort((a,b)=>a-b));assert.deepEqual(plain(score(mirror)),plain(score(s)).reverse());const n=step(s,m),nm=step(mirror,24-m);assert.deepEqual(plain(nm.board),plain(n.board).reverse().map(v=>-v).map(v=>v===0?0:v));s=n;}
});
test('all three bots choose legal moves and finish',()=>{for(const level of ['easy','normal','hard']){let s=start();for(let i=0;i<40;i++){let m=bot(s,level);assert.ok(options(s).includes(m));s=step(s,m);}assert.ok(s.done);}});
