import {solveParking,createParkingSearch} from "../shared/parking-solver.mjs?v=20261229-active-pursuit";
let editorSearch=null;
const onProgress=visited=>self.postMessage({visited,progress:true});
self.onmessage=({data})=>{
 try{
  const {stage,vehicle}=data;
  if(data.mode==="editor"){
   if(data.action==="start")editorSearch=createParkingSearch(stage,vehicle,data.strategy===1?{topology:false,positionStep:3,angleStep:.05}:{topology:true});
   if(!editorSearch)throw Error("No editor search");
   const result=editorSearch.advance({maxNodes:24000,maxMs:12000,onProgress});self.postMessage(result);
   if(!result.canContinue)editorSearch=null;
  }else self.postMessage(solveParking(stage,vehicle,{onProgress}));
 }catch{editorSearch=null;self.postMessage({path:null,error:true});}
};
