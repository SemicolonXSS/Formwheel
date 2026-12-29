const fs=require('fs'),vm=require('vm'),path=require('path');
const root=path.resolve(__dirname,'..');const src=fs.readFileSync(path.join(root,'board/board.js'),'utf8');
if(!process.argv[2]||!process.argv[3])throw Error('Usage: node scripts/build-board-openings.cjs <Lichess chess-openings checkout> <source revision>');
const code=src.slice(src.indexOf('const glyph='),src.indexOf('function insufficient'));
const E=vm.runInNewContext(code+';({chessStart,chessLegal,applyChess,square,idx,positionKey})');
function compactKey(s){let rows=[];for(let r=0;r<8;r++)rows.push(s.b.slice(r*16,r*16+8).join('').replace(/\.+/g,m=>String(m.length)));const ep=s.ep>=0&&E.chessLegal(s).some(m=>m[3]==='ep')?E.square(s.ep):'-';return rows.join('/')+' '+(s.t===1?'w':'b')+' '+s.c+' '+ep;}
function sanMove(s,token){
 let t=token.replace(/[+#?!]+$/,'').replace(/0/g,'O');const legal=E.chessLegal(s);
 if(t==='O-O'||t==='O-O-O')return legal.filter(m=>m[3]==='castle'&&(m[1]>m[0])===(t==='O-O'));
 const a=t.match(/^([KQRBN])?([a-h])?([1-8])?(x)?([a-h][1-8])(?:=([QRBN]))?$/);
 if(!a)throw Error('bad san '+token);const [,piece='P',file,rank,capture,dest,promo]=a;
 return legal.filter(m=>s.b[m[0]].toUpperCase()===piece&&E.square(m[1])===dest&&(!file||E.square(m[0])[0]===file)&&(!rank||E.square(m[0])[1]===rank)&&Boolean(capture)===(s.b[m[1]]!=='.'||m[3]==='ep')&&m[2]===(promo?.toLowerCase()||''));
}
const all=[],err=[];const dir=path.resolve(process.argv[2]);
for(const f of ['a','b','c','d','e']){
 const lines=fs.readFileSync(path.join(dir,f+'.tsv'),'utf8').trim().split('\n').slice(1),out=[];
 for(const l of lines){const [eco,name,pgn]=l.split('\t');let s=E.chessStart(),uci=[],sans=[];try{
  for(const word of pgn.split(/\s+/)){if(/^\d+\.+$/.test(word))continue;const token=word.replace(/^\d+\.+/,'');if(!token)continue;const m=sanMove(s,token);if(m.length!==1)throw Error(token+' matches='+m.length);const move=m[0];uci.push(E.square(move[0])+E.square(move[1])+move[2]);sans.push(token);s=E.applyChess(s,move)}
  out.push([eco,name,compactKey(s),uci.join(' '),sans.join(' ')]);
 }catch(e){err.push({eco,name,pgn,error:e.message})}}
 // Split large files further to keep individual static file under 150KB.
 for(let i=0,k=1;i<out.length;i+=400,k++){const chunk=out.slice(i,i+400);const file='opening-'+f+k+'.json';fs.writeFileSync(path.join(root,'board',file),JSON.stringify(chunk)+'\n');all.push({file,count:chunk.length});}
}
console.log(JSON.stringify({all,errors:err,total:all.reduce((n,c)=>n+c.count,0)},null,2));
if(err.length)process.exitCode=1;
fs.writeFileSync(path.join(root,'board','openings-manifest.json'),JSON.stringify({source:"https://github.com/lichess-org/chess-openings",revision:process.argv[3],license:"CC0-1.0",files:all})+'\n');
