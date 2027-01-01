'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const read=p=>fs.readFileSync(__dirname+'/../'+p,'utf8');
const strip=s=>s.replace(/^import .*;\n/gm,'').replace(/^const (config|app|auth)=.*;\n/gm,'');
const tick=()=>new Promise(resolve=>setImmediate(resolve));
class Storage{
 constructor(){this.data=new Map();}
 getItem(k){return this.data.get(k)||null;}
 setItem(k,v){this.data.set(k,String(v));}
 removeItem(k){this.data.delete(k);}
}
function theme({store=new Storage(),remote={a:{selected:"ocean",projects:{}},b:{selected:"ocean",projects:{}}}}={}){
 const timers=[],writes=[],listeners=new Map(),seeds=[];let authCallback,liveCallback;
 const auth={currentUser:null};
 const snapshot=v=>({exists:()=>v!==null,val:()=>v});
 const ctx={console,Storage,localStorage:store,auth,db:{},Event:class{},CustomEvent:class{constructor(t,o){this.detail=o.detail;}},
  window:{dispatchEvent(){},addEventListener:(name,fn)=>listeners.set(name,fn)},ref:(_,p)=>p,get:async path=>snapshot(remote[path.split('/').at(-1)]??null),
  runTransaction:async(path,fn)=>{const uid=path.split('/').at(-1),old=remote[uid]??null,value=fn(old);if(value!==undefined){remote[uid]=value;seeds.push({path,value})}return{snapshot:snapshot(remote[uid]??null)}},
  update:(path,value)=>new Promise((resolve,reject)=>writes.push({path,value,resolve,reject})),
  onValue:(_,fn)=>{liveCallback=fn;return()=>{};},onAuthStateChanged:(_,fn)=>authCallback=fn,
  setTimeout:fn=>{const timer={fn,active:true};timers.push(timer);return timer;},clearTimeout:timer=>{if(timer)timer.active=false;}};
 vm.createContext(ctx);vm.runInContext(strip(read('shared/account-theme-sync.js')),ctx);
 return {store,writes,seeds,login:async(uid='a')=>{auth.currentUser=uid===null?null:{uid};await authCallback(auth.currentUser);},online:()=>listeners.get('online')(),emit:v=>liveCallback(snapshot(v)),
  run:()=>{const timer=timers.find(t=>t.active);assert(timer);timer.active=false;return timer.fn();}};
}
test('reverting a theme while its previous save is in flight persists the final choice',async()=>{
 const h=theme();await h.login();
 h.store.setItem('fw-global-theme-v1','forest');const first=h.run();
 assert.equal(h.writes[0].value.selected,'forest');
 h.store.setItem('fw-global-theme-v1','forest');
 h.emit({selected:'ocean',projects:{Wheel:'sunset'}});
 assert.equal(h.store.getItem('fw-global-theme-v1'),'forest');
 h.store.setItem('fw-global-theme-v1','ocean');
 h.emit({selected:'forest',projects:{}});
 assert.equal(h.store.getItem('fw-global-theme-v1'),'ocean');
 h.writes[0].resolve();await first;
 const second=h.run();assert.equal(h.writes[1].value.selected,'ocean');
 h.writes[1].resolve();await second;
});
test('a failed theme write preserves the latest edit and retries only for the active user',async()=>{
 const h=theme();await h.login();
 h.store.setItem('fw-global-theme-v1','forest');const first=h.run();
 h.store.setItem('fw-global-theme-v1','sunset');
 h.store.setItem('fw-project-themes-v1',JSON.stringify({Editor:'ocean'}));
 h.writes[0].reject(Error('simulated offline write'));await first;
 h.emit({selected:'ocean',projects:{Notes:'forest'}});
 assert.equal(h.store.getItem('fw-global-theme-v1'),'sunset');
 assert.deepEqual(JSON.parse(h.store.getItem('fw-project-themes-v1')),{Notes:'forest',Editor:'ocean'});
 h.online();const second=h.run();assert.equal(h.writes[1].path,'formwheelV2/themePreferences/a');
 assert.deepEqual(JSON.parse(JSON.stringify(h.writes[1].value)),{selected:'sunset','projects/Editor':'ocean'});
 await h.login('b');
 h.store.setItem('fw-global-theme-v1','galaxy');
 h.writes[1].reject(Error('old account write failed'));await second;
 const third=h.run();assert.equal(h.writes[2].path,'formwheelV2/themePreferences/b');
 assert.deepEqual(JSON.parse(JSON.stringify(h.writes[2].value)),{selected:'galaxy'});
 h.writes[2].resolve();await third;
});
function core({storage,initial,transactionState=null}={}){
 if(!storage){storage=new Storage();storage.setItem("fw:hub:home-owner:v1","guest");}
 const pending=[],writes=[],nodes=new Map(),callbacks=new Map();let authCallback;
 const guest={version:1,pinned:[],excluded:[],visits:{wheel:{count:1,last:1}}};let state=initial||guest;
 const home={read:()=>JSON.parse(JSON.stringify(state)),apply:next=>state=JSON.parse(JSON.stringify(next))};
 const element=id=>{if(!nodes.has(id))nodes.set(id,{hidden:false,addEventListener(){}});return nodes.get(id);};
 const auth={currentUser:null,authStateReady:async()=>{}};let signedOut=0;
 const ctx={console,auth,db:{},BADGES:[],projects:[{name:'Wheel'}],localStorage:storage,Date,
  window:{FormwheelHubHome:home,addEventListener:(name,fn)=>callbacks.set(name,fn),dispatchEvent(){}},
  document:{getElementById:id=>['fw-id-status','fw-id-login','fw-id-logout'].includes(id)?element(id):null,addEventListener(){}},
  setPersistence:async()=>{},browserLocalPersistence:{},ref:(_,p)=>p,
  get:p=>new Promise((resolve,reject)=>pending.push({p,resolve:v=>resolve({val:()=>v}),reject})),
  set:async(p,v)=>writes.push({p,v}),runTransaction:async(p,fn)=>{const next=fn(transactionState);if(next!==undefined)writes.push({p,v:next});return {snapshot:{val:()=>next===undefined?transactionState:next}}},onValue:()=>()=>{},onAuthStateChanged:(_,fn)=>authCallback=fn,signOut:async actual=>{assert.equal(actual,auth);signedOut++;}};
 vm.createContext(ctx);vm.runInContext(strip(read('assets/id-core.js')),ctx);
 return {pending,writes,home,nodes,storage,changed:state=>{home.apply(state);callbacks.get("fw:hub:changed")({detail:{state}})},storageChanged:state=>{home.apply(state);callbacks.get("fw:hub:changed")({detail:{state,source:"storage"}})},login:user=>{auth.currentUser=user;authCallback(user);},api:ctx.window.FormwheelCore,signedOut:()=>signedOut};
}
test('a new account starts from the guest snapshot rather than the previous account history',async()=>{
 const h=core();h.login({uid:'a'});h.pending.shift().resolve({visits:{wheel:{count:40,last:40}}});await tick();
 assert.equal(h.home.read().visits.wheel.count,40);
 h.login({uid:'b'});h.pending.shift().resolve(null);await tick();
 assert.equal(h.writes.find(x=>x.p.endsWith('/b')).v.visits.wheel.count,1);
});
test('a delayed A response cannot replace newer A data after A -> B -> A',async()=>{
 const h=core();h.login({uid:'a'});const first=h.pending.shift();
 h.login({uid:'b'});const second=h.pending.shift();
 h.login({uid:'a'});const third=h.pending.shift();
 third.resolve({visits:{wheel:{count:9,last:9}}});await tick();
 first.resolve({visits:{wheel:{count:99,last:99}}});second.reject({code:'old-account-error'});await tick();
 assert.equal(h.home.read().visits.wheel.count,9);
 assert(!h.nodes.get('fw-id-status').textContent.includes('old-account-error'));
});
test('the shared logout API signs out the initialized authentication instance',async()=>{
 const h=core();await h.api.logout();assert.equal(h.signedOut(),1);
});

test('persisted member reload does not overwrite the saved guest home or seed a different account with member history',async()=>{
 const guest={version:1,pinned:[],excluded:[],visits:{wheel:{count:2,last:2}}};
 const oldMember={version:1,pinned:[],excluded:[],visits:{wheel:{count:71,last:71}}};
 const storage=new Storage();storage.setItem("fw:hub:guest:v1",JSON.stringify(guest));storage.setItem("fw:hub:home-owner:v1","member:a");
 const h=core({storage,initial:oldMember});
 h.login({uid:"a"});h.pending.shift().resolve(oldMember);await tick();
 assert.equal(JSON.parse(storage.getItem("fw:hub:guest:v1")).visits.wheel.count,2);
 h.login({uid:"b"});h.pending.shift().resolve(null);await tick();
 assert.equal(h.writes.find(x=>x.p.endsWith("/b")).v.visits.wheel.count,2);
 h.login(null);assert.equal(h.home.read().visits.wheel.count,2);
 h.changed({...guest,visits:{wheel:{count:3,last:3}}});
 assert.equal(JSON.parse(storage.getItem("fw:hub:guest:v1")).visits.wheel.count,3);
});
test('a first signed-out callback after a member cache remains restores the guest snapshot',async()=>{
 const storage=new Storage();storage.setItem("fw:hub:guest:v1",JSON.stringify({visits:{wheel:{count:3,last:3}}}));storage.setItem("fw:hub:home-owner:v1","member:a");
 const h=core({storage,initial:{visits:{wheel:{count:99,last:99}}}});h.login(null);
 assert.equal(h.home.read().visits.wheel.count,3);
});
test('a storage event during member auth cannot be written as the current account',async()=>{
 const h=core();h.login({uid:"a"});h.pending.shift().resolve({visits:{wheel:{count:7,last:7}}});await tick();
 h.storageChanged({visits:{wheel:{count:999,last:999}}});await tick();
 assert.equal(h.writes.length,0);
});
test('a cloud home created after the first read is preserved by conditional initialization',async()=>{
 const created={visits:{wheel:{count:56,last:56}}};const h=core({transactionState:created});
 h.login({uid:"a"});h.pending.shift().resolve(null);await tick();
 assert.equal(h.writes.length,0);assert.equal(h.home.read().visits.wheel.count,56);
});
test('guest theme survives login and reload; a new member never inherits another member theme',async()=>{
 const remote={a:{selected:"ocean",projects:{Wheel:"forest"}}};const h=theme({remote});
 await h.login(null);
 h.store.setItem("fw-global-theme-v1","sunset");
 h.store.setItem("fw-project-themes-v1",JSON.stringify({Editor:"galaxy"}));
 await h.login("a");assert.equal(h.store.getItem("fw-global-theme-v1"),"ocean");
 const reload=theme({store:h.store,remote});await reload.login("a");
 assert.equal(reload.store.getItem("fw-global-theme-v1"),"ocean");
 await reload.login("b");
 assert.equal(reload.seeds[0].path,"formwheelV2/themePreferences/b");
 assert.deepEqual(JSON.parse(JSON.stringify(reload.seeds[0].value)),{selected:"sunset",projects:{Editor:"galaxy"}});
 reload.store.setItem("fw-global-theme-v1","neon");
 await reload.login(null);
 assert.equal(reload.store.getItem("fw-global-theme-v1"),"sunset");
 assert.deepEqual(JSON.parse(reload.store.getItem("fw-project-themes-v1")),{Editor:"galaxy"});
});
test('initial member without known guest preferences does not import ambiguous stale local theme',async()=>{
 const store=new Storage();store.setItem("fw-global-theme-v1","forest");
 const h=theme({store,remote:{}});await h.login("new-member");
 assert.equal(h.seeds[0].value.selected,null);assert.equal(h.store.getItem("fw-global-theme-v1"),null);
});

test('ambiguous legacy home is quarantined locally rather than assigned to guest or new member',async()=>{
 const initial={visits:{wheel:{count:81,last:81}}};
 const storage=new Storage(),h=core({storage,initial});
 h.login({uid:"new"});h.pending.shift().resolve(null);await tick();
 assert.equal(h.writes[0].v.visits.wheel,undefined);
 assert.equal(JSON.parse(storage.getItem("fw:hub:home-unassigned:v1")).visits.wheel.count,81);
 h.login(null);assert.equal(h.home.read().visits.wheel,undefined);
 const other=new Storage(),guest=core({storage:other,initial});guest.login(null);
 assert.equal(guest.home.read().visits.wheel,undefined);
 assert.equal(JSON.parse(other.getItem("fw:hub:home-unassigned:v1")).visits.wheel.count,81);
});
