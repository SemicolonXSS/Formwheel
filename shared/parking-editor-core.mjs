// A portable local-only arcade map. Import cannot change vehicle physics,
// execute code, choose ranked stage IDs, set scores or publish any record.
import {WIDTH,HEIGHT,VEHICLES,rect,corners,blocked} from "./parking-core.mjs?v=20261228-parking-lab";
export const EDITOR_VERSION=1,MAX_WALLS=48,MAX_BYTES=24000;
const finite=(v,min,max)=>typeof v==="number"&&Number.isFinite(v)&&v>=min&&v<=max;
const angle=a=>a*Math.PI/180;
const known=(obj,keys)=>obj&&typeof obj==="object"&&!Array.isArray(obj)&&Object.keys(obj).every(k=>keys.includes(k));
function pose(value){
 if(!Array.isArray(value)||value.length!==3||!finite(value[0],8,WIDTH-8)||!finite(value[1],8,HEIGHT-8)||!finite(value[2],-180,180))throw Error("출발/목표 위치 또는 각도가 올바르지 않아요.");
 return value.map(n=>Math.round(n*100)/100);
}
function wall(value){
 if(!Array.isArray(value)||value.length!==5||!finite(value[0],8,WIDTH-8)||!finite(value[1],8,HEIGHT-8)||!finite(value[2],10,WIDTH-16)||!finite(value[3],10,HEIGHT-16)||!finite(value[4],-180,180))throw Error("벽 크기 또는 좌표가 올바르지 않아요.");
 const [x,y,l,w,a]=value;
 if(corners(rect(x,y,l,w,angle(a))).some(p=>p.x<7.999||p.x>WIDTH-7.999||p.y<7.999||p.y>HEIGHT-7.999))throw Error("벽은 주차장 안에 배치하세요.");
 return value.map(n=>Math.round(n*100)/100);
}
export function sanitizeParkingMap(raw){
 if(!known(raw,["version","name","vehicle","start","target","walls"])||raw.version!==EDITOR_VERSION)throw Error("지원하지 않는 주차장 지도 형식입니다.");
 if(!Number.isInteger(raw.vehicle)||!VEHICLES[raw.vehicle])throw Error("차량 번호가 올바르지 않아요.");
 if(typeof raw.name!=="string"||!raw.name.trim()||raw.name.length>64||/[\u0000-\u001f\u007f]/u.test(raw.name))throw Error("이름은 1~64 글자로 입력하세요.");
 if(!Array.isArray(raw.walls)||raw.walls.length>MAX_WALLS)throw Error("벽은 최대 "+MAX_WALLS+"개입니다.");
 return {version:EDITOR_VERSION,name:raw.name.trim(),vehicle:raw.vehicle,start:pose(raw.start),target:pose(raw.target),walls:raw.walls.map(wall)};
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
  obstacles:map.walls.map(([x,y,l,w,a])=>rect(x,y,l,w,angle(a)))};
 if(blocked(stage.start,stage))throw Error("출발 차량이 벽 또는 경계와 겹칩니다.");
 if(blocked({...stage.target,length:vehicle.length,width:vehicle.width},stage)||corners(stage.target).some(p=>p.x<8||p.x>WIDTH-8||p.y<8||p.y>HEIGHT-8))throw Error("목표 주차 칸이 벽 또는 경계와 겹칩니다.");
 if(Math.hypot(x-tx,y-ty)<vehicle.length/2+10)throw Error("출발점과 목표점의 거리를 더 벌리세요.");
 return {map,stage,vehicle};
}
export function exportParkingMap(raw){return JSON.stringify(sanitizeParkingMap(raw),null,2)}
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
 if(name.length>256)throw Error("지도 이름이 너무 길어요.");
 const numbers=[...map.start,...map.target,...map.walls.flat()];
 const bytes=new Uint8Array(4+name.length+4*numbers.length),view=new DataView(bytes.buffer);
 view.setUint16(0,name.length);bytes[2]=map.vehicle;bytes[3]=map.walls.length;bytes.set(name,4);
 numbers.forEach((n,i)=>view.setInt32(4+name.length+4*i,Math.round(n*100)));
 return "v1."+base64url(bytes);
}
export function decodeParkingMap(token){
 if(typeof token!=="string"||token.length>MAP_LINK_LIMIT||!/^v1\.[A-Za-z0-9_-]+$/.test(token))throw Error("올바른 Parking 공유 코드가 아니에요.");
 let bytes;try{bytes=Uint8Array.from(atob(token.slice(3).replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0))}catch{throw Error("공유 코드가 손상됐어요.")}
 if(bytes.length<28)throw Error("공유 코드가 손상됐어요.");
 const view=new DataView(bytes.buffer),nameLength=view.getUint16(0),vehicle=bytes[2],wallCount=bytes[3];
 if(nameLength<1||nameLength>256||wallCount>MAX_WALLS||bytes.length!==4+nameLength+4*(6+5*wallCount))throw Error("공유 코드 크기가 올바르지 않아요.");
 let name;try{name=new TextDecoder("utf-8",{fatal:true}).decode(bytes.subarray(4,4+nameLength))}catch{throw Error("지도 이름이 손상됐어요.")}
 const numbers=Array.from({length:6+5*wallCount},(_,i)=>view.getInt32(4+nameLength+4*i)/100);
 const map=buildParkingMap({version:EDITOR_VERSION,name,vehicle,start:numbers.slice(0,3),target:numbers.slice(3,6),walls:Array.from({length:wallCount},(_,i)=>numbers.slice(6+5*i,11+5*i))}).map;
 if(encodeParkingMap(map)!==token)throw Error("공유 코드 형식이 올바르지 않아요.");
 return map;
}
export function parkingMapLink(raw){const url=SHARE_BASE+"#map="+encodeParkingMap(raw);if(url.length>MAP_LINK_LIMIT)throw Error("공유 링크가 너무 길어요.");return url}
export function parseParkingMapLink(value){
 if(typeof value!=="string"||value.length>MAP_LINK_LIMIT)throw Error("공유 링크 길이가 올바르지 않아요.");
 const url=new URL(value);
 if(url.origin!=="https://semicolonxss.github.io"||url.pathname!=="/Formwheel/parking-editor.html"||url.username||url.password||url.search||!url.hash.startsWith("#map="))throw Error("Formwheel Parking 공유 링크만 사용할 수 있어요.");
 return decodeParkingMap(url.hash.slice(5));
}
