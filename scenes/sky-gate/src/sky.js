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
float ridge(vec2 p){
 return .56*noise(p)+.24*noise(p*2.6)+.125*noise(p*6.3)+.05*noise(p*14.)+.025*noise(p*37.);
}
void main(){
 vec2 q=(uv-.5)*res/focal;
 vec3 d=normalize(front+q.x*side+q.y*up);
 float h=d.y;
 vec2 az=normalize(d.xz+vec2(.00001));
 float wet=waves(),gold=warmth;
 vec2 npos=vec2(d.x*.103+d.z*.113,d.y*.184+d.z*.046);
 float cloud=mist(npos+vec2(.420+.00076*t,.033));
 float detail=mist(npos*1.87+vec2(.032,.00021*t));
 float air=cloud*.74+detail*.26;
 float horizon=bell(h*3.8);
 vec3 col=mix(vec3(.00068,.0012,.0042),vec3(.0025,.003,.008),horizon);
 col+=vec3(.0008,.001,.0022)*air*air*1.35;
 vec3 origin=vec3(0.,9.8,0.);
 vec3 rel=origin-eye;
 vec3 dv=rel-d*max(.0,dot(rel,d));
 float glow=exp(-dot(dv.xz,dv.xz)*.0072-sq(dv.y*.23));
 float bandHeight=dv.y-6.6+1.7*(detail-.5);
 float band=exp(-sq(bandHeight*.48)-dot(dv.xz,dv.xz)*.0061);
 float stage=smoothstep(.0,3.31,t)*gate();
 vec3 haze=mix(vec3(.002,.009,.122),vec3(.089,.022,.0075),gold);
 col+=haze*(.14+air)*(.084+.916*wet)*(.67*glow+.29*band);
 col+=mix(vec3(.0012,.0013,.0041),vec3(.040,.013,.0041),gold)*(.42+air)*(.26+.74*wet);
 col+=stage*vec3(.021,.005,.0007)*exp(-sq(dv.y*.71)-dot(dv.xz,dv.xz)*.011);
 if(h<.18){
   float distance=74.-dot(az,eye.xz);
   float y=h*distance/max(.003,length(d.xz))+eye.y;
   for(int i=0;i<3;i++){
     float fi=float(i);
     float n=ridge(.058*az+vec2(.22*fi,.327));
     float m=-7.95+(n-.19)*(7.1-fi*1.4);
     vec3 shadow=vec3(.004,.006,.014)*(1.13-.41*fi)+haze*.07*wet;
     col=mix(col,shadow,1.-smoothstep(m-.12,m+.08,y));
   }
   if(h<0.&&eye.y>-7.6){
    vec3 p=eye+d*((-7.6-eye.y)/h);
    float r=length(p.xz);
    float land=smoothstep(18.,21.,r+2.*sin(.36*p.z)+1.05*cos(.72*p.x));
    float normh=smoothstep(.01,.18,-h);
    float slope=smoothstep(.08,.68,-h);
    float wave=.7*noise(vec2(.004*p.x,.110*p.z)+vec2(-.0017*t,-.017*t))
              +.30*noise(vec2(.014*p.x,.347*p.z-t*.023));
    vec3 lake=vec3(.0022,.0054,.0143)+wet*haze*(.06+.22*wave*wave);
    float broad=mist(p.xz*.051+vec2(t*.004,0.));
    wave=mix(wave,.65*broad+.35*wave,slope*.71);
    float shimmer=pow(wave,4.3);
    vec3 reflection=vec3(0.);
    vec3 reflected=vec3(d.x,-d.y,d.z);
    vec3 hit=p+reflected*(17.6/max(.009,reflected.y));
    float rings=bell((length(hit.xz)-8.93+.7*(noise(p.xz*.015)-.5))/1.72);
    reflection+=stage*rings*vec3(.64,.21,.036);
    reflection+=wet*aura()*.33*exp(-r*r*.012);
    // Reflected light heads glint in the ripples as the camera follows the drop.
    if(slope>.001){
      vec3 offset=vec3(.34*(broad-.5),0.,.66*(wave-.42));
      for(int j=0;j<32;j++){
        vec3 point=lights[j].xyz;
        vec3 dhit=point-p-reflected*((point.y+7.6)/max(.009,reflected.y));
        reflection+=lights[j].w*slope*(aura()+vec3(.24,.25,.34))*
            exp(-1.5*dot(dhit+offset,dhit+offset));
      }
    }
    lake+=reflection*shimmer;
    float terrain=mist(p.xz*.005);
    vec3 earth=vec3(.0012,.0018,.0042)+haze*(.014+.05*terrain*terrain);
    vec3 ground=mix(lake,earth,land);
    col=mix(col,ground,(1.-smoothstep(48.,72.,length(p-eye)))*normh);
   }
 }
 // Scene extinction and distant backlight in the layer of airborne haze.
 col+=haze*wet*.052*exp(-2.55*abs(h))*smoothstep(-6.,2.,eye.y);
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
 // A continuous thin horizontal flare is drawn on each light head.
 // Avoid sparse screen-space taps that duplicate highlights at close range.
 vec3 c=raw+halo*.64;
 vec2 q=uv-.5;
 c*=strength*(1.-1.10*dot(q,q));
 c=film(c);
 c=pow(max(c,0.),vec3(.455));
 float dither=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
 frag=vec4(c+dither*.006,1.);
}
`;
