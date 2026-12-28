// Read-only project health checks. Catalog extraction evaluates only local trusted array.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath,pathToFileURL} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
export const owner='https://semicolonxss.github.io';
const forbidden=pathname=>/(?:blitz|iwannagettheflag)/i.test(pathname);
export function catalog(source=fs.readFileSync(path.join(root,'assets/app.js'),'utf8')){
 const m=source.match(/\bconst projects\s*=\s*(\[[\s\S]*?\n\]);/);if(!m)throw Error('Hub catalog absent');
 const list=vm.runInNewContext(m[1],Object.create(null),{timeout:1000});if(!Array.isArray(list))throw Error('Invalid project catalog');
 const seen=new Set(),rows=[];
 for(const p of list){if(p.mergedInto||p.retired)continue;const u=new URL(p.url);
  if(u.origin!==owner||u.username||u.password||u.hash||[...u.searchParams.keys()].some(k=>k!=='v')||!/^\/Formwheel(?:\/|_[A-Za-z0-9]+\/)/.test(u.pathname))throw Error('Unexpected catalog route '+p.name);
  if(forbidden(u.pathname)||forbidden(p.name))continue;
  if(seen.has(u.href))throw Error('Duplicate route '+p.name);seen.add(u.href);rows.push({name:p.name,url:u.href,category:p.category});
 }
 return rows;
}
function key(u){const x=new URL(u);return x.origin+x.pathname.replace(/\/index\.html$/i,'/').replace(/\/$/,'')+'?'+x.searchParams.get('v')}
export function approvedRedirect(target,rows){const u=new URL(target);return u.origin===owner&&!u.username&&!u.password&&!forbidden(u.pathname)&&!u.hash&&[...u.searchParams.keys()].every(k=>k==='v')&&rows.some(r=>key(r.url)===key(u))}
// For CI browser probes only; deny any write, auth/telemetry, unsafe navigation or protected route.
export function isSafeBrowserRequest({url,method,navigation},rows){
 let u;try{u=new URL(url)}catch{return false}
 if(!['GET','HEAD'].includes(method)||u.username||u.password)return false;
 if(u.origin==='https://www.gstatic.com')return !navigation&&u.pathname.startsWith('/firebasejs/');
 if(u.origin!==owner||forbidden(u.pathname)||!/^\/Formwheel(?:\/|_[A-Za-z0-9]+\/)/.test(u.pathname))return false;
 if(!navigation)return true;
 if(u.searchParams.get('utm_source')!=='chatgpt')return false;
 u.searchParams.delete('utm_source');u.hash='';
 return approvedRedirect(u.href,rows);
}
export function statusClass(code){return code>=200&&code<300?'ok':code===404||code===410?'not-found':code===401||code===403||code===429?'blocked':code>=500?'server-error':'http-error'}
export async function checkLink(row,rows,request=fetch){
 let url=row.url,method='HEAD',trace=[],headCode=null;
 for(let redirects=0;redirects<=6;){
  let r;
  try{r=await request(url,{method,redirect:'manual',signal:AbortSignal.timeout(10000),headers:{'Accept':'text/html'}})}
  catch(e){return {...row,status:'network-error',method,code:null,detail:String(e?.name||'request error'),trace}}
  const code=r.status;trace.push({method,code,url});
  try{await r.body?.cancel()}catch{}
  if([301,302,303,307,308].includes(code)){
   let next;try{next=new URL(r.headers.get('location'),url).href}catch{return {...row,status:'redirect-unapproved',method,code,trace}}
   if(!approvedRedirect(next,rows)||next===url)return {...row,status:'redirect-unapproved',method,code,trace};
   url=next;redirects++;continue;
  }
  if(method==='HEAD'&&[404,410,405,501].includes(code)){headCode=code;method='GET';redirects++;continue}
  return {...row,status:statusClass(code),method,code,headCode,finalUrl:url,trace};
 }
 return {...row,status:'redirect-limit',method,code:null,trace};
}
export async function mapLimited(list,limit,fn){const result=new Array(list.length);let next=0;await Promise.all(Array.from({length:Math.min(limit,list.length)},async()=>{for(;;){const i=next++;if(i>=list.length)return;result[i]=await fn(list[i],i)}}));return result}
export function summarize(rows){const counts={};for(const r of rows)counts[r.status]=(counts[r.status]||0)+1;return counts}
export function writeLinkReport(report,out){fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n')}
export async function runLinks(out=path.join(root,'quality-report','links.json')){const projects=catalog();const rows=await mapLimited(projects,4,r=>checkLink(r,projects));const report={checkedAt:new Date().toISOString(),catalogCount:projects.length,definition:'HEAD; GET verification for 404/410/405/501. Manual strict catalog redirects only. No browser, JS or analytics execution.',counts:summarize(rows),rows};writeLinkReport(report,out);console.log(JSON.stringify({catalogCount:report.catalogCount,counts:report.counts}));return report}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href)await runLinks(process.argv[2]);
