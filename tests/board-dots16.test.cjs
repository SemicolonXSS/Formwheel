const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=fs.readFileSync(__dirname+'/../board/board.js','utf8');
const code=src.split('/* DOTS16 ENGINE BEGIN */')[1].split('/* DOTS16 ENGINE END */')[0];
const {dots16Segment:seg,dots16Legal:legal,dots16Step:step,dots16Winning:win,dots16Bot:bot}=vm.runInNewContext(code+';({dots16Segment,dots16Legal,dots16Step,dots16Winning,dots16Bot})');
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
