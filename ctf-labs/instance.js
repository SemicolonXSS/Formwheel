/* Browser-only practice sessions. This is not authentication or a server VM. */
(function(root){
  'use strict';
  const prefix='fw-ctf-instance-v1:',duration=30*60*1000,extension=15*60*1000;
  const validNumber=n=>Number.isInteger(Number(n))&&Number(n)>=1&&Number(n)<=60;
  const key=n=>prefix+Number(n);
  const tokenPattern=/^[a-f0-9]{32}$/;
  function read(n,now=Date.now()){
    if(!validNumber(n))return null;
    try{
      const r=JSON.parse(root.localStorage.getItem(key(n))||'null');
      return r&&tokenPattern.test(r.token)&&Number.isFinite(r.expiresAt)&&r.expiresAt>now&&Number.isInteger(r.extensions)&&r.extensions>=0&&r.extensions<=2?{...r,notes:typeof r.notes==='string'?r.notes:'',draft:typeof r.draft==='string'?r.draft:'',marked:Array.isArray(r.marked)?r.marked.filter(i=>Number.isInteger(i)&&i>=0&&i<1000):[]}:null;
    }catch{return null}
  }
  function write(n,r){root.localStorage.setItem(key(n),JSON.stringify(r));return r}
  function start(n,now=Date.now()){
    if(!validNumber(n))throw Error('Invalid question');
    const bytes=new Uint8Array(16);root.crypto.getRandomValues(bytes);
    const token=Array.from(bytes,x=>x.toString(16).padStart(2,'0')).join('');
    return write(n,{token,expiresAt:now+duration,extensions:0,notes:'',marked:[],draft:''});
  }
  function match(n,token,now=Date.now()){const r=read(n,now);return r&&typeof token==='string'&&r.token===token?r:null}
  function extend(n,token,now=Date.now()){
    const r=match(n,token,now);if(!r||r.extensions>=2)return null;
    return write(n,{...r,expiresAt:r.expiresAt+extension,extensions:r.extensions+1});
  }
  function stop(n,token){const r=match(n,token);if(!r)return false;root.localStorage.removeItem(key(n));return true}
  function save(n,token,patch){
    const r=match(n,token);if(!r)return null;
    const next={...r};
    if(typeof patch.notes==='string')next.notes=patch.notes.slice(0,4000);
    if(typeof patch.draft==='string')next.draft=patch.draft.slice(0,4000);
    if(Array.isArray(patch.marked))next.marked=[...new Set(patch.marked.filter(i=>Number.isInteger(i)&&i>=0&&i<1000))];
    return write(n,next);
  }
  function clock(expiresAt,now=Date.now()){const s=Math.max(0,Math.ceil((expiresAt-now)/1000));return Math.floor(s/60).toString().padStart(2,'0')+':'+(s%60).toString().padStart(2,'0')}
  function path(n,token){if(!validNumber(n)||!tokenPattern.test(token))throw Error('Invalid practice session');return 'ctf-labs/'+String(Number(n)).padStart(3,'0')+'.html#instance='+token}
  root.FWCTFInstance=Object.freeze({read,start,match,extend,stop,save,clock,path});
})(globalThis);
