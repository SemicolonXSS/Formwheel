import{BLOCK_LEVELS}from './law-core.mjs?v=20261230-workstation';
import{CONDITIONAL_LEVELS}from './law-conditional-core.mjs?v=20261230-streakchain';
import{EXPANSION}from './law-expansion.mjs?v=20270102-archive2';
const ORIGINAL=Object.freeze(['b0','c0','b1','b2','c1','b3','b4','c2','b5','b6','c3','b7','b8','c4','b9','c5'].map(id=>{
 const conditional=id[0]==='c',legacyIndex=+id.slice(1);return Object.freeze({id,conditional,legacyIndex,...(conditional?CONDITIONAL_LEVELS:BLOCK_LEVELS)[legacyIndex]});
}));
export const CAMPAIGN=Object.freeze([...ORIGINAL,...EXPANSION]);
export const stageForId=id=>CAMPAIGN.findIndex(l=>l.id===id);
export const OFFICIAL_STORE='formwheel-law-official-v1';
export function mergeRecords(...sources){
 const progress={};
 for(const raw of sources)if(raw&&typeof raw==='object'&&!Array.isArray(raw))for(const [id,v] of Object.entries(raw)){
  if(stageForId(id)<0||!v||!Number.isInteger(v.moves)||v.moves<0||!Number.isInteger(v.revisions)||v.revisions<0)continue;
  const prior=progress[id];if(!prior||v.moves+v.revisions<prior.moves+prior.revisions)progress[id]={moves:v.moves,revisions:v.revisions};
 }
 return progress;
}
export function legacyRecords(raw,prefix){if(!raw||typeof raw!=='object'||Array.isArray(raw))return {};return Object.fromEntries(Object.entries(raw).filter(([k])=>/^\d+$/.test(k)).map(([k,v])=>[prefix+k,v]));}

export const wireId=l=>l.wire??(l.conditional?10+l.legacyIndex:l.legacyIndex);
export const OFFICIAL_STAGE_ORDER=Object.freeze(CAMPAIGN.map(wireId));
export const WIRE_LABELS=Object.freeze(Array.from({length:CAMPAIGN.length},(_,i)=>{const n=OFFICIAL_STAGE_ORDER.indexOf(i);return String(n+1).padStart(2,'0')+' · '+CAMPAIGN[n].name+(CAMPAIGN[n].conditional?' (IF)':'');}));

// Workspace rows can reorder conditions and results independently. Evaluation remains
// indexed by the stage's immutable condition IDs, so rearranging whole rows is free.
export function normalizeClauses(level,rows){
 if(!Array.isArray(rows)||rows.length!==level.conditions.length)return [];
 const map=new Map(rows.map(r=>[r.condition,r.effect]));
 if(map.size!==level.conditions.length||level.conditions.some(c=>!map.has(c)))return [];
 return level.conditions.map(c=>map.get(c));
}
