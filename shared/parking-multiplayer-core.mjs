import {STAGES,TIMING_START,VEHICLES,makeStage,initialState,parked} from './parking-core.mjs?v=20261229-special-cars';
export const ROOM_ROOT='parkingDuelRoomsV1',CODE_RE=/^[A-HJ-NP-Z2-9]{12}$/;
export const DUEL_VEHICLES=VEHICLES.slice(0,20);
export const RACE_MAPS=STAGES.slice(0,TIMING_START), COUNTDOWN_MS=3000, ROOM_TTL_MS=7200000;
export function codeOf(value){return String(value??'').trim().toUpperCase()}
export function makeCode(random=globalThis.crypto){const bytes=new Uint8Array(12);random.getRandomValues(bytes);const chars='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';return Array.from(bytes,b=>chars[b&31]).join('')}
export function validCourse(i,v){return Number.isInteger(i)&&i>=0&&i<RACE_MAPS.length&&Number.isInteger(v)&&v>=0&&v<DUEL_VEHICLES.length}
export function course(meta){if(!validCourse(meta?.stage,meta?.vehicle))throw Error('invalid course');const vehicle=VEHICLES[meta.vehicle];return {vehicle,stage:makeStage(meta.stage,vehicle,0)}}
export function restoreCar(stage,pose){const state=initialState(stage);if(!pose||!['x','y','a','hits'].every(k=>Number.isFinite(pose[k])))return state;return {...state,x:pose.x,y:pose.y,a:pose.a,hits:0,clear:!!pose.finishedAt}}
export function poseOf(state,hits,updatedAt,finishedAt=0){return {x:state.x,y:state.y,a:state.a,hits,updatedAt,finishedAt}}
export function winner(room){const a=room?.players?.[room?.meta?.hostUid]?.finishedAt||0,b=room?.players?.[room?.guestUid]?.finishedAt||0;if(a&&b)return a===b?'tie':a<b?room.meta.hostUid:room.guestUid;return a?room.meta.hostUid:b?room.guestUid:null}
export function racePhase(room,now){if(!room?.meta)return 'missing';if(room.closedAt||now>=room.meta.createdAt+ROOM_TTL_MS)return 'closed';if(winner(room))return 'finished';if(!room.startAt)return 'lobby';return now<room.startAt+COUNTDOWN_MS?'countdown':'race'}
export function isFinish(state,stage){return state.clear===true&&parked(state,stage,state.speed)}
