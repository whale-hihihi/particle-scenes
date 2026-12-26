// One germ, growing the tree, then drawn back into a single point of light.
// The detonation happens inside the fork, not above the crown.
const shards = [];
for (let i = 0; i < 25000; i++) {
  const a = rand() * tau,
    z = range(-1, 1),
    r = Math.sqrt(1 - z * z);
  shards.push(cos(a) * r, z, sin(a) * r, rand(), rand(), rand(), rand(), rand());
}
const heartVS =
  globals +
  `
layout(location=0) in vec4 axis;
layout(location=1) in vec4 aux;
out vec3 light;
out vec2 params;
void main(){
 float a=t-16., k=axis.w, phase=aux.x*6.283;
 vec3 p;
 float radius=.009,lum=0.;
 vec3 c=vec3(.31,.76,1.);
 if(t<3.95){
   float u=clamp(t-.82*k,0.,3.);
   float theta=phase+u*5.;
   p=vec3(.32*sin(u*1.52),max(0.,(u-.31)*1.55),.15*cos(u*1.1))+
     (axis.xyz*.088+vec3(sin(theta+u*3.),0.,cos(theta+u*3.))*(.075+u*.12))*k;
   lum=.092*pow(1.-k,2.)*smoothstep(0.,.31,t)*(1.-smoothstep(.6,3.15,t));
   c=mix(c,vec3(.76,.95,1.),k);
 }else if(a<0.){
   float gather=smoothstep(12.68,15.999,t);
   float rad=(.75+.79*floor(aux.z*4.)/3.)*(1.-gather)+.052;
   float rot=phase+t*1.41+rad*2.91;
   float family=floor(aux.z*4.)*.93+.54*t;
   vec3 loop=vec3(sin(rot)*cos(family),sin(rot)*sin(family),cos(rot));
   p=vec3(-.43,3.87,.0)+rad*(loop+(.013+.12*pow(k,6.))*axis.xyz);
   lum=.159*(.32+aux.z)*smoothstep(12.13,14.30,t)*(.41+pow(abs(sin(phase+2.*t)),6.));
   radius=.009;
   c=mix(vec3(.052,.44,1.),vec3(.74,.92,1.),aux.z);
 }else{
   float d=1.-exp(-2.75*a);
   float r=(.6+8.06*pow(k,.57))*d;
   vec3 ray=axis.xyz;ray.y*=.29+.48*aux.y;
   p=vec3(-.43,3.87,0.)+ray*r-vec3(0.,.49*a*a,0.);
   radius=.008+.019*aux.w;
   lum=(.08+.82*aux.z)*exp(-a*1.34)*(1.-smoothstep(.79,2.38,a));
   c=mix(vec3(1.,.78,.32),vec3(1.,.13,.006),smoothstep(.0,.94,a+.18*aux.x));
 }
 vec3 v=view(p);
 if(v.z<.1||lum<.0002){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;return;}
 gl_PointSize=clamp(radius*focal/v.z*2.,1.8,39.);
 gl_Position=project(v);
 light=lum*c*smoothstep(.12,1.2,v.z);
 params=vec2(.15,0.);
}
`;
