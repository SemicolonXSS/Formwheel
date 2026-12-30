const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=fs.readFileSync(__dirname+'/../board/board.js','utf8');
const code=src.split('/* DOTS16 ENGINE BEGIN */')[1].split('/* DOTS16 ENGINE END */')[0];
const {dots16Segment:seg,dots16Legal:legal,dots16Step:step,dots16Winning:win,dots16Bot:bot,dots16FairStart:fairStart,dots16FairPick:pick}=vm.runInNewContext(code+';({dots16Segment,dots16Legal,dots16Step,dots16Winning,dots16Bot,dots16FairStart,dots16FairPick})');
const start=()=>({mask:0,t:1,done:false,winner:0,moves:[]});
test('exact 64 contiguous moves, reverse endpoints, invalid diagonals/wrap or out of bounds',()=>{
 assert.equal(legal(0).length,64);assert.equal(seg(0,3).mask,15);assert.equal(seg(12,0).mask,0x1111);assert.equal(seg(9,9).mask,512);
 assert.equal(seg(3,4),null);assert.equal(seg(0,5),null);assert.equal(seg(-1,0),null);assert.equal(seg(0,16),null);assert.equal(seg(1.5,2),null);
});
test('used interior cannot be crossed and invalid move consumes no turn',()=>{
 let s=step(start(),1,1);assert.equal(s.t,-1);assert.equal(step(s,0,3),null);assert.equal(step(s,1,5),null);
 s=step(s,4,7);assert.equal(s.mask,0xf2);assert.equal(s.t,1);assert.equal(s.moves.length,2);
});
test('last remaining point or line loses; no draw and no moves after finish',()=>{
 let s=start();for(let i=0;i<15;i++)s=step(s,i,i);assert.equal(s.t,-1);s=step(s,15,15);assert.equal(s.winner,1);assert.equal(s.done,true);assert.equal(step(s,0,0),null);
 s=start();for(let i=0;i<16;i+=4)s=step(s,i,i+3);assert.equal(s.winner,1);assert.equal(s.done,true);
});
test('solver matches independent bottom-up exhaustive oracle over every bitmask',()=>{
 const moves=[];for(let r=0;r<4;r++)for(let c=0;c<4;c++)for(let len=1;len<=4;len++){
  if(c+len<=4){let m=0;for(let k=0;k<len;k++)m|=1<<(r*4+c+k);moves.push(m);}
  if(len>1&&r+len<=4){let m=0;for(let k=0;k<len;k++)m|=1<<((r+k)*4+c);moves.push(m);}
 }
 const oracle=new Uint8Array(65536);oracle[65535]=1;for(let mask=65534;mask>=0;mask--)oracle[mask]=moves.some(m=>!(mask&m)&&!oracle[mask|m])?1:0;
 for(let mask=0;mask<65536;mask++){assert.equal(win(mask),!!oracle[mask]);if(mask!==65535&&oracle[mask])assert.equal(oracle[mask|bot(mask,'hard').mask],0);}
 console.log('Initial optimal strategy:',oracle[0]?'first player winning':'second player winning');
});
test('all bot levels complete legal random games',()=>{
 for(const level of ['easy','normal','hard'])for(let k=0;k<20;k++){let s=start();while(!s.done){const b=bot(s.mask,level);assert.ok(b);s=step(s,b.from,b.to);assert.ok(s);}assert.equal(s.mask,65535);assert.ok(s.winner===1||s.winner===-1);assert.ok(s.moves.length<=16);}
});

test('secret selection, overlapping blocker, turn, no draw, and invalid picks',()=>{
 let s=fairStart();assert.equal(step(s,0,0),null);assert.equal(pick(s,-1,0),null);assert.equal(pick(s,0,2),null);s=pick(s,0,0);assert.equal(s.t,-1);assert.equal(s.mask,0);assert.equal(s.blocks,0);s=pick(s,0,0);assert.equal(s.blocks,1);assert.equal(s.t,1);assert.equal(pick(s,1,1),null);assert.equal(step(s,0,3),null);
 for(let i=1;i<16;i++)s=step(s,i,i);assert.equal(s.done,true);assert.equal(s.winner,-1);
 s=pick(pick(fairStart(),1,0),2,1);assert.equal(s.mask,6);assert.equal(s.t,-1);assert.equal(step(s,0,3),null);
});
test('all 1024 simultaneous choice pairs: every row and column is exactly 16 wins and 16 losses under perfect play',()=>{
 let first=0;const cols=Array(32).fill(0);for(let i=0;i<32;i++){let row=0;for(let j=0;j<32;j++){const s=pick(pick(fairStart(),i>>1,i&1),j>>1,j&1);const blue=win(s.mask)?s.t:-s.t;assert.equal(s.mask.toString(2).replace(/0/g,'').length,(i>>1)===(j>>1)?1:2);if(blue===1){row++;cols[j]++;first++;}}assert.equal(row,16);}assert.ok(cols.every(x=>x===16));assert.equal(first,512);
});
