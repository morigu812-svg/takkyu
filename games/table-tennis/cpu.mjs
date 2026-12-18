// CPU play only. Track delayed visual samples, never player input or live ball velocity/spin.
import {advanceFlight, bounceVelocity, solveReturn} from './physics.mjs?v=7';

const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
const home={x:0,y:.30,z:-1.55};

export function recover(bat,strength,dt,bias=0){
  // Repeated placements affect only recovery, never the measured contact.
  const x=clamp(bias,-.16,.16);
  const distance=Math.hypot(bat.x-x,bat.y-home.y,bat.z-home.z);
  if(distance>0){
    const k=Math.min(1,(3.6+5*strength)*dt/distance);
    bat.lerp(home,k);
    bat.x+=x*k;
  }
}

// Estimate curvature from two successive secants on the same side of a bounce.
// Invert the visible lateral and vertical accelerations to estimate spin.
function readFlight(a,b,c,strength){
  const dt=b.t-a.t, u=b.p.clone().sub(a.p).multiplyScalar(1/dt);
  const spin=u.clone().set(0,0,0);
  if(c && Math.abs(u.z)>1){
    const prev=a.p.clone().sub(c.p).multiplyScalar(1/(a.t-c.t));
    const accel=u.clone().sub(prev).multiplyScalar(2/(b.t-c.t));
    const scale=(.68+.32*strength)/(.022*u.z);
    spin.set(clamp(-(accel.y+9.8)*scale,-220,220),clamp(accel.x*scale,-90,90),0);
    u.addScaledVector(accel,dt*.5);
  }else u.y-=4.9*dt;
  const motion=b.opponent.clone().sub(a.opponent).multiplyScalar(1/dt).clampLength(0,8);
  return {p:b.p,u,spin,t:b.t,n:b.n,opponent:b.opponent,motion};
}

function intercept(o,age,required,bat,pace,depth){
  const q=o.p.clone(),u=o.u.clone(),spin=o.spin.clone();
  let n=o.n,best=null,score=Infinity;
  const dt=1/240;
  for(let i=1;i<=300;i++){
    const y=q.y;
    advanceFlight(q,u,spin,dt);
    if(y>=.035 && q.y<.035){
      const side=required===2 && n===0 ? 1 : -1;
      if(n>=required || side*q.z<=0 || Math.abs(q.x)>.82 || Math.abs(q.z)>1.43)break;
      n++; q.y=.035; bounceVelocity(u,spin);
    }
    if(q.y<-.2 || q.z< -3.14)break;
    const time=i*dt-age;
    if(n<required || time<.002 || q.z>-.14 || q.y<.055 || q.y>.72)continue;
    const x=clamp(q.x,-2.35,2.35),h=Math.max(q.y,q.z< -1.43?.08:.20),z=q.z-.05;
    const travel=Math.hypot((x-bat.x)/pace,(h-bat.y)/pace,(z-bat.z)/depth);
    // Take fast balls on the rise. On slower balls, prefer a high contact
    // near home so a short lift can be put away instead of just pushed back.
    const cost=6*Math.max(0,travel-time)+.16*Math.abs(z-home.z)
      +1.25*Math.max(0,.40-q.y)+.24*time+.16*Math.abs(q.x-x);
    if(cost<score){score=cost;best={x,y:h,z};}
  }
  return best;
}

export function trackShot(strength,random=Math.random,brain=null){
  const pace=4.6+strength*6+4*strength**5,depth=pace*1.25;
  const lag=.068-.058*strength,interval=1/(60+100*strength);
  const reaction=(.145-.122*strength)*(.94+.12*random());
  const error=.045*(1-strength)**2+.002;
  const bias=[random(),random(),random()].map(x=>(2*x-1)*error);
  let clock=0,sampleAt=0,observation=null,aim=null,learned=false;
  const pending=[],history=[];
  return {
    get observation(){return observation;},
    get ready(){return clock>=reaction && observation!==null;},
    step(dt,bat,ball,bounces,serving,opponent){
      clock+=dt;
      if(clock>=sampleAt){
        const p=ball.clone();
        p.x+=bias[0];p.y+=bias[1]*.5;p.z+=bias[2];
        pending.push({t:clock,n:bounces,p,opponent:opponent.clone()});
        sampleAt=clock+interval;
      }
      if(pending.length && pending[0].t<=clock-lag){
        const b=pending.shift(),a=history[0];
        if(brain && !learned && b.n>=(serving?2:1) && b.p.z<0){
          brain.observe({x:b.p.x,vx:0,spin:0});
          learned=true;
        }
        if(a && a.n===b.n){
          observation=readFlight(a,b,history[1],strength);
          aim=intercept(observation,clock-b.t,serving?2:1,bat,pace,depth) || aim;
        }else history.length=0; // Keep the pre-bounce intercept until the next reading.
        history.unshift(b);history.length=Math.min(history.length,2);
      }
      if(!this.ready || !aim)return;
      const time=Math.hypot((aim.x-bat.x)/pace,(aim.y-bat.y)/pace,(aim.z-bat.z)/depth);
      if(time>0)bat.lerp(aim,Math.min(1,dt/time));
    }
  };
}

export function chooseStroke(strength,pressure,style,attack,height,random=Math.random){
  const aggression=.78+.42*attack;
  const high=height>=.36;
  const smash=high && random()<.92*Math.min(.999,(.30+.84*strength+.15*attack)*(1-.12*pressure));
  if(smash){
    const speed=12+10*strength+random()*1.6;
    return {smash:true,drive:true,speed,sx:Math.min(145,speed*6.1),sy:0,depth:1.14+random()*.12};
  }
  const drive=random()<(.10+.73*strength)*aggression*(1-pressure*(.60-.48*strength))*(height<.16?.48:1);
  const sign=random()<.5?-1:1;
  let speed=(3.8+strength*4.4+random())*(1-pressure*(.24-strength*.15)),sx=8+strength*18,sy=0,depth=.77+random()*.29;
  if(drive){speed=8+strength*9+random()*1.6;depth=1.06+random()*.15;sx=Math.min(130,speed*7);sy=sign*random()*9;}
  else if(style===1||random()<.13){sx=-(12+strength*24);speed*=.84;depth=.87+random()*.22;}
  else if(style===3||random()<.12+strength*.15){sx=8+strength*12;sy=sign*(27+strength*32);depth=.55+random()*.30;speed*=.86;}
  else if(style===2){speed*=.90;depth=1.09;}
  return {smash:false,drive,speed,sx,sy,depth};
}

// At contact either side can use the pace of an incoming smash. Estimate
// the topspin needed to clear the net, then verify the arc with the game solver.
// Leave the ball unchanged if a safe fast return is out of reach.
export function counterSmash(p,v,spin,dir,target,speed){
  const z=Math.abs(p.z),depth=1.24;
  if(z<.30)return false;
  const lift=.268-(p.y*depth+.035*z)/(z+depth);
  for(const pace of [speed,speed*.80]){
    const top=clamp((2*lift*pace*pace/(z*depth)-9.8)/(.022*pace),50,172);
    const shot=solveReturn(p.x,p.y,p.z,dir*top,0,dir,target,depth,pace);
    if(!shot || shot.u[2]*dir<Math.max(11,speed*.68) || shot.u[2]*dir>speed*1.08)continue;
    v.set(...shot.u);
    spin.set(dir*top,0,0);
    return true;
  }
  return false;
}

// Use the last actual bounce, not the intended aim. If the player has
// already crossed the middle, occasionally catch them moving the wrong way.
function wideTarget(o,previousX,strength,random){
  const x=clamp(o.opponent.x+o.motion.x*.09,-1.2,1.2);
  const open=Math.abs(x)<.08?(random()<.5?-1:1):-Math.sign(x);
  let side=open;
  if(Math.abs(previousX)>.18){
    const reverse=-Math.sign(previousX);
    const committed=reverse*x>.32;
    const switchChance=committed?.30+.20*strength:.64+.30*strength;
    if(random()<switchChance)side=reverse;
  }
  const width=.39+.30*strength+random()*(.17-.125*strength);
  return side*Math.min(.73,width);
}

export function returnShot(p,bat,v,spin,observation,strength,style,attack,againstSmash=false,previousX=0,random=Math.random){
  const o=observation;
  const pressure=clamp((o.u.length()-3)/12+o.spin.length()/320,0,1);
  const target=wideTarget(o,previousX,strength,random);
  if(againstSmash && random()<.92*Math.min(1,.06+strength**1.5*1.06+.08*attack)){
    const speed=12+7*strength+Math.min(3,o.u.length()*.15);
    if(counterSmash(p,v,spin,1,target,speed))return true;
  }
  const shot=chooseStroke(strength,pressure,style,attack,p.y,random);
  const wide=shot.smash || random()<.55+strength*.57;
  let destination=wide?target:(random()-.5)*(.55+strength*.60);
  if(wide&&!shot.drive&&Math.abs(shot.sy)<10)shot.depth=o.opponent.z+o.motion.z*.10>1.5?.39:1.13;
  if(style===5&&!shot.drive)shot.depth=o.opponent.z>1.6?.35:1.08;
  const edge=clamp(Math.hypot(p.x-bat.x,p.y-bat.y)/.20,0,1);
  const uncertainty=(.035+pressure*.15+edge*.07)*(1.05-strength*.94);
  destination=clamp(destination+(random()*2-1)*uncertainty,-.73,.73);
  spin.set(shot.sx,shot.sy,0);
  const solve=(sx,sy,depth,speed)=>solveReturn(p.x,p.y,p.z,sx,sy,1,destination,depth,speed);
  let result=solve(shot.sx,shot.sy,shot.depth,shot.speed);
  if(shot.drive&&(!result||result.u[2]<shot.speed*.78)){
    const top=Math.min(175,shot.speed*8.5);
    const candidate=solve(top,shot.sy*.4,1.22,shot.speed);
    if(candidate&&(!result||Math.abs(candidate.u[2]-shot.speed)<Math.abs(result.u[2]-shot.speed))){
      result=candidate;spin.set(top,shot.sy*.4,0);
    }
  }
  if(!result){
    for(const scale of [.65,.3,0]){
      result=solve(shot.sx*scale,shot.sy*scale,Math.min(shot.depth,1.05),Math.min(shot.speed,8));
      if(result){spin.set(shot.sx*scale,shot.sy*scale,0);break;}
    }
  }
  if(result)v.set(...result.u);
  else{
    const time=Math.max(.45,(Math.abs(p.z)+shot.depth)/3);
    v.set((destination-p.x)/time,(.035-p.y+4.9*time*time)/time,(Math.abs(p.z)+shot.depth)/time);
    spin.set(0,0,0);
  }
  const miss=.001+(.04+.15*pressure+.08*edge)*(1-strength)**1.65;
  if(random()<miss){
    if(random()<.55)v.y-=.18+pressure*.45+edge*.13;
    else v.x+=(random()<.5?-1:1)*(.27+pressure*.70+edge*.35);
  }
  return shot.smash && v.z>=10;
}
