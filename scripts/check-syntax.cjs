'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'..');let count=0;
const origin='https://semicolonxss.github.io',prefix='/Formwheel/';
function check(code,label,module=false){
 const result=spawnSync(process.execPath,['--check',...(module?['--input-type=module']:[])],{input:code,encoding:'utf8'});
 assert.equal(result.status,0,label+'\n'+result.stderr);count++;
}
function checkLinks(html,file){
 // Ignore generated markup in scripts, comments, and strings inside quoted attributes.
 const markup=html.replace(/<!--[\s\S]*?-->|<(script|style|textarea|title)\b((?:"[^"]*"|'[^']*'|[^'"<>])*)>[\s\S]*?<\/\1\s*>/gi,(_,tag,attrs)=>tag?`<${tag}${attrs}>`:'');
 const page=new URL(prefix+path.relative(root,file).split(path.sep).join('/'),origin);
 let base=page;
 let baseFound=false;
 for(const tag of markup.matchAll(/<([a-z][\w:-]*)((?:"[^"]*"|'[^']*'|[^'"<>])*)>/gi)){
  const name=tag[1].toLowerCase();
  for(const attr of tag[2].matchAll(/([^\s/="'<>]+)\s*(?:=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>\x60]+)))?/g)){
   const key=attr[1].toLowerCase();
   if(key!=='src'&&key!=='href')continue;
   const href=(attr[2]??attr[3]??attr[4]??'').replace(/&amp;/gi,'&').trim();
   if(!href||href.startsWith('#')||/^(?:data|blob|mailto|tel|javascript):/i.test(href))continue;
   if(name==='base'&&key==='href'){
    if(!baseFound){base=new URL(href,page);baseFound=true;}
    continue;
   }
   const url=new URL(href,base);
   if(url.origin!==origin||!url.pathname.startsWith(prefix))continue;
   let local=path.resolve(root,decodeURIComponent(url.pathname.slice(prefix.length)));
   assert(local===root||local.startsWith(root+path.sep),file+' unsafe asset '+href);
   if(url.pathname.endsWith('/')||(fs.existsSync(local)&&fs.statSync(local).isDirectory()))local=path.join(local,'index.html');
   assert(fs.existsSync(local),path.relative(root,file)+' missing '+href);
  }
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
