// The two scenes of Huntu's page: a, the ravens over a valley, and c, the
// three beacons. Each is drawn from one number, the
// veil: 0 is off, 1 is on. A shader paints the air and the land, and a flat
// canvas above it draws what has an outline.
const Scenes = (() => {
  const NOISE = `#version 300 es
precision highp float;
uniform vec2 R; uniform float T, V, HX; uniform vec4 B0, B1; uniform sampler2D RUNES;
out vec4 O;
float h1(float n){ return fract(sin(n*127.1)*43758.5453); }
float h2(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float n1(float x){ float i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(h1(i),h1(i+1.),f); }
float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*n2(p); p=p*2.03+vec2(17.1,9.2); a*=.5; } return s; }
const vec3 ICE=vec3(.16,.84,1.), VIO=vec3(.47,.24,1.), HOT=vec3(.42,.55,.86), FROST=vec3(.80,.95,1.);
float stars(vec2 p){ vec2 q=p*90.; vec2 i=floor(q); float r=h2(i); if(r<.965) return 0.;
  vec2 c=vec2(h2(i+3.),h2(i+7.))*.6+.2; float d=length(fract(q)-c);
  return smoothstep(.13,.0,d)*(r-.965)/.035*(.55+.45*sin(T*1.3+r*900.)); }
// Hanging light: soft above, with a sharp hem below, drawn in rays.
vec3 curtain(vec2 p,float hem,float seed,float tall,float runes){
  float fold=fbm(vec2(p.x*1.15+seed*3.7+T*.018,T*.035+seed));
  float x=p.x+ (fold-.5)*.55;
  float y0=hem+(fold-.5)*.30+.02*sin(p.x*9.+T*.3+seed);
  float d=p.y-y0;
  float ray=.28+.95*pow(n2(vec2(x*26.+seed*9.,T*.22)),2.2)+.35*pow(n2(vec2(x*90.,T*.4+seed)),3.);
  float body=smoothstep(-.012,.02,d)*exp(-max(d,0.)/tall);
  vec3 c=mix(mix(FROST,ICE,smoothstep(0.,.06,d)),VIO,smoothstep(.05,tall*1.3,d)); c=mix(c,HOT,smoothstep(tall*1.1,tall*2.6,d)*.75);
  float k=body*ray;
  if(runes>0.){
    float n=34.; float col=floor(x*n); float sp=.02+.03*h1(col+seed*31.);
    float v=(-p.y+ -T*-sp)*n*.62+h1(col)*50.; float row=floor(-v);
    vec2 g=vec2(fract(x*n),fract(-v)); float id=mod(-row,5.);
    float a=texture(RUNES,vec2((id+clamp(g.x*1.2-.1,0.,1.))/5.,1.-g.y)).r;
    float on=step(.42,h1(col*1.7+seed))*(.35+.65*n2(vec2(col*.7,row*.23-T*.5)));
    k+=a*on*body*runes*(.5+ray);
  }
  return c*k; }
`;
  // The ravens' night has three layers: the sky, the land as a mesh, and the
  // light in front of it.
  const SKY =
    NOISE +
    `
void main(){ vec2 p=(gl_FragCoord.xy-.5*R)/R.y;
  // Watched, pale moonlight stands behind the mountains; hidden, it cools.
  vec3 low=mix(vec3(.038,.048,.092),vec3(.016,.098,.150),V), high=mix(vec3(.016,.011,.040),vec3(.008,.014,.036),V);
  vec3 c=mix(low,high,smoothstep(-.10,.44,p.y)); float gx=(p.x-HX*.80)/.62, gy=(p.y-.03)/.20;
  c+=mix(HOT*.24,ICE*.30,V)*exp(-gx*gx-gy*gy*(gy>0.?1.:.4))+VIO*.20*exp(-gx*gx*.35-gy*gy*.22);
  float haze=fbm(vec2(p.x*2.2+T*.010,p.y*7.)); c+=mix(HOT,VIO,.55)*haze*haze*.09*exp(-gy*gy*.18)*(1.-.5*V);
  c+=stars(p)*.9*FROST*smoothstep(-.1,.2,p.y);
  if(V>0.) c+=curtain(p*vec2(1.2,1.),mix(.42,.10,V),4.,.13,0.)*.50*V;
  O=vec4(c+(h2(gl_FragCoord.xy)-.5)/200.,1.); }`;
  const LANDV = `#version 300 es
precision highp float; in vec2 a; uniform vec2 R; uniform float HX, C; uniform vec3 P[4]; out vec3 w, m;
float h2(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
float land(vec2 q){ float s=0.,k=.5,g=1.; vec2 r=q*.085+vec2(3.7,8.2);
  for(int i=0;i<5;i++){ float n=1.-abs(2.*n2(r)-1.); n=mix(n,n*n,.6); s+=n*k*g; g=clamp(n*1.6,0.,1.); r=mat2(1.6,1.2,-1.2,1.6)*r+3.1; k*=.46; }
  float cx=HX*14./1.2; float dx=q.x-cx*q.y/14.; float off=sqrt(dx*dx+9.)-3.; float up=smoothstep(3.,20.,off*.62+max(q.y-15.,0.)*.62);
  float y=s*17.*up+.30*n2(q*.55)+.10*n2(q*1.3)-.3*up;
  // Each beacon stands in the middle of a terrace cut into the slope.
  if(C>.5) for(int i=0;i<4;i++){ vec2 d=q-P[i].xy; float r=i==0?1.6:P[i].y*.055+.7; y=mix(y,P[i].z+d.y*(.06+P[i].y*.011),1.-smoothstep(r*1.02,r*1.75,length(d))); }
  return y; }
void main(){ float z=3.6*pow(20.,a.y); float x=a.x*z*max(R.x/R.y,.9)*.62; float y=land(vec2(x,z)); w=vec3(x,y,z); float e=.05+z*.012; m=normalize(vec3(land(vec2(x-e,z))-land(vec2(x+e,z)),2.*e,land(vec2(x,z-e))-land(vec2(x,z+e))));
  vec2 s=vec2(x,(y-2.75))/z*1.2+vec2(0.,-.075); gl_Position=vec4(s*vec2(R.y/R.x,1.)*2.*z,(z-3.)/80.*2.*z-z,z); }`;
  const LAND = `#version 300 es
precision highp float; in vec3 w, m; uniform float T,V,HX,C; uniform vec4 G; uniform vec3 P[4]; out vec4 O;
const vec3 ICE=vec3(.16,.84,1.),HOT=vec3(.55,.66,.95),VIO=vec3(.47,.24,1.),FROST=vec3(.86,.95,1.);
float foot(vec2 g){ vec2 q=w.xz-g; float d=length(q); return smoothstep(2.6,1.9,d); }
float rim(vec2 g){ float d=length(w.xz-g); return smoothstep(.16,.0,abs(d-2.35)); }
void main(){ vec3 n=normalize(cross(dFdx(w),dFdy(w))); if(n.y<0.) n=-n; n=normalize(mix(m,n,.22));
  float moon=max(dot(n,normalize(vec3(-.62,.52,-.34))),0.);
  float snow=smoothstep(.42,.78,n.y); 
  vec3 c=mix(vec3(.012,.013,.030),mix(vec3(.150,.140,.300),vec3(.095,.195,.300),V),snow)*(.16+1.15*moon);
  // The far sky lights the ridges from behind.
  c+=mix(HOT*.34+VIO*.20,ICE*.42,V)*pow(max(dot(n,normalize(vec3(.15,.25,.95))),0.),2.)*.34*smoothstep(10.,40.,w.z);
  c+=ICE*n.y*V*.075*(1.-C*.6);
  float k=w.y*2.6; float fw=fwidth(k); float l=(1.-smoothstep(0.,fw*1.25,abs(fract(k+.5)-.5)))*smoothstep(1.1,.35,fw);
  float f=(foot(G.xy)+foot(G.zw)), e=(rim(G.xy)+rim(G.zw)); float seen=mix(1.,.55*smoothstep(-.02,.10,(w.y-2.75)/w.z*1.2-.075),V); f*=seen; e*=seen;
  if(C>.5){ float d0=length(w.xz-P[0].xy); f=smoothstep(1.6,1.1,d0); e=smoothstep(.10,.0,abs(d0-1.45)); for(int i=1;i<4;i++){ float s=clamp(V*4.4-float(i-1),0.,1.); float d=length(w.xz-P[i].xy)/(P[i].y*.055+.7); f+=smoothstep(1.,.7,d)*s; e+=smoothstep(.07,0.,abs(d-.93))*s; } }
  float sweep=exp(-pow(abs(fract(w.z*.022-T*.06)-.5)*26.,2.))*(1.-V);
  vec3 line=mix(mix(VIO,HOT,smoothstep(.5,9.,w.y)),mix(ICE,VIO,smoothstep(1.,10.,w.y)),V); c+=line*l*(.30+.95*sweep+f*.4);
  vec2 q=fract(w.xz*4.)-.5; float dots=smoothstep(.20,.08,length(q))*smoothstep(mix(26.,60.,C),mix(12.,24.,C),w.z);
  vec3 lit=C>.5?mix(FROST,ICE,.35):mix(FROST,mix(HOT,ICE,V),.30); c+=lit*dots*f*.80+lit*f*.06+mix(lit,C>.5?ICE:mix(HOT,ICE,V),.5)*e*.55;
  vec2 h=w.xz-(C>.5?P[0].xy:vec2(HX*14./1.2,14.)); float r=dot(h,h); c+=HOT*(.34/(r+.55))*mix(1.,.55,V)*(.3+n.y);
  float fog=1.-exp(-max(w.z-12.,0.)*.030); c=mix(c,mix(vec3(.082,.034,.128),vec3(.024,.094,.150),V),fog*.80);
  O=vec4(c,1.); }`;
  const FRONT =
    NOISE +
    `
// Projected light: crisp at the eye, softer and wider on its way, and thinned
// out before the ground, where only the lit spot is left.
float beam(vec2 p,vec4 b){ vec2 v=p-b.xy,g=b.zw-b.xy; float L=length(g); vec2 d=g/L; float a=dot(v,d);
  float s=abs(v.x*d.y-v.y*d.x), u=a/L, w=.0012+u*.1615; if(a<0.) return 0.;
  float body=1.-smoothstep(w*mix(.72,.22,smoothstep(0.,.7,u)),w*mix(1.,1.22,u),s);
  float rim=smoothstep(w*.12,0.,abs(s-w*.96))*.4*(1.-smoothstep(.02,.35,u));
  return (body*.68+rim)*(1.-.62*smoothstep(.35,.95,u))*(1.-smoothstep(.82,1.10,u))*(.42+.58*exp(-a*3.))*(.83+.045*sin(a*15.-T*.9)); }
void main(){ vec2 p=(gl_FragCoord.xy-.5*R)/R.y; vec3 c=vec3(0.);
  float edge=.02+.05*sin(p.x*5.+T*.4); float cut=mix(1.,smoothstep(edge-.10,edge+.10,p.y),V);
  float b=beam(p,B0)+beam(p,B1); c+=mix(FROST,mix(HOT,ICE,V*.7),.42)*b*cut*.42; for(int i=0;i<2;i++){ vec2 e=p-(i==0?B0.xy:B1.xy); float q=length(e); c+=mix(HOT,ICE,V)*exp(-q*150.)*.55; }
  float k=(p.x-HX)/.62; float env=mix(.34,1.,exp(-k*k));
  if(V>0.){ c+=curtain(p*vec2(.9,1.),mix(1.25,-.38,V),1.,.50,1.5)*.50*env*V;
  c+=curtain(p*vec2(.7,1.)+vec2(.3,0.),mix(1.35,-.27,V),5.,.36,.9)*.34*env*V; }
  float hit=(p.y-edge)*13.; c+=ICE*b*exp(-hit*hit)*V*.7;
  O=vec4(c,0.); }`;
  const BIRDV = `#version 300 es
precision highp float; in vec3 a, b, d; uniform vec2 R; out vec3 w, n, k;
void main(){ w=a; n=b; k=d; float z=a.z; vec2 s=vec2(a.x,a.y-2.75)/z*1.2+vec2(0.,-.075); gl_Position=vec4(s*vec2(R.y/R.x,1.)*2.*z,(z-3.)/80.*2.*z-z,z); }`;
  // Black feathers show by the light that slides over them.
  const BIRD = `#version 300 es
precision highp float; in vec3 w, n, k; uniform float T,V; out vec4 O;
const vec3 HOT=vec3(.55,.66,.95),CYA=vec3(.12,.84,1.),VIO=vec3(.45,.27,1.);
void main(){ vec3 v=normalize(vec3(0.,2.75,0.)-w), m=normalize(n); if(dot(m,v)<0.) m=-m;
  vec3 L=normalize(vec3(-.55,.70,-.45)), B=normalize(vec3(.45,-.10,.88)); vec3 rimc=mix(HOT,CYA,V), cool=mix(VIO,CYA,.35);
  bool feather=k.z>.5&&k.z<2.5; float x=abs(k.x), barb=0.;
  // The body has small feathers too, laid like scales and pointing back.
  if(k.z<.5){ vec2 g=vec2(k.x*7.,k.y*58.); g.x+=.5*mod(floor(g.y),2.); vec2 f=fract(g)-vec2(.5,0.); float r=length(f*vec2(1.5,1.)); barb=smoothstep(.55,1.,r); m=normalize(m+vec3(f.x*.7,.3*(.5-f.y),0.)*.32); }
  float d=max(dot(m,v),0.), back=1.-d;
  vec3 c=vec3(.007,.008,.017)+vec3(.060,.075,.135)*max(dot(m,L),0.);
  // Two sheens: broad violet, as on a real raven, and a narrow cold one.
  vec3 h=normalize(L+v); float s=max(dot(m,h),0.); c+=mix(VIO,cool,s)*pow(s,7.)*.20+mix(cool,vec3(1.),.3)*pow(s,38.)*.42;
  // The glow of the horizon comes from behind and below.
  c+=rimc*(pow(max(dot(m,B),0.),2.)*.16+pow(max(-m.y,0.),2.)*.045);
  if(!feather) c=c*(1.-.26*barb)+mix(rimc,cool,smoothstep(-.5,.5,m.y))*pow(back,3.5)*.60;
  if(feather){ float tip=smoothstep(.25,1.,k.y); if(k.z<1.5) c+=vec3(.040,.043,.088)+mix(VIO,rimc,.35)*.040;
    c*=.55+.45*smoothstep(1.,.45,x)+.15*tip; c*=.88+.12*sin(k.y*64.-x*8.);
    vec3 glint=mix(cool,rimc,.25+.45*tip); c+=glint*smoothstep(.18,.03,x)*(k.z<1.5?.34:.07)*smoothstep(.02,.3,k.y);
    c+=glint*smoothstep(.74,.97,x)*(k.z<1.5?.24:.10);
    c+=rimc*pow(back,3.)*.10; }
  if(k.z>3.5){ O=vec4(mix(rimc,vec3(1.),.55+.45*max(dot(m,v),0.)),1.); return; }
  if(k.z>2.5) c+=vec3(.03,.035,.055)+vec3(.10,.11,.16)*max(dot(m,L),0.);
  // By moonlight alone the feathers need more of it to stand off the sky.
  c*=mix(1.42,1.15,V); c+=vec3(.34,.40,.60)*pow(max(dot(m,L),0.),3.)*.08*(1.-V);
  float fog=1.-exp(-max(w.z-12.,0.)*.018); c=mix(c,mix(vec3(.040,.042,.095),vec3(.022,.060,.100),V),fog*.7); O=vec4(c,1.); }`;
  const VERT = `#version 300 es
in vec2 a; void main(){ gl_Position=vec4(a,0,1); }`;

  function rune(g, i, x, y, h) {
    g.save();
    g.translate(x - (h * 5) / 16, y);
    g.scale(h / 16, h / 16);
    g.lineWidth = 1.25;
    g.lineCap = "butt";
    g.lineJoin = "miter";
    g.stroke(new Path2D(FALDR[i]));
    g.restore();
  }
  // The word faldr, and never a rune by itself: the shader reads it in order.
  function runes(gl) {
    const c = document.createElement("canvas");
    c.width = 320;
    c.height = 64;
    const g = c.getContext("2d");
    g.fillStyle = "#000";
    g.fillRect(0, 0, 320, 64);
    g.strokeStyle = "#fff";
    for (let i = 0; i < 5; i++) rune(g, i, 32 + i * 64, 10, 44);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }
  function program(gl, text, vert = VERT) {
    const p = gl.createProgram();
    for (const [kind, src] of [
      [gl.VERTEX_SHADER, vert],
      [gl.FRAGMENT_SHADER, text],
    ]) {
      const s = gl.createShader(kind);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    return p;
  }

  // The land's height, the same as in the shader.
  const fr = (x) => x - Math.floor(x),
    step = (a, b, x) => {
      x = Math.max(0, Math.min(1, (x - a) / (b - a)));
      return x * x * (3 - 2 * x);
    };
  const hash = (x, y) => {
    let a = fr(x * 123.34),
      b = fr(y * 456.21);
    const d = a * (a + 45.32) + b * (b + 45.32);
    return fr((a + d) * (b + d));
  };
  const noise = (x, y) => {
    const i = Math.floor(x),
      j = Math.floor(y);
    let u = x - i,
      v = y - j;
    u = u * u * (3 - 2 * u);
    v = v * v * (3 - 2 * v);
    const a = hash(i, j),
      b = hash(i + 1, j),
      c = hash(i, j + 1),
      d = hash(i + 1, j + 1);
    return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v;
  };
  function height(x, z, hx) {
    let s = 0,
      k = 0.5,
      g = 1,
      a = x * 0.085 + 3.7,
      b = z * 0.085 + 8.2;
    for (let i = 0; i < 5; i++) {
      let n = 1 - Math.abs(2 * noise(a, b) - 1);
      n = n + (n * n - n) * 0.6;
      s += n * k * g;
      g = Math.max(0, Math.min(1, n * 1.6));
      [a, b] = [1.6 * a - 1.2 * b + 3.1, 1.2 * a + 1.6 * b + 3.1];
      k *= 0.46;
    }
    const dx = x - (hx * z) / 1.2,
      off = Math.sqrt(dx * dx + 9) - 3,
      up = step(3, 20, off * 0.62 + Math.max(z - 15, 0) * 0.62);
    return s * 17 * up + 0.3 * noise(x * 0.55, z * 0.55) + 0.1 * noise(x * 1.3, z * 1.3) - 0.3 * up;
  }
  const mix = (a, b, t) => a + (b - a) * t;
  // A cairn with a fire on it, the old sea road's beacon.
  function beacon(g, x, y, u, lit, t) {
    g.save();
    g.lineWidth = 1;
    g.strokeStyle = `rgba(70,214,255,${0.35 + 0.4 * lit})`;
    const w = [0.62, 0.54, 0.47, 0.4, 0.34, 0.29],
      h = 0.27;
    w.forEach((a, i) => {
      const b = a - 0.045,
        o = (i % 2 ? 0.05 : -0.04) * u,
        y0 = y - i * h * u,
        y1 = y0 - h * u;
      g.beginPath();
      g.moveTo(x + o - a * u, y0);
      g.lineTo(x + o - b * u, y1);
      g.lineTo(x + o + b * u, y1);
      g.lineTo(x + o + a * u, y0);
      g.closePath();
      g.fillStyle = "#0b121c";
      g.fill();
      g.stroke();
      g.beginPath();
      g.moveTo(x + o + a * u * 0.25, y0);
      g.lineTo(x + o + b * u * 0.25, y1);
      g.lineTo(x + o + b * u, y1);
      g.lineTo(x + o + a * u, y0);
      g.closePath();
      g.fillStyle = "#070c14";
      g.fill();
    });
    if (lit > 0) {
      const Y = y - 1.9 * u,
        f = 1 + 0.1 * Math.sin(t * 9) + 0.06 * Math.sin(t * 23),
        q = g.createRadialGradient(x, Y, 0, x, Y, u * 3.2 * f);
      g.globalAlpha = lit;
      q.addColorStop(0, "rgba(214,238,252,.85)");
      q.addColorStop(0.14, "rgba(70,214,255,.45)");
      q.addColorStop(1, "rgba(70,214,255,0)");
      g.fillStyle = q;
      g.fillRect(x - u * 4, Y - u * 4, u * 8, u * 8);
      g.fillStyle = "#eaf6fe";
      g.beginPath();
      g.moveTo(x - 0.22 * u, Y + 0.28 * u);
      g.lineTo(x - 0.27 * u, Y - 0.05 * u);
      g.lineTo(x - 0.08 * u, Y - 0.2 * u);
      g.lineTo(x + 0.02 * u, Y - 0.72 * u * f);
      g.lineTo(x + 0.13 * u, Y - 0.22 * u);
      g.lineTo(x + 0.27 * u, Y - 0.1 * u);
      g.lineTo(x + 0.2 * u, Y + 0.28 * u);
      g.closePath();
      g.fill();
    }
    g.restore();
  }
  // A small house with a light on.
  function house(g, x, y, u, v) {
    const poly = (l, f, k) => {
      g.beginPath();
      l.forEach(([a, b], i) => (i ? g.lineTo(x + a * u, y - b * u) : g.moveTo(x + a * u, y - b * u)));
      g.closePath();
      g.fillStyle = f;
      g.fill();
      if (k) {
        g.strokeStyle = k;
        g.lineWidth = 1;
        g.stroke();
      }
    };
    g.save();
    g.globalAlpha = 1 - 0.35 * v;
    const e = "rgba(70,214,255,.55)";
    poly(
      [
        [-0.9, 0],
        [0.25, -0.12],
        [0.25, 0.62],
        [-0.9, 0.7],
      ],
      "#0b121c",
      e,
    );
    poly(
      [
        [0.25, -0.12],
        [1, 0.06],
        [1, 0.7],
        [0.62, 1.22],
        [0.25, 0.62],
      ],
      "#070c14",
      e,
    );
    poly(
      [
        [-1.05, 0.62],
        [0.18, 0.52],
        [0.64, 1.3],
        [-0.55, 1.32],
      ],
      "#a9bfd2",
      "#e4eff8",
    );
    poly(
      [
        [0.18, 0.52],
        [0.64, 1.3],
        [1.12, 0.62],
        [1.02, 0.6],
        [0.63, 1.14],
        [0.29, 0.52],
      ],
      "#dbe7f1",
    );
    g.shadowColor = "#dfe6f7";
    g.shadowBlur = 26;
    poly(
      [
        [-0.52, 0.2],
        [-0.12, 0.17],
        [-0.12, 0.47],
        [-0.52, 0.5],
      ],
      "#ffc58a",
    );
    poly(
      [
        [0.5, 0.14],
        [0.76, 0.2],
        [0.76, 0.5],
        [0.5, 0.46],
      ],
      "#ffa676",
    );
    g.restore();
  }

  const mono = (px) => `${px}px "JetBrains Mono", ui-monospace, monospace`;
  function brackets(g, x, y, w, h, a, col) {
    g.strokeStyle = col;
    g.globalAlpha = a;
    g.lineWidth = 1.5;
    g.beginPath();
    for (const [i, j] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      g.moveTo(x + i * w, y + j * (h - 11));
      g.lineTo(x + i * w, y + j * h);
      g.lineTo(x + i * (w - 11), y + j * h);
    }
    g.stroke();
    g.globalAlpha = 1;
  }
  function tag(g, text, x, y, a, col, right, size = 12.5) {
    if (!text) return;
    g.globalAlpha = a;
    g.font = mono(size);
    const w = g.measureText(text).width;
    const l = right ? x - w - 16 : x;
    g.fillStyle = "rgba(4,6,11,.82)";
    g.fillRect(l, y - 12, w + 16, 24);
    g.fillStyle = col;
    g.fillText(text, l + 8, y + 4.5);
    g.globalAlpha = 1;
  }

  const over = {
    a(g, W, H, t, v, s) {
      const [hx, hy] = s.home,
        small = s.narrow,
        u = small ? 26 : Math.max(26, H * 0.036);
      house(g, hx, hy, u, v);
      const a = 1 - v * 1.6;
      if (a > 0) {
        const p = 1 + 0.05 * Math.sin(t * 4);
        brackets(g, hx, hy - u * 0.55, u * 1.75 * p, u * 1.45 * p, a, "#ff5a3c");
        ["your IP address", "your location", small ? "sites you visit" : "the sites you visit"].forEach(
          (w, i) => {
            if (small && (W < 350 || H < 640)) return;
            const off = u * 1.75 + (small ? 8 : 16),
              left = !small && hx + off + 175 > W;
            tag(
              g,
              w,
              hx + (left ? -off : off),
              hy - u * 0.55 - 28 + i * 28 - (small && H < 800 ? 34 : 0),
              a,
              "#e6ecfa",
              left,
              W < 380 ? 11 : 12.5,
            );
          },
        );
      }
    },
    // Three beacons pass a light on across the land, as the old ones did. Off,
    // it goes straight there, for all to see.
    c(g, W, H, t, v, s) {
      const at = s.spots.map(([x, y]) => [W / 2 + x * H, H / 2 - y * H]),
        small = s.narrow,
        k = H / 900;
      const leg = (a, b, u, n) => {
        const mx = (a[0] + b[0]) / 2,
          my = Math.min(a[1], b[1]) - Math.abs(a[0] - b[0]) * 0.16 - 26 * k,
          q = 1 - u;
        return [q * q * a[0] + 2 * q * u * mx + u * u * b[0], q * q * a[1] + 2 * q * u * my + u * u * b[1]];
      };
      const trail = (a, b, col, alpha, phase, near, far) => {
        if (alpha <= 0) return;
        g.strokeStyle = col;
        g.lineWidth = 1.4;
        g.globalAlpha = alpha * 0.42;
        g.beginPath();
        for (let i = 0; i <= 40; i++) {
          const q = leg(a, b, i / 40);
          i ? g.lineTo(...q) : g.moveTo(...q);
        }
        g.stroke();
        for (let i = 0; i < 3; i++) {
          const u = (t * 0.22 + phase + i / 3) % 1,
            [x, y] = leg(a, b, u),
            w = mix(near, far, u);
          g.save();
          g.translate(x, y);
          g.rotate(Math.PI / 4);
          g.fillStyle = col;
          for (const [z, o] of [
            [1, 1],
            [2.2, 0.22],
            [4, 0.08],
          ]) {
            g.globalAlpha = alpha * o;
            g.fillRect((-w * z) / 2, (-w * z) / 2, w * z, w * z);
          }
          g.restore();
        }
        g.globalAlpha = 1;
      };
      const tops = at.map((q, i) =>
        i === 0 ? [q[0], q[1] - s.sizes[0] * 0.7] : i === 4 ? q : [q[0], q[1] - s.sizes[i] * 1.9],
      );
      trail(tops[0], tops[4], "#ff5a3c", 1 - v * 1.6, 0, 9 * k, 3 * k);
      const lit = (i) => Math.max(0, Math.min(1, v * 4.4 - i));
      for (let i = 3; i >= 0; i--)
        trail(
          tops[i],
          tops[i + 1],
          i ? "#9deeff" : "#ff5a3c",
          lit(i),
          i * 0.29,
          [9, 7, 5, 4][i] * k,
          [7, 5, 4, 3][i] * k,
        );
      for (let i = 3; i > 0; i--) beacon(g, ...at[i], s.sizes[i], lit(i - 1), t + i * 3);
      house(g, ...at[0], s.sizes[0], 0);
      const mark = (i, w, col, a) => {
        const u = s.sizes[i],
          h = i ? 1.15 : 0.75,
          y = at[i][1] - u * (i ? 0.95 : 0.55);
        brackets(g, at[i][0], y, u * (i ? 1.0 : 1.75), u * (i ? 1.4 : 1.4), a, col);
        const right = i && i !== 2 && at[i][0] > W * 0.5 + s.turn * H;
        g.font = mono(small ? 11.5 : 12.5);
        tag(
          g,
          w,
          right ? at[i][0] - u * 1.0 - 12 : at[i][0] + u * (i ? 1.0 : 1.75) + 12,
          y,
          a,
          col === "#ff5a3c" ? "#ffd9d0" : "#d6ecfa",
          right,
        );
      };
      mark(0, "you", "#ff5a3c", 1);
      ["1 · knows you", "2 · knows neither", "3 · knows the site"].forEach((w, i) =>
        mark(i + 1, w, "#3fdcff", lit(i)),
      );
      // Off, the scene says who sees the straight line, and what stands dark.
      const bare = Math.max(0, 1 - v * 3);
      if (bare) {
        for (let i = 1; i < 4; i++) mark(i, W < 1000 ? "" : `${i} · dark`, "#8f97bd", bare * 0.8);
        const [px, py] = leg(tops[0], tops[4], small ? 0.2 : 0.13),
          r = small ? 10 : 13;
        brackets(g, px, py, r, r, bare, "#ff5a3c");
        const tight = W < 1000,
          left = !tight && W < 1240;
        tag(
          g,
          tight ? "your provider" : "your provider · sees both ends",
          left ? px - r - 10 : px + r + 10,
          py,
          bare,
          "#ffd9d0",
          left,
        );
      }
      const [x, y] = at[4],
        glow = g.createRadialGradient(x, y, 0, x, y, 46 * k);
      glow.addColorStop(0, "rgba(255,255,255,.95)");
      glow.addColorStop(0.12, "rgba(200,230,250,.6)");
      glow.addColorStop(1, "rgba(70,214,255,0)");
      g.fillStyle = glow;
      g.fillRect(x - 60, y - 60, 120, 120);
      tag(
        g,
        v > 0.5 ? "the site · sees beacon 3" : "the site · sees your address",
        small ? x - 96 : x + 260 > W ? x - 16 : x + 16,
        y + (small ? 32 : -16),
        1,
        "#d6ecfa",
        !small && x + 260 > W,
      );
    },
  };

  const start = function (land, flat, options) {
    const gl = land.getContext("webgl2", {
        antialias: true,
        depth: true,
        powerPreference: "low-power",
        failIfMajorPerformanceCaveat: options.at === undefined,
      }),
      g = flat.getContext("2d");
    const phone = matchMedia("(max-width: 53.75em)"),
      birds = Raven.mesh(),
      progs = {};
    let mesh,
      count,
      quad,
      wings,
      fine = 1,
      slow = 0;
    let W = 0,
      H = 0,
      scene = options.scene,
      veil = options.on ? 1 : 0,
      want = veil;
    let still = matchMedia("(prefers-reduced-motion: reduce)").matches,
      lost = false;
    // Without 3D graphics, films of the ravens stand in for the shader, off
    // and on, and pictures for the beacons, which move on the canvas above.
    const film = !gl && !still && options.scene === "a";
    let top;
    if (!gl) {
      land.style.display = "none";
      top = [1, 0]
        .map((i) => {
          const d = document.createElement(film ? "video" : "div");
          d.className = "still";
          if (film) Object.assign(d, { muted: true, loop: true, playsInline: true });
          d.setAttribute("aria-hidden", "true");
          land.after(d);
          return d;
        })
        .reverse();
    }
    function ready() {
      runes(gl);
      quad = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, quad);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    }
    if (gl) ready();
    // If the graphics chip drops the scene, the picture below it shows until the
    // browser gives the chip back.
    land.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      lost = true;
      land.style.visibility = flat.style.visibility = "hidden";
    });
    land.addEventListener("webglcontextrestored", () => {
      for (const k in progs) delete progs[k];
      mesh = wings = undefined;
      ready();
      lost = false;
      land.style.visibility = flat.style.visibility = "";
      if (still) requestAnimationFrame(draw);
    });
    function use(k) {
      if (!gl) return null;
      if (!progs[k]) {
        const p = program(
          gl,
          { sky: SKY, land: LAND, front: FRONT, bird: BIRD }[k],
          { land: LANDV, bird: BIRDV }[k] || VERT,
        );
        progs[k] = {
          p,
          u: Object.fromEntries(
            ["R", "T", "V", "HX", "B0", "B1", "G", "C", "P", "RUNES"].map((n) => [
              n,
              gl.getUniformLocation(p, n),
            ]),
          ),
          a: gl.getAttribLocation(p, "a"),
          b: gl.getAttribLocation(p, "b"),
          d: gl.getAttribLocation(p, "d"),
        };
      }
      return progs[k];
    }
    function size() {
      W = flat.clientWidth;
      H = flat.clientHeight;
      const d = Math.min(devicePixelRatio || 1, 2);
      flat.width = W * d;
      flat.height = H * d;
      g.setTransform(d, 0, 0, d, 0, 0);
      const s = options.film ? 1 : Math.min(1.5, Math.sqrt(2.2e6 / (W * H))) * fine;
      land.width = W * s;
      land.height = H * s;
      if (still) requestAnimationFrame(draw);
    }
    new ResizeObserver(size).observe(flat);
    size();
    let ravens, reel;
    const sky = { land: (x, z) => height(x, z, sky.hx) };
    // The birds of a given moment are the same each time, for pictures.
    function wake(v, t) {
      const f = Raven.flock(() => sky, 808);
      for (let i = 0; i < t * 60; i++) f.step(1 / 60, v);
      return f;
    }
    // For a film that has no seam, the last seconds bend towards the first.
    function take(T, t, v) {
      if (!reel) {
        const f = wake(v, 8),
          k = 60,
          pre = 4;
        reel = [];
        for (let i = 0; i <= (T + pre) * k; i++) {
          reel.push(f.birds.map((b) => ({ ...b })));
          f.step(1 / k, v);
        }
        reel.pre = pre * k;
      }
      const i = Math.round((t % T) * 60) + reel.pre,
        j = i - T * 60,
        u = j < 0 ? 0 : j / reel.pre;
      return reel[i].map((b, m) => (u ? Raven.blend(b, reel[j][m], u * u * (3 - 2 * u)) : b));
    }
    let last = 0,
      shown = true;
    new IntersectionObserver((e) => {
      const was = shown;
      shown = e[e.length - 1].isIntersecting;
      if (still && shown && !was) requestAnimationFrame(draw);
    }).observe(flat);
    const loop = (now) => {
      if (!still) requestAnimationFrame(loop);
      if (shown) draw(now);
      else if (film) top.forEach((d) => d.pause());
    };
    function draw(now) {
      if (!W || !H || lost) return;
      const gap = now - last; // Some browsers draw 30 frames a second to save power, so only a frame
      // slower than that counts. Where even a coarse picture comes slowly, the
      // scene stands still and changes only with the switch.
      if (gl && options.at === undefined && gap > 42 && gap < 2500) {
        if (++slow > 30) {
          slow = 0;
          if (fine > 0.65) {
            fine *= 0.8;
            size();
          } else if (!options.film) still = true;
        }
      } else slow = Math.max(0, slow - 2);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const beat = still ? 14 : (options.at ?? now / 1000),
        t = gl ? beat : 14,
        fixed = !gl || options.at !== undefined;
      veil = still ? want : veil + Math.sign(want - veil) * Math.min(Math.abs(want - veil), dt / 1.3);
      const v = veil * veil * (3 - 2 * veil),
        A = W / H,
        narrow = phone.matches;
      const hx = narrow ? 0 : fixed ? 0.44 : Math.min(0.46, A * 0.27);
      const hz = 14,
        wx = (hx * hz) / 1.2,
        hy = scene === "a" ? -0.297 : -0.06;
      let ground = [
          [wx, 0.2, 14],
          [wx, 0.2, 14],
        ],
        eyeAt = [
          [0, 9, 9],
          [0, 9, 9],
        ];
      if (scene === "a" && gl) {
        sky.x = wx;
        sky.wide = narrow ? Math.min(0.22, A / 2 - 0.02) : options.film ? 0.64 : Math.min(0.95, A / 2 - 0.07);
        sky.y = narrow ? 4.5 : 5.7;
        sky.reach = narrow ? 2.2 : 4.2;
        sky.top = narrow ? 0.3 : 0.47;
        sky.low = narrow ? 3.4 : 3.8;
        sky.hx = hx;
        const two = options.film
          ? take(options.film, beat, v)
          : ((ravens ??= wake(v, options.at ?? 14)), options.at || still || ravens.step(dt, v), ravens.birds);
        birds.n = 0;
        eyeAt = two.map((b) => Raven.build(birds, Raven.pose(b, narrow ? 1.1 : 1.7)));
        ground = two.map((b) => [b.aim[0], b.aim[1], b.aim[2]]);
      }
      // The house, three beacons and the site: across the picture, and how far.
      const places = [
        [0.13, 9.6],
        [0.62, 15.5],
        [0.22, 24],
        [0.6, 33],
        [0.4, 52],
      ].map(([x, z]) => [narrow ? (x - 0.4) * 0.72 : gl ? Math.min(x, A / 2 - 0.12) : x, z]);
      // The picture that stands in cannot move its beacons, so it moves aside.
      const aside = !gl && !narrow && scene === "c" ? Math.max(0, 0.74 - A / 2) : 0;
      // The far terraces are raised, so that no ridge hides them.
      const tall = [0, 0, 0.25, 1.5, 0],
        level = places.map(([x, z], i) => height((x * z) / 1.2, z, hx) + tall[i]);
      const stand = places.slice(0, 4).map(([x, z], i) => [(x * z) / 1.2, z, level[i]]);
      const spots = places.map(([x, z], i) => [x - aside, ((level[i] - 2.75) / z) * 1.2 - 0.075]);
      const project = ([X, Y, Z]) => [(X / Z) * 1.2, ((Y - 2.75) / Z) * 1.2 - 0.075];
      const eyes = eyeAt.map(([x, y, z]) => [(x / z) * 1.2, ((y - 2.75) / z) * 1.2 - 0.075]);
      const pass = (k, buffer, n) => {
        const p = use(k),
          l = p.u;
        gl.useProgram(p.p);
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.enableVertexAttribArray(p.a);
        gl.vertexAttribPointer(p.a, 2, gl.FLOAT, false, 0, 0);
        gl.uniform2f(l.R, land.width, land.height);
        gl.uniform1f(l.T, t % 3600);
        gl.uniform1f(l.V, v);
        gl.uniform1f(l.HX, hx);
        gl.uniform4f(l.B0, ...eyes[0], ...project(ground[0]));
        gl.uniform4f(l.B1, ...eyes[1], ...project(ground[1]));
        gl.uniform1f(l.C, scene === "c" ? 1 : 0);
        gl.uniform3fv(l.P, stand.flat());
        gl.uniform4f(l.G, ground[0][0], ground[0][2], ground[1][0], ground[1][2]);
        if (n) gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_INT, 0);
        else gl.drawArrays(gl.TRIANGLES, 0, 3);
      };
      if (gl) {
        gl.viewport(0, 0, land.width, land.height);
        gl.disable(gl.BLEND);
        gl.disable(gl.DEPTH_TEST);
        {
          if (!mesh) {
            const nx = 340,
              nz = 300,
              at = new Float32Array((nx + 1) * (nz + 1) * 2),
              id = new Uint32Array(nx * nz * 6);
            let n = 0;
            for (let j = 0; j <= nz; j++)
              for (let i = 0; i <= nx; i++) {
                at[n++] = (i / nx) * 2 - 1;
                at[n++] = j / nz;
              }
            n = 0;
            for (let j = 0; j < nz; j++)
              for (let i = 0; i < nx; i++) {
                const q = j * (nx + 1) + i;
                id.set([q, q + 1, q + nx + 1, q + 1, q + nx + 2, q + nx + 1], n);
                n += 6;
              }
            mesh = gl.createBuffer();
            gl.bindBuffer(gl.ARRAY_BUFFER, mesh);
            gl.bufferData(gl.ARRAY_BUFFER, at, gl.STATIC_DRAW);
            gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
            gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, id, gl.STATIC_DRAW);
            count = id.length;
          }
          pass("sky", quad);
          gl.enable(gl.DEPTH_TEST);
          gl.clear(gl.DEPTH_BUFFER_BIT);
          pass("land", mesh, count);
          if (scene === "a") {
            const p = use("bird"),
              l = p.u;
            gl.useProgram(p.p);
            wings ??= gl.createBuffer();
            gl.bindBuffer(gl.ARRAY_BUFFER, wings);
            gl.bufferData(gl.ARRAY_BUFFER, birds.to, gl.DYNAMIC_DRAW, 0, birds.n);
            [p.a, p.b, p.d].forEach((q, i) => {
              gl.enableVertexAttribArray(q);
              gl.vertexAttribPointer(q, 3, gl.FLOAT, false, Raven.FLOATS * 4, i * 12);
            });
            gl.uniform2f(l.R, land.width, land.height);
            gl.uniform1f(l.V, v);
            gl.drawArrays(gl.TRIANGLES, 0, birds.n / Raven.FLOATS);
            gl.disableVertexAttribArray(p.b);
            gl.disableVertexAttribArray(p.d);
          }
          gl.disable(gl.DEPTH_TEST);
          gl.enable(gl.BLEND);
          gl.blendFunc(gl.ONE, gl.ONE);
          if (scene === "a") pass("front", quad);
        }
      }
      const face = film ? narrow : [narrow, aside, H].join();
      if (top && top.face !== face) {
        top.face = face;
        top.forEach((d, i) => {
          const name = `/img/still-${scene}${i}${narrow ? "-n" : ""}`;
          if (film) {
            d.poster = name + ".avif";
            d.removeAttribute("src");
            d.film = name.replace("/img/still", "/film/film") + ".mp4";
          } else {
            d.style.backgroundImage = `url(${name}.avif)`;
            d.style.backgroundPosition = `calc(50% - ${aside * H}px) 0`;
          }
        });
      }
      if (top) {
        top[1].style.opacity = v;
        // Each film loads when it is first needed, and only what shows plays. The
        // one that joins takes its place from the other.
        if (film)
          top.forEach((d, i) => {
            const need = i ? v > 0 : v < 1;
            if (!need) return d.pause();
            if (!d.getAttribute("src")) d.src = d.film;
            if (d.paused) {
              const o = top[1 - i];
              if (o.readyState > 2 && d.readyState > 0) d.currentTime = o.currentTime;
              d.play().catch(() => {});
            }
          });
      }
      if (options.bare) return;
      g.clearRect(0, 0, W, H);
      over[scene](g, W, H, beat, v, {
        narrow,
        home: [W / 2 + hx * H, H / 2 - hy * H],
        spots,
        sizes: [32, 27, 20, 15].map((q) => q * (narrow ? 0.8 : H / 900)),
        turn: narrow ? 0 : Math.min(0.42, A / 2 - 0.3) - aside,
      });
    }
    requestAnimationFrame(still ? draw : loop);
    return {
      set on(x) {
        want = x ? 1 : 0;
        if (!shown) veil = want;
        if (still) requestAnimationFrame(draw);
      },
      shot(t) {
        options.at = t;
        draw(0);
      },
    };
  };
  start.BIRD = BIRD;
  return start;
})();
