// PRIVATE, client-owned practice only. Never consumed by ranked worker.
import {STORAGE_KEY,VISIT_KEY,PORTFOLIO_KEY,LOAN_KEY,readForecasts,readVisits,readPortfolio,readLoan,summary,portfolioSummary} from './rank-market-core.mjs?v=9';
export const PRACTICE_PATH='formwheelV2/predictPracticeV1';
export const PRACTICE_KEYS=[STORAGE_KEY,VISIT_KEY,PORTFOLIO_KEY,LOAN_KEY];
export const MAX_PRACTICE_PAYLOAD=600000;
export function practiceStorage(payload='{}'){
 if(typeof payload!=='string'||payload.length>MAX_PRACTICE_PAYLOAD)throw Error('계정 저장 크기 한도를 초과했습니다.');
 const values=JSON.parse(payload);
 if(!values||Array.isArray(values)||typeof values!=='object'||Object.keys(values).some(k=>!PRACTICE_KEYS.includes(k)||typeof values[k]!=='string'))throw Error('잘못된 연습 기록입니다.');
 const map=new Map(Object.entries(values));
 const storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>{if(!PRACTICE_KEYS.includes(k))throw Error('invalid key');map.set(k,String(v))},serialize:()=>JSON.stringify(Object.fromEntries(PRACTICE_KEYS.filter(k=>map.has(k)).map(k=>[k,map.get(k)])))};
 const f=readForecasts(storage),v=readVisits(storage),p=readPortfolio(storage),l=readLoan(storage);
 portfolioSummary(p,summary(f,v).points,null,Date.now(),l);
 return storage;
}
export function exportPractice(storage){
 const obj={};for(const k of PRACTICE_KEYS){const v=storage.getItem(k);if(v!==null)obj[k]=v}
 return practiceStorage(JSON.stringify(obj)).serialize();
}
export function validatePracticeRecord(record){
 if(record===null)return null;
 if(!record||!Number.isSafeInteger(record.rev)||record.rev<1||!Number.isSafeInteger(record.updatedAt)||record.updatedAt<0)throw Error('계정 기록 형식 오류');
 return {...record,payload:practiceStorage(record.payload).serialize()};
}
export function nextPracticeRecord(current,expected,payload,at){
 if(current===null&&expected===0)return {rev:1,payload:practiceStorage(payload).serialize(),updatedAt:at};
 if(!current||current.rev!==expected||expected>=1000000000)return undefined;
 return {rev:expected+1,payload:practiceStorage(payload).serialize(),updatedAt:at};
}
