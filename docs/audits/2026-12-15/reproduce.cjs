// 기준 커밋의 결함 증상 재현용. 수정 후 실패하면 증상이 제거됐는지 다시 검토하세요.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=require('node:path').resolve(__dirname,'../../..')+'/';const source=fs.readFileSync(root+'code.html','utf8');
const fw=source.slice(source.indexOf('function runFw(trace=null){'),source.indexOf('\nasync function run(){'));
function run(text){const ctx={editor:{value:text},output:{},prompt:()=>null};vm.createContext(ctx);return vm.runInContext(fw+';runFw()',ctx,{timeout:1000});}
const result=[];
function probe(id,name,fn){try{const actual=fn();result.push({id,name,reproduced:true,actual});}catch(e){result.push({id,name,reproduced:false,error:e.message});}}
probe(181,'FW logical operator precedence',()=>{const value=run('main() int {\n[result], 1 || 0 && 0;\n}');assert.equal(value,'resultfalse');return {expected:'result1 (C-style precedence)',actual:value};});
probe(182,'FW end in nested block',()=>{const value=run('main() int {\nif (1) {\nend 0;\n}\n[after];\n}');assert.equal(value,'after');return {expected:'',actual:value};});
probe(185,'FW while with nested if/else',()=>{let error;try{run('main() int {\nwhile (int i = 0, < 1, i++) {\nif (1) {\n[a];\n} else {\n[b];\n}\n}\n}')}catch(e){error=e.message}assert.match(error,/중괄호/);return {expected:'a',actual:error};});
const maker=fs.readFileSync(root+'maker/index.html','utf8');const validator=maker.slice(maker.indexOf('function validGame(o){'),maker.indexOf('function snapshot(){'));
probe(229,'Maker inherited tile name accepted',()=>{const ctx={W:12,H:8,icons:vm.runInNewContext('('+maker.match(/const icons=(\{[^;]+\});const modes/)[1]+')')};vm.createContext(ctx);const accepted=vm.runInContext(validator+`;validGame({genre:'maze',title:'x',grid:Array(96).fill('toString'),events:[]})`,ctx);assert.equal(accepted,true);return {expected:false,actual:accepted};});
probe(265,'FORMAPI catalog completeness mismatch',()=>{const app=fs.readFileSync(root+'assets/app.js','utf8');const list=vm.runInNewContext(app.match(/\bconst projects\s*=\s*(\[[\s\S]*?\n\]);/)[1]);const api=JSON.parse(fs.readFileSync(root+'api/v1/projects.json','utf8'));const names=new Set(api.projects.map(p=>p.name));const missing=list.filter(p=>!names.has(p.name)).map(p=>p.name);assert.equal(api.complete,true);assert.equal(missing.length,32);return {hub:list.length,api:api.projects.length,complete:api.complete,missing};});
console.log(JSON.stringify(result,null,2));assert(result.every(x=>x.reproduced));
