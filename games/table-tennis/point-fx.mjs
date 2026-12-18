// Transient score layer. Its clock is independent of the slowed-down ball.
const colors=['#ff397a','#ffc837','#42ebff','#ae79ff','#47ffae','#ff7648','#fff9dc'];
const tau=2*Math.PI;
const unit=x=>Math.min(1,Math.max(0,x));
const ease=x=>1-(1-unit(x))**3;

function star(ctx,x,y,r){
 ctx.beginPath();
 for(let i=0;i<8;i++){
  const a=i*tau/8,scale=i%2?r*.28:r;
  ctx.lineTo(x+Math.cos(a)*scale,y+Math.sin(a)*scale*1.35);
 }
 ctx.closePath();ctx.fill();
}

function pointMark(ctx,x,y,size,t){
 ctx.save();ctx.translate(x,y);
 const pop=.45+.55*ease(t/.17)+.10*Math.sin(Math.PI*unit(t/.28));
 ctx.scale(size*pop,size*pop);
 const glow=ctx.createRadialGradient(0,0,0,0,0,1.9);
 glow.addColorStop(0,'rgba(3,22,72,.94)');
 glow.addColorStop(.54,'rgba(27,31,118,.55)');
 glow.addColorStop(1,'rgba(13,32,90,0)');
 ctx.fillStyle=glow;ctx.fillRect(-2,-2,4,4);
 for(let j=0;j<3;j++){
  ctx.save();ctx.rotate(t*(j%2?-1:1)*2.6+.37*j);
  ctx.lineWidth=.035+j*.012;ctx.lineCap='round';
  for(let i=0;i<6;i++){
   const a=i*tau/6;
   ctx.strokeStyle=colors[(i+j)%6];
   ctx.beginPath();ctx.arc(0,0,.96+.13*j+.22*ease(t/.5),a,a+.73-.14*j);ctx.stroke();
  }
  ctx.restore();
 }
 ctx.rotate(-.11);ctx.transform(1,0,-.12,1,0,0);
 // Draw the glyphs as paths for consistent weight on small screens.
 ctx.beginPath();
 ctx.moveTo(-.84,-.08);ctx.lineTo(-.60,-.08);ctx.lineTo(-.60,-.34);
 ctx.lineTo(-.36,-.34);ctx.lineTo(-.36,-.08);ctx.lineTo(-.10,-.08);
 ctx.lineTo(-.10,.15);ctx.lineTo(-.36,.15);ctx.lineTo(-.36,.41);
 ctx.lineTo(-.60,.41);ctx.lineTo(-.60,.15);ctx.lineTo(-.84,.15);ctx.closePath();
 ctx.moveTo(.02,-.36);ctx.lineTo(.36,-.60);ctx.lineTo(.68,-.60);
 ctx.lineTo(.68,.55);ctx.lineTo(.30,.55);ctx.lineTo(.30,-.16);
 ctx.lineTo(.11,-.05);ctx.closePath();
 ctx.lineJoin='round';ctx.lineWidth=.16;ctx.strokeStyle='#13234e';ctx.stroke();
 ctx.lineWidth=.085;ctx.strokeStyle='#ff4b85';ctx.stroke();
 ctx.lineWidth=.042;ctx.strokeStyle='white';ctx.stroke();
 const gold=ctx.createLinearGradient(0,-.53,0,.56);
 gold.addColorStop(0,'#ffffff');gold.addColorStop(.47,'#fff491');
 gold.addColorStop(.48,'#ffd332');gold.addColorStop(1,'#ff933a');
 ctx.fillStyle=gold;ctx.fill();
 ctx.fillStyle='#fff';star(ctx,.74,-.49,.095+.04*Math.sin(t*18));star(ctx,-.77,.45,.075);
 ctx.restore();
}

export function createPointFx(){
 const layer=document.createElement('canvas');
 layer.setAttribute('aria-hidden','true');
 layer.style.cssText='position:fixed;inset:0;width:100%;height:100%;z-index:5;pointer-events:none;display:none';
 const ctx=layer.getContext('2d');
 let started=null,duration=0,result=false,reduced=false,particles=[],painted=false;
 function hide(){
  if(started===null)return false;
  started=null;particles=[];layer.style.display='none';
  layer.width=layer.height=1;
  return true;
 }
 function show(gameWon=false,matchWon=false){
  if(!ctx)return;
  if(!layer.isConnected)document.body.append(layer);
  reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  result=gameWon;duration=matchWon?2.25:gameWon?1.55:1.04;
  started=performance.now();painted=false;
  layer.style.display='block';
  particles=[];
  if(reduced)return;
  // Two staggered confetti cannons and two expanding starbursts.
  const count=matchWon?178:gameWon?132:92;
  for(let i=0;i<count;i++){
   const side=i%2?1:-1,burst=i%4<2,angle=Math.random()*tau;
   const speed=.24+Math.random()*.57;
   particles.push({side,burst,angle,speed,
    start:(burst?.08+(side>0?.09:0):0)+Math.random()*(matchWon?.46:.16),
    x:.14+Math.random()*.64,y:.68+Math.random()*.86,
    r:3+Math.random()*5,color:colors[i%colors.length],spark:i%5===0});
  }
 }
 function draw(now){
  if(started===null)return;
  const t=Math.max(0,(now-started)*.001);
  if(t>=duration){hide();return}
  const w=innerWidth,h=innerHeight,d=Math.min(devicePixelRatio||1,1.35,Math.sqrt(1650000/(w*h)));
  const width=Math.round(w*d),height=Math.round(h*d);
  if(width!==layer.width||height!==layer.height){layer.width=width;layer.height=height;painted=false;}
  if(reduced&&painted)return;
  painted=true;
  const size=Math.min(w,h);
  ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,w,h);
  ctx.globalAlpha=reduced?1:unit((duration-t)/.22);
  if(!result)pointMark(ctx,w*.50,h*.48,Math.min(92,size*.14),reduced?.3:t);
  for(const f of particles){
   const age=t-f.start;if(age<0)continue;
   let x,y;
   if(f.burst){
    const radius=size*f.speed*.44*ease(age/.75);
    x=w*(.5+f.side*(result?.34:.23))+Math.cos(f.angle)*radius;
    y=h*(result?.26:.42)+Math.sin(f.angle)*radius+size*.32*age*age;
   }else{
    x=w*(.5+f.side*(.5-f.x*age));
    y=h*(.73-f.y*age+.88*age*age);
   }
   if(y>h+20||x< -20||x>w+20)continue;
   ctx.save();ctx.translate(x,y);ctx.rotate(f.angle+age*8);
   ctx.fillStyle=f.color;
   const r=f.r*Math.min(1,size/460);
   if(f.spark)star(ctx,0,0,r*(1+.35*Math.sin(age*24)));
   else ctx.fillRect(-r,-r*.39,r*2,r*.83*Math.cos(f.angle+age*13));
   ctx.restore();
  }
 }
 return {show,draw,hide};
}
