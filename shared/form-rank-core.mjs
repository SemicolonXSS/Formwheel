// Shared route allowlist and deterministic, privacy-preserving scoring.
export const ROUTES=Object.freeze({
  "/formwheel/stack.html": "stack",
  "/formwheel/group.html": "group",
  "/formwheel/law.html": "law",
  "/formwheel/slide.html": "slide",
  "/formwheel/echo.html": "echo",
  // Stable catalog IDs: preserve existing PREDICT holdings and historical quotes.
  "/formwheel/predict.html": "auto-formwheel-predict-html-nlqyok",
  "/formwheel/genesis.html": "auto-formwheel-genesis-html-wcrab1",
  "/formwheel/nexus.html": "auto-formwheel-nexus-html-mfqo5q",
  "/formwheel/time-capsule.html": "auto-formwheel-time-capsule-html-8q7p3u",
  "/formwheel/passport.html": "auto-formwheel-passport-html-ng0uu9",
  "/formwheel/hall-of-fame.html": "auto-formwheel-hall-of-fame-html-k4ehag",
  "/formwheel/sns.html": "auto-formwheel-sns-html-18b2qk9",
  "/formwheel/rapid-2.html": "auto-formwheel-rapid-2-html-17le0n8",
  "/formwheel_form": "auto-formwheel-form-12g7tn2",
  "/formwheel_note": "auto-formwheel-note-1aac3k4",
  "/formwheel_chat": "auto-formwheel-chat-m2f6ry",
  "/formwheel_wheelb": "auto-formwheel-wheelb-1tjqbz3",
  "/formwheel_diceduel": "auto-formwheel-diceduel-1wrkxoh",
  "/formwheel_fate": "auto-formwheel-fate-8w30a6",
  "/formwheel_risk": "auto-formwheel-risk-z1178r",
  "/formwheel/parking.html": "parking",
  "/formwheel/ctf.html": "ctf",
  "/formwheel/eokgga.html": "eokgga",
  "/formwheel/escape.html": "escape",
  "/formwheel/prompt.html": "prompt",
  "/formwheel/two.html": "two",
  "/formwheel/dual-orbit.html": "dual-orbit",
  "/formwheel/loop.html": "loop",
  "/formwheel/polyrhythm.html": "polyrhythm",
  "/formwheel/pulse.html": "pulse",
  "/formwheel/fork-lab.html": "fork-lab",
  "/formwheel/impact-map.html": "impact-map",
  "/formwheel/project-rush.html": "project-rush",
  "/formwheel/unite.html": "unite",
  "/formwheel/secol-lab.html": "secol-lab",
  "/formwheel/afterbeat.html": "afterbeat",
  "/formwheel/workshop": "workshop",
  "/formwheel/typing.html": "typing",
  "/formwheel/tycoon": "tycoon",
  "/formwheel_ruletory": "ruletory",
  "/formwheel/grid.html": "grid",
  "/formwheel/pixel-war.html": "pixel-war",
  "/formwheel/atom.html": "atom",
  "/formwheel/optical-chaos-v4.html": "optical-chaos-v4",
  "/formwheel/alarm.html": "alarm",
  "/formwheel/random-lab.html": "random-lab",
  "/formwheel/code.html": "code",
  "/formwheel/code-blocks.html": "code",
  "/formwheel/daily-challenge.html": "daily-challenge",
  "/formwheel/beta-lab.html": "beta-lab",
  "/formwheel/festival.html": "festival",
  "/formwheel/party.html": "party",
  "/formwheel/sudoku.html": "sudoku",
  "/formwheel/calendar.html": "calendar",
  "/formwheel/edu.html": "edu",
  "/formwheel/sports": "sports",
  "/formwheel/board": "board",
  "/formwheel_sync": "sync",
  "/formwheel_scribble": "scribble",
  "/formwheel_whiteboard": "whiteboard",
  "/formwheel_paint": "paint",
  "/formwheel_animation": "animation",
  "/formwheel_mix": "mix",
  "/formwheel_glitch": "glitch",
  "/formwheel_maze": "maze",
  "/formwheel_wheel": "wheel",
  "/formwheel_quiz": "quiz",
  "/formwheel_decode": "decode",
  "/formwheel_edit": "edit",
  "/formwheel_tool": "tool",
  "/formwheel_vote": "vote",
  "/formwheel_check": "check",
  "/formwheel_ai": "ai",
  "/formwheel_wiki": "wiki",
  "/formwheel_aqs": "aqs",
  "/formwheel_spotlight": "spotlight",
  "/formwheel_story": "story",
  "/formwheel_pvp": "pvp",
  "/formwheel_territory": "territory",
  "/formwheel_cook": "cook",
  "/formwheel_button": "button",
  "/formwheel_battle": "battle",
  "/formwheel_bomb": "bomb",
  "/formwheel_reflex": "reflex",
  "/formwheel_spy": "spy",
  "/formwheel_clicker": "clicker",
  "/formwheel_marble": "marble",
  "/formwheel_gcrown": "gcrown",
  "/formwheel_time": "time",
  "/formwheel_music": "music",
  "/formwheel_piano": "piano",
  "/formwheel_balance": "balance",
  "/formwheel_vault": "vault",
  "/formwheel/optical-chaos.html": "optical-chaos-v4",
  "/formwheel/optical-chaos-v2.html": "optical-chaos-v4",
  "/formwheel/optical-chaos-v3.html": "optical-chaos-v4"
});
// Two catalog entries redirect to dedicated sections. Attribute exact landing
// anchors only, never general About/Profile browsing or unrelated sections.
export const projectId=(pathname,hash="")=>{
 const route=String(pathname).toLowerCase().replace(/\/index\.html$/,"").replace(/\/$/,"");
 if(route==="/formwheel/about.html"&&hash==="#time-capsule")return ROUTES["/formwheel/time-capsule.html"];
 if(route==="/formwheel/profile.html"&&hash==="#play-passport")return ROUTES["/formwheel/passport.html"];
 return ROUTES[route]||null;
};
// Normalize only unambiguous legacy spellings; never redistribute generic "Formwheel" records.
const projectKeys=new Set(Object.values(ROUTES));
export function stayProjectKey(raw){
 const key=String(raw);
 const normalized=key.replace(/^Formwheel_/i,"").toLowerCase();
 if(["optical-chaos","optical-chaos-v2","optical-chaos-v3"].includes(normalized))return "optical-chaos-v4";
 if(projectKeys.has(normalized))return normalized;
 return key;
}
export const dayKey=ms=>Math.floor((ms+9*3600000)/86400000);
export const WEIGHTS=Object.freeze({unique:10,visits:10,month:10,week:10,today:10,returning:20,growth:10,engagement:10,consistency:10});
export function advanceVisit(old,at){
 if(old && at-old.lastAt<1800000)return;
 return {count:(old?.count||0)+1,lastAt:at,engaged:old?.engaged===true};
}
// At 40 distinct visitors, keep the existing top band. Each doubling adds
// four points, with hundredth-point rounding to reduce ties.
export function visitorCurveBonus(count){
 return Number.isSafeInteger(count)&&count>=40?Math.round(400*Math.log2(count/40))/100:0;
}
export function aggregateRank(raw,at,minUnique=5){
 const today=dayKey(at),valid=new Set(Object.values(ROUTES)),data=new Map();
 for(const user of Object.values(raw||{})){
  if(!user||typeof user!=="object"||Array.isArray(user))continue;
  for(const [id,days] of Object.entries(user)){
   if(!valid.has(id)||!days||typeof days!=="object"||Array.isArray(days))continue;
   const p=data.get(id)||{unique:0,visits:0,month:0,week:0,today:0,previous:0,returning:0,engaged:0,recentReturning:0,recentVisits:0,recentEngaged:0,active:new Set(),byDay:new Map()};
   let total=0,recentTotal=0,recentEngaged=false,engaged=false,month=false,week=false,previous=false,daily=false;
   for(const [key,d] of Object.entries(days)){
    if(!d||!Number.isSafeInteger(d.count)||d.count<1||d.count>48||!Number.isSafeInteger(d.lastAt)||d.lastAt>at+60000||d.lastAt<0||String(dayKey(d.lastAt))!==key)continue;
    const age=today-Number(key);if(age<0)continue;
    total+=d.count;engaged ||= d.engaged===true;
    if(age<30){month=true;recentTotal+=d.count;recentEngaged ||= d.engaged===true;p.active.add(Number(key));p.byDay.set(Number(key),(p.byDay.get(Number(key))||0)+1)}
    if(age<7)week=true;
    else if(age<14)previous=true;
    if(age===0)daily=true;
   }
   if(total){p.unique++;p.visits+=total;p.month+=Number(month);p.week+=Number(week);p.previous+=Number(previous);p.today+=Number(daily);if(total>1)p.returning++;if(engaged)p.engaged++;p.recentVisits+=recentTotal;if(recentTotal>1)p.recentReturning++;if(recentEngaged)p.recentEngaged++;data.set(id,p)}
  }
 }
 const rows=[...data].filter(([,p])=>p.unique>=minUnique);
 const max=key=>Math.max(1,...rows.map(([,p])=>p[key]));
 const clamp=n=>Math.max(0,Math.min(1,n));
 const result={};
 for(const [id,p] of rows){
  const volume=p.unique/max("unique");
  // Growth needs at least five recent distinct visitors; smoothing prevents tiny baselines exploding.
  const growth=p.week>=5?clamp((p.week-p.previous)/Math.max(5,p.previous)):0;
  const parts={unique:10*volume,visits:10*p.visits/max("visits"),month:10*p.month/max("month"),week:10*p.week/max("week"),today:10*p.today/max("today"),returning:20*Math.sqrt(volume*p.returning/p.unique),growth:10*growth,engagement:10*p.engaged/p.unique,consistency:10*p.active.size/30};
  const score=Math.round(Object.values(parts).reduce((s,n)=>s+n,0)*100)/100;
  result[id]={score,unique:p.unique,visits:p.visits,parts:Object.fromEntries(Object.entries(parts).map(([k,v])=>[k,Math.round(v*100)/100]))};
 }
 // Keep schema 2 legacy scores intact; the Hub's additive league uses separate, coarse signals.
 const league={model:4,day:today,snapshotAt:at,projects:{}};
 const weekly=rows.filter(([,p])=>p.week>=minUnique).sort((a,b)=>b[1].week-a[1].week);
 for(const [id,p] of rows){
  const rank=p.week>=minUnique?weekly.filter(([,other])=>other.week>=p.week).length:0;
  const bonuses={};
  if(rank&&weekly.length>=10&&rank<=Math.floor(weekly.length*.1))bonuses.weekly=5;
  else if(rank&&weekly.length>=4&&rank<=Math.floor(weekly.length*.3))bonuses.weekly=3;
  // Both windows must be large enough to avoid exposing small-group activity.
  if(p.week>=minUnique&&p.previous>=minUnique&&p.week>=p.previous*1.5)bonuses.growth=4;
  // Use completed KST days only; four observations establish three consecutive rises.
  const trend=[4,3,2,1].map(age=>p.byDay.get(today-age)||0);
  if(trend.every((count,i)=>count>=minUnique&&(i===0||count>trend[i-1])))bonuses.streak=3;
  // Model 4 extends the daily and weekly visitor bands from 40 UIDs, to two decimals.
  // Keep the original bonus fields for older Hub clients; publish only score bands.
  const points={};
  const tier=(key,value,bands)=>{
   for(const [threshold,score] of bands)if(value>=threshold){points[key]=score;break;}
  };
  const floor=Math.max(5,minUnique);
  if(p.unique>=floor)tier("lifetime",p.unique,[[60,5],[30,4],[15,3],[5,2]]);
  if(p.month>=floor){
   tier("monthUsers",p.month,[[30,3],[15,2],[5,1]]);
   tier("sessions",p.recentVisits,[[50,3],[25,2],[10,1]]);
  }
  if(p.week>=floor)tier("weekUsers",p.week,[[40,18],[20,14],[10,10],[5,6]]);
  if(p.today>=floor)tier("todayUsers",p.today,[[20,9],[10,6],[5,3]]);
  if(points.weekUsers!==undefined)points.weekUsers=Math.round((points.weekUsers+visitorCurveBonus(p.week))*100)/100;
  if(points.todayUsers!==undefined)points.todayUsers=Math.round((points.todayUsers+visitorCurveBonus(p.today))*100)/100;
  if(p.recentReturning>=floor&&p.month-p.recentReturning>=0)
   tier("returning",p.recentReturning/p.month,[[.8,18],[.6,14],[.4,10],[0,6]]);
  if(p.recentEngaged>=floor)tier("engagement",p.recentEngaged/p.month,[[.5,3],[.25,2],[0,1]]);
  const activeDays=Array.from({length:7},(_,i)=>p.byDay.get(today-i-1)||0).filter(n=>n>=floor).length;
  tier("consistency",activeDays,[[7,3],[4,2],[2,1]]);
  if(bonuses.weekly)points.weekly=bonuses.weekly===5?8:5;
  if(p.week>=floor&&p.previous>=floor){
   const growth=p.week/p.previous;
   if(growth>=2)points.growth=6;
   else if(growth>=1.5)points.growth=4;
   else if(growth>=1.2)points.growth=2;
   else if(growth<=.5)points.growth=-2;
  }
  let rises=0;
  for(let i=trend.length-1;i>0&&trend[i]>=floor&&trend[i-1]>=floor&&trend[i]>trend[i-1];i--)rises++;
  if(rises)points.streak=rises;
  league.projects[id]={activityQualified:true,bonuses,points};
 }
 return {schema:2,updatedAt:at,projects:result,league};
}
