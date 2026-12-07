'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'..');let count=0;
const origin='https://semicolonxss.github.io',prefix='/Formwheel/';
function check(code,label,module=false){
 const result=spawnSync(process.execPath,['--check',...(module?['--input-type=module']:[])],{input:code,encoding:'utf8'});
 assert.equal(result.status,0,label+'\n'+result.stderr);count++;
}
function checkLinks(html,file){
 // Only inspect markup: generated URLs inside script strings are not static links.
 const embedded=[];
 const outer=html.replace(/\bsrcdoc\s*=\s*(["'])([\s\S]*?)\1/gi,(_,quote,value)=>{
  embedded.push(value.replace(/&(?:lt|gt|quot|apos|amp|#39);/gi,entity=>({'&lt;':'<','&gt;':'>','&quot;':'"','&apos;':"'",'&#39;':"'",'&amp;':'&'})[entity.toLowerCase()]));
  return 'srcdoc=""';
 });
 const markup=outer.replace(/(<script\b[^>]*>)[\s\S]*?<\/script\s*>/gi,'$1</script>');
 for(const child of embedded)checkLinks(child,file);
 const base=new URL(prefix+path.relative(root,file).split(path.sep).join('/'),origin);
 for(const m of markup.matchAll(/\b(?:src|href)\s*=\s*(?:(["'])(.*?)\1|([^\s>"'=\x60]+))/gi)){
  const href=(m[2]??m[3]).replace(/&amp;/g,'&');
  if(!href||href.startsWith('#')||/^(?:data|blob|mailto|tel|javascript):/i.test(href))continue;
  const url=new URL(href,base);
  if(url.origin!==origin||!url.pathname.startsWith(prefix))continue;
  let local=path.resolve(root,decodeURIComponent(url.pathname.slice(prefix.length)));
  assert(local===root||local.startsWith(root+path.sep),file+' unsafe asset '+href);
  if(url.pathname.endsWith('/'))local=path.join(local,'index.html');
  assert(fs.existsSync(local),path.relative(root,file)+' missing '+href);
 }
}
function walk(dir){
 for(const name of fs.readdirSync(dir)){
  if(['node_modules','.git','tests','scripts','firebase-security','backups'].includes(name))continue;
  const file=path.join(dir,name);
  if(fs.statSync(file).isDirectory())walk(file);
  else if(/\.(?:js|mjs|cjs)$/.test(name))check(fs.readFileSync(file,'utf8'),file,!name.endsWith('.cjs'));
  else if(/\.html$/.test(name)){
   const html=fs.readFileSync(file,'utf8');
   for(const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)){
    if(/\bsrc\s*=/i.test(m[1]))continue;
    const typeMatch=m[1].match(/\btype\s*=\s*(?:["']([^"']+)["']|([^\s>]+))/i);
    const type=typeMatch?.[1] ?? typeMatch?.[2];
    if(type&&!['module','text/javascript','application/javascript'].includes(type))continue;
    check(m[2],file,type==='module');
   }
   checkLinks(html,file);
  }
 }
}
if(require.main===module){walk(root);console.log('PASS '+count+' JavaScript blocks/files; relative and same-origin local links');}
module.exports={checkLinks};
