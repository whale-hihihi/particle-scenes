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
const float FIRE=16.25;
float ignition(float time,float phase){
 return smoothstep(FIRE,FIRE+.43,time)*(1.-smoothstep(29.65,31.93,time));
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
layout(location=3) in vec4 eventTime;
out vec3 light;
out vec2 params;
void main(){
 vec3 p=coord.xyz;
 float k=coord.w, rnd=info.y, phi=rnd*6.2832, id=info.w;
 vec3 c=hue.rgb;
 float power=info.x, s=hue.w, time=t;
 float surge=hump((t-16.16)*2.76);
 float h=length(p.xz);
 if(k<2.5){
   float u=clamp((p.y+.6)/10.6,0.,1.);
   float age=t-eventTime.x;
   if(age<0.){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;return;}
   float sh=sin(1.2*t+phi);
   float unfurl=1.-smoothstep(0.,k<.5?.58:.32,age);
   float wave=hump((age-.20)*4.1);
   float sap=hump((u-.161*(t-5.3))*10.);
   float extra=max(wave,sap*.42);
   float tw=.81+.19*sin(t*(2.3+3.3*id)+phi);
   float wake=smoothstep(0.,.18,age);
   if(k<.5){
      p.xz*=1.-.076*unfurl;
      p.y-=.48*unfurl;
   }else{
      p.xz*=1.-.12*unfurl;
      p.y-=.08*unfurl;
   }
   power*=wake*tw*(1.+extra*(k<.5?1.34:4.1)+surge*.85);
   float night=smoothstep(15.9,18.,t);
   power*=1.-night*(k<.5?.55:k<1.5?.69:.745);
   power*=1.-.48*smoothstep(11.,13.,t)*(1.-smoothstep(15.5,17.,t));
   if(k<.5){
     float v=sin(2.6*p.z+1.9*p.x+.53*p.y-t*1.5);
     p+=vec3(.066*cos(t*.91+p.y*.68+p.z),.058*sh+.073*v,.06*sin(t*.7+p.x))*(.5+u);
     c=mix(c,vec3(.2,.78,1.),.54*extra+.16*surge);
     power*=(.94+.24*v)*(1.-.44*smoothstep(12.,13.7,t)*(1.-smoothstep(15.9,17.,t)));
     // The crown inhales, releases a cloud of stars and recollects them.
     float lift=smoothstep(16.,16.72,t)*(1.-smoothstep(16.72,19.09,t));
     vec3 dir=normalize(p-vec3(0.,3.5,0.));
     p+=dir*lift*(.18+.36*id+pow(rnd,8.)*2.8);
   }else{
     p.z+=.024*sin(p.x*2.3+t+phi)*info.z;
     c=mix(c,vec3(.71,.95,1.),.76*extra);
     power*=1.04;
   }
   float flash=pow(max(0.,sin(6.*t+phi*13.)),18.)*smoothstep(.86,.999,id);
   power*=1.+2.9*flash;
 }else if(k<3.5){
   p+=vec3(.76*sin(phi+t*.44+p.y),.93*cos(t*.53+phi),.64*cos(.7*t+p.x));
   power*=(.16+.12*sin(phi+1.33*t))*smoothstep(.5,4.,t)*(1.-smoothstep(19.,23.,t))*(1.+1.3*surge);
 }else if(k<4.5){
   power*=.07+.038*sin(t*2.3+phi);
 }else{
   power*=(.32+.13*sin(t*3.+phi))*smoothstep(10.,25.,distance(eye,p));
 }
 vec3 v=view(p);
 if(v.z<.1){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;return;}
 float px=s*focal/v.z*(k<.5?.629:k<2.5?.69:k<3.5?.71:.89);
 if(k<2.5)power*=(k<.5?.5:k<1.5?.46:.55)*mix(1.,1.35,smoothstep(1.,2.,res.y/res.x));
 float blur=max(.0,(4.7-v.z)*.16);
 float d=mix(px,px*2.1,blur);
 float hero=float(id>.995&&power>.196&&k<3.5&&s>.02);
 float size=clamp(2.6*d,1.3,35.)*(1.+hero*4.2);
 gl_PointSize=min(148.,size);
 float lum=clamp(px*px*1.38*sq(1040./min(res.y,res.x/1.32)),.08,1.56)*mix(1.,.12,blur);
 light=c*power*lum*smoothstep(.16,1.58,v.z)*(1.+hero*1.3);
 params=vec2(blur,hero);
 gl_Position=project(v);
}
`;
