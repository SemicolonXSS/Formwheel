// FORM BUDGET #095: static, warning-only estimates.
import fs from 'node:fs';
import path from 'node:path';
const budgets={'index.html':{js:600,css:200,total:1800,external:20},'edu.html':{js:900,css:150,total:1800,external:15},'escape.html':{js:500,css:150,total:1200,external:15},'dual-orbit.html':{js:500,css:150,total:1200,external:15}};
for(const [page,limit] of Object.entries(budgets)){
 if(!fs.existsSync(page)){console.log('SKIP '+page);continue;}
 const html=fs.readFileSync(page,'utf8'), seen=new Set([page]), external=new Set();
 let js=0,css=0,total=Buffer.byteLength(html);
 for(const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)){if(!/\bsrc\s*=/.test(m[1]))js+=Buffer.byteLength(m[2]);}
 for(const m of html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style\s*>/gi))css+=Buffer.byteLength(m[1]);
 for(const m of html.matchAll(/<(?:script|link|img)\b[^>]*?\b(?:src|href)\s*=\s*["']([^"']+)["']/gi)){
 const url=m[1];if(/^(https?:)?\/\//i.test(url)){external.add(url);continue;}if(/^(data:|#|\/)/i.test(url))continue;
 const file=path.normalize(path.join(path.dirname(page),url.split(/[?#]/)[0]));if(seen.has(file)||file.startsWith('..')||!fs.existsSync(file)||!fs.statSync(file).isFile())continue;
 seen.add(file);const size=fs.statSync(file).size;total+=size;if(/\.(m?js)$/i.test(file))js+=size;if(/\.css$/i.test(file))css+=size;
 }
 const actual={js:Math.ceil(js/1024),css:Math.ceil(css/1024),total:Math.ceil(total/1024),external:external.size};
 for(const k of Object.keys(limit)){const msg=page+' '+k+': '+actual[k]+' / '+limit[k]+(k==='external'?' URLs':' KiB');console.log(actual[k]>limit[k]?'::warning::'+msg:msg);}
}
