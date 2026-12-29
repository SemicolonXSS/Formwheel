const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=fs.readFileSync(__dirname+'/../board/board.js','utf8');
const part=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)));
const code=[part('function c4Target','function c4Move'),part('function tttWinner','function tttMove'),part('/* DOTS16 ENGINE BEGIN */','/* DOTS16 ENGINE END */'),part('const glyph=','function positionKey'),part('/* BOARD TACTICS ENGINE BEGIN','/* BOARD TACTICS ENGINE END')].join('\n');
const x=vm.runInNewContext(code+';({tacticsFixtures,tacticsState,tacticsChoices,tacticsLabel,applyChess,chessLegal,inCheck,dots16Segment,dots16Winning,tttWinner,tacticsTTT,c4Target,c4Win})');
test('12 curated reachable puzzles have verified answers',()=>{
 assert.equal(x.tacticsFixtures.length,12);
 for(const p of x.tacticsFixtures){const s=x.tacticsState(p),o=x.tacticsChoices(p,s);assert.ok(o.good.length,p.name);assert.ok(o.good.length<o.legal.length,p.name+' must have choices');console.log(p.game,p.name,o.good.map(m=>x.tacticsLabel(p,m)).join(', '),o.best??'');}
});
test('accepted moves meet actual game-engine objectives',()=>{
 for(const p of x.tacticsFixtures){const s=x.tacticsState(p),o=x.tacticsChoices(p,s);for(const m of o.good){
 if(p.game==='chess'){const n=x.applyChess(s,m);assert.equal(x.inCheck(n),true);assert.equal(x.chessLegal(n).length,0);}
 else if(p.game==='dots16')assert.equal(x.dots16Winning(s.mask|x.dots16Segment(...m).mask),false);
 else if(p.game==='connect4'){const b=s.b.slice(),i=x.c4Target(b,m);b[i]=s.t;assert.equal(x.c4Win(b,i,s.t),true);}
 else{const b=s.b.slice();b[m]=s.t;assert.equal(-x.tacticsTTT(b,-s.t),o.best);}
 }}
});
