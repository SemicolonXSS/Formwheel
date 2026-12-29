import {buildCustom,solveStage} from './grid-lab.mjs?v=20261229-grid-free-layout';
self.onmessage=({data})=>{try{self.postMessage({id:data.id,result:solveStage(buildCustom(data.draft))})}catch(e){self.postMessage({id:data.id,error:e?.message||'검증 실패'})}};
