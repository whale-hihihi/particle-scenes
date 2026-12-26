// The flight passes a knot of light underneath the crown. It opens out along
// arcing paths to the perimeter and lights the second round of falling sparks.
const heartVS =
  globals +
  `
layout(location=0) in vec4 data;
layout(location=1) in vec4 aux;
out vec3 light;
out vec2 params;
void main(){
 float arm=data.x, s=data.y, a=arm*2.39996;
 float warm=step(.48,aux.y);
 float q=t-15.05;
 float fuse=smoothstep(2.5,4.94,q);
 float travel=clamp((q-s*1.07-.32*aux.w)*.305,0.,1.);
 float y=mix(5.5,8.2,smoothstep(.0,1.,travel));
 float r=mix(1.65,.04,fuse)*(1.-.53*travel)+.2*sin(s*7.4+arm)*(1.-fuse);
 r+=.41*sin(arm*6.8)*(1.-fuse);
 float rot=a+travel*4.4+q*.83+s*.73;
 y+=sin(a*3.+s*4.+q)*(.59-.58*fuse);
 float age=t-20.-.37*s-.12*aux.w;
 float blast=1.-exp(-max(0.,age)*1.67);
 float influence=1.-smoothstep(.32,1.,blast);
 r+=blast*(7.83+.74*sin(arm*8.1));
 rot+=blast*.64;
 y+=blast*(.58+.59*cos(a))-4.28*blast*blast;
 float width=.016+pow(aux.w,4.)*.28+.25*blast;
 vec3 p=vec3(sin(rot)*r-.56,y,cos(rot)*r);
 float band=mod(arm,4.);
 float pa=s*6.2832+band*1.96+2.75*q;
 float radius=(1.02+band*.25)*(1.-fuse);
 float tilt=band*.82+.54*q;
 vec3 offset=vec3(sin(pa)*cos(tilt),sin(pa)*sin(tilt),cos(pa))*radius;
 float ring=float(arm<24.);
 vec3 center=vec3(-.56,mix(4.22,8.20,smoothstep(0.,2.46,q)),0.);
 vec3 knot=center+offset;
 vec3 burst=vec3(-.56+sin(a+s*.33)*r,8.2+blast*(1.5+1.65*cos(a))-blast*blast*4.8,cos(a+s*.33)*r);
 float halo=step(40.,arm);
 float grow=1.-exp(-1.93*max(0.,t-20.-aux.x*.035));
 vec3 disc=vec3(-.56,8.2-2.4*grow,0.)+grow*(8.1-.15*mod(arm,2.))*vec3(sin(pa),.055*sin(2.*pa+q),cos(pa));
 if(arm<24.)p=t<20.?knot:burst;
 if(arm>=40.)p=t<20.?knot:disc;
 p+=vec3(data.z,data.w,aux.x-.5)*width;
 vec3 v=view(p);
 if(v.z<.16){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;return;}
 float size=(.017+.015*aux.y)*focal/v.z;
 gl_PointSize=clamp(size*1.93,1.3,24.);
 gl_Position=project(v);
 vec3 col=mix(vec3(.14,.86,1.),vec3(1.,.56,.125),step(.9,band));
 col=mix(col,vec3(1.,.55,.19),blast);
 float vis=smoothstep(0.,1.4,q)*(1.-smoothstep(21.2,22.8,t));
 float pulse=.34+1.48*pow(abs(sin(3.14159*s+2.*q+band)),11.);
 float brightness=vis*(.28+aux.z)*(.124+pulse*.41)*(.47+1.52*blast);
 brightness*=1.-.7*fuse*(1.-blast);
 if(t>=20.)brightness*=1.+.74*blast+halo*.58;
 if(arm>=24.&&arm<40.&&t<20.)brightness*=.35;
 if(t>=20.&&arm<24.)brightness*=.82;
 light=col*brightness*(.46+.54*influence)*smoothstep(.3,1.75,v.z);
 params=vec2(.1,0.);
}
`;
const shards = [];
for (let i = 0; i < 47; i++)
  for (let j = 0; j < 530; j++)
    shards.push(i, j / 530, gauss(), gauss(), rand(), rand(), rand(), rand());
