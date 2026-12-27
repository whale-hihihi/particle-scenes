// Soft cores, point-spread halos and motion-aligned streaks in linear HDR.
const bulbVS =
  globals +
  `
layout(location=0) in vec4 loc;
layout(location=1) in vec4 tint;
layout(location=2) in vec4 cue;
out vec3 color;
out vec3 optics;
void main(){
 float age=t-loc.w,life=cue.x-t;
 vec3 v=view(loc.xyz);
 if(age<0.||life<0.||v.z<.11){hide();return;}
 gl_Position=project(v);
 float on=smoothstep(.0,.33,age)*(1.+.82*bell((age-.28)*5.))*smoothstep(.0,.69,life);
 float pulse=.89+.13*sin(3.*t+cue.z*42.)+.24*pow(max(.0,cos(cue.w*27.+t*4.5)),8.);
 float size=focal*cue.y/v.z;
 float f=1.-smoothstep(.16,2.15,v.z);
 optics=vec3(f,.095,0.);
 color=tint.xyz*tint.w*on*pulse*clamp(sq(size/1.7),.21,1.1)*mix(1.,.012,f);
 gl_PointSize=clamp(size*6.3,5.,112.);
}
`;
// Closed form of dv/dt = g - k(v-wind). The fine fragments have higher
// drag and their own initial velocities. Re-evaluation works at arbitrary time.
const fireVS =
  globals +
  `
layout(location=0) in vec4 start;
layout(location=1) in vec4 velocity;
layout(location=2) in vec4 dye;
layout(location=3) in vec4 spec;
uniform float prevFocal;
uniform vec3 prevFront,prevSide,prevUp,prevEye;
out vec3 light;
out vec4 shape;
out vec2 halo;
vec3 locate(float a){
 float k=spec.y;
 vec3 terminal=vec3(.103,-spec.z/k,.04);
 return start.xyz + terminal*a + (velocity.xyz-terminal)*((1.-exp(-k*a))/k);
}
void main(){
 float a=t-start.w,L=velocity.w;
 if(a<0.||a>=L){hide();return;}
 float life=a/L;
 bool chip=spec.w<0.;
 float rn=abs(spec.w);
 vec3 p=locate(a),v=view(p);
 if(v.z<.08||p.y<-.05){hide();return;}
 vec3 prev=locate(max(a-(chip?.017:.036),0.))-prevEye;
 vec2 tip=v.xy/v.z*focal;
 vec2 end=vec2(dot(prev,prevSide),dot(prev,prevUp))*prevFocal/max(.06,dot(prev,prevFront));
 vec2 axis=normalize(tip-end+vec2(.00001));
 float len=min(length(tip-end),res.y*.17);
 float radius=focal*spec.x/v.z;
 float f=1.-smoothstep(.21,1.75,v.z);
 float size=clamp(radius,.59,res.y*.009);
 float w=size+sq(f)*.008*res.y;
 float extent=w*(chip?2.8:5.8);
 float x=mix(-len-extent,extent,float(gl_VertexID/2));
 float y=(float(gl_VertexID%2)*2.-1.)*extent;
 gl_Position=vec4(2.*(tip+axis*x+vec2(-axis.y,axis.x)*y)/res,0.,1.);
 shape=vec4(x,y,len,w);
 vec3 c=dye.rgb;
 float flicker=.81+.21*sin(rn*152.+a*(19.+rn*12.));
 float power=dye.a*flicker*smoothstep(.08,.46,v.z)*mix(1.,.082,f);
 if(chip){
   // Rapid loss of the blue band, a longer amber afterglow and occasional glints.
   float hot=1.-life;
   vec3 cool=vec3(1.,exp(-life*2.65),exp(-life*6.3));
   c=mix(c*mix(cool,vec3(1.),.24),vec3(.62,.055,.004),smoothstep(.5,1.,life)*.72);
   power*=hot*hot*(.53+2.62*pow(max(0.,sin(a*24.+rn*83.)),8.));
 }else{
   power*=(1.-smoothstep(.58,1.,life))*(1.+.34*exp(-8.*life));
   c=mix(c,c+vec3(.13,.065,.021),exp(-a*8.));
 }
 light=c*power*clamp(sq(radius/.86),chip?.12:.21,1.18);
 halo=vec2(chip?.037:.172,f);
}
`;
const fireFS =
  globals +
  `
in vec4 shape;
in vec3 light;
in vec2 halo;
out vec4 frag;
void main(){
 vec2 q=vec2(shape.x-clamp(shape.x,-shape.z,0.),shape.y)/shape.w;
 float d=dot(q,q);
 float core=exp(-1.56*d)+halo.x*exp(-.209*d);
 frag=vec4(light*core,0.);
}
`;
