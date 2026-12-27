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
