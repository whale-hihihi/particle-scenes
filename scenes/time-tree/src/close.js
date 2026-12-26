// Short cascades in world space: fast parent stars release a slower trail of motes.
// Each spawn is fixed to a branch, even when the viewer turns the camera.
const closeData = [];
{
  const prev = seed;
  seed = 182321;
  function fan(p, t, v, spread, count, watt) {
    function particle(origin, start, vel, life, radius, flux, kind) {
      closeData.push(...origin, start, ...vel, life, radius, flux, kind, rand());
    }
    // A descending fuse and ignition puff.
    for (let i = 0; i < 88; i++) {
      let k = i / 88,
        d = 0.43 * (1 - k);
      let x = add(p, scale(v, -d * 0.54));
      x[1] += 0.75 * d;
      particle(
        add(x, spray(0.036)),
        t - d,
        [v[0] * 0.3, -1.23, v[2] * 0.3],
        0.21,
        0.008,
        watt * 0.5,
        1,
      );
    }
    particle(p, t, [0.02, -0.14, 0.04], 0.245, 0.48, 1.6 * watt, 3);
    particle(p, t, [0.1, -0.24, 0.04], 0.67, 0.85, 0.21 * watt, 3);
    for (let i = 0; i < count; i++) {
      let a = i * 2.4 + range(-0.15, 0.15);
      const bold = i % 6 === 0;
      const k = Math.sqrt(rand()),
        r = spread * k * range(0.78, 1.14);
      const vel = add(v, [r * cos(a), range(-1.35, 0.45) + k * 0.96, r * sin(a)]);
      const start = t + 0.086 * rand() ** 2,
        life = range(0.64, 1.22),
        flux = range(0.63, 1.74) * watt;
      const x = add(p, spray(0.045));
      particle(x, start, vel, life, bold ? 0.014 : 0.007, flux * (bold ? 4.3 : 2.13), 0);
      // Fragments inherit the parent's decelerated velocity at detachment.
      for (let j = 0; j < 23; j++) {
        let age = life * range(0.04, 0.91),
          b = Math.exp(-1.1 * age);
        let q = add(x, scale(vel, (1 - b) / 1.1));
        q[1] -= 1.97 * age * age;
        let dv = scale(vel, b);
        dv[1] -= 3.94 * age;
        let off = add(scale(dv, range(0.03, 0.44)), spray(0.56));
        let fine = j % 5 !== 0;
        particle(
          q,
          start + age,
          off,
          range(0.26, 0.84),
          fine ? range(0.002, 0.006) : range(0.006, 0.011),
          flux * range(0.15, 0.82) * (1 - 0.67 * age),
          fine ? 1 : 2,
        );
      }
    }
    // A few fast, outward flying stars around the main downpour.
    for (let i = 0; i < 120; i++) {
      const w = norm(spray(2));
      const u = add(scale(w, range(0.9, spread * 1.95)), scale(v, 0.65));
      particle(
        p,
        t + rand() * 0.078,
        u,
        range(0.24, 0.73),
        range(0.0025, 0.0085),
        watt * range(0.46, 1.32),
        1,
      );
    }
  }
  fan([3.66, 3.32, 6.47], 8.25, [1.22, -1.77, -0.65], 2.5, 73, 1.08);
  fan([4.05, 3.05, 5.42], 8.63, [0.52, -1.21, -0.28], 2.2, 39, 0.82);
  fan([4.63, 3.34, 4.35], 9.03, [0.36, -1.95, 0.08], 1.51, 32, 0.66);
  fan([4.19, 2.68, 1.73], 9.95, [0.21, -1.35, 0.74], 3.32, 89, 1.13);
  fan([3.23, 2.56, 1.4], 10.23, [0.27, -1.95, 0.53], 2.6, 61, 0.92);
  fan([2.86, 2.43, 0.28], 10.83, [0.25, -1.55, 0.44], 2.06, 34, 0.63);
  seed = prev;
}
const closeVS =
  globals +
  `
uniform vec3 prevEye,prevSide,prevUp,prevFront;
uniform float prevFocal;
layout(location=0) in vec4 base;
layout(location=1) in vec4 motion;
layout(location=2) in vec4 traits;
out vec4 light;
out vec4 coords;
out vec2 style;
vec3 fly(float a,float kind){
 float drag=kind==0.?1.10:kind>2.5?4.:2.4;
 vec3 p=base.xyz+motion.xyz*((1.-exp(-drag*a))/drag);
 p.y-=(kind==0.?1.97:kind>2.5?.22:.82)*a*a;
 return p;
}
void cull(){gl_Position=vec4(2.,2.,2.,1.);}
void main(){
 float age=t-base.w, life=age/motion.w, k=traits.z, rand=traits.w;
 if(life<=0.||life>=1.){cull();return;}
 vec3 p=view(fly(age,k));
 if(p.z<.066){cull();return;}
 float close=1.-smoothstep(.08,1.75,p.z);
 float haze=float(k>2.5);
 vec3 old=fly(max(0.,age-(k==0.?.067:k==1.?.024:.013)),k)-prevEye;
 float z=max(.057,dot(old,prevFront));
 vec2 tip=p.xy*focal/p.z;
 vec2 delta=(tip-prevFocal*vec2(dot(old,prevSide),dot(old,prevUp))/z)*(1.-haze);
 float lng=min(length(delta),res.y*.46);
 vec2 axis=normalize(delta+vec2(.0001,.00021));
 vec2 perp=vec2(-axis.y,axis.x);
 float width=clamp(traits.x*focal/p.z,.54,res.y*.022);
 float defocus=(k==2.?2.5:1.)*close*close*res.y*.018;
 float size=mix(width+defocus,clamp(traits.x*focal/p.z,1.,res.y*.82),haze);
 float b=clamp(defocus/size,0.,1.);
 float extent=size*3.25;
 float along=mix(-lng-extent,extent,float(gl_VertexID/2)),sideways=(float(gl_VertexID%2)*2.-1.)*extent;
 vec2 screen=tip+axis*along+perp*sideways;
 gl_Position=vec4(2.*screen/res,0.,1.);
 coords=vec4(along,sideways,lng,size);
 float flint=smoothstep(0.,.037,life)*pow(1.-life,k==0.?.68:1.17);
 float shimmer=.57+.42*sin(t*(15.+11.*rand)+rand*81.);
 if(k==1.||k==2.)flint*=.12+shimmer*1.42+2.8*pow(shimmer,9.);
 if(k==3.)flint=exp(-life*4.)*smoothstep(0.,.058,life);
 float burn=sat(life+.12*rand+(k==0.?-.12:.04));
 vec3 hue=mix(vec3(1.,.69,.23),vec3(1.,.23,.013),smoothstep(.0,.47,burn));
 hue=mix(hue,vec3(1.,.042,.003),smoothstep(.4,1.,burn));
 if(k==3.)hue=vec3(1.,.38,.065);
 float fade=smoothstep(.07,.32,p.z)*(1.-smoothstep(5.,12.,p.z));
 float flow=traits.y*flint*fade*mix(1.,.19,b);
 light=vec4(hue*flow,flow);
 style=vec2(k,b);
}
`;
const closeFS =
  globals +
  `
in vec4 light;
in vec4 coords;
in vec2 style;
out vec4 frag;
void main(){
 float kind=style.x, b=style.y;
 vec2 q=coords.xy/coords.w;
 float len=coords.z/coords.w;
 vec2 d=vec2(q.x-clamp(q.x,-len,0.),q.y);
 float r=dot(d,d);
 float head=dot(q,q);
 float ramp=smoothstep(-len-.2,.16,q.x);
 float profile=exp(-r*2.65)*(.08+.9*ramp)+.63*exp(-2.*head);
 profile+=.17*exp(-r*.34)*(.21+.79*ramp);
 profile=mix(profile,.56*(1.-smoothstep(.52,1.65,r))*(.26+.74*ramp)+.13*exp(-.4*r),b);
 if(kind==3.)profile=.27*exp(-1.4*r)+2.4*exp(-56.*r)+.49*exp(-pow(abs(q.y)*110.,1.2)-1.9*abs(q.x));
 vec3 col=profile*light.rgb+vec3(.27,.30,.18)*light.a*exp(-head*6.)*(1.-b);
 frag=vec4(col,1.);
}
`;
