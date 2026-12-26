// SI gravity, with ten metres represented by one world unit.
// Relative drag approximated separately in the vertical and horizontal planes.
const grav = 9.81 / 10,
  flashTime = 16,
  firstFall = 16.25;
function sink(age, vt, v0) {
  const x = (age * grav) / vt;
  return ((vt * vt) / grav) * Math.log(Math.cosh(x) + (v0 / vt) * Math.sinh(x));
}
function drift(age, v, w, k) {
  const dx = v[0] - w[0],
    dz = v[1] - w[1],
    rate = Math.max(0.0001, k * Math.hypot(dx, dz));
  const l = Math.log1p(rate * age) / rate;
  return [w[0] * age + l * dx, w[1] * age + l * dz];
}
function waterfall() {
  seed = 7596305;
  // Each pulse detaches as a whole. No stationary nozzle replenishes the visible fringe.
  function plume(p, start, a, life, weight, scale, trail, wind, dr, headV) {
    let vt = 0.71 + 1.18 * scale;
    function center(s) {
      const d = drift(s, dr, wind, 0.99);
      return [p[0] + d[0], p[1] - sink(s, vt, headV), p[2] + d[1]];
    }
    const phase = rand(),
      sparkCount = Math.floor(417 * weight);
    flares.push(...p, start, phase, weight, scale, life);
    // Small puffs peel away as the burning packet passes. Old smoke rises and drifts.
    for (let j = 0; j < 5; j++) {
      let when = life * j * 0.2;
      vapor.push(...center(when), start + when, rand(), weight * (1 - j * 0.11), wind[0], wind[1]);
    }
    for (let j = 0; j < sparkCount; j++) {
      let delay = life * pow(rand(), 0.91),
        t = start + delay;
      let s = delay / life,
        m = rand(),
        plumeCore = j % 8 === 0;
      let radius = plumeCore ? range(0.68, 1) : range(0.14, 0.97),
        fine = radius < 0.49;
      let turn = a + rand() * tau;
      let speed = range(0.09, 0.54) * Math.pow(rand(), 0.53) * scale;
      const plumeWind = 0.087 * sin(12 * delay + phase * 6) + 0.096 * sin(6 * delay + a);
      let o = center(delay);
      const r = 0.013 + 0.031 * s;
      o = add(o, spray(r));
      const dv = drift(delay + 0.01, dr, wind, 0.99),
        d0 = drift(delay, dr, wind, 0.99);
      let vx = (dv[0] - d0[0]) * 100 + speed * sin(turn) + plumeWind;
      let vz = (dv[1] - d0[1]) * 100 + speed * cos(turn) + plumeWind * 0.61;
      let vy = (sink(delay + 0.01, vt, headV) - sink(delay, vt, headV)) * 100;
      // Finer ash has more surface area per unit mass. It sheds momentum faster.
      vy += scale * (plumeCore ? range(0.82, 1.78) : range(0.36, 1.81)) * mix(1, 0.88, s);
      let end = (0.56 + 0.96 * radius) * range(0.68, 1.1) * trail;
      let temp = range(0.89, 1.065);
      let power = mix(0.76, 1.13, rand()) * weight * (1 - 0.3 * s * s) * (plumeCore ? 2.5 : 1);
      let size = (0.006 + 0.0094 * radius) * (plumeCore ? 1.52 : 1);
      jets.push(
        ...o,
        t,
        vx,
        vy,
        vz,
        end,
        wind[0],
        wind[1],
        radius,
        phase,
        size,
        power,
        temp,
        rand(),
      );
    }
  }
  // Anchor the showers under the lowest boughs, varying distance from the viewer.
  for (let i = 0; i < 149; i++) {
    let a = i * 2.39996323;
    let radius = i < 64 ? range(7.27, 8.32) : range(2.05, 7.42);
    let anchor = polar(
      a,
      radius,
      3.62 + 0.25 * sin(a * 4) + range(-0.42, 0.32) + 0.12 * cos(radius * 2),
    );
    const p = bend(anchor);
    let size = range(0.76, 1.21),
      interval = range(2.43, 3.41);
    let start = firstFall;
    const weight = range(0.63, 1.21),
      vx = 0.108 + 0.14 * sin(a * 3.2);
    for (let j = 0; start < 28.79 && j < 7; j++) {
      let point = add(p, spray(j === 0 ? 0.015 : 0.168));
      let dur = range(1.36, 2.04) * (j === 0 ? 0.96 : 1);
      let breeze = [vx + 0.32 * sin(1.8 * a + 0.64 * start), 0.18 * cos(0.8 * start + a * 2)];
      const sp = range(0.05, 0.28),
        off = a + range(-0.94, 0.94);
      if (j === 0 || rand() > 0.07)
        plume(
          point,
          start,
          a,
          dur,
          weight,
          size,
          range(0.85, 1.12),
          breeze,
          [sp * sin(off), sp * cos(off)],
          range(0.032, 0.196),
        );
      start += interval + gauss() * 0.54 + (j === 0 ? range(-1.04, 0.63) : 0);
    }
  }
  // A slower layer of small drifters fills gaps as older packets go dark.
  // These follow the main drop. The initial 149 points still share one cue.
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 44; i++) {
      let a = i * 2.39996 + 0.53 * j;
      let p = bend(polar(a, range(3.45, 8.11), 3.82 + 0.23 * sin(a * 4) + range(-0.39, 0.34)));
      const time = 17.33 + 3.1 * j + rand() * 1.76;
      if (time < 29.1)
        plume(
          p,
          time,
          a,
          range(1.46, 2.09),
          range(0.69, 1.0),
          range(0.7, 1.0),
          range(0.79, 0.98),
          [0.08 + sin(a) * 0.21, 0.21 * cos(a)],
          [sin(a) * 0.182, cos(a) * 0.19],
          range(0.01, 0.08),
        );
    }
  // The outward flight crosses these low boughs. Their positions stay fixed in world space.
  for (let i = 0; i < 7; i++) {
    let a = 4.03 + i * 0.18;
    let z = polar(a, 3.94 + i * 0.64, 3.65 + 0.21 * cos(i * 1.7));
    plume(z, 16.52 + i * 0.28, a, 1.31, 1.08, 1.14, 1.22, [0.05, -0.1], [0.05, -0.1], 0.14);
  }
  // A second row on the far side of the fork. The camera moves BACK through
  // the fringe, so the viewer can follow the same packets as they recede.
  for (const [x, y, z, at, w] of [
    [-2.68, 3.61, -1.6, 16.54, 0.68],
    [-3.75, 3.46, -0.74, 16.84, 0.59],
    [-4.53, 3.23, -1.56, 17.01, 0.78],
    [-4.83, 3.46, -1.0, 17.2, 0.75],
    [-5.72, 3.63, -0.05, 17.61, 0.73],
    [-6.16, 3.3, 0.3, 17.79, 0.69],
    [-6.7, 3.17, 0.86, 17.94, 0.62],
    [-7.28, 3.06, 1.69, 18.11, 0.7],
  ])
    plume([x, y, z], at, 4.82, 1.76, w, 1.2, 1.21, [0.08, 0.16], [0.06, -0.09], 0.17);
}
waterfall();

const jetVS =
  globals +
  `
layout(location=0) in vec4 spawn;
layout(location=1) in vec4 vel;
layout(location=2) in vec4 air;
layout(location=3) in vec4 life;
uniform vec3 prevEye,prevSide,prevUp,prevFront;
uniform float prevFocal;
out vec4 coords;
out vec4 light;
out vec2 style;

// Exact solution of du/dt = g (1 - u^2/vt^2), positive downwards.
// Horizontal drag acts on the particle's velocity relative to the air.
vec3 path(float age){
 const float g=.981;
 float vt=2.52*sqrt(air.z), u=age*g/vt;
 float dy=vt*vt/g*log(cosh(u)+(vel.y/vt)*sinh(u));
 vec2 v=vel.xz-air.xy;
 float damp=max(.0001,g*length(v)/(vt*vt));
 vec2 xz=air.xy*age+v*log(1.+damp*age)/damp;
 xz+=vec2(sin(age*8.+life.w*78.),cos(age*6.+air.w*10.))*.028*age*age;
 float eddy=age*age*(.015+.034*(1.-air.z));
 xz+=eddy*vec2(sin(7.*age+air.w*15.),cos(10.*age+air.w*8.));
 return spawn.xyz+vec3(xz.x,-dy,xz.y);
}
// Sample Planck radiance in three bands for the incandescent grains.
// Separate amber emission vanishes as combustion ceases.
vec3 emission(float heat,float gas){
 vec3 lambda=vec3(.640,.545,.455);
 vec3 bands=pow(.640/lambda,vec3(5.))*exp(vec3(22480./2360.)-14388./(lambda*heat));
 return bands+gas*vec3(1.44,.255,.003);
}
void main(){
 float age=t-spawn.w, u=age/vel.w;
 if(age<=0.||u>=1.){gl_Position=vec4(2.,2.,2.,1.);return;}
 vec3 v=view(path(age));
 if(v.z<.084){gl_Position=vec4(2.,2.,2.,1.);return;}
 float near=1.-smoothstep(.14,1.42,v.z);
 float distanceBlend=smoothstep(4.,16.,v.z);
 float fleck=step(.74,life.w);
 float dt=mix(.032,.119,distanceBlend)*mix(.34,1.28,air.z)*(1.-.75*smoothstep(.41,.81,u));
 dt*=1.-.73*fleck;
 vec3 old=path(max(0.,age-dt))-prevEye;
 vec2 tip=focal*v.xy/v.z,base=prevFocal*vec2(dot(old,prevSide),dot(old,prevUp))/max(.069,dot(old,prevFront));
 vec2 dir=normalize(tip-base+vec2(.001,.001));
 float len=min(length(tip-base),res.y*.42);
 float w=clamp(life.x*focal/v.z*sqrt(1.-u*.68)*mix(.42,1.,smoothstep(.3,3.5,v.z)),.47,res.y*.007);
 w*=1.-.12*fleck;
 float blur=near*near*res.y*.007*(.22+life.w);
 float size=w+blur, defocus=blur/size;
 float margin=2.5*size;
 float x=mix(-len-margin,margin,float(gl_VertexID/2)), y=(float(gl_VertexID%2)*2.-1.)*margin;
 vec2 screen=tip+x*dir+y*vec2(-dir.y,dir.x);
 gl_Position=vec4(2.*screen/res,0.,1.);
 coords=vec4(x,y,len,size);
 float burn=1.-smoothstep(.24,.64,u);
 // Variable cooling timescale and shrinking luminous surface.
 float heat=930.+1430.*exp(-.285*u-.59*u*u*u)*life.z;
 float charGlow=1.-smoothstep(.60,.967,u);
 float glow=pow(max(0.,1.-u),.37);
 float flicker=.72+.22*sin(45.*age+life.w*82.)+.35*pow(max(0.,cos(t*17.+air.w*311.)),8.);
 float power=life.y*smoothstep(.0,.051,age)*glow*flicker*(1.-.19*smoothstep(.05,.43,u));
 power*=smoothstep(.092,.36,v.z)*(1.-.86*defocus);
 float blink=pow(max(0.,sin(life.w*115.+t*31.)),8.);
 power*=mix(.57,.71,distanceBlend)*(1.+fleck*(.37+blink*1.49));
 vec3 ash=vec3(.47,.035,.001)*charGlow*smoothstep(.27,.61,u);

 light=vec4((emission(heat,burn)+ash*(.56+1.76*blink))*power,power);
 style=vec2(defocus,air.z);
}
`;
const jetFS =
  globals +
  `
in vec4 coords;
in vec4 light;
in vec2 style;
out vec4 frag;
void main(){
 vec2 p=coords.xy/coords.w;
 float l=coords.z/coords.w;
 vec2 d=vec2(p.x-clamp(p.x,-l,0.),p.y);
 float r=dot(d,d), h=dot(p,p);
 float along=smoothstep(-l-.4,.18,p.x);
 float streak=exp(-r*2.61)*(.04+.92*along)+.81*exp(-2.6*h);
 streak+=.098*exp(-r*.41)*(.33+.67*along);
 streak=mix(streak,.39*(1.-smoothstep(.79,1.79,r))*(.34+.66*along),style.x);
 frag=vec4(light.rgb*streak,1.);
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
 float a=t-root.w;
 float duration=mix(.28,2.58,fog);
 if(a<0.||a>duration){gl_Position=vec4(2.,2.,2.,1.);return;}
 vec3 p=root.xyz;
 if(fog>.5){
   p.xz+=a*(spec.zw+vec2(.12,.034))+.043*sin(spec.x*11.+a*3.);
   p.y+=.062*a+.076*a*a;
 }
 vec3 v=view(p);
 if(v.z<.12){gl_Position=vec4(2.,2.,2.,1.);return;}
 uv=vec2(float(gl_VertexID/2),float(gl_VertexID%2))*2.-1.;
 float size=mix(.13+.15*spec.x,.082+sqrt(a)*.249+.27*a,fog);
 gl_Position=vec4(2.*(focal*v.xy/v.z+uv*min(res.y*.79,size*focal/v.z))/res,0.,1.);
 float x=smoothstep(.0,.057,a)*(1.-smoothstep(.05,duration,a));
 light=mix(vec3(1.,.32,.075)*1.96*x*x,
          mix(vec3(.057,.034,.026),vec3(.015,.015,.020),smoothstep(.08,1.1,a))*x,
          fog)*spec.y*smoothstep(.14,1.2,v.z);
 rnd=spec.xy;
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
   vec2 p=uv*.03+rnd.xy+vec2(-.004*t,-.005*t);
   float n=noise(p*.55)+.7*noise(p*1.6)+.36*noise(p*3.8)+.18*noise(p*9.);
   frag=vec4(light*exp(-3.2*r)*smoothstep(.72,1.86,n)*(1.-r),1.);
 }else{
   float x=abs(uv.x),y=abs(uv.y);
   frag=vec4(light*(exp(-15.*r)+exp(-190.*y-5.*x)*.58+vec3(2.,4.,8.)*exp(-480.*r)),1.);
 }
}
`;
