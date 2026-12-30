const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=fs.readFileSync(__dirname+'/../board/board.js','utf8');
const body=src.slice(src.indexOf('/* BOARD ONLINE REGISTRY BEGIN'),src.indexOf('/* BOARD ONLINE REGISTRY END'));
const {onlineModes,onlineSize,validOnlineShape}=vm.runInNewContext(body+';({onlineModes,onlineSize,validOnlineShape})');
const plain=x=>JSON.parse(JSON.stringify(x));
test('public group manifest is exactly registry and all game tabs are represented',()=>{
 const manifest=JSON.parse(fs.readFileSync(__dirname+'/../board/online-modes.json','utf8'));
 assert.deepEqual(plain(onlineModes.map(({id,label,defaultSize})=>({id,label,defaultSize}))),manifest);
 const html=fs.readFileSync(__dirname+'/../board/index.html','utf8');
 assert.deepEqual([...html.matchAll(/data-game="([^"]+)"/g)].map(x=>x[1]).sort(),manifest.map(m=>m.id).sort());
 for(const m of manifest)assert.ok(onlineSize(m.id,m.defaultSize));
 assert.equal(onlineSize('dots16',5),false);assert.equal(onlineSize('invalid',4),false);
});
test('dots16 native shape, integers, row/column segment, singleton and strict fields',()=>{
 const ok=(from,to,more={})=>validOnlineShape('dots16',4,{kind:'dots16',from,to,...more});
 for(const [a,b] of [[0,3],[0,12],[15,3],[7,7]])assert.equal(ok(a,b),true);
 for(const [a,b] of [[0,5],[2,4],[-1,0],[0,16],[1.5,1.5]])assert.equal(ok(a,b),false);
 assert.equal(ok(0,3,{index:0}),false);assert.equal(ok(0,3,{promotion:'q'}),false);
 assert.equal(validOnlineShape('ttt',3,{kind:'dots16',from:0,to:1}),false);
 assert.equal(validOnlineShape('dots16',4,{kind:'place',index:0}),false);
});
test('old modes retain expected actions and bounds',()=>{
 for(const [g,s,a] of [['chess',8,{kind:'chess',from:100,to:68,promotion:''}],['go',9,{kind:'place',index:80}],['omok',15,{kind:'place',index:224}],['othello',8,{kind:'place',index:63}],['checkers',8,{kind:'checkers',from:40,to:33}],['ttt',3,{kind:'ttt',index:8}],['ultra',27,{kind:'ultra',index:728}],['connect4',7,{kind:'connect4',index:6}],['territory',5,{kind:'territory',index:24}]])assert.equal(validOnlineShape(g,s,a),true,g);
 assert.equal(validOnlineShape('go',9,{kind:'place',index:81}),false);
});
test('group hooks create a named mode and join explicit room via confirmed server snapshot',async()=>{
 const db=new Map();const events={};const make=(uid,query,previousCode)=>{
  const els=new Map(),element=id=>{if(!els.has(id))els.set(id,{value:'',textContent:'',querySelectorAll:()=>[],addEventListener:()=>{}});return els.get(id)};
  let game='dots16',size=4,turn=1,done=false,submitted;
  const bridge={onlineMode:id=>onlineModes.find(m=>m.id===id),onlineSize,validOnlineShape,getStatus:()=>({game,size,done}),getTurn:()=>turn,render:()=>{},load:(g,z)=>{game=g;size=z;return true},resetLocal:()=>{}};
  const snapshot=key=>({val:()=>db.get(key)||null});
  const context={window:{FormwheelBoardBridge:bridge},document:{getElementById:element},location:{search:query,href:'https://example.com/board/'+query},history:{replaceState:()=>{}},URL,URLSearchParams,crypto:{getRandomValues:a=>a.fill(0)},localStorage:{setItem:()=>{},removeItem:()=>{},getItem:()=>JSON.stringify({code:previousCode})},navigator:{},
   initializeApp:()=>({}),getApps:()=>[],getAuth:()=>({currentUser:{uid},authStateReady:async()=>{}}),getDatabase:()=>({}),ref:(_,p)=>p,get:async p=>snapshot(p),
   onValue:(p,fn)=>{if(p==='.info/connected')fn({val:()=>true});else events[p]=fn;return()=>{}},
   onAuthStateChanged:(_,fn)=>fn({uid}),signInAnonymously:async()=>({user:{uid}}),
   runTransaction:async(p,fn)=>{const v=fn(db.get(p)||null);if(v===undefined)return {committed:false};db.set(p,v);submitted=p;return {committed:true};},
   update:async(p,data)=>db.set(p,{...db.get(p),...data}),console};
  const online=fs.readFileSync(__dirname+'/../board/online.js','utf8').replace(/^import .*$/gm,'');
  vm.runInNewContext(online,context);
  return {api:context.window.FormwheelBoardOnline,element,getSubmitted:()=>submitted};
 };
 const host=make('host','?fwGroupAuto=1&fwGroupSide=host','BBBBBBBB');
 assert.equal(host.element('online-code').value,'');
 const waiting=await host.api.createRoom();
 assert.deepEqual(plain(waiting),{code:'AAAAAAAA',game:'dots16',status:'waiting',isHost:true,canShare:true});
 assert.deepEqual(plain(host.api.getShareRoom()),plain(waiting));
 const guest=make('guest','?fwGroupAuto=1&fwGroupSide=guest','CCCCCCCC');
 const joined=await guest.api.joinRoom(waiting.code);
 assert.deepEqual(plain(joined),{code:'AAAAAAAA',game:'dots16',status:'playing',isHost:false,canShare:false});
 assert.equal(guest.api.getShareRoom(),null);assert.deepEqual(plain(await guest.api.joinRoom(waiting.code)),plain(joined));
 const root='boardRooms/AAAAAAAA';assert.equal(db.get(root).guestUid,'guest');
 // Explicit second group room cannot replace an active room.
 assert.equal(await guest.api.joinRoom('BBBBBBBB'),null);
});

test('ultra bounds and mode isolation',()=>{assert.equal(onlineSize('ultra',27),true);assert.equal(onlineSize('ultra',9),false);for(const i of [-1,729,4.5])assert.equal(validOnlineShape('ultra',27,{kind:'ultra',index:i}),false);assert.equal(validOnlineShape('ttt',3,{kind:'ultra',index:0}),false);assert.equal(validOnlineShape('ultra',27,{kind:'ttt',index:0}),false)});
test('free mode uses its own room identity, bounds and kind',()=>{assert.equal(onlineSize('ultra-free',27),true);assert.equal(onlineSize('ultra-free',9),false);assert.equal(validOnlineShape('ultra-free',27,{kind:'ultra-free',index:728}),true);for(const i of [-1,729,4.5])assert.equal(validOnlineShape('ultra-free',27,{kind:'ultra-free',index:i}),false);assert.equal(validOnlineShape('ultra-free',27,{kind:'ultra',index:0}),false);assert.equal(validOnlineShape('ultra',27,{kind:'ultra-free',index:0}),false)});
