const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=fs.readFileSync(__dirname+'/../board/board.js','utf8');
const part=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)));
const code=part('const glyph=','function insufficient')+part('/* CHESS OPENING ANALYSIS BEGIN */','/* CHESS OPENING ANALYSIS END */');
const E=vm.runInNewContext(code+';({chessStart,chessLegal,applyChess,square,openingKey,openingIndex,openingAnalysis,openingLabel})');
const manifest=JSON.parse(fs.readFileSync(__dirname+'/../board/openings-manifest.json','utf8'));
const rows=manifest.files.flatMap(f=>{const r=JSON.parse(fs.readFileSync(__dirname+'/../board/'+f.file,'utf8'));assert.equal(r.length,f.count);return r;});
const index=E.openingIndex(rows);
function play(uci){let s=E.chessStart(),states=[s];for(const token of uci.trim().split(' ').filter(Boolean)){const m=E.chessLegal(s).find(x=>E.square(x[0])+E.square(x[1])+x[2]===token);assert.ok(m,token);s=E.applyChess(s,m);states.push(s);}return states;}
test('every public domain catalog entry replays legally and reaches its exact position key',()=>{
 assert.equal(rows.length,3865);
 for(const [eco,name,key,uci,san] of rows){assert.match(eco,/^[A-E]\d\d$/);assert.ok(name);const p=play(uci);assert.equal(E.openingKey(p.at(-1)),key,name);assert.equal(san.split(' ').length,p.length-1);}
});
test('Ruy Lopez, Italian, Sicilian, queen gambit, opening choices and undo',()=>{
 for(const [moves,name] of [
  ['e2e4 e7e5 g1f3 b8c6 f1b5','Ruy Lopez'],['e2e4 e7e5 g1f3 b8c6 f1c4','Italian Game'],
  ['e2e4 c7c5','Sicilian Defense'],['d2d4 d7d5 c2c4','Queen\'s Gambit']
 ]){const p=play(moves),a=E.openingAnalysis(index,p);assert.match(a.last.entry.name,new RegExp(name));assert.ok(a.next.length);assert.ok(a.next.every(c=>E.chessLegal(p.at(-1)).some(m=>E.square(m[0])+E.square(m[1])+m[2]===c.uci)));assert.equal(E.openingAnalysis(index,p.slice(0,-1)).moves.length,p.length-2);}
 const first=E.openingAnalysis(index,play(''));assert.ok(first.next.some(m=>m.uci==='e2e4'));assert.equal(first.last,null);
});
test('same final position via changed move order, last matched position survives departure',()=>{
 const normal=play('d2d4 d7d5 g1f3 g8f6'),transpose=play('g1f3 g8f6 d2d4 d7d5');
 assert.equal(E.openingKey(normal.at(-1)),E.openingKey(transpose.at(-1)));
 const a=E.openingAnalysis(index,normal),b=E.openingAnalysis(index,transpose);assert.ok(a.current&&b.current);assert.equal(a.current.entry.key,b.current.entry.key);
 const c=E.openingAnalysis(index,play('e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 h2h4'));assert.ok(c.last.entry.name.startsWith('Ruy Lopez'));
});
