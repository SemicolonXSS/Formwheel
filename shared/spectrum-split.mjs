// SPECTRUM SPLIT: deterministic, geometric multi-receiver reflection puzzles.
export const WIDTH=900, HEIGHT=560, COLORS=['red','green','blue'];
export const SOURCE=[48,280], PRISM=[170,280], SPREAD=[-30,0,30];
const HALF=39, RADIUS=13, rad=a=>a*Math.PI/180;
const dir=a=>[Math.cos(rad(a)),Math.sin(rad(a))], add=(p,d,t)=>[p[0]+d[0]*t,p[1]+d[1]*t];
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]], dot=(a,b)=>a[0]*b[0]+a[1]*b[1], cross=(a,b)=>a[0]*b[1]-a[1]*b[0];
const distance=(a,b)=>Math.hypot(...sub(a,b)), normalize=a=>((a+90)%180+180)%180-90;
const inside=(p,margin)=>p[0]>margin&&p[0]<WIDTH-margin&&p[1]>margin&&p[1]<HEIGHT-margin;
export function mirrorEnds(m,angle){const d=dir(angle);return [add(m.p,d,-HALF),add(m.p,d,HALF)]}
function raySegment(p,d,a,b){const v=sub(b,a),den=cross(d,v);if(Math.abs(den)<1e-8)return null;const q=sub(a,p),t=cross(q,v)/den,u=cross(q,d)/den;return t>.025&&u>=0&&u<=1?t:null}
function rayCircle(p,d,c,r){const q=sub(c,p),t=dot(q,d),z=r*r-dot(q,q)+t*t;if(z<0)return null;const near=t-Math.sqrt(z),far=t+Math.sqrt(z);return near>.025?near:far>.025?far:null}
function edges(rect){const [x,y,w,h]=rect;const pts=[[x,y],[x+w,y],[x+w,y+h],[x,y+h]];return pts.map((p,i)=>[p,pts[(i+1)%4]])}
export function traceSpectrum(stage,prismAngle,angles){
  if(!Number.isInteger(prismAngle)||prismAngle<-15||prismAngle>15||angles.length!==stage.mirrors.length||angles.some(a=>!Number.isInteger(a)||a<-90||a>90))return {won:false,rays:[]};
  const rays=COLORS.map((color,k)=>{
    let p=PRISM,d=dir(prismAngle+SPREAD[k]),segments=[],visited=[],hit=false;
    for(let bounce=0;bounce<stage.mirrors.length+3;bounce++){
      let nearest={t:2000,type:'wall'};
      const consider=(t,type,index)=>{if(t!==null&&t<nearest.t)nearest={t,type,index}};
      edges([0,0,WIDTH,HEIGHT]).forEach(([a,b])=>consider(raySegment(p,d,a,b),'wall'));
      stage.walls.forEach(w=>edges(w).forEach(([a,b])=>consider(raySegment(p,d,a,b),'wall')));
      stage.mirrors.forEach((m,i)=>{const [a,b]=mirrorEnds(m,angles[i]);consider(raySegment(p,d,a,b),'mirror',i)});
      stage.targets.forEach((target,i)=>consider(rayCircle(p,d,target,RADIUS),'target',i));
      const end=add(p,d,nearest.t);segments.push([p,end]);
      if(nearest.type==='target'){const route=stage.routes[k];hit=nearest.index===k&&visited.length===route.length&&route.every((v,i)=>visited[i]===v);break}
      if(nearest.type!=='mirror')break;
      visited.push(nearest.index);
      const v=dir(angles[nearest.index]),projection=dot(d,v);
      d=[2*projection*v[0]-d[0],2*projection*v[1]-d[1]];p=add(end,d,.06);
    }
    return {color,segments,visited,hit};
  });
  return {rays,won:rays.every(r=>r.hit)};
}
function rng(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
function makeStages(){
  const random=rng(1112026),pick=(min,max)=>min+Math.floor(random()*(max-min+1)),stages=[];
  const validCenter=(p,others,margin=48)=>inside(p,margin)&&others.every(q=>distance(p,q)>85);
  for(let n=0;n<12;n++){
    for(let attempt=0;attempt<3000;attempt++){
      const prism=pick(-9,9),stage={mirrors:[],targets:[],routes:[],walls:[],solution:{prism,angles:[]}};
      if(!prism)continue;
      let ok=true;
      for(let k=0;k<3;k++){
        const route=[],firstAngle=prism+SPREAD[k],first=add(PRISM,dir(firstAngle),pick(190,280));
        const count=1+(n>=4&&k===n%3?1:0)+(n>=8&&k===(n+1)%3?1:0);
        let point=first,incoming=firstAngle;
        for(let j=0;j<count;j++){
          const outgoing=2*pick(-14,14)-incoming; // integer surface angle
          // Keep each ray generally heading right, with meaningful redirection.
          if(Math.abs(outgoing)>34||Math.abs(outgoing-incoming)<12||!validCenter(point,[PRISM,...stage.mirrors.map(m=>m.p),...stage.targets])){ok=false;break}
          const index=stage.mirrors.length;route.push(index);stage.mirrors.push({p:point,color:COLORS[k]});
          stage.solution.angles.push(normalize((incoming+outgoing)/2));
          incoming=outgoing;
          point=add(point,dir(outgoing),j===count-1?pick(235,305):pick(140,170));
        }
        if(!ok||!validCenter(point,[PRISM,...stage.mirrors.map(m=>m.p),...stage.targets],25)){ok=false;break}
        stage.routes.push(route);stage.targets.push(point);
      }
      if(!ok||!traceSpectrum(stage,prism,stage.solution.angles).won||traceSpectrum(stage,0,stage.mirrors.map(()=>0)).won)continue;
      // Place optional obstacles only where the exact integer-angle solution still works.
      for(let i=0;i<18&&stage.walls.length<Math.floor(n/3);i++){
        const w=[pick(265,780),pick(35,480),pick(15,32),pick(32,55)];
        const center=[w[0]+w[2]/2,w[1]+w[3]/2];
        if(![PRISM,...stage.mirrors.map(m=>m.p),...stage.targets].every(p=>distance(p,center)>66))continue;
        stage.walls.push(w);if(!traceSpectrum(stage,prism,stage.solution.angles).won)stage.walls.pop();
      }
      stages.push(stage);break;
    }
    if(stages.length!==n+1)throw Error('Spectrum stage construction failed');
  }
  return stages;
}
export const SPECTRUM_STAGES=makeStages();
