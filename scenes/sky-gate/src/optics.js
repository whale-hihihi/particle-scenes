const globals = `#version 300 es
precision highp float;
uniform vec3 eye,front,up,side;
uniform vec2 res;
uniform float t, focal, warmth, strength, dragonOpacity;
uniform vec4 lights[32];
uniform sampler2D grain;
float sq(float x){return x*x;}
float bell(float x){return exp(-x*x);}
vec3 view(vec3 p){
 vec3 d=p-eye;return vec3(dot(d,side),dot(d,up),dot(d,front));
}
vec4 project(vec3 v){return vec4(2.*v.xy*focal/res,v.z-.08,v.z);}
float noise(vec2 uv){return textureLod(grain,uv,0.).r;}
float mist(vec2 p){
 return .5*noise(p)+.265*noise(p*2.37)+.136*noise(p*5.31)+.066*noise(p*12.01)+.033*noise(p*24.86);
}
vec3 aura(){return mix(vec3(.033,.20,1.),vec3(1.,.235,.058),warmth);}
float waves(){return smoothstep(3.64,7.9,t)*(1.-smoothstep(28.8,32.,t));}
float gate(){return 1.-smoothstep(30.22,32.05,t);}
#define hide() {gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;}
`;
const pinFS =
  globals +
  `
in vec3 color;
in vec3 optics;
out vec4 frag;
void main(){
 vec2 p=2.*gl_PointCoord-1.;
 float d=dot(p,p);
 if(d>1.)discard;
 float b=optics.x;
 float f=exp(-mix(69.,2.8,b)*d)+.105*exp(-12.*d)+.020*exp(-3.95*d);
 float ray=exp(-abs(p.x)*39.-abs(p.y)*6.)+exp(-abs(p.y)*62.-abs(p.x)*4.7);
 frag=vec4(color*(f+optics.y*ray)*(1.-smoothstep(.76,1.,d)),1.);
}
`;
const ringVS =
  globals +
  `
layout(location=0) in vec4 pt;
layout(location=1) in vec4 meta;
out vec3 color;
out vec3 optics;
void main(){
 float a=pt.w,row=meta.x,age=t-meta.y;
 float open=smoothstep(-.22,.25,age);
 if(open<.0001){hide();return;}
 float q=1.-smoothstep(-.15,1.36,age);
 vec3 p=pt.xyz;
 p+=vec3(.008*sin(3.*t+meta.w*7.),.011*sin(t*1.38+meta.z*17.),.007*cos(2.*t+a));
 p.y+=q*(row-1.)*.55;
 vec3 v=view(p);
 if(v.z<.075){hide();return;}
 gl_Position=project(v);
 float k=focal/v.z;
 float size=.063*(1.+.17*(meta.z-.5))*k;
 float strength=clamp(sq(size/2.1),.27,1.0);
 float focus=1.-smoothstep(.25,2.4,v.z);
 float leading=bell((age-.10)*3.9);
 float chase=pow(max(0.,cos(a*2.+t*1.55-row*.15)),10.);
 float osc=sin(a*8.+row*1.01+t*2.68);
 float power=(2.54+.61*osc+chase*1.93+leading*6.+1.4*meta.w);
 float drop=0.;
 for(int i=0;i<32;i++){
    vec3 d=lights[i].xyz-p;
    drop+=lights[i].w/(dot(d,d)+.42);
 }
 float ripple=bell((t-22.48-row*.155)*3.);
 vec3 c=mix(vec3(1.,.41,.124),vec3(1.,.122,.015),warmth);
 c=mix(c,vec3(1.,.61,.28),leading*.66+.28*chase+.42*ripple);
 c+=aura()*min(.29,drop*.094);
 float falloff=clamp(1.25-v.z*.009,.54,1.);
 gl_PointSize=clamp(size*(5.65+leading*3.5),4.9,122.);
 color=c*power*open*gate()*mix(1.,.018,focus)*strength*falloff*(1.+.68*ripple);
 optics=vec3(focus,.066+.15*leading,0.);
}
`;
const worldVS =
  globals +
  `
layout(location=0) in vec4 pt;
layout(location=1) in vec4 extra;
out vec3 color;
out vec3 optics;
void main(){
 vec3 v=view(pt.xyz);
 if(v.z<1.5){hide();return;}
 gl_Position=project(v);
 float phase=pt.w, kind=extra.w;
 float flicker=.86+.14*sin(phase*34.+t*2.6);
 float pixel=min(res.y,res.x)*.00096;
 if(kind<.5){
    float high=smoothstep(0.,.54,pt.y/length(pt.xyz));
    float shine=pow(phase,7.);
    color=mix(vec3(.36,.56,1.),vec3(1.,.76,.60),extra.y)*flicker*(.23+shine*1.65)*high*(1.-.61*waves());
    gl_PointSize=max(1.7,(3.55+5.*shine)*pixel);
    optics=vec3(.08,.065*shine,0.);
 }else{
    float w=extra.x*focal/v.z;
    float amp=clamp(w*w,.065,.97)*(.16+pow(extra.y,2.)*1.64);
    color=mix(vec3(1.,.32,.074),vec3(.34,.63,1.),step(.81,extra.z))*amp*flicker*smoothstep(8.,17.,v.z);
    gl_PointSize=clamp(w*5.7,2.4,18.);
    optics=vec3(.34,.014,0.);
 }
}
`;

// Atmospheric scatter. The vapor is shaded at its own 3D position by all
// currently luminous cores. Lighting does not move with the observer.
const veilVS =
  globals +
  `
layout(location=0) in vec4 puff;
layout(location=1) in vec4 drift;
layout(location=2) in vec4 meta;
out vec3 light;
out vec2 uv;
out vec3 control;
out float alpha;
void main(){
 float age=t-puff.w, k=meta.w, phase=meta.x, s=meta.y;
 if(age<0.||age>drift.w){hide();return;}
 vec3 p=puff.xyz;
 float spin=phase*6.283;
 float sz,amp,polar;
 if(k<1.5){
   float progress=age/drift.w;
   float u=1.-exp(-age*1.2);
   p+=drift.xyz*u;
   float eddy=age*(.046+.016*sin(p.y*4.8+spin));
   p.x+=age*.134+eddy*sin(3.95*p.y+.965*t+.39*p.z);
   p.z+=age*.053+eddy*cos(1.82*p.y-.40*t+.14*p.x);
   p.y+=age*(k<.5?.31:.104)+.122*u*sin(phase*42.+age);
   sz=s*(.44+1.03*sqrt(age))+(k>.5?.057:.151)*age;
   amp=smoothstep(.0,.12,age)*(1.-smoothstep(.17,1.,progress))*meta.z;
   amp*=k<.5?.296:.685;
   polar=1.;
 }else{
   p.x+=sin(t*.14+spin)*.48;
   p.y+=.2*sin(t*.22+spin);
   sz=s*2.28;
   amp=(.12+.43*waves())*meta.z;
   polar=.26;
 }
 vec3 v=view(p);
 if(v.z<.24||amp<=.001){hide();return;}
 uv=vec2(float(gl_VertexID/2),float(gl_VertexID%2))*2.-1.;
 float foreshorten=abs(front.y);
 vec2 shift=vec2(uv.x,uv.y*mix(polar,1.,foreshorten))*min(sz*focal/v.z,res.y*1.13);
 gl_Position=vec4(2.*(focal*v.xy/v.z+shift)/res,0.,1.);
 float power=0.;
 for(int i=0;i<32;i++){
   vec3 r=lights[i].xyz-p;
   power+=lights[i].w/(.42+dot(r,r));
 }
 vec3 scatter=mix(vec3(.013,.153,.97),vec3(.72,.195,.063),warmth);
 vec3 diffuse=mix(vec3(.025,.041,.138),vec3(.135,.052,.02),warmth);
 if(k>1.5){
   light=diffuse*.36+scatter*(power*.205);
 }else{
   light=diffuse*.32+scatter*(power*.628)+vec3(.053,.08,.095)*power*min(power,1.);
 }
 alpha=amp*smoothstep(.28,1.19,v.z);
 control=vec3(phase,k,age);
}
`;
const veilFS =
  globals +
  `
in vec3 light;
in vec2 uv;
in vec3 control;
in float alpha;
out vec4 frag;
void main(){
 float d=dot(uv,uv);if(d>=1.)discard;
 float k=control.y;
 vec2 p=uv*mix(.013,.035,step(1.5,k))+vec2(control.x,.21*control.x)+control.z*vec2(-.0014,.0021);
 vec2 wind=vec2(noise(p*.72),noise(p*.95))-.5;
 float n=mist(p+.008*wind);
 float dens=smoothstep(.238,.827,n+.20*(.48-d))*exp(-3.33*d)*(1.-smoothstep(.72,1.,d));
 float opacity=alpha*dens;
 frag=vec4(light*opacity,opacity*.55);
}
`;
