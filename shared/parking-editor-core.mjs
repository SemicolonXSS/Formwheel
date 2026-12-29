// A portable local-only arcade map. Import cannot change vehicle physics,
// execute code, choose ranked stage IDs, set scores or publish any record.
import {WIDTH,HEIGHT,VEHICLES,rect,corners,blocked,traceCustomChaser,WAVE_DELAY_DEFAULT,WAVE_SPEED_DEFAULT} from "./parking-core.mjs?v=20261229-swap";
export const EDITOR_VERSION=1,MAX_BYTES=24000;
export const MAP_KINDS=["wall","pillar","parked","barrier","gate","slider","rotor","swap"], MAP_MODES=["normal","chase","wave","time"], WAVE_DIRECTIONS=["left","right","top","bottom"];
const finite=(v,min,max)=>typeof v==="number"&&Number.isFinite(v)&&v>=min&&v<=max;
const angle=a=>a*Math.PI/180;
const known=(obj,keys)=>obj&&typeof obj==="object"&&!Array.isArray(obj)&&Object.keys(obj).every(k=>keys.includes(k));
function pose(value){
 if(!Array.isArray(value)||value.length!==3||!finite(value[0],8,WIDTH-8)||!finite(value[1],8,HEIGHT-8)||!finite(value[2],-180,180))throw Error("출발/목표 위치 또는 각도가 올바르지 않아요.");
 return value.map(n=>Math.round(n*100)/100);
}
function wall(value,kind){
 if(!Array.isArray(value)||value.length!==5||!finite(value[0],8,WIDTH-8)||!finite(value[1],8,HEIGHT-8)||!finite(value[2],10,WIDTH-16)||!finite(value[3],10,HEIGHT-16)||!finite(value[4],-180,180))throw Error("벽 크기 또는 좌표가 올바르지 않아요.");
 const [x,y,l,w,a]=value;
 if(kind==="swap"&&(!Number.isInteger(a)||!VEHICLES[a]))throw Error("변신 기계의 차량 번호가 올바르지 않아요.");
 if(corners(rect(x,y,l,w,kind==="swap"?0:angle(a))).some(p=>p.x<7.999||p.x>WIDTH-7.999||p.y<7.999||p.y>HEIGHT-7.999))throw Error("벽은 주차장 안에 배치하세요.");
 return value.map(n=>Math.round(n*100)/100);
}
export function sanitizeParkingMap(raw){
 if(!known(raw,raw?.version===2?["version","name","vehicle","start","target","walls","kinds","mode","direction","route","waveDelay","waveSpeed"]:["version","name","vehicle","start","target","walls"])||![1,2].includes(raw.version))throw Error("지원하지 않는 주차장 지도 형식입니다.");
 if(!Number.isInteger(raw.vehicle)||!VEHICLES[raw.vehicle])throw Error("차량 번호가 올바르지 않아요.");
 if(typeof raw.name!=="string"||!raw.name.trim()||raw.name.length>64||/[\u0000-\u001f\u007f]/u.test(raw.name))throw Error("이름은 1~64 글자로 입력하세요.");
 if(!Array.isArray(raw.walls))throw Error("벽 배열이 올바르지 않아요.");
 if(JSON.stringify(raw).length>MAX_BYTES)throw Error("지도 데이터가 너무 커요. 24,000자 이하의 JSON을 사용해 주세요.");
 const map={version:raw.version,name:raw.name.trim(),vehicle:raw.vehicle,start:pose(raw.start),target:pose(raw.target),walls:raw.walls.map((v,i)=>wall(v,raw.version===2?raw.kinds?.[i]:"wall"))};
 if(raw.version===2){
  if(!Array.isArray(raw.kinds)||raw.kinds.length!==map.walls.length||raw.kinds.some(k=>!MAP_KINDS.includes(k))||!MAP_MODES.includes(raw.mode)||!WAVE_DIRECTIONS.includes(raw.direction))throw Error("배치 종류 또는 모드가 올바르지 않아요.");
  const route=raw.route??[];
  if(!Array.isArray(route)||route.length>80||(raw.mode!=="chase"&&route.length)||route.some(r=>!Array.isArray(r)||r.length!==4||![-1,1].includes(r[0])||![-1,0,1].includes(r[1])||!Number.isInteger(r[2])||r[2]<1||r[2]>255||!Number.isInteger(r[3])||r[3]<0||r[3]>255))throw Error("추격 차량 경로가 올바르지 않아요.");
  Object.assign(map,{kinds:raw.kinds.slice(),mode:raw.mode,direction:raw.direction,route:route.map(r=>r.slice())});
  if(raw.waveDelay!==undefined||raw.waveSpeed!==undefined){
   const delay=raw.waveDelay??WAVE_DELAY_DEFAULT,speed=raw.waveSpeed??WAVE_SPEED_DEFAULT;
   if(raw.mode!=="wave"||!Number.isInteger(delay)||!finite(delay,0,120)||!Number.isInteger(speed)||!finite(speed,1,240))throw Error("파도 대기 시간은 0~120초, 속도는 1~240px/초의 정수로 입력하세요.");
   if(delay!==WAVE_DELAY_DEFAULT)map.waveDelay=delay;
   if(speed!==WAVE_SPEED_DEFAULT)map.waveSpeed=speed;
  }
 }
 if(JSON.stringify(map).length>MAX_BYTES)throw Error("지도 데이터가 너무 커요.");
 return map;
}
export function importParkingMap(text){
 if(typeof text!=="string"||text.length>MAX_BYTES)throw Error("지도 파일은 24,000자 이하의 JSON이어야 해요.");
 let data;try{data=JSON.parse(text)}catch{throw Error("JSON 지도 형식이 아닙니다.")}
 return sanitizeParkingMap(data);
}
export function buildParkingMap(raw){
 const map=sanitizeParkingMap(raw),vehicle=VEHICLES[map.vehicle];
 const [x,y,a]=map.start,[tx,ty,ta]=map.target;
 const stage={index:-2,name:map.name,maze:true,custom:true,seed:0,parTime:180,
  start:rect(x,y,vehicle.length,vehicle.width,angle(a)),
  target:rect(tx,ty,vehicle.length+28,vehicle.width+22,angle(ta)),
  obstacles:[]};
 for(let i=0;i<map.walls.length;i++){
  const [wx,wy,l,w,a]=map.walls[i],kind=map.kinds?.[i]||"wall",r=rect(wx,wy,l,w,angle(a));
  if(kind==="swap"){
   (stage.customSwaps??=[]).push({...rect(wx,wy,l,w,0),vehicleIndex:a,id:i});stage.startVehicleIndex=map.vehicle;
  }else if(["gate","slider","rotor"].includes(kind)){
   let travel=0;
   if(kind==="slider"){
    const edge=Math.min(wx-8,WIDTH-8-wx,wy-8,HEIGHT-8-wy)-Math.hypot(l,w)/2;
    travel=Math.min(48,Math.max(0,edge));
    if(travel<8)throw Error("이동 벽은 경계에서 조금 더 떨어뜨려 주세요.");
   }
   if(kind==="rotor"&&Math.min(wx-8,WIDTH-8-wx,wy-8,HEIGHT-8-wy)<Math.hypot(l,w)/2)throw Error("회전 벽의 회전 공간을 확보하세요.");
   (stage.customFeatures??=[]).push({...r,kind,travel});
  }else stage.obstacles.push({...r,customKind:kind,customMapIndex:i,...(kind==="parked"?{customParked:true}:{})});
 }
 if(map.version===2){stage.customMode=map.mode;stage.waveDirection=map.direction;
  if(map.mode==="wave"){stage.waveDelay=map.waveDelay??WAVE_DELAY_DEFAULT;stage.waveSpeed=map.waveSpeed??WAVE_SPEED_DEFAULT;}
  // Equal-speed chase needs a longer initial lead in complex mazes.
  // Geometry determines the delay, not the user's imported or verified route.
  if(map.mode==="chase")stage.chaseHeadStart=Math.min(45,6+2*map.walls.length);
 }

 if(blocked(stage.start,stage))throw Error("출발 차량이 벽 또는 경계와 겹칩니다.");
 const possibleVehicles=[vehicle,...(stage.customSwaps||[]).map(m=>VEHICLES[m.vehicleIndex])];
 if(!possibleVehicles.some(v=>{const target=rect(tx,ty,v.length+28,v.width+22,angle(ta));return !blocked({...target,length:v.length,width:v.width},stage)&&corners(target).every(p=>p.x>=8&&p.x<=WIDTH-8&&p.y>=8&&p.y<=HEIGHT-8)}))throw Error("목표 주차 칸이 모든 차량에 대해 벽 또는 경계와 겹칩니다.");
 if(Math.hypot(x-tx,y-ty)<vehicle.length/2+10)throw Error("출발점과 목표점의 거리를 더 벌리세요.");
 if(map.mode==="chase"&&map.route.length&&stage.customSwaps?.length)throw Error("차량 변신 기계가 있는 추격 지도는 직접 주행 검증을 사용하세요.");
 if(map.mode==="chase"&&map.route.length){stage.chaserTrace=traceCustomChaser(stage,vehicle,map.route);if(!stage.chaserTrace)throw Error("추격 차량 AI 경로가 실제 지도에서 검증되지 않았어요.");}
 return {map,stage,vehicle};
}
export function exportParkingMap(raw){const map=sanitizeParkingMap(raw),pretty=JSON.stringify(map,null,2);return pretty.length<=MAX_BYTES?pretty:JSON.stringify(map)}
export const defaultParkingMap=()=>({version:EDITOR_VERSION,name:"나만의 주차 미로",vehicle:0,start:[400,470,-90],target:[400,100,-90],walls:[[270,280,30,330,0],[530,280,30,330,0],[200,400,110,20,0],[660,160,150,20,0]]});

/* Compact fragment-only map links. Decode bounded, canonical map data.
   Imported links use identical geometry validation to JSON, never code. */
const SHARE_BASE="https://semicolonxss.github.io/Formwheel/parking-editor.html";
export const MAP_LINK_LIMIT=2048;
function base64url(bytes){
 let s="";for(const b of bytes)s+=String.fromCharCode(b);
 return btoa(s).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
}
export function encodeParkingMap(raw){
 const {map}=buildParkingMap(raw),name=new TextEncoder().encode(map.name);
 if(map.walls.length>255||map.waveDelay!==undefined||map.waveSpeed!==undefined)return encodeV3(map,name);
 if(map.version===2){const code=encodeV2(map,name);return code.length+SHARE_BASE.length+5<=MAP_LINK_LIMIT?code:encodeV3(map,name)}
 if(name.length>256)throw Error("지도 이름이 너무 길어요.");
 const numbers=[...map.start,...map.target,...map.walls.flat()];
 const bytes=new Uint8Array(4+name.length+4*numbers.length),view=new DataView(bytes.buffer);
 view.setUint16(0,name.length);bytes[2]=map.vehicle;bytes[3]=map.walls.length;bytes.set(name,4);
 numbers.forEach((n,i)=>view.setInt32(4+name.length+4*i,Math.round(n*100)));
 const code="v1."+base64url(bytes);return code.length+SHARE_BASE.length+5<=MAP_LINK_LIMIT?code:encodeV3(map,name);
}
function encodeV2(map,name){
 const n=map.walls.length,bytes=new Uint8Array(7+name.length+18+n*16+map.route.length*4),view=new DataView(bytes.buffer);
 view.setUint16(0,name.length);bytes[2]=map.vehicle;bytes[3]=n;bytes[4]=MAP_MODES.indexOf(map.mode);bytes[5]=WAVE_DIRECTIONS.indexOf(map.direction);bytes[6]=map.route.length;bytes.set(name,7);
 let p=7+name.length;
 function num(x){const v=Math.round(x*100);bytes[p++]=(v>>16)&255;bytes[p++]=(v>>8)&255;bytes[p++]=v&255}
 [...map.start,...map.target].forEach(num);
 map.walls.forEach((w,i)=>{bytes[p++]=MAP_KINDS.indexOf(map.kinds[i]);w.forEach(num)});
 map.route.forEach(([g,s,a,b])=>{bytes[p++]=g===1?1:0;bytes[p++]=s+1;bytes[p++]=a;bytes[p++]=b});
 return "v2."+base64url(bytes);
}
function decodeV2(token,bytes){
 if(bytes.length<25)throw Error("공유 코드가 손상됐어요.");
 const v=new DataView(bytes.buffer),len=v.getUint16(0),vehicle=bytes[2],n=bytes[3],mode=MAP_MODES[bytes[4]],direction=WAVE_DIRECTIONS[bytes[5]],r=bytes[6];
 if(!len||len>256||r>80||!mode||!direction||bytes.length!==7+len+18+16*n+4*r)throw Error("공유 코드 크기가 올바르지 않아요.");
 const name=new TextDecoder("utf-8",{fatal:true}).decode(bytes.subarray(7,7+len));let p=7+len;function num(){let x=(bytes[p++]<<16)|(bytes[p++]<<8)|bytes[p++];if(x&0x800000)x-=0x1000000;return x/100}
 const start=Array.from({length:3},num),target=Array.from({length:3},num),walls=[],kinds=[],route=[];
 for(let i=0;i<n;i++){kinds.push(MAP_KINDS[bytes[p++]]);walls.push(Array.from({length:5},num))}
 for(let i=0;i<r;i++){const g=bytes[p++];if(g>1)throw Error("추격 경로가 손상됐어요.");route.push([g?1:-1,bytes[p++]-1,bytes[p++],bytes[p++]])}
 const map=buildParkingMap({version:2,name,vehicle,start,target,walls,kinds,mode,direction,route}).map;
 if(encodeParkingMap(map)!==token)throw Error("공유 코드 형식이 올바르지 않아요.");
 return map;
}
// Large maps keep full precision with field-wise delta/zigzag varints.
 // Fixed per-object cap removed; link size and JSON budget remain independently bounded.
function encodeV3(map,name){
 const modern=map.version===2,n=map.walls.length,route=map.route||[];
 const bytes=[map.version,name.length>>8,name.length&255,map.vehicle,n>>8,n&255,modern?MAP_MODES.indexOf(map.mode):0,modern?WAVE_DIRECTIONS.indexOf(map.direction):0,route.length,...name];
 function num(value){let z=value<0?-value*2-1:value*2;while(z>=128){bytes.push(z%128|128);z=Math.floor(z/128)}bytes.push(z)}
 [...map.start,...map.target].forEach(v=>num(Math.round(v*100)));
 let prev=[0,0,0,0,0];
 for(let i=0;i<n;i++){if(modern)bytes.push(MAP_KINDS.indexOf(map.kinds[i]));const next=map.walls[i].map(v=>Math.round(v*100));next.forEach((v,j)=>num(v-prev[j]));prev=next}
 for(const [g,s,a,b] of route)bytes.push(g===1?1:0,s+1,a,b);
 // Optional trailing parameters are only used for non-default wave maps.
 if(map.waveDelay!==undefined||map.waveSpeed!==undefined){num(map.waveDelay??WAVE_DELAY_DEFAULT);num(map.waveSpeed??WAVE_SPEED_DEFAULT)}
 return "v3."+base64url(bytes);
}
function decodeV3(token,bytes){
 if(bytes.length<9)throw Error("공유 코드가 손상됐어요.");
 const ver=bytes[0],len=(bytes[1]<<8)|bytes[2],vehicle=bytes[3],n=(bytes[4]<<8)|bytes[5],mode=MAP_MODES[bytes[6]],direction=WAVE_DIRECTIONS[bytes[7]],r=bytes[8],modern=ver===2;
 if(![1,2].includes(ver)||!len||len>256||!mode||!direction||r>80||(!modern&&(r||bytes[6]||bytes[7]))||9+len+6+n*(modern?6:5)+4*r>bytes.length)throw Error("공유 코드 크기가 올바르지 않아요.");
 const name=new TextDecoder("utf-8",{fatal:true}).decode(bytes.subarray(9,9+len));let p=9+len;
 function byte(){if(p>=bytes.length)throw Error("공유 코드가 손상됐어요.");return bytes[p++];}
 function num(){let v=0,m=1;for(let i=0;i<4;i++){const b=byte();v+=(b&127)*m;if(b<128)return v%2?-(v+1)/2:v/2;m*=128}throw Error("공유 코드 숫자가 너무 커요.");}
 const start=Array.from({length:3},()=>num()/100),target=Array.from({length:3},()=>num()/100),walls=[],kinds=[],route=[];let prev=[0,0,0,0,0];
 for(let i=0;i<n;i++){if(modern)kinds.push(MAP_KINDS[byte()]);const next=prev.map(v=>v+num());walls.push(next.map(v=>v/100));prev=next}
 for(let i=0;i<r;i++){const g=byte();if(g>1)throw Error("추격 경로가 손상됐어요.");route.push([g?1:-1,byte()-1,byte(),byte()])}
 const wave=modern&&mode==="wave"&&p<bytes.length?{waveDelay:num(),waveSpeed:num()}:{};
 if(p!==bytes.length)throw Error("공유 코드 형식이 올바르지 않아요.");
 const map=buildParkingMap({version:ver,name,vehicle,start,target,walls,...(modern?{kinds,mode,direction,route,...wave}:{})}).map;
 if(encodeParkingMap(map)!==token)throw Error("공유 코드 형식이 올바르지 않아요.");
 return map;
}
export function decodeParkingMap(token){
 if(typeof token!=="string"||token.length>MAP_LINK_LIMIT||!/^v[123]\.[A-Za-z0-9_-]+$/.test(token))throw Error("올바른 Parking 공유 코드가 아니에요.");
 let bytes;try{bytes=Uint8Array.from(atob(token.slice(3).replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0))}catch{throw Error("공유 코드가 손상됐어요.")}
 if(token.startsWith("v3."))return decodeV3(token,bytes);
 if(token.startsWith("v2."))return decodeV2(token,bytes);
 if(bytes.length<28)throw Error("공유 코드가 손상됐어요.");
 const view=new DataView(bytes.buffer),nameLength=view.getUint16(0),vehicle=bytes[2],wallCount=bytes[3];
 if(nameLength<1||nameLength>256||bytes.length!==4+nameLength+4*(6+5*wallCount))throw Error("공유 코드 크기가 올바르지 않아요.");
 let name;try{name=new TextDecoder("utf-8",{fatal:true}).decode(bytes.subarray(4,4+nameLength))}catch{throw Error("지도 이름이 손상됐어요.")}
 const numbers=Array.from({length:6+5*wallCount},(_,i)=>view.getInt32(4+nameLength+4*i)/100);
 const map=buildParkingMap({version:EDITOR_VERSION,name,vehicle,start:numbers.slice(0,3),target:numbers.slice(3,6),walls:Array.from({length:wallCount},(_,i)=>numbers.slice(6+5*i,11+5*i))}).map;
 if(encodeParkingMap(map)!==token)throw Error("공유 코드 형식이 올바르지 않아요.");
 return map;
}
export function parkingMapLink(raw){const url=SHARE_BASE+"#map="+encodeParkingMap(raw);if(url.length>MAP_LINK_LIMIT)throw Error("지도 링크가 2,048자를 넘어요. JSON 파일 저장으로 공유하거나, 갤러리 등록용 지도는 조금 줄여 주세요.");return url}
export function parseParkingMapLink(value){
 if(typeof value!=="string"||value.length>MAP_LINK_LIMIT)throw Error("공유 링크 길이가 올바르지 않아요.");
 const url=new URL(value);
 if(url.origin!=="https://semicolonxss.github.io"||url.pathname!=="/Formwheel/parking-editor.html"||url.username||url.password||url.search||!url.hash.startsWith("#map="))throw Error("Formwheel Parking 공유 링크만 사용할 수 있어요.");
 return decodeParkingMap(url.hash.slice(5));
}
