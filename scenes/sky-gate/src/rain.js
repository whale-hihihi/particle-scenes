// The bright end is a detached falling star. Grains originate along its path;
// they are not a stationary vertical jet. The two trail populations have
// different extinction times and area-to-mass ratios.
const trailVS =
  globals +
  `
layout(location=0) in vec4 birth;
layout(location=1) in vec4 motion;
layout(location=2) in vec4 meta;
uniform float isCore,prevFocal;
uniform vec3 prevFront,prevSide,prevUp,prevEye;
out vec4 shape;
out vec3 light;
out float softness;
vec3 grainAt(float a){
  float terminal=.46+1.12*meta.x;
  float g=1.691379;
  float s=g*a/terminal;
  float d=terminal*terminal/g*log(cosh(s)+max(0.,-motion.y)/terminal*sinh(s));
  vec2 wind=vec2(.117+.074*sin(birth.y*.61+.58*birth.w+birth.z*.34),
                  .054+.075*sin(birth.w*.43+birth.x*.68));
  vec2 v=motion.xz-wind;
  float damp=max(.0001,g*length(v)/(terminal*terminal));
  vec2 xz=a*wind+v*log(1.+damp*a)/damp;
  xz+=vec2(.024*sin(7.*a+meta.w*36.),.038*cos(6.*a+meta.z*17.))*a;
  return birth.xyz+vec3(xz.x,-d,xz.y);
}
void main(){
 float age=t-birth.w;
 float ttl=isCore>.5?.214:motion.w;
 if(age<0.||age>=ttl){hide();return;}
 float life=age/ttl;
 float scale=meta.x;
 vec3 world,old;
 float pwr,rad;
 vec3 c;
 if(isCore>.5){
   world=birth.xyz;
   old=world+motion.xyz*.017;
   float end=smoothstep(0.,.54,motion.w);
   pwr=meta.y*end*exp(-life*6.7)*1.95;
   c=mix(vec3(.16,.62,1.),vec3(1.,.55,.12),warmth);
   rad=.012+.017*end*exp(-life*6.2);
 }else{
   float age0=max(.0,age-mix(.011,.038,scale));
   world=grainAt(age);
   old=grainAt(age0);
   float temp=(2540.+meta.z*550.)/(1.+.86*life+.38*life*life);
   // Three-band approximation of black-body radiance with orange emission.
   vec3 band=vec3(.64,.545,.455);
   vec3 body=pow(.64/band,vec3(5.))*exp(22480./2450.-14388./(band*temp));
   vec3 amber=mix(vec3(1.,.76,.27),vec3(1.,.248,.014),warmth);
   c=body*.29+amber*(1.-smoothstep(.31,.925,life));
   c+=mix(vec3(.20,.52,1.),vec3(1.,.52,.1),warmth)*exp(-life*10.);
   float flicker=pow(max(.0,cos(meta.w*36.+t*(17.+meta.z*11.))),6.);
   pwr=meta.y*(.22+flicker*3.25)*pow(1.-life,.48)*(.62+.55*scale);
   rad=(.0084+.0185*scale)*(.69+.62*meta.z);
 }
 vec3 v=view(world);
 if(v.z<.055){hide();return;}
 vec3 past=old-prevEye;
 vec2 tip=v.xy/v.z*focal;
 vec2 tail=vec2(dot(prevSide,past),dot(prevUp,past))/max(dot(prevFront,past),.055)*prevFocal;
 vec2 axis=normalize(tip-tail+vec2(.0001));
 float lengthPx=min(length(tip-tail),res.y*.28);
 float f=1.-smoothstep(.08,1.43,v.z);
 float w=clamp(rad*focal/v.z*mix(.42,1.,smoothstep(.34,3.,v.z)),.72,res.y*.006);
 float blur=f*f*res.y*.007*(.31+meta.x);
 float extent=(w+blur)*2.21;
 float x=mix(-lengthPx-extent,extent,float(gl_VertexID/2));
 float y=(float(gl_VertexID%2)*2.-1.)*extent;
 vec2 q=tip+axis*x+vec2(-axis.y,axis.x)*y;
 gl_Position=vec4(2.*q/res,0.,1.);
 shape=vec4(x,y,lengthPx,w+blur);
 softness=blur/(w+blur);
 float inv=smoothstep(.063,.48,v.z)*(1.-.77*softness);
 light=c*pwr*inv;
}
`;
const trailFS =
  globals +
  `
in vec4 shape;
in vec3 light;
in float softness;
out vec4 frag;
void main(){
 vec2 p=shape.xy/shape.w;
 float l=shape.z/shape.w;
 vec2 d=vec2(p.x-clamp(p.x,-l,0.),p.y);
 float r=dot(d,d);
 float core=exp(-r*2.76)*(.26+.84*smoothstep(-l-.23,.14,p.x))+.15*exp(-r*.7);
 float disc=.34*(1.-smoothstep(.73,1.82,r));
 frag=vec4(light*mix(core,disc,softness),1.);
}
`;
// Separate optical core and transient halo. Position and age for this small
// draw are supplied from the same sampled trajectory that created the wake.
const coreVS =
  globals +
  `
uniform vec4 glow[32];
out vec2 uv;
out vec3 color;
out float radius;
void main(){
 int i=gl_InstanceID;
 vec3 v=view(lights[i].xyz);
 if(v.z<.08||lights[i].w<=.001){hide();return;}
 vec4 params=glow[i];
 float intensity=lights[i].w;
 float px=clamp(focal/v.z*.057,1.30,res.y*.015);
 float r=px*(12.+params.x*8.);
 uv=vec2(float(gl_VertexID/2),float(gl_VertexID%2))*2.-1.;
 gl_Position=vec4(2.*(v.xy*focal/v.z+uv*r)/res,0.,1.);
 radius=r/px;
 color=vec3(intensity,params.x,params.y)*smoothstep(.09,.5,v.z);
}
`;
const coreFS =
  globals +
  `
in vec2 uv;
in vec3 color;
in float radius;
out vec4 frag;
void main(){
 vec2 q=uv*radius;
 float r=length(q);
 if(r>radius)discard;
 vec3 bright=mix(vec3(.57,.83,1.),vec3(1.,.80,.49),warmth);
 float p=10.5*exp(-r*r*1.6)+1.63*exp(-1.6*r);
 float h=.61*exp(-.52*r)+.062*exp(-.202*r);
 float streak=exp(-6.4*abs(q.y)-.245*abs(q.x))+.29*exp(-5.6*abs(q.x)-.52*abs(q.y));
 vec3 radiance=bright*(p+streak*(.22+.65*color.y))+aura()*h;
 frag=vec4(radiance*color.x*(1.-smoothstep(.69,1.,r/radius)),1.);
}
`;
const lightData = new Float32Array(32 * 4),
  glowData = new Float32Array(32 * 4);
function updateLights(t) {
  lightData.fill(0);
  glowData.fill(0);
  let slot = 0;
  for (const star of drops) {
    let age = t - star.birth;
    if (age < -0.1 || age > star.ttl) continue;
    let p = findHead(star, t),
      flash = Math.exp(-((age - 0.045) ** 2) / 0.0135);
    let amp = smooth(-0.095, 0.025, age) * (1 - smooth(star.ttl - 0.92, star.ttl, age));
    amp *= star.power * (0.82 + 0.09 * sin(age * 19.6) + 1.18 * flash + 0.19 * Math.cos(age * 1.3));
    lightData.set([...p, amp], slot * 4);
    glowData.set([flash, age, 0, 0], slot * 4);
    if (++slot === 32) break;
  }
}
