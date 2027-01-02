// Original second archive. The original 16 stage records and wire IDs remain intact.
function make(name,hint,rows,options){
 const width=Math.max(...rows.map(row=>row.length)),height=rows.length;
 const tiles=rows.flatMap(row=>row.padEnd(width,'#').split(''));
 const start=tiles.indexOf('S'),exit=tiles.indexOf('X');
 const keys=tiles.flatMap((t,i)=>t==='*'?[i]:[]),portals=tiles.flatMap((t,i)=>t==='O'?[i]:[]);
 if(start<0||exit<0||tiles.filter(t=>t==='S').length!==1||tiles.filter(t=>t==='X').length!==1||![0,2].includes(portals.length))throw Error('Invalid stage '+name);
 return Object.freeze({name,hint,width,height,tiles:Object.freeze(tiles),start,exit,keys:Object.freeze(keys),portals:Object.freeze(portals),...options});
}
const block=(name,hint,rows,allowed,initial,revisionBudget)=>make(name,hint,rows,{conditional:false,allowed:Object.freeze(allowed),initial,revisionBudget,target:(1<<(rows.join('').split('*').length-1))-1});
const clause=(name,hint,rows,conditions,effects,budget,mask=0)=>make(name,hint,rows,{conditional:true,conditions:Object.freeze(conditions),effects:Object.freeze(effects),budget,mask});
export const EXPANSION=Object.freeze([
 block('엇갈린 세 법칙','두 기록을 회수하고 작성소에서 위험 구간에 맞춰 개정하세요.',[
 '###############',
 '#..*..G..######',
 '#.######.######',
 '#S.G.W..E.H..E#',
 '#############.#',
 '#X...!..E~<.*.#',
 '###############'
 ],[0,1,2],2,4),
 clause('기록의 연쇄','스위치·기록·위험 조건을 상황에 맞게 재배열하세요.',[
 '#############',
 '#S..A.G..*..#',
 '###########.#',
 '#X.W....*...#',
 '###.!.#######',
 '#############'
 ],['switch','key','danger'],['freeze','lose','open'],2),
 block('수직 추진 회랑','위·아래 방향 추진판과 빈틈; 작성소에만 법칙을 바꿀 수 있습니다.',[
 '#############',
 '#S...v##*...#',
 '#####~##.##G#',
 '#*...E..E...#',
 '#.###.#######',
 '#X.!E^~.....#',
 '#############'
 ],[0,2],1,3),
 clause('전이 회수 작전','전이구·스위치·기록 조각이 각각 다른 작동을 요구합니다.',[
 '#############',
 '#S.A..O###X.#',
 '###########W#',
 '#*....O.G...#',
 '###.!.#######',
 '#############'
 ],['switch','portal','key','danger'],['lose','freeze','connect','open'],2),
 block('냉각 미로','냉각 구역은 물길을 굳히면 위험해집니다. 기록 조각을 빠뜨리지 마세요.',[
 '##############',
 '#S.W..E.H.*..#',
 '######.#####.#',
 '#..*.E.G.....#',
 '#.############',
 '#..W.E.H...X##',
 '##############'
 ],[0,1],0,4),
 clause('흐름의 교차점','물과 막힌 왼쪽을 이용해 기록을 수집하세요. 스위치의 결과도 고려하세요.',[
 '############',
 '#S.>~.######',
 '#A##.W######',
 '####.#######',
 '####W.*#####',
 '#####.G.*X##',
 '############'
 ],['even','switch','flow','leftBlocked','key'],['lose','boost','rightStep','leftStep','open'],2),
 block('기록실의 양 끝','전이구를 연결하고 반대쪽 기록을 찾아 나머지 기록과 함께 출구로.',[
 '##############',
 '#S..G.*......#',
 '#.##########.#',
 '#O####..E..W.#',
 '#####..H.#.###',
 '#X....E..*..O#',
 '##############'
 ],[0,1,3],2,3),
 clause('추진 회수 명령','두 방향 추진판으로 빈틈을 넘고 기록 2개를 회수하세요.',[
 '################',
 '#S.A..>~.*..E..#',
 '##############.#',
 '#X.G.*..~<.....#',
 '#####.!.########',
 '################'
 ],['switch','key','thrust','danger'],['open','lose','boost','freeze'],2),
 block('이중 열 차단선','같은 법칙을 다른 구간에서 다시 켜고 꺼야 합니다.',[
 '####################',
 '#S.W.E.H.G.*.......#',
 '##################.#',
 '#X.H.E.W..E.H..*...#',
 '####################'
 ],[0,1],0,4),
 clause('세 번째 이동의 문','연속 이동과 전이 조건, 기록의 조건을 조합하세요.',[
 '###############',
 '#S...O#####X..#',
 '###########G###',
 '#*....O........#',
 '###.!###########',
 '################'
 ],['streak','portal','key','danger'],['lose','open','forwardStep','connect'],2),
 block('양방향 빈틈','두 기록을 가져와 반대 방향의 추진판으로 돌아가세요.',[
 '################',
 '#S...>~.*.E...#',
 '##########.#####',
 '#X.H.E.W..E.G.*#',
 '################'
 ],[0,1,2],0,4),
 clause('오른쪽 끝의 역설','다른 법칙이 작동하자마자 갈 수 있는 끝까지 이동하는 연쇄를 이용하세요.',[
 '#################',
 '#S.AE..>~..*G.###',
 '#############.###',
 '#X.W...*..E...###',
 '######!##########',
 '#################'
 ],['switch','key','danger','activated'],['lose','rightMax','freeze','boost'],3,1),
 block('네 개의 서명','추진판, 전이구, 차단벽, 물길과 두 종류의 위험을 모두 고려하세요.',[
 '################',
 '#S.G.W.>~E!.*.O#',
 '################',
 '#X.H..E..W.E.*O#',
 '################'
 ],[0,1,2,3],0,4),
 clause('법칙의 갈림길','시작 작성소와 중간 작성소에서만 조건의 결과를 다시 배열할 수 있어요.',[
 '################',
 '#S.A..G.*..E...#',
 '##############.#',
 '#X.W.*..!..A...#',
 '#######...######',
 '################'
 ],['switch','key','danger'],['freeze','lose','open'],3),
 block('봉인된 네 기록','4개 기록을 모두 모으고 위험·물길·전이를 차례로 통과하세요.',[
 '##################',
 '#S.G.*.E.WE.H...O#',
 '##################',
 '#X.!E~<.*E.*.W.*EO#',
 '##################'
 ],[0,1,2,3],0,5),
 clause('제2법전의 종결','여러 조건의 결과를 바꾸고 기록 조각 두 개와 마지막 출구를 찾으세요.',[
 '##################',
 '#S.A.E>~.*.G..E..#',
 '################.#',
 '#X.W.A.*..v....!.#',
 '##################'
 ],['switch','key','danger','thrust'],['lose','boost','freeze','open'],3)
].map((level,i)=>Object.freeze({...level,id:'n'+i,wire:16+i,legacyIndex:null})));
