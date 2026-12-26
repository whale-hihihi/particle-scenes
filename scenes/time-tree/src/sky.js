const panelVS =
  globals +
  `
out vec2 uv;
void main(){
 uv=vec2(float(gl_VertexID/2),float(gl_VertexID%2));
 gl_Position=vec4(uv*2.-1.,0.,1.);
}
`;
const skyFS =
  globals +
  `
in vec2 uv;
out vec4 frag;
float cloud(vec2 p){
 return .49*noise(p)+.26*noise(p*2.31)+.14*noise(p*5.1)+.072*noise(p*11.1)+.038*noise(p*24.4);
}
float ridge(vec2 p){
 return .56*noise(p)+.24*noise(p*2.6)+.125*noise(p*6.3)+.05*noise(p*14.)+.025*noise(p*37.);
}
void main(){
 vec2 f=(uv-.5)*res/focal;
 vec3 d=normalize(front+side*f.x+up*f.y);
 vec2 dir=normalize(d.xz+.00001);
 float az=atan(d.x,d.z);
 vec2 uvSky=(d.xy+.39*d.zy+vec2(d.z,-d.x)*.22)*.32;
 float n=cloud(uvSky*.58+vec2(.051,.12)+t*.00042);
 float l=cloud(uvSky*1.73+vec2(.51,.72)-t*.00024);
 float h=d.y;
 vec3 top=vec3(.00048,.00124,.00452);
 vec3 col=top+vec3(.005,.006,.016)*pow(1.-abs(h),3.);
 float galaxy=hump((d.y+.39*d.x-.09+.2*n)*3.17)*smoothstep(.19,.91,.65*n+.35*l);
 col+=galaxy*(.72-.54*smoothstep(16.,21.,t))*mix(vec3(.006,.011,.044),vec3(.014,.009,.033),n);
 vec3 tree=vec3(0.,4.2,0.)-eye;
 float delta=max(0.,dot(d,tree));
 vec3 nearest=eye+d*delta;
 float core=exp(-dot(nearest.xz,nearest.xz)*.018-sq((nearest.y-5.1)*.245));
 float flash=hump((t-16.06)*6.87);
 col+=core*vec3(.006,.03,.09)*(.65+1.2*flash)*(.14+n*l)*smoothstep(.22,6.,t);
 float nearFire=exp(-dot(nearest.xz,nearest.xz)*.009-sq((nearest.y-2.35)*.39));
 float flame=ignition(t,.45);
 col+=nearFire*vec3(.041,.008,.006)*flame*(.21+n*l);
 // A far-off lakeshore, with several layers of haze between the slopes.
 float depth=52.-dot(eye.xz,dir);
 if(h<.17){
    float py=h*depth/max(.0001,length(d.xz))+eye.y;
    float tide=-7.45;
    float ym=max(py,tide);
    for(int i=0;i<3;i++){
      float fi=float(i);
      float r=ridge(dir*.037+vec2(fi*.147,.281));
      float m=-7.75+(r-.14)*(4.9-1.2*fi);
      vec3 layer=vec3(.0027,.0042,.0105)*(1.1-.36*fi)+vec3(.003,.001,.003)*flame;
      col=mix(col,layer,1.-smoothstep(m-.064,m+.04,ym));
    }
    if(py<tide){
      vec3 p=eye+d*((tide-eye.y)/h);
      float a=atan(p.x,p.z);
      float dist=length(p.xz);
      float w=.17*noise(p.xz*.33)+.6*noise(vec2(a*.18,dist*.147+t*.022))+.23*noise(vec2(a*.42,dist*.61+t*.041));
      float paths=pow(max(0.,noise(dir*.071)*1.05),6.);
      float shore=pow(max(0.,noise(dir*.49+vec2(.002*w))),5.);
      col=vec3(.0018,.0032,.0086)*(w+.46);
      col+=vec3(.22,.079,.018)*paths*shore*pow(w,3.);
      col+=mix(vec3(.019,.064,.153),vec3(.19,.053,.018),.65*flame)*exp(-dist*.114)*pow(w,2.4);
      col+=vec3(.007,.016,.036)*hump(dist*.11)*pow(noise(vec2(p.x*.015,p.z*.62+t*.01)),4.);
    }
 }
 vec3 focus=vec3(-.43,3.87,0.)-eye;
 float fireball=smoothstep(15.995,16.033,t)*exp(-max(0.,t-16.064)*6.7)*smoothstep(.0,.1,dot(focus,d));
 float rho=length(cross(d,focus));
 col+=vec3(1.,.46,.12)*fireball*(1.12*exp(-rho*1.55)+4.6*exp(-rho*11.)+.024);
 vec3 occ=focus-d*dot(d,focus);
 col+=vec3(1.,.62,.25)*fireball*exp(-24.*abs(dot(occ,up))-1.18*rho)*.56;
 vec3 rootRay=vec3(0.,0.,.15)-eye;
 float dSeed=length(cross(rootRay,d));
 col+=vec3(.16,.56,1.)*exp(-t*1.25)*smoothstep(0.,.16,t)*(2.*exp(-6.*dSeed)+.35*exp(-70.*abs(dot(rootRay-d*dot(rootRay,d),up))-1.53*dSeed));
 col+=vec3(.065,.135,.168)*flash*.09;
 frag=vec4(col,1.);
}
`;
const downFS =
  globals +
  `
in vec2 uv;
uniform sampler2D src;
uniform vec2 dx;
uniform float first;
out vec4 frag;
void main(){
 vec2 x=vec2(dx.x,0.),y=vec2(0.,dx.y);
 vec3 c=texture(src,uv).rgb*4.;
 c+=2.*(texture(src,uv-x).rgb+texture(src,uv+x).rgb+texture(src,uv-y).rgb+texture(src,uv+y).rgb);
 c+=texture(src,uv+x+y).rgb+texture(src,uv+x-y).rgb+texture(src,uv-x+y).rgb+texture(src,uv-x-y).rgb;
 c*=.0625;
 if(first>.5)c*=smoothstep(.018,.18,max(c.r,max(c.g,c.b)));
 frag=vec4(c,1.);
}
`;
const finalFS =
  globals +
  `
in vec2 uv;
uniform sampler2D s0,s1,s2,s3,s4,s5,s6;
out vec4 frag;
vec3 film(vec3 x){
 return x*(2.51*x+.03)/(x*(2.43*x+.59)+.14);
}
void main(){
 vec3 raw=texture(s0,uv).rgb;
 vec3 halo=texture(s1,uv).rgb*.24+texture(s2,uv).rgb*.26+texture(s3,uv).rgb*.29+
    texture(s4,uv).rgb*.37+texture(s5,uv).rgb*.43+texture(s6,uv).rgb*.55;
 vec3 rays=vec3(0.);
 for(int i=0;i<5;i++){
    vec2 d=vec2((exp2(float(i)*.825)+.5)*.0033,0.);
    rays+=(texture(s2,uv+d).rgb+texture(s2,uv-d).rgb)*(.011-.0015*float(i));
 }
 vec3 c=raw+halo*.405+rays;
 vec2 q=uv-.5;
 c*=strength*(1.-.96*dot(q,q));
 c=film(c);
 c=pow(max(c,0.),vec3(.455));
 float dither=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
 frag=vec4(c+dither*.006,1.);
}
`;
