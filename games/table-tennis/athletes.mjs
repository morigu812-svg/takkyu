// Local +Z faces the net, -X is the athlete's right. All lengths are metres.
// Each moving part shares a single indexed, vertex-coloured mesh.
export function makePlayers(T,scene){
 const {Vector3:V,MathUtils:{clamp,lerp}}=T;
 const PI=Math.PI,up=new V(0,1,0);
 const sky=0xf7fcff,gold=0xffce68,ink=0x131733,skin=0xffceae,shadow=0xed937c;
 const palettes=[
  {base:0x10305b,dark:0x141c3e,trim:0x00bccc,light:0x96ffed,hair:0xdde8ff,shade:0x899ad3,tip:0x5cd3e3,eye:0x00adba},
  {base:0x702155,dark:0x251630,trim:0xf44460,light:0xffb85d,hair:0x493260,shade:0x231734,tip:0xbc436a,eye:0xf98a37}
 ];
 const types=['猫耳','月うさぎ','電脳DJ','小悪魔','雪だるま','魔法使い','双子星','海賊','カエル','王冠'];
 const signs=['🐱','🐰','🎧','😈','⛄','🧙','🌟','🏴‍☠️','🐸','👑'];
 const tones=['珊瑚','深海','若葉','雷光','藤紫','夕焼け','氷河','黒曜','桜花','白銀'];
 const dyes=[
  [0x962045,0xff5775,0xffb6a1],[0x123591,0x38cfff,0x507dfc],[0x096653,0x4dff9c,0x8fe8bb],
  [0x5933ac,0xffce17,0xffee88],[0x57238f,0xd57bff,0xb598ff],[0xbb3913,0xff942f,0xeb5a26],
  [0x13588c,0x62edff,0xe3faff],[0x24213e,0xf53458,0x322943],[0x97136f,0xff79bf,0xffd0f2],[0x40516f,0xffec95,0xc4cde8]];
 const roster=Array.from({length:100},(_,id)=>{
  const k=Math.floor(id/10),j=id%10,[base,trim,hair]=dyes[j];
  return {id,k,j,name:tones[j]+'の'+types[k],icon:signs[k],base,trim,hair,
   dark:new T.Color(base).multiplyScalar(.32),shade:new T.Color(hair).multiplyScalar(.43),
   light:new T.Color(trim).lerp(new T.Color(sky),.48),eye:trim,tip:trim};
 });
 const focus=new V(),blade=new V(),view=new T.Vector2();
 const material=new T.ShaderMaterial({
  vertexColors:true,side:T.DoubleSide,
  uniforms:{focus:{value:focus},blade:{value:blade},view:{value:view}},
  vertexShader:`
   varying vec3 tint,n;
   void main(){
    tint=color;n=normalize(normalMatrix*normal);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   varying vec3 tint,n;
   uniform vec3 focus,blade;
   uniform vec2 view;
   void main(){
    // Leave a clear line of sight through a foreground shoulder or head.
    vec2 pt=(gl_FragCoord.xy-.5*view)/view.y;
    float mask=min(length(pt-focus.xy)/focus.z,length(pt-blade.xy)/blade.z);
    if(mask<1. && fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))>smoothstep(.58,1.,mask))discard;
    vec3 N=normalize(n);
    float key=dot(N,normalize(vec3(-.42,.81,.46)));
    float light=.52+.32*smoothstep(-.10,-.04,key)+.20*smoothstep(.58,.65,key);
    float edge=pow(1.-abs(N.z),3.)*max(0.,N.y+.35);
    gl_FragColor=vec4(tint*light+vec3(.25,.42,.55)*edge,1.);
    #include <colorspace_fragment>
   }`
 });
 // Loft elliptical sections, then weld the static details into that part.
 function part(parent,build){
  const verts=[],colors=[],idx=[];
  function vert(x,y,z,c){verts.push(x,y,z);const color=new T.Color(c);colors.push(color.r,color.g,color.b)}
  function connect(start,N,m){
   for(let j=1;j<m;j++)for(let i=0;i<N;i++){
    const a=start+(j-1)*N+i,b=start+(j-1)*N+(i+1)%N;
    idx.push(a,a+N,b,b,a+N,b+N);
   }
  }
  function loft(color,rows,N=12){
   const start=verts.length/3;
   for(const [y,w,d,z=0,x=0,c=color] of rows)for(let i=0;i<N;i++){
    const a=i*2*PI/N;
    vert(x+w*Math.cos(a),y,z+d*Math.sin(a),c);
   }
   connect(start,N,rows.length);
  }
  function oval(c,x,y,z,w,h,d,N=10,M=7){
   const rows=[];
   for(let j=0;j<=M;j++){
    const a=(j/M-.5)*PI,r=Math.max(.001,Math.cos(a));
    rows.push([y+h*Math.sin(a),w*r,d*r,z,x]);
   }
   loft(c,rows,N);
  }
  function strand(c,pts,thickness=.60,N=7){
   const start=verts.length/3;
   let guide=new V(0,0,1);
   for(let j=0;j<pts.length;j++){
    const [x,y,z,r,color=c]=pts[j];
    const t=new V().fromArray(pts[Math.min(pts.length-1,j+1)]).sub(new V().fromArray(pts[Math.max(0,j-1)])).normalize();
    if(Math.abs(t.dot(guide))>.97)guide.set(0,1,0);
    const u=new V().crossVectors(t,guide).normalize();
    guide.crossVectors(u,t).normalize();
    for(let i=0;i<N;i++){
     const a=i*2*PI/N,k=Math.cos(a)*r,l=Math.sin(a)*r*thickness;
     vert(x+u.x*k+guide.x*l,y+u.y*k+guide.y*l,z+u.z*k+guide.z*l,color);
    }
   }
   connect(start,N,pts.length);
  }
  function jewel(c,x,y,z,r){
   loft(c,[[y-r*1.5,.0001,.0001,z,x],[y,r,r*.55,z,x],[y+r*1.5,.0001,.0001,z,x]],4);
  }
  build({loft,oval,strand,jewel});
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(verts,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.setIndex(idx);g.computeVertexNormals();
  const m=new T.Mesh(g,material);parent.add(m);return m;
 }
 function make(side,look=null){
  const C=look||palettes[side],root=new T.Group();
  root.rotation.y=side?0:PI;root.visible=false;scene.add(root);
  const body=part(root,({loft,oval,strand,jewel})=>{
   loft(C.base,[[0,.146,.104],[.12,.123,.086],[.23,.153,.107],[.33,.194,.103],[.397,.195,.095],[.436,.082,.07]],18);
   loft(skin,[[.402,.062,.061],[.55,.056,.052]]);
   loft(C.dark,[[.38,.128,.11],[.43,.102,.087],[.488,.082,.074]]);
   loft(gold,[[.474,.087,.078],[.486,.086,.077]]);
   for(const s of [-1,1]){
    oval(C.base,s*.18,.357,0,.068,.068,.094);
    strand(C.trim,[[s*.155,.03,0,.02],[s*.13,.15,0,.032],[s*.176,.34,0,.046]],1.1);
    for(const f of [-1,1]){
     strand(sky,[[s*.187,.392,f*.052,.036],[s*.126,.348,f*.092,.044],[0,.235,f*.112,.013]],.2);
     strand(gold,[[s*.184,.371,f*.063,.009],[s*.115,.299,f*.101,.011],[0,.206,f*.116,.004]],.48);
     strand(C.trim,[[s*.131,.216,f*.063,.022],[s*.094,.133,f*.077,.02],[s*.043,.065,f*.104,.005]],.25);
    }
   }
   for(const f of [-1,1]){
    jewel(gold,0,.303,f*.12,.046);jewel(C.light,0,.303,f*.145,.027);

   }
  });
  const hips=part(body,({loft,strand,jewel})=>{
   loft(C.dark,[[-.165,.188,.144],[-.075,.18,.134],[.044,.147,.107]],16);
   loft(C.trim,[[-.163,.19,.146],[-.145,.19,.146]],16);
   loft(gold,[[-.14,.19,.146],[-.133,.19,.146]],16);
   loft(ink,[[.008,.154,.117],[.063,.146,.107]]);
   loft(gold,[[.05,.149,.11],[.06,.148,.109]]);
   for(const f of [-1,1])jewel(gold,0,.037,f*.119,.025);
   // Split coat tails, picked out in contrasting piping.
   for(const s of [-1,1]){
    strand(C.base,[[s*.086,.042,-.107,.065],[s*.111,-.105,-.164,.075],[s*.165,-.267,-.202,.002,C.trim]],.18);
    strand(gold,[[s*.026,.026,-.123,.006],[s*.048,-.102,-.174,.007],[s*.164,-.264,-.21,.003]],.58);
   }
  });
  const head=part(root,({loft,oval,strand,jewel})=>{
   // Tapered chin, brow and cheek contour.
   loft(skin,[[-.149,.008,.012,.055],[-.127,.058,.063,.034],[-.092,.093,.091,.016],[-.038,.114,.111,.007],[.023,.121,.116],[.095,.108,.105],[.14,.069,.067],[.153,.01,.01]],24);
   for(const s of [-1,1]){
    oval(shadow,s*.115,-.023,0,.019,.035,.021);
    oval(sky,s*.049,-.021,.109,.033,.025,.011,14);
    oval(ink,s*.048,-.02,.118,.018,.025,.006,14);
    oval(C.eye,s*.048,-.023,.122,.015,.02,.005,12);
    oval(ink,s*.048,-.018,.126,.009,.014,.003);
    oval(sky,s*.048-.005,-.011,.129,.005,.006,.002,6);
    oval(C.light,s*.048+.005,-.035,.127,.004,.003,.002,6);
    strand(ink,[[s*.014,-.014,.122,.002],[s*.04,.002,.125,.005],[s*.069,.002,.119,.006],[s*.09,.011,.10,.0004]],.8);
    strand(C.shade,[[s*.016,.021,.118,.002],[s*.055,.038,.111,.005],[s*.084,.034,.093,.001]],.7);
    oval(0xff978f,s*.071,-.055,.095,.018,.005,.005);
    jewel(gold,s*.122,-.062,.017,.012);jewel(C.light,s*.122,-.09,.017,.008);
   }
   oval(skin,0,-.052,.115,.009,.01,.009);
   strand(0x9d4a50,[[-.022,-.083,.111,.001],[0,-.087,.114,.003],[.022,-.081,.111,.001]],.55);
   // Hair cap, layered locks, and asymmetric bangs.
   oval(C.shade,0,.03,-.046,.141,.162,.126,18,12);
   oval(C.hair,0,.107,-.003,.136,.092,.141,18,10);
   for(let i=0;i<16;i++){
    const a=(i/15*1.36+.82)*PI,x=Math.cos(a),z=Math.sin(a);
    const len=.152+.036*Math.sin(i*7.5)+(side?.012:.035);
    strand(C.hair,[[x*.02,.189,z*.02,.023],[x*.115,.139,z*.119,.047],
     [x*.145,.038,z*.146,.041,i%3?C.hair:C.shade],
     [x*.141,-.068,z*.149,.032,C.shade],[x*.159+.016,-len,z*.155-.024,.001,C.tip]],.63);
   }
   for(let i=-3;i<=3;i++){
    const end=i*.037+.009,h=i===0?-.024:Math.abs(i)===3?-.076:.028+.008*Math.cos(i*2);
    strand(C.hair,[[.037+i*.015,.178,.05,.027],[end*.65+.018,.128,.122,.039],
      [end-.006,.075,.149-Math.abs(i)*.012,.033,i%2?C.hair:C.shade],
      [end,h,.144-Math.abs(i)**2*.005,.0006,C.hair]],.44);
   }
   for(const s of [-1,1]){
    strand(C.hair,[[s*.096,.136,.064,.03],[s*.116,.038,.083,.029],[s*.112,-.088,.081,.02],[s*.092,-.163,.08,.001,C.tip]],.57);
    strand(gold,[[s*.102,.022,.108,.004],[s*.135,.066,.061,.005],[s*.132,.118,-.03,.003]],.7);
   }
   const s=side?-1:1;
   jewel(gold,s*.133,.047,.079,.023);
   jewel(C.light,s*.133,.047,.092,.013);
   for(let i=0;i<3;i++)strand(i===1?gold:C.trim,[[s*.131,.05,.07,.012],[s*(.146+i*.008),.092,.046-i*.018,.021],[s*(.148+i*.022),.18-i*.037,-.018-i*.036,.001]],.4);
   if(look){
    const k=look.k;
    for(const s of [-1,1]){
     const x=s*.096;
     if(k===0){
      loft(C.hair,[[.12,.072,.064,0,x],[.2,.05,.04,0,x],[.282,.002,.003,0,s*.13]],8);
      strand(0xff93b0,[[x,.154,.061,.037],[s*.124,.254,.021,.002]],.32);
      for(let i=0;i<3;i++)strand(ink,[[s*.07,-.052-i*.011,.103,.002],[s*.156,-.044-i*.022,.117,.001]]);
     }else if(k===1){
      oval(C.hair,x,.24,0,.045,.137,.036);oval(C.trim,x,.255,.022,.027,.101,.018);
     }else if(k===2){
      oval(ink,s*.148,.005,.02,.048,.084,.076);oval(C.trim,s*.157,.007,.044,.041,.066,.062);
      strand(ink,[[s*.154,.018,0,.014],[s*.143,.16,0,.018],[s*.08,.213,0,.017],[0,.22,0,.017]]);
     }else if(k===3){
      strand(C.base,[[x,.13,0,.06],[s*.167,.201,0,.043],[s*.17,.252,.03,.024,C.trim],[s*.135,.297,.05,.001,gold]]);
     }else if(k===4){
      oval(sky,0,.259,0,.079,.075,.07);oval(ink,s*.026,.27,.066,.009,.01,.009);
      oval(0xff8022,0,.247,.079,.013,.013,.027);
     }else if(k===6){
      oval(C.hair,s*.134,.151,0,.087,.088,.078);jewel(gold,s*.151,.16,.08,.038);
      jewel(sky,s*.185,.214,.055,.016);
     }else if(k===8){
      oval(C.trim,x,.187,.034,.063,.064,.062);oval(sky,x,.194,.074,.046,.048,.037);oval(ink,x,.2,.104,.022,.026,.012);
     }
    }
    if(k===5){
     oval(C.base,0,.144,0,.24,.022,.207);
     loft(C.base,[[.15,.15,.14],[.19,.134,.128,0,0,C.trim],[.28,.073,.066,0,.035],[.349,.03,.03,0,.092],[.316,.002,.002,0,.161]]);
     jewel(gold,.16,.297,0,.022);
    }
    if(k===7){
     oval(ink,.05,-.019,.134,.046,.039,.013);jewel(gold,.05,-.019,.15,.012);
     strand(ink,[[-.129,.09,.128,.006],[.05,-.019,.148,.007],[.127,-.056,.094,.005]]);
     loft(C.trim,[[.07,.153,.155],[.127,.154,.152],[.193,.094,.092],[.214,.002,.002]]);
     for(const y of [.13,.2])strand(C.trim,[[.13,.1,0,.035],[.207,y,0,.03],[.264,y-.026,0,.002]]);
    }
    if(k===9){
     loft(gold,[[.153,.123,.121],[.196,.136,.135]]);
     for(let i=-2;i<=2;i++){const x=i*.059,z=.13*Math.cos(i*.54);
      jewel(gold,x,.206,z,i?.036:.05);jewel(C.trim,x,.207,z+.023,.019)}
    }
   }
   if(!look)strand(C.hair,[[0,.164,.003,.021],[.007,.235,-.002,.014],[.046,.246,.005,.009],[.072,.218,.013,.001]]);
  });
  const tail=part(head,({strand,oval,jewel})=>{
   oval(gold,0,0,0,.044,.048,.053);
   for(const s of [-1,1]){
    strand(C.trim,[[0,0,0,.02],[s*.08,.034,-.018,.046],[s*.134,.016,-.04,.004]],.4);
    strand(C.trim,[[s*.015,0,-.01,.025],[s*.071,-.104,-.09,.025],[s*.123,-.266,-.173,.001,C.light]],.24);
   }
   for(const s of [-1,1]){
    strand(C.trim,[[s*.008,.024,-.08,.014],[s*.084,.054,-.123,.035],[s*.157,.002,-.106,.019],[s*.08,-.011,-.12,.026],[s*.01,.014,-.086,.012]],.35);
    strand(gold,[[s*.011,.035,-.124,.005],[s*.085,.067,-.155,.007],[s*.157,.002,-.131,.002]],.6);
    strand(C.trim,[[s*.02,.015,-.14,.015],[s*.08,-.10,-.18,.02],[s*.113,-.218,-.206,.01],[s*.153,-.31,-.18,.001,C.light]],.5);
   }
   jewel(gold,0,.021,-.153,.034);jewel(C.light,0,.021,-.17,.022);
   const length=side?.30:.42;
   for(let i=-2;i<=2;i++){
    strand(C.hair,[[0,.012,-.02,.026],[i*.022,.028,-.095,.041],[i*.03,-.088,-.151,.045],
     [i*.028,-length*.72,-.156,.032,C.shade],[i*.041+.047,-length+.037*Math.cos(i*2),-.219,.001,C.tip]],.67);
   }
   for(const s of [-1,1]){
    strand(sky,[[s*.035,-.006,-.154,.003],[s*.054,-.084,-.176,.005],[s*.044,-.2,-.183,.001]],.5);
   }
  });
  if(look){tail.visible=look.k%3!==0;tail.scale.setScalar(.66+.06*look.j)}
  tail.position.set(0,.092,-.127);
  const limbs=[];
  for(const s of [-1,1]){
   const upper=part(root,({loft})=>{
    loft(C.base,[[0,.059,.061],[.17,.076,.073],[.6,.063,.063],[.69,.057,.056]]);
    loft(C.trim,[[.50,.068,.068],[.63,.066,.066]]);
    loft(gold,[[.62,.067,.067],[.654,.067,.067]]);
    loft(skin,[[.64,.051,.051],[.94,.043,.043],[1.06,.037,.037]]);
   });
   const fore=part(root,({loft})=>{
    loft(C.dark,[[-.085,.001,.001],[-.06,.037,.037],[.11,.051,.051],[.55,.041,.041],[1,.029,.03]]);
    loft(gold,[[.08,.052,.052],[.113,.052,.052]]);
    loft(C.trim,[[.73,.04,.04],[.91,.036,.036]]);
    loft(sky,[[.78,.039,.039],[.82,.039,.039]]);
   });
   const hand=part(root,({oval})=>{
    oval(C.dark,0,0,0,.041,.057,.04);
    for(let i=0;i<4;i++)oval(skin,.011,(i-1.5)*.019,.024,.031,.011,.019,8,5);
    oval(skin,-.029,.024,.012,.016,.029,.02);
   });
   const thigh=part(root,({loft})=>{
    loft(C.dark,[[0,.072,.068],[.24,.085,.083],[.97,.055,.055],[1.08,.047,.047]]);
    loft(C.base,[[.19,.089,.087],[.46,.08,.079]]);
    loft(gold,[[.42,.082,.082],[.45,.081,.081]]);
   });
   const shin=part(root,({loft})=>{
    loft(C.dark,[[-.10,.001,.001],[-.07,.047,.047],[.09,.061,.061],[.38,.056,.056],[1,.035,.035]]);
    loft(C.base,[[.47,.056,.056],[.92,.043,.043]]);
    loft(C.trim,[[.52,.056,.056],[.58,.055,.055]]);
    loft(gold,[[.84,.047,.047],[.87,.047,.047]]);
   });
   const shoe=part(root,({oval,loft})=>{
    oval(C.base,0,.009,.04,.065,.055,.133);
    loft(sky,[[-.043,.065,.135,.041],[-.016,.068,.139,.041]]);
    oval(C.trim,0,.049,.078,.058,.014,.031);
   });
   limbs.push({s,upper,fore,hand,thigh,shin,shoe});
  }
  const shade=new T.Mesh(new T.CircleGeometry(1,24),new T.MeshBasicMaterial({color:0x0a1331,transparent:true,opacity:.34,depthWrite:false}));
  shade.rotation.x=-PI/2;shade.scale.set(.47,.23,1);root.add(shade);
  return {root,body,hips,head,tail,limbs,shade,side,step:0,vx:0,vz:0};
 }
 const grip=new V(),shoulder=new V(),joint=new V(),elbow=new V(),hip=new V(),knee=new V(),ankle=new V();
 const axis=new V(),bend=new V(),delta=new V(),torsoUp=new V();
 function link(mesh,a,b){
  const d=delta.subVectors(b,a);
  mesh.position.copy(a);mesh.scale.y=Math.max(.0001,d.length());
  mesh.quaternion.setFromUnitVectors(up,d.normalize());
 }
 function hinge(out,a,b,direction,length){
  const d=axis.subVectors(b,a).length();
  axis.normalize();
  direction.addScaledVector(axis,-direction.dot(axis)).normalize();
  out.copy(a).lerp(b,.5).addScaledVector(direction,Math.sqrt(Math.max(.001,length*length-d*d*.25)));
 }
 // The same simulation-time curve drives live play and sampled replays.
 // Negative time is preparation. At zero the blade is at the real contact.
 const motion={},swingQ=new T.Quaternion(),swingEuler=new T.Euler();
 const axisInBlade=new V(),smooth=(lo,hi,t)=>T.MathUtils.smoothstep(t,lo,hi);
 function opponentStroke(bat,ball,path,elapsed,index){
  let strike=path.strike,time=elapsed,carry=1;
  if(!strike&&path.previousStrike){
   const age=path.sinceStrike+elapsed;
   if(age<.26&&elapsed<.065){
    strike=path.previousStrike;time=age;carry=1-smooth(0,.065,elapsed);
   }
  }
  if(!strike){
   if(path.side!==0||index<0||index+1>=path.count)return null;
   const dt=path.times[index+1]-path.times[index];
   const a=path.attr.array;
   const dz=a[index*3+2]-a[index*3+5];
   if(dt<=0||dz<=0||ball.z<bat.position.z-.06)return null;
   // Use only the visible approach and the receiver's current position.
   time=-Math.max(0,ball.z-bat.position.z-.054)*dt/dz;
  }
  if(time<-.25||time>=.26)return null;
  const x=strike?.x??bat.position.x,y=strike?.y??bat.position.y,z=strike?.z??bat.position.z;
  // The right-handed opponent faces +Z. Their forehand is on screen left.
  const fore=1-smooth(-.24,.035,x);
  const power=clamp(((strike?.speed||9)-4)/16,0,1);
  const compact=1-.48*smooth(-1.34,-.36,z);
  const start=smooth(-.25,-.09,time);
  const recovery=1-smooth(.068,.26-.054*power,time);
  const weight=start*recovery*carry;
  if(weight<=0)return null;
  const load=1-smooth(-.095,.015,time);
  const finish=smooth(-.012,.079,time);
  const hipLoad=1-smooth(-.122,-.012,time);
  const hipFinish=smooth(-.044,.052,time);
  const turn=lerp(.16+.43*load-.48*finish,.115-.88*load+.66*finish,fore);
  const hips=lerp(.08+.23*hipLoad-.20*hipFinish,.06-.45*hipLoad+.32*hipFinish,fore);
  const strength=compact*(strike?.serve ? .68 : 1);
  motion.weight=weight;
  motion.fore=fore;
  motion.load=load;
  motion.finish=finish;
  motion.turn=turn*strength;
  motion.hips=hips*strength;
  motion.shift=lerp(.044*hipLoad-.048*hipFinish,-.095*hipLoad+.105*hipFinish,fore)*strength;
  motion.depth=Math.abs(z);
  motion.stance=x+lerp(-.30,.56,1-smooth(-.47,.39,x))*compact;
  // Hold the contact anchor as the physical CPU starts its recovery.
  // A network opponent already supplies their real racket path.
  const liveRemote=path.remote;
  if(!liveRemote){
   const draw=time<0?Math.sin(Math.min(1,-time/.085)*PI*.5):0;
   const release=time>0?Math.sin(Math.min(1,time/.084)*PI*.5):0;
   const arc=weight*strength;
   const lift=lerp(.135,.228,fore)+power*.085;
   const high=smooth(.30,.50,y);
   bat.position.x=lerp(bat.position.x,x,weight)+arc*lerp(.073*draw-.235*release,-.155*draw+.36*release,fore);
   bat.position.y=lerp(bat.position.y,y,weight)+arc*((.19*high-.065)*draw+lift*release);
   bat.position.z=lerp(bat.position.z,z,weight)+arc*lerp(-.14*draw+.17*release,-.245*draw+.144*release,fore);
   if(bat.position.z> -1.48)bat.position.y=Math.max(bat.position.y,Math.min(y,.208));
   swingEuler.set(.29*release-.15*draw,lerp(-1,1,fore)*(.51*draw-.39*release),0,'YXZ');
   bat.quaternion.multiply(swingQ.setFromEuler(swingEuler).slerp(identity,1-arc));
  }
  // Roll the handle towards the wrist, independently of the blade normal.
  const roll=lerp(-1.14+.33*load-.15*finish,1.03+.28*load-.49*finish,fore);
  axisInBlade.set(Math.sin(roll),-Math.cos(roll),0).applyQuaternion(swingQ.copy(bat.quaternion).invert());
  const grip=bat.userData.grip,angle=Math.atan2(axisInBlade.x,-axisInBlade.y);
  const diff=angle-grip.rotation.z;
  grip.rotation.z+=weight*Math.atan2(Math.sin(diff),Math.cos(diff));
  return motion;
 }
 const identity=new T.Quaternion();

 function pose(a,bat,dt,now,ball,show,stroke=null){
  const {root,body,head,tail,side}=a;
  if(!show){root.visible=false;return}
  const facing=side?-1:1;
  const handle=bat.userData.grip;
  handle.localToWorld(grip.set(0,-.242,0));
  // Follow with the legs, reach with the arm. The rear foot stays beyond
  // the end line when leaning forward for a very short ball.
  const w=stroke?.weight||0;
  const depth=lerp(Math.abs(bat.position.z),stroke?.depth??0,w),stretch=clamp((1.32-depth)/1.15,0,1);
  const gx=grip.x*facing,lateral=bat.position.x*facing;
  const offset=side?clamp(.23+lateral*.62,-.19,.46)
    :lerp(-.18,.41,T.MathUtils.smoothstep(lateral,-.32,.045));
  // The feet track the hitting zone, not the arcing racket head.
  const tx=lerp((gx-lerp(offset,.35,stretch**3))*facing,stroke?.stance??0,w);
  const tz=facing*Math.max(1.74,depth+.53),follow=1-Math.exp(-dt*14);
  const oldX=root.position.x,oldZ=root.position.z;
  if(!root.visible||dt>.14){root.position.set(tx,0,tz);a.vx=a.vz=0;}
  else{
   root.position.x=tx+clamp((oldX-tx)*(1-follow),-.105,.105);
   root.position.z=tz+clamp((oldZ-tz)*(1-follow),-.105,.105);
   const k=1-Math.exp(-dt*14);
   a.vx=lerp(a.vx,clamp((root.position.x-oldX)*facing/Math.max(.001,dt),-3,3),k);
   a.vz=lerp(a.vz,clamp((root.position.z-oldZ)*facing/Math.max(.001,dt),-3,3),k);
  }
  root.visible=true;
  const speed=Math.hypot(a.vx,a.vz),stride=clamp(speed*.65,0,1);
  a.step+=dt*Math.min(20,speed*11);
  root.updateMatrixWorld(true);root.worldToLocal(grip);
  const breathing=.007*Math.sin(now*.003+side);
  const low=clamp((.31-bat.position.y)*2.9,0,1);
  const lean=.30+.93*stretch+.075*low+w*(.09*(stroke?.load||0)-.085*(stroke?.finish||0));
  body.position.set(0,.033-.041*low+.132*stretch+breathing+.023*stride*Math.cos(2*a.step),.46*stretch);
  const twist=clamp((grip.x+.14)*.74,-.24,.42);
  const turn=lerp(twist*(1-stretch)+.28*stretch,stroke?.turn??0,w);
  const pelvis=lerp(turn,stroke?.hips??0,w);
  if(w){
   body.position.x+=stroke.shift*w;
   body.position.y+=w*(.046*stroke.finish-.054*stroke.load);
  }
  body.rotation.set(lean,turn,clamp(a.vx*.037,-.12,.12)-w*(stroke?.shift||0)*.85,'YXZ');
  a.hips.rotation.y=pelvis-turn;
  body.scale.y=1+.19*stretch;
  // Bring the shoulder forward for a reach without stretching the arm.
  shoulder.set(-.18,.354*body.scale.y,0).applyQuaternion(body.quaternion).add(body.position);
  delta.subVectors(grip,shoulder);
  const excess=delta.length()-.69;
  if(excess>0)body.position.addScaledVector(delta,excess/(excess+.69));
  const endLine=Math.abs(root.position.z)-1.37;
  body.position.z=Math.min(body.position.z,endLine+.054);
  torsoUp.set(0,.577*body.scale.y,0).applyQuaternion(body.quaternion);
  head.position.copy(body.position).add(torsoUp);
  const gaze=(ball.x-root.position.x)*-facing;
  head.rotation.set(.08+stretch*.16+clamp((head.position.y-ball.y)*.22,-.24,.14),clamp(gaze*.45,-.48,.48),a.vx*.028,'YXZ');
  tail.rotation.set(.10+a.vz*.10+.05*Math.sin(now*.005),a.vx*.14-w*turn*.33,.12*Math.sin(now*.004)+a.vx*.20+w*turn*.19);
  a.shade.position.set(0,-.761,0);
  for(const limb of a.limbs){
   const {s,upper,fore,hand,thigh,shin,shoe}=limb;
   shoulder.set(s*.18,.354*body.scale.y,0).applyQuaternion(body.quaternion).add(body.position);
   if(s<0){
    joint.copy(grip);
    hand.quaternion.copy(root.quaternion).invert().multiply(bat.quaternion).multiply(handle.quaternion);
   }else{
    joint.set(.335,.246+breathing,.17-.24*stretch);
    if(w){
     joint.x+=w*(.08*stroke.load-.075*stroke.finish);
     joint.y+=w*(.08*stroke.load-.055*stroke.finish);
     joint.z-=w*.12*stroke.finish;
    }
    joint.applyQuaternion(body.quaternion).add(body.position);
    hand.rotation.set(.37,0,-.27);
   }
   // Protract the striking shoulder for the final few centimetres.
   if(s<0){
    delta.subVectors(joint,shoulder);
    const reach=delta.length();
    if(reach>.72)shoulder.addScaledVector(delta,Math.min(.094,reach-.72)/reach);
   }
   bend.set(s*.82,-1,-.32);
   if(w&&s<0){
    // Backhand leads with the elbow, forehand opens from the right hip.
    bend.x-=w*.48*stroke.fore;
    bend.z+=w*((1-stroke.fore)*1.55-.34*stroke.load);
    bend.y+=w*.55*stroke.finish;
   }
   hinge(elbow,shoulder,joint,bend,.325);
   link(upper,shoulder,elbow);link(fore,elbow,joint);hand.position.copy(joint);
   hip.set(s*.085,-.064,0).applyAxisAngle(up,pelvis*w).add(body.position);
   hip.z=Math.min(hip.z,endLine-.055);
   const beat=s*Math.sin(a.step),lift=stride*Math.max(0,s*Math.cos(a.step));
   ankle.set(s*.238-beat*a.vx*.043,-.719+lift*.081,s*.094-beat*a.vz*.063+.12*stretch*s);
   if(w){
    ankle.z+=s*w*(.065*stroke.fore-.046*(1-stroke.fore));
    if(s<0)ankle.y+=.042*w*stroke.finish*stroke.fore;
   }
   hinge(knee,hip,ankle,bend.set(s*.41+pelvis*w*.5,0,1),.411);
   knee.z=Math.min(knee.z,endLine-.086);
   link(thigh,hip,knee);link(shin,knee,ankle);
   shoe.position.copy(ankle);shoe.rotation.set(lift*.26+(s<0 && w ? .18*stroke.finish : 0),s*.32+pelvis*w*.32,0);
  }
 }
 const near=make(0);let far=make(1);
 const dots=new T.InstancedMesh(new T.SphereGeometry(1,8,5),new T.MeshBasicMaterial({color:0xbfffff}),6);
 dots.frustumCulled=false;
 const guide=new T.Group(),mark=new T.Object3D();
 function ring(r1,r2,color,opacity){
  const mesh=new T.Mesh(new T.RingGeometry(r1,r2,36),new T.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,side:T.DoubleSide}));
  mesh.rotation.x=-PI/2;guide.add(mesh);
 }
 ring(.103,.142,0x092545,.82);ring(.112,.128,0x55fff2,1);ring(0,.024,0xffffff,1);
 const rails=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial({color:0x70ffee}),4);
 rails.frustumCulled=false;
 // Fixed depth marks make forward/back motion legible in perspective.
 const scale=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial({color:0xe1ffff,transparent:true,opacity:.48}),24);
 let tick=0;
 for(const s of [-1,1])for(let i=0;i<12;i++){
  mark.position.set(s*.864,.006,.17+i*.20);
  mark.scale.set(i===6?.115:i%3===0?.068:.033,.004,.011);
  mark.updateMatrix();scale.setMatrixAt(tick++,mark.matrix);
 }
 scale.computeBoundingSphere();
 scene.add(guide,dots,rails,scale);
 function depthCue(bat,on){
  guide.visible=dots.visible=rails.visible=scale.visible=on;
  if(!on)return;
  const {x,y,z}=bat.position;
  guide.position.set(x,.009,z);
  for(let i=0;i<6;i++){
   mark.position.set(x,.012+(y-.012)*(i+1)/7,z);
   mark.scale.setScalar(.009);mark.updateMatrix();dots.setMatrixAt(i,mark.matrix);
  }
  dots.instanceMatrix.needsUpdate=true;
  // Paired ticks follow the paddle on a fixed plane, even behind the table.
  for(let i=0;i<4;i++){
   const side=i<2?-1:1;
   mark.position.set(side*(i%2?.87:.748),.011,z);
   mark.scale.set(i%2?.105:.065,.008,i%2?.021:.038);
   mark.updateMatrix();rails.setMatrixAt(i,mark.matrix);
  }
  rails.instanceMatrix.needsUpdate=true;
 }
 function project(out,position,camera,r){
  out.copy(position).project(camera);
  out.x*=camera.aspect*.5;out.y*=.5;
  out.z=r*camera.projectionMatrix.elements[5]*.5/Math.max(.1,-delta.copy(position).applyMatrix4(camera.matrixWorldInverse).z);
 }
 function update(player,cpu,ball,camera,renderer,dt,now,active,replay,path=null,time=0,index=-1){
  pose(near,player,dt,now,ball,active&&replay&&player.visible);
  const stroke=active&&cpu.visible&&path?opponentStroke(cpu,ball,path,time,index):null;
  pose(far,cpu,dt,now,ball,active&&cpu.visible,stroke);
  depthCue(player,active&&!replay&&player.visible);
  if(!active)return;
  renderer.getDrawingBufferSize(view);
  project(focus,ball,camera,.108);project(blade,player.position,camera,.245);
  if(replay)blade.set(10,10,1);
  return far.root.visible?far.head:null;
 };

 // Pose in court coordinates, then move the pair to the presentation area.
 update.warmup=(id,bat,side)=>{
  const a=make(1,roster[id]),rig=new T.Group(),look=new V(0,.6,0);
  focus.set(10,10,1);blade.set(10,10,1);view.set(1000,1000);
  scene.add(rig);rig.add(a.root,bat);
  return {
   tick(t,spacing){
    const beat=Math.sin(t*9+side*1.4),pump=(1+beat)*.5;
    const hop=Math.max(0,1-((t-(side<0?2.18:3.18))/.35)**2);
    const wobble=Math.sin(t*28)*Math.exp(-Math.max(0,t-2.53)*3)*(t>2.53&&side<0?1:0);
    const stare=side>0&&t>2&&t<2.95;
    bat.position.set(-.41+.08*beat,.34+.33*pump+.22*hop,-1.52);
    bat.rotation.set(.12,.1,.48-.85*pump);
    pose(a,bat,.2,t*1000,look,true);
    a.head.rotation.y=stare?-.86:-side*.28;
    a.head.rotation.z=stare?.32:wobble*.42;
    a.head.rotation.x+=.16*beat;
    rig.rotation.set(0,-side*.32,.055*beat+.24*wobble+side*.19*hop);
    rig.position.copy(a.root.position).applyQuaternion(rig.quaternion).negate();
    rig.position.x+=side*spacing;rig.position.y+=.045*pump+.27*hop;rig.position.z-=4.28;
   },
   dispose(){
    scene.remove(rig);rig.traverse(o=>o.geometry?.dispose());
    bat.traverse(o=>o.material?.dispose());a.shade.material.dispose();
   }
  };
 };
 update.portrait=(id,bat,renderer,canvas,right)=>{
  const actor=make(1,roster[id]),stage=new T.Scene(),camera=new T.OrthographicCamera(-.89,.89,.89,-.89,.1,10);
  const old=renderer.getViewport(new T.Vector4()),pos=bat.position.clone(),rot=bat.quaternion.clone(),visible=bat.visible,parent=bat.parent;
  const f=focus.clone(),b=blade.clone(),size=view.clone();
  try{
   stage.add(actor.root,bat,new T.HemisphereLight(0xffffff,0xbccaff,2));
   bat.visible=true;bat.position.set(-.39,.56,-1.5);bat.rotation.set(.2,0,.5);
   pose(actor,bat,.2,0,new V(0,.6,0),true);
   const target=actor.root.position.clone();target.y=.16;
   camera.position.copy(target);camera.position.z+=3;camera.position.x+=right?1:-1;camera.lookAt(target);
   renderer.getDrawingBufferSize(view);focus.set(10,10,1);blade.set(10,10,1);
   const side=Math.min(view.x,view.y,512);
   renderer.setViewport(0,0,side/renderer.getPixelRatio(),side/renderer.getPixelRatio());
   renderer.render(stage,camera);
   canvas.getContext('2d').drawImage(renderer.domElement,0,view.y-side,side,side,0,0,512,512);
  }finally{
   renderer.setViewport(old);focus.copy(f);blade.copy(b);view.copy(size);
   parent.add(bat);bat.position.copy(pos);bat.quaternion.copy(rot);bat.visible=visible;bat.updateMatrixWorld(true);
   actor.root.traverse(o=>o.geometry?.dispose());actor.shade.material.dispose();
  }
 };
 update.roster=roster;
 update.select=id=>{
  if(!roster[id])return;
  const old=far;
  far=make(1,roster[id]);
  scene.remove(old.root);
  old.root.traverse(o=>o.geometry?.dispose());
  old.shade.material.dispose();
 };
 return update;
}
