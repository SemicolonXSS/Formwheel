const assert = require('node:assert/strict');
const {analyze,validPacket,routes,edges} = require('../shared/edu-ecosystem.js');
const ids=(code,lang)=>analyze(code,lang).map(x=>x.id);
assert(ids('int a=5,b=3; printf("%d",a & b);','c').includes('edu_c_bits'));
assert(!ids('if (a && b) printf("a & b"); // x ^ y','c').includes('edu_c_bits'));
assert(ids('for i in range(3): print(i)','python').includes('edu_py_flow'));
assert(ids('class Main { int x; }','java').includes('edu_java_objects'));
assert(ids('<main>hello</main>','html').includes('edu_web_html'));
assert(validPacket({code:'int a;',lang:'c',created:Date.now()}));
assert(!validPacket({code:'a'.repeat(3001),lang:'c',created:Date.now()}));
assert(!validPacket({code:'a',lang:'c',created:Date.now()-86400001}));
for(const [a,b] of edges){assert(routes[a]);assert(routes[b]);}
console.log('EDU Ecosystem tests passed');
