// DOUBLE BEAM: two independent rays reflect from the same physical mirror array.
export const WIDTH=900, HEIGHT=560;
const HALF=38,RADIUS=12,EPS=.035;
const rad=a=>a*Math.PI/180, dir=a=>[Math.cos(rad(a)),Math.sin(rad(a))];
const add=(p,d,t)=>[p[0]+d[0]*t,p[1]+d[1]*t], sub=(a,b)=>[a[0]-b[0],a[1]-b[1]];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1], cross=(a,b)=>a[0]*b[1]-a[1]*b[0];
const distance=(a,b)=>Math.hypot(...sub(a,b));
const inside=(p,m)=>p[0]>m&&p[0]<WIDTH-m&&p[1]>m&&p[1]<HEIGHT-m;
export const COLORS=['cyan','amber'];
export function mirrorEnds(m,angle){const d=dir(angle);return [add(m.p,d,-HALF),add(m.p,d,HALF)]}
function raySegment(p,d,a,b){
 const v=sub(b,a),den=cross(d,v);if(Math.abs(den)<1e-8)return null;
 const q=sub(a,p),t=cross(q,v)/den,u=cross(q,d)/den;
 return t>EPS&&u>=0&&u<=1?t:null;
}
function rayCircle(p,d,c){
 const q=sub(c,p),t=dot(q,d),z=RADIUS*RADIUS-dot(q,q)+t*t;if(z<0)return null;
 const near=t-Math.sqrt(z),far=t+Math.sqrt(z);return near>EPS?near:far>EPS?far:null;
}
function edges([x,y,w,h]){const points=[[x,y],[x+w,y],[x+w,y+h],[x,y+h]];return points.map((p,i)=>[p,points[(i+1)%4]])}
export function traceDoubleBeam(stage,angles){
 if(!Array.isArray(angles)||angles.length!==stage.mirrors.length||angles.some(a=>!Number.isInteger(a)||a<-90||a>90))return {won:false,rays:[]};
 const rays=stage.sources.map((source,k)=>{
  let p=source.p,d=dir(source.angle),segments=[],visited=[],hit=false;
  for(let bounce=0;bounce<=stage.mirrors.length+2;bounce++){
   let nearest={t:2000,type:'wall'};
   const consider=(t,type,index)=>{if(t!==null&&t<nearest.t)nearest={t,type,index}};
   edges([0,0,WIDTH,HEIGHT]).forEach(([a,b])=>consider(raySegment(p,d,a,b),'wall'));
   stage.walls.forEach(w=>edges(w).forEach(([a,b])=>consider(raySegment(p,d,a,b),'wall')));
   stage.mirrors.forEach((m,i)=>{const [a,b]=mirrorEnds(m,angles[i]);consider(raySegment(p,d,a,b),'mirror',i)});
   stage.targets.forEach((target,i)=>consider(rayCircle(p,d,target),'target',i));
   const end=add(p,d,nearest.t);segments.push([p,end]);
   if(nearest.type==='target'){
    const route=stage.routes[k];
    hit=nearest.index===k&&visited.length===route.length&&route.every((v,i)=>visited[i]===v);break;
   }
   if(nearest.type!=='mirror')break;
   visited.push(nearest.index);
   const v=dir(angles[nearest.index]),projection=dot(d,v);
   d=[2*projection*v[0]-d[0],2*projection*v[1]-d[1]];
   p=add(end,d,.075);
  }
  return {color:COLORS[k],segments,visited,hit};
 });
 return {rays,won:rays.length===2&&rays.every(r=>r.hit)};
}
function rng(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
function makeStages(){
 const random=rng(1172026),pick=(min,max)=>min+Math.floor(random()*(max-min+1)),stages=[];
 for(let n=0;n<12;n++){
  for(let attempt=0;attempt<20000;attempt++){
   const central=[pick(285,330),pick(245,315)],angle=pick(-8,8);
   if(Math.abs(angle)<3)continue;
   const incoming=[pick(18,30),pick(-30,-18)];
   const stage={sources:incoming.map(a=>({p:add(central,dir(a),-pick(205,250)),angle:a})),mirrors:[{p:central,shared:true}],targets:[],routes:[],walls:[],solution:{angles:[angle]}};
   const points=[central,...stage.sources.map(s=>s.p)];
   if(points.some(p=>!inside(p,38))||distance(points[1],points[2])<80)continue;
   let ok=true;
   for(let k=0;k<2;k++){
    const route=[0];
    // Both beams begin at M1. Later stages add independent downstream reflectors.
    const count=n<3?0:n<6?(k===n%2?1:0):n<9?1:(k===n%2?2:1);
    let point=central,out=2*angle-incoming[k];
    if(Math.abs(out)>44){ok=false;break}
    for(let j=0;j<count;j++){
     point=add(point,dir(out),pick(135,170));
     if(!inside(point,55)||points.some(p=>distance(p,point)<84)){ok=false;break}
     points.push(point);
     const next=pick(-17,17)*2-out;
     if(Math.abs(next)>42||Math.abs(next-out)<12){ok=false;break}
     route.push(stage.mirrors.length);stage.mirrors.push({p:point,shared:false});
     stage.solution.angles.push((next+out)/2);out=next;
    }
    if(!ok)break;
    point=add(point,dir(out),count===0?pick(270,335):pick(145,195));
    if(!inside(point,30)||points.some(p=>distance(p,point)<80)){ok=false;break}
    points.push(point);stage.targets.push(point);stage.routes.push(route);
   }
   if(!ok||!traceDoubleBeam(stage,stage.solution.angles).won||traceDoubleBeam(stage,stage.solution.angles.map(()=>0)).won)continue;
   // Add opaque obstacles without compromising the exact physical solution.
   for(let i=0;i<36&&stage.walls.length<Math.floor(n/3);i++){
    const w=[pick(75,820),pick(35,490),pick(18,30),pick(28,55)];
    const center=[w[0]+w[2]/2,w[1]+w[3]/2];
    if(points.some(p=>distance(p,center)<70)||stage.walls.some(v=>distance([v[0],v[1]],[w[0],w[1]])<70))continue;
    stage.walls.push(w);if(!traceDoubleBeam(stage,stage.solution.angles).won)stage.walls.pop();
   }
   if(stage.walls.length!==Math.floor(n/3))continue;
   stages.push(stage);break;
  }
  if(stages.length!==n+1)throw Error('Double Beam stage construction failed: '+(n+1));
 }
 return stages;
}
export const DOUBLE_BEAM_STAGES=makeStages();
