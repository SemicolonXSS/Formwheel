const PROJECTS=Object.freeze({hub:'HUB',rank:'FormRank',predict:'PREDICT',parking:'FORM PARKING',grid:'GRID',genesis:'FORM GENESIS',code:'CODE',etc:'기타 Formwheel'});
export const features=Object.entries(PROJECTS);
export function feedbackRecord(uid,feature,rating,stamp){
 if(typeof uid!=='string'||!/^[A-Za-z0-9_-]{1,128}$/.test(uid)||!Object.hasOwn(PROJECTS,feature)||!Number.isInteger(rating)||rating<1||rating>5)throw Error('잘못된 만족도 데이터');
 return {key:'sat-v1-20261228-'+feature+'-'+uid,value:{uid,project:PROJECTS[feature],subject:'기능 만족도 · 2026-12-28',body:'만족도: '+rating+'/5',createdAt:stamp}};
}
