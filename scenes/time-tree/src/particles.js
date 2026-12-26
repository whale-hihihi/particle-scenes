const globals = `#version 300 es
precision highp float;
uniform float t, focal, strength, shutter;
uniform vec3 eye,side,up,front;
uniform vec2 res;
uniform sampler2D grain;
float sat(float a){return clamp(a,0.,1.);}
float sq(float x){return x*x;}
float hump(float x){return exp(-x*x);}
float noise(vec2 p){return textureLod(grain,p,0.).r;}
vec3 view(vec3 p){
 vec3 d=p-eye;
 return vec3(dot(d,side),dot(d,up),dot(d,front));
}
vec4 project(vec3 v){
 return vec4(2.*v.xy*focal/res,v.z-.08,v.z);
}
float nearPass(float s){
 return (1.-smoothstep(10.,16.,length(eye.xz)))*smoothstep(7.1,8.28,s)*(1.-smoothstep(10.95,12.46,s));
}
// Both rounds fire on a shared cue regardless of the branch's world coordinates.
const float OPEN=3.91, RETURN=21.80;
float sinceCue(float s){ return s-(s<18.?OPEN:RETURN); }
float ignition(float s,float seed){
 float stop=s<18.?smoothstep(12.5,16.8,s+1.7*seed):smoothstep(26.8,29.96,s+1.21*seed);
 return smoothstep(0.,.09,sinceCue(s))*(1.-stop)*(s<18.?1.:1.33);
}
`;
const sparkFS =
  globals +
  `
in vec3 light;
in vec2 params;
out vec4 frag;
void main(){
 vec2 p=2.*gl_PointCoord-1.;
 float d=dot(p,p);
 if(d>1.) discard;
 float b=params.x;
 float shape=exp(-d*mix(9.,3.4,b))+.102*exp(-d*3.);
 if(params.y>.5){
   vec2 q=abs(p);
   shape=exp(-d*100.)+.18*exp(-d*11.)+
     .36*exp(-40.*min(q.x,q.y)-3.9*length(q))+
     .12*exp(-48.*abs(q.x-q.y)-6.*length(q));
 }
 frag=vec4(light*shape*(1.-smoothstep(.64,1.,d)),1.);
}
`;
const starsVS =
  globals +
  `
layout(location=0) in vec4 coord;
layout(location=1) in vec4 hue;
layout(location=2) in vec4 info;
out vec3 light;
out vec2 params;
void main(){
 vec3 p=coord.xyz;
 float k=coord.w, rnd=info.y, phi=rnd*6.2832, id=info.w;
 vec3 c=hue.rgb;
 float power=info.x, s=hue.w, time=t;
 float surge=hump((t-21.62)*1.87);
 float h=length(p.xz);
 if(k<2.5){
   float u=clamp((p.y+.6)/10.6,0.,1.);
   float path=(k>1.5?(info.z-1.)*.155:(.74*u+.26*h/8.6));
   float sh=sin(1.2*t+phi);
   float wave=hump((path-.41*(t-.4))*10.);
   float wave2=hump((path-.26*(t-12.3))*10.);
   float wave3=hump((path-.59*(t-19.56))*7.);
   float tw=.73+.27*sin(t*(2.3+3.3*id)+phi);
   float extra=max(wave,max(wave2,wave3));
   float wake=mix(.345,1.,smoothstep(-.32,.06,.43*t-path))*(1.-.655*smoothstep(29.2+u,31.95,t));
   power*=wake*tw*(1.+extra*1.6+surge*.44);
   if(k<.5){
     float v=sin(2.6*p.z+1.9*p.x+.53*p.y-t*1.5);
     p+=vec3(.066*cos(t*.91+p.y*.68+p.z),.058*sh+.073*v,.06*sin(t*.7+p.x))*(.5+u);
     c=mix(c,vec3(.2,.78,1.),.54*extra+.16*surge);
     power*=(.9+.45*v)*(1.-.64*smoothstep(15.,17.4,t)*(1.-smoothstep(19.9,21.1,t)));
     // The crown inhales, releases a cloud of stars and recollects them.
     float lift=smoothstep(17.8,21.3,t)*(1.-smoothstep(21.3,25.6,t));
     vec3 dir=normalize(p-vec3(0.,3.5,0.));
     p+=dir*lift*(.18+.36*id+pow(rnd,8.)*2.8);
   }else{
     p.z+=.024*sin(p.x*2.3+t+phi)*info.z;
     c=mix(c,vec3(.99,.78,.44),.56*extra);
     power*=1.16;
   }
   float flash=pow(max(0.,sin(6.*t+phi*13.)),18.)*smoothstep(.86,.999,id);
   power*=1.+2.9*flash;
 }else if(k<3.5){
   p+=vec3(.76*sin(phi+t*.44+p.y),.93*cos(t*.53+phi),.64*cos(.7*t+p.x));
   power*=(.27+.24*sin(phi+1.33*t))*(1.+1.3*surge);
 }else if(k<4.5){
   power*=.12+.085*sin(t*2.3+phi);
 }else{
   power*=(.32+.13*sin(t*3.+phi))*smoothstep(10.,25.,distance(eye,p));
 }
 vec3 v=view(p);
 if(v.z<.1){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;return;}
 float px=s*focal/v.z*(k<.5?.625:k<2.5?.678:k<3.5?.71:.89);
 if(k<2.5)power*=(k<.5?.5:k<1.5?.46:.55)*mix(1.,1.35,smoothstep(1.,2.,res.y/res.x));
 float blur=max(.0,(4.7-v.z)*.16);
 float d=mix(px,px*2.1,blur);
 float hero=float(id>.983&&power>.196&&k<3.5&&s>.02);
 float size=clamp(2.6*d,1.3,35.)*(1.+hero*4.2);
 gl_PointSize=min(148.,size);
 float lum=clamp(px*px*1.38*sq(1040./min(res.y,res.x/1.32)),.08,1.56)*mix(1.,.12,blur);
 light=(1.-.57*nearPass(t))*c*power*lum*smoothstep(.16,1.58,v.z)*(1.+hero*1.3);
 params=vec2(blur,hero);
 gl_Position=project(v);
}
`;

const jetVS =
  globals +
  `
layout(location=0) in vec4 root;
layout(location=1) in vec4 velocity;
layout(location=2) in vec4 data;
out vec3 radiance;
out vec2 uv;
out float twinkle;
vec3 ballistic(float age,vec3 vel,float seed,float shift,float phase,float blaze){
 float a=age;
 float drag=(1.-exp(-1.84*a))*.55;
 vec3 p=vec3(vel.x*drag,-vel.y*a-1.82*a*a,vel.z*drag);
 p.x+=a*a*(.13+.18*sin(phase+shift))+.022*a*sin(24.*a+seed);
 p.z+=a*.031*cos(21.*a+seed);
 return root.xyz+p*blaze;
}
void main(){
 float shift=root.w*6.2832, rnd=data.y, phase=rnd*32.;
 float flock=step(.43,fract(rnd*137.42));
 float cycle=mix(1.91+fract(rnd*47.)*.64,1.35+root.w*.85+.12*data.x,flock);
 float delay=fract(rnd*98.64);
 float phase0=cycle*rnd+root.w;
 float relative=sinceCue(t);
 // Leave a small secondary spray behind the front row, so a synchronized
 // opening still trails into falling gold while the next pulse builds.
 float afterglow=step(.70,fract(rnd*671.237));
 float age=mod(mix(t+phase0,relative-.012-.365*delay-.55*afterglow,flock),cycle);
 float born=t-age, kind=data.w;
 float amp=ignition(born,root.w);
 float duration=velocity.w*(.92+.16*sin(4.7*born+shift)+.09*sin(9.2*born-shift));
 duration*=.9+.11*sin(shift+born*1.41);
 duration=mix(duration,.47+.49*fract(37.89*rnd)+.15*root.w,flock);
 float life=age/duration;
 if(amp<.012||life>1.){gl_Position=vec4(2.,2.,2.,1.);return;}
 float strong=smoothstep(20.,22.,born);
 float blaze=(.83+.09*sin(shift+born*2.3))*(1.+.12*strong);
 vec3 vel=velocity.xyz;
 vel.y=mix(vel.y,1.08+1.55*fract(rnd*314.5),flock);
 vel.xz*=1.+.28*flock;
 vel.x+=.115*sin(4.*born+shift)+.047*cos(12.*born);
 vel.z+=.10*sin(3.6*born-shift);
 float sparkle=float(kind>1.5);
 float hot=float(kind>.5&&kind<1.5);
 float dt=min(age,shutter*mix(.056+hot*.028+flock*.017,.007,sparkle)*(1.-.22*smoothstep(.27,.89,life)));
 vec3 p=view(ballistic(age,vel,phase,shift,born,blaze));
 vec3 last=view(ballistic(age-dt,vel,phase,shift,born,blaze));
 if(min(p.z,last.z)<.12){gl_Position=vec4(2.,2.,2.,1.);return;}
 vec2 a=focal*last.xy/last.z, b=focal*p.xy/p.z;
 float width=clamp((.012+hot*.009+sparkle*.005+.004*flock)*focal/p.z,.57,13.);
 vec2 dir=normalize(b-a+vec2(.001,.001));
 vec2 ortho=vec2(-dir.y,dir.x);
 vec2 pos=vec2(float(gl_VertexID/2),float(gl_VertexID%2)*2.-1.);
 float ext=width*.94;
 vec2 screen=mix(a-dir*ext,b+dir*ext,pos.x)+ortho*width*pos.y;
 gl_Position=vec4(2.*screen/res,0.,1.);
 uv=pos;
 float heat=clamp(.15+life*.68+(age-.36)*.30-.14*hot-.055*flock+.14*sin(phase),0.,1.);
 vec3 color=mix(vec3(1.,.476,.057),vec3(1.,.254,.008),smoothstep(0.,.54,heat));
 color=mix(color,vec3(1.,.056,.004),smoothstep(.39,1.,heat));
 float tail=pow(1.-life,.72);
 float pulse=mix(.73,.58+.41*sin(8.*born+shift),smoothstep(.45,1.25,relative));
 float light=amp*mix(.62,1.,smoothstep(.47,.95,relative))*data.z*(.59+hot*1.32+sparkle*1.34)*(pulse+.31);
 float spark=pow(max(0.,sin(t*17.+phase*38.)),8.);
 light*=mix(1.,.12+spark*3.6,sparkle);
 radiance=color*light*tail*(1.+.74*flock)*smoothstep(.12,1.01,p.z)*(1.-nearPass(t)*.53*smoothstep(1.7,4.2,p.z))*(1.0-.17*strong);
 twinkle=sparkle;
}
`;
const jetFS =
  globals +
  `
in vec3 radiance;
in vec2 uv;
in float twinkle;
out vec4 frag;
void main(){
 float val=exp(-4.8*sq(uv.y))*smoothstep(.0,.48,uv.x)*(1.-smoothstep(.76,1.,uv.x));
 frag=vec4(radiance*val,1.);
}
`;
const wispVS =
  globals +
  `
layout(location=0) in vec4 root;
layout(location=1) in vec4 spec;
uniform float fog;
out vec2 uv;
out vec3 light;
out vec2 rnd;
void main(){
 vec3 p=root.xyz;float seed=root.w;
 float power=ignition(t-fog*.29,seed);
 float age=sinceCue(t);
 float glint=.62*hump((age-.107)*9.)+.19*pow(max(0.,sin(6.3*t+seed*53.)),6.);
 if(fog>.5){
    p.y-=.46+seed*.56+.37*sin(4.*seed+t);
    p.x+=.27*sin(t*.75+seed*70.);
 }
 vec3 v=view(p);
 if(v.z<.18||power<.02){gl_Position=vec4(2.,2.,2.,1.);return;}
 float size=mix(.28+glint*.28,.96+seed*1.05,fog);
 uv=vec2(float(gl_VertexID/2),float(gl_VertexID%2))*2.-1.;
 float px=min(size*focal/v.z,res.y*1.4);
 gl_Position=vec4(2.*(focal*v.xy/v.z+uv*px)/res,0.,1.);
 rnd=vec2(seed,spec.y);
 light=vec3(1.,.145,.014)*power*spec.y*smoothstep(.28,1.55,v.z)*(fog>.5?.014:(.34+glint*.84));
}
`;
const wispFS =
  globals +
  `
uniform float fog;
in vec2 uv;
in vec3 light;
in vec2 rnd;
out vec4 frag;
void main(){
 float r=dot(uv,uv);
 if(r>1.)discard;
 if(fog>.5){
   vec2 p=uv*.075+rnd.xy+vec2(-.005*t,-.008*t);
   float n=noise(p*.34)+.6*noise(p)+.32*noise(p*2.8)+.24*noise(p*6.7);
   frag=vec4(light*exp(-3.65*r)*smoothstep(.53,1.85,n)*(1.-r),1.);
 }else{
   float x=abs(uv.x),y=abs(uv.y);
   frag=vec4(light*(exp(-15.*r)+exp(-210.*y-5.*x)*1.28+vec3(3.,5.,9.)*exp(-640.*r)),1.);
 }
}
`;
// A comet of fine grains acts as a guide between the trunk and the crown.
const cometVS =
  globals +
  `
layout(location=0) in vec4 data;
layout(location=1) in vec4 aux;
out vec3 light;
out vec2 params;
void main(){
 float tail=data.x,k=data.y;
 float clock=t+.13-k*.22;
 if(clock>6.5 && clock<11.){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;return;}
 float q=clock>10.?clock-11.:clock;
 float u=q-tail*1.72;
 float a=k*1.57+u*2.73;
 float rad=3.27-.45*u, y=-.44+.164*u*u;
 float dim=smoothstep(.0,1.,u)*(1.-smoothstep(3.35,5.5,q));
 if(clock>10.){
    rad=1.21+.08*u+.47*sin(u*2.2);
    a=k*1.57+u*1.85;
    y=(-.05+u*1.38);
    dim=smoothstep(.0,1.4,u)*(1.-smoothstep(7.,9.6,q));
    rad+=smoothstep(3.45,7.1,u)*4.12;
 }
 vec3 p=vec3(rad*sin(a),y,rad*cos(a));
 p+=vec3(data.z,data.w,aux.x-.5)*(.019+tail*tail*.7);
 vec3 v=view(p);
 if(v.z<.16||dim<=0.){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;return;}
 float size=clamp(.037*focal/v.z,1.7,35.);
 gl_PointSize=size;
 gl_Position=project(v);
 light=mix(vec3(.08,.66,1.),vec3(1.,.84,.47),step(1.5,k))*(1.-tail)*dim*(.052+aux.z*.142)*smoothstep(.22,1.,v.z);
 params=vec2(.08,0.);
}
`;
