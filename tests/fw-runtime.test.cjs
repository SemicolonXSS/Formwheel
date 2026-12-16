'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {run}=require('../shared/fw-runtime.js');
const code=body=>'import <basic>\nmain() int {\n'+body+'\n}';
test('FW respects arithmetic, comparison, AND and OR precedence',()=>{
 assert.equal(run(code('[result], 1 || 0 && 0;')).output,'result1');
 assert.equal(run(code('[result], 2 + 3 * 4, 5 / 2, 3 > 2 == 1;')).output,'result1421');
});
test('FW short circuits expressions while checking their syntax',()=>{
 assert.equal(run(code('[ok], 1 || missing, 0 && 1 / 0;')).output,'ok10');
 assert.throws(()=>run(code('[bad], 1 || (2 + );')),/표현식/);
});
test('FW end exits main from nested conditionals and loops',()=>{
 assert.equal(run(code('while (int i = 0, < 3, i++) {\nif (i == 1) {\nend 0;\n}\n[x];\n}\n[after];')).output,'x');
});
test('FW handles if/else inside loops and nested else-if chains',()=>{
 const text=code('while (int i = 0, < 3, i++) {\nif (i == 0) {\n[a];\n} else if (i == 1) {\n[b];\n} else {\n[c];\n}\n}');
 assert.equal(run(text).output,'abc');
});
test('FW preserves output punctuation, URL text and line numbers',()=>{
 const frames=[];assert.equal(run(code('[https://example.com/a;{b}], \\n; // comment'),{trace:f=>frames.push(f)}).output,'https://example.com/a;{b}\n');
 assert.equal(frames[0].line,3);assert.equal(frames.at(-1).line,null);
});
test('FW reports arithmetic, input and syntax errors',()=>{
 assert.throws(()=>run(code('[x], 1/0;')),/0으로/);
 assert.throws(()=>run(code('int a; ask(a);'),{input:()=>null}),/취소/);
 assert.equal(run(code('int a; ask(a); [value], a;'),{input:()=>'-4'}).output,'value-4');
 assert.throws(()=>run('main() int { [a];'),/중괄호/);
 assert.throws(()=>run(code('while (int i=0, <1, j++) { [x]; }')),/변수/);
});
test('FW enforces execution and output limits independently',()=>{
 assert.throws(()=>run(code('while (int i=0, <100, i++) { [x]; }'),{maxSteps:10}),/제한/);
 assert.throws(()=>run(code('[12345];'),{maxOutput:4}),/출력 크기/);
});
