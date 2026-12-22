import {solveParking} from "../shared/parking-solver.mjs?v=20261223-traits";
self.onmessage=({data:{stage,vehicle}})=>{
 try{ const result=solveParking(stage,vehicle,{onProgress:visited=>self.postMessage({visited,progress:true})});self.postMessage(result); }
 catch{self.postMessage({path:null,error:true});}
};

