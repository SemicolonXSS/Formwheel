// Fixed, bounded simulations of the displayed snippets. User text is never executed.
const puzzles = [
  {id:'negative-max',level:'쉬움',title:'가장 큰 수',prompt:'두 정수 중 큰 수를 반환해야 합니다.',input:'정수 2개 (공백 구분)',count:[2,2],code:'def maximum(a, b):\n    best = 0\n    for n in [a, b]:\n        if n > best:\n            best = n\n    return best',hint:'두 수가 모두 0보다 작다면?',explain:'초깃값 0은 음수만 있을 때 실제 최댓값을 가립니다.',actual:a=>Math.max(0,...a),expected:a=>Math.max(...a)},
  {id:'odd',level:'쉬움',title:'홀수 세기',prompt:'목록에 있는 홀수 개수를 반환해야 합니다.',input:'정수 1~8개',count:[1,8],code:'def odd_count(nums):\n    count = 0\n    for n in nums:\n        if n > 0 and n % 2 == 1:\n            count += 1\n    return count',hint:'음수에도 홀수가 있어요.',explain:'양수 조건 때문에 음수 홀수를 세지 않습니다.',actual:a=>a.filter(n=>n>0&&n%2===1).length,expected:a=>a.filter(n=>Math.abs(n%2)===1).length},
  {id:'last-sum',level:'쉬움',title:'목록 합계',prompt:'모든 원소의 합을 반환해야 합니다.',input:'정수 1~8개',count:[1,8],code:'def total(nums):\n    result = 0\n    for i in range(len(nums)-1):\n        result += nums[i]\n    return result',hint:'끝의 숫자가 합에 들어가는지 확인하세요.',explain:'range의 끝은 포함되지 않아 마지막 원소를 건너뜁니다.',actual:a=>a.slice(0,-1).reduce((s,n)=>s+n,0),expected:a=>a.reduce((s,n)=>s+n,0)},
  {id:'boundary',level:'보통',title:'범위 판정',prompt:'정수가 1부터 10 사이(양 끝 포함)인지 판정합니다.',input:'정수 1개',count:[1,1],code:'def inside(n):\n    return 1 < n < 10',hint:'범위의 끝은 포함해야 합니다.',explain:'엄격한 부등호로 1과 10이 누락됩니다.',actual:([n])=>n>1&&n<10,expected:([n])=>n>=1&&n<=10},
  {id:'duplicate',level:'보통',title:'중복 검사',prompt:'목록에 중복된 값이 하나라도 있는지 반환합니다.',input:'정수 2~8개',count:[2,8],code:'def duplicate(nums):\n    for i in range(len(nums)-1):\n        if nums[i] == nums[i+1]:\n            return True\n    return False',hint:'중복된 값이 서로 멀리 떨어져 있을 수 있습니다.',explain:'서로 이웃한 원소만 검사하므로 떨어진 중복을 발견하지 못합니다.',actual:a=>a.some((n,i)=>i>0&&n===a[i-1]),expected:a=>new Set(a).size!==a.length},
  {id:'mean',level:'보통',title:'평균',prompt:'실수 평균(소수점 포함)을 반환해야 합니다.',input:'정수 2~8개',count:[2,8],code:'def mean(nums):\n    return sum(nums) // len(nums)',hint:'두 수의 합이 원소 개수로 나누어떨어지지 않으면?',explain:'// 연산자는 내림 나눗셈입니다. /가 필요합니다.',actual:a=>Math.floor(a.reduce((s,n)=>s+n,0)/a.length),expected:a=>a.reduce((s,n)=>s+n,0)/a.length},
  {id:'sorted',level:'어려움',title:'오름차순 확인',prompt:'순서가 감소하지 않는 목록인지 검사합니다. 같은 수는 허용합니다.',input:'정수 2~8개',count:[2,8],code:'def ordered(nums):\n    for i in range(len(nums)-1):\n        if nums[i] >= nums[i+1]:\n            return False\n    return True',hint:'같은 값이 연달아 나오면?',explain:'>= 때문에 같은 값도 감소로 취급합니다.',actual:a=>a.every((n,i)=>i===0||a[i-1]<n),expected:a=>a.every((n,i)=>i===0||a[i-1]<=n)},
  {id:'second',level:'어려움',title:'두 번째로 큰 서로 다른 값',prompt:'서로 다른 값이 2개 이상인 목록에서 두 번째로 큰 값을 반환해야 합니다.',input:'서로 다른 값이 2개 이상인 정수 3~8개',count:[3,8],valid:a=>new Set(a).size>=2,code:'def second(nums):\n    values = sorted(nums, reverse=True)\n    return values[1]',hint:'최댓값이 여러 번 들어오면?',explain:'중복을 제거하지 않고 정렬해 두 번째 위치의 값이 최댓값일 수 있습니다.',actual:a=>[...a].sort((x,y)=>y-x)[1],expected:a=>[...new Set(a)].sort((x,y)=>y-x)[1]},
  {id:'multiple',level:'어려움',title:'배수 합계',prompt:'목록에서 3 또는 5의 배수인 원소의 합을 구합니다. 각 원소는 한 번만 더합니다.',input:'정수 1~8개',count:[1,8],code:'def multiple_sum(nums):\n    total = 0\n    for n in nums:\n        if n % 3 == 0:\n            total += n\n        if n % 5 == 0:\n            total += n\n    return total',hint:'3과 5의 공배수는 몇 번 더해지나요?',explain:'두 조건이 동시에 참이면 같은 원소를 두 번 더합니다.',actual:a=>a.reduce((s,n)=>s+(n%3===0?n:0)+(n%5===0?n:0),0),expected:a=>a.reduce((s,n)=>s+(n%3===0||n%5===0?n:0),0)},
];
export const challenges = Object.freeze(puzzles);
export function evaluate(id,text){
  const p=puzzles.find(x=>x.id===id);
  if(!p)throw Error('문제를 찾을 수 없습니다.');
  if(typeof text!=='string'||text.length>160)throw Error('입력이 너무 깁니다.');
  const tokens=text.trim().split(/\s+/);
  if(tokens.length<p.count[0]||tokens.length>p.count[1]||tokens.some(t=>!/^[-+]?\d{1,4}$/.test(t)))throw Error(p.input+'를 입력하세요.');
  const a=tokens.map(Number);
  if(a.some(n=>Math.abs(n)>1000)||p.valid&&!p.valid(a))throw Error('숫자는 -1000~1000, 문제의 입력 조건을 충족해야 합니다.');
  const actual=p.actual(a),expected=p.expected(a);
  return {actual,expected,found:actual!==expected};
}
export function readProgress(storage){
  try{const raw=JSON.parse(storage.getItem('fw-code-counterexample-v1')||'[]');return Array.isArray(raw)?new Set(raw.filter(x=>typeof x==='string'&&puzzles.some(p=>p.id===x))):new Set();}catch{return new Set();}
}
export function saveProgress(storage, solved){
  try{const raw=storage.getItem('fw-code-counterexample-v1');const previous=raw===null?[]:JSON.parse(raw);if(!Array.isArray(previous))return false;const merged=new Set([...previous,...solved]);storage.setItem('fw-code-counterexample-v1',JSON.stringify([...merged]));return true;}catch{return false;}
}
