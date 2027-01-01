// Evaluate only the trusted repository's pure Hub declarations, without browser APIs.
import vm from "node:vm";
import {readFileSync} from "node:fs";
const hub=readFileSync(new URL("../assets/app.js",import.meta.url),"utf8");
const catalog=hub.match(/\bconst projects\s*=\s*(\[[\s\S]*?\n\]);/)[0];
const warning=hub.match(/const constructionWarnings = \{[\s\S]*?\n\};/)[0];
const maturity=hub.slice(hub.indexOf("const projectMaturity ="),hub.indexOf("const maturityLabel"));
const ranking=hub.slice(hub.indexOf("const formRankRoutes="),hub.indexOf("const autoOption"));
const daily=hub.slice(hub.indexOf("function dailyPick("),hub.indexOf("(()=>{",hub.indexOf("function kstDay(")));
const ctx=vm.createContext({URL,Date,escapeHTML:s=>String(s)});
vm.runInContext(catalog+"\n"+warning+"\n"+maturity+"\n"+ranking+"\n"+daily,ctx);

const advance=vm.runInContext("nextPickBook",ctx);
export function updatePicks(old,at,signals){
 return structuredClone(advance(old,at,signals));
}

// Canonical catalog is the same source used by the live Hub.
export const rankCatalogEntries=()=>structuredClone(vm.runInContext("formRankCatalogEntries()",ctx));
// Independent public experiences also appear as actual Hub links, rather than
// FormRank cards. Mark their existing anchor once with data-fw-project-entry;
// the href is the source of truth. Do not mark settings, account links, merged
// shortcuts, or inactive events. The worker reads both kinds of entry directly.
const hubHome=new URL("../index.html",import.meta.url);
const hubBase="https://semicolonxss.github.io/Formwheel/";
const hubProjects=vm.runInContext("projects",ctx);
const rankEntriesFor=vm.runInContext("formRankCatalogEntries",ctx);
const rankKey=vm.runInContext("formRankKey",ctx);
const rankRoute=vm.runInContext("formRankCatalogRoute",ctx);
const retiredIds=vm.runInContext("formRankRetiredIds",ctx);
const decodeHtmlAttribute=value=>value.replace(/&(amp|quot|apos|lt|gt|#39);/g,(_,key)=>({amp:"&",quot:'"',apos:"'",lt:"<",gt:">","#39":"'"}[key]));
export function hubProjectEntryLinks(html){
 const links=[];
 // Only real anchors in trusted static Hub source, never comments, scripts,
 // styles or runtime strings. Quoted attribute values may contain >.
 const source=html.replace(/<!--[\s\S]*?-->|<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,"");
 for(const tag of source.matchAll(/<a\b(?:[^"'<>]|"[^"]*"|'[^']*')*>/gi)){
  const attributes=Object.fromEntries([...tag[0].matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)].map(m=>[m[1].toLowerCase(),decodeHtmlAttribute(m[2]??m[3])]));
  if(!Object.hasOwn(attributes,"data-fw-project-entry"))continue;
  const name=attributes["data-fw-project-entry"].trim();
  if(!name||name.length>120||!attributes.href)throw Error("Invalid Hub project link: "+name);
  const url=new URL(attributes.href,hubBase);
  if(url.origin!=="https://semicolonxss.github.io"||url.username||url.password||url.hash||
     !rankRoute({url:url.href}))throw Error("Invalid Hub project URL: "+name);
  links.push({name,url:url.href});
 }
 return links;
}
// Stable rank-route IDs are reused without adding the link-only experiences
// to the FormRank stock catalog. All 77 existing IDs, holdings and bids stay
// untouched. Future normal project cards and independent entry links need no
// auction-list edit. Known merged/retired routes can never be sold separately.
export function auctionCatalogEntries({projects=hubProjects,html=readFileSync(hubHome,"utf8")}={}){
 const activeIds=new Set(rankEntriesFor(projects).map(row=>row.id));
 const rows=projects.filter(p=>!p.mergedInto&&!p.retired&&activeIds.has(rankKey(p))).map(p=>({id:rankKey(p),name:p.name,url:p.url}));
 const knownIds=new Set([...projects.map(rankKey),...retiredIds]);
 const names=new Set(rows.map(r=>r.name));
 const linkIds=new Map();
 for(const link of hubProjectEntryLinks(html)){
  const id=rankKey(link);
  if(knownIds.has(id))continue;
  const previous=linkIds.get(id);
  if(previous){if(previous.name!==link.name||rankRoute(previous)!==rankRoute(link))throw Error("Conflicting Hub project links: "+link.name);continue;}
  if(names.has(link.name))throw Error("Duplicate Hub project name: "+link.name);
  names.add(link.name);linkIds.set(id,link);rows.push({id,...link});
 }
 return structuredClone(rows);
}
export const gameCatalogIds=()=>structuredClone(vm.runInContext("projects.filter(p=>!p.mergedInto&&!p.retired&&p.category==='game').map(formRankKey)",ctx));

// Publish the exact Hub quote alongside its public aggregate, not a second
// ranking formula. The standalone page never evaluates downloaded code.
export function marketQuoteForSnapshot(snapshot,previousMarket=null){
 ctx.publishedMarketInput=snapshot;
 try{
  const quote=structuredClone(vm.runInContext("formRankSnapshot=publishedMarketInput;formRankMarketSnapshot(publishedMarketInput.updatedAt)",ctx));
  if(!quote)return null;
  // Retain confirmed historical events, but remove tombstones for restored
  // projects. A missing catalog row by itself has no lifecycle event.
  const lifecycle={...previousMarket?.lifecycle,...structuredClone(vm.runInContext("formRankCatalogLifecycle()",ctx))};
  for(const row of quote.rows)delete lifecycle[row.id];
  quote.lifecycle=lifecycle;return quote;
 }
 finally{ctx.publishedMarketInput=null;}
}
