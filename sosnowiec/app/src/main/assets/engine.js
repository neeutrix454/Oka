'use strict';
// Maly silnik 3D (WebGL2): siatki statyczne w kawalkach, obiekty ruchome jako instancje, mapa cieni, mgla, noc.

const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const mod = (a, n) => ((a % n) + n) % n;
const angDiff = (a, b) => mod(b - a + Math.PI, TAU) - Math.PI;
const hyp = Math.hypot;
function rng(seed) { // powtarzalna losowosc, zeby miasto bylo zawsze takie samo
  return () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
const hex = c => [(c >> 16 & 255) / 255, (c >> 8 & 255) / 255, (c & 255) / 255];

// Materialy (bajt przy wierzcholku)
const MAT = { PLAIN: 0, BLOK: 1, KAMIENICA: 2, ASFALT: 3, TRAWA: 4, WODA: 5, LAMPA: 6, SWIECI: 7, SZKLO: 8, LAKIER: 9, NAPIS: 10, KOSTKA: 11 };

// ---------- macierze (kolumnami) ----------
const M4 = {
  mul(a, b, o = new Float32Array(16)) {
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++)
      o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    return o;
  },
  persp(fov, asp, n, f) {
    const t = 1 / Math.tan(fov / 2), o = new Float32Array(16);
    o[0] = t / asp; o[5] = t; o[10] = (f + n) / (n - f); o[11] = -1; o[14] = 2 * f * n / (n - f); return o;
  },
  ortho(s, n, f) {
    const o = new Float32Array(16);
    o[0] = 1 / s; o[5] = 1 / s; o[10] = -2 / (f - n); o[14] = -(f + n) / (f - n); o[15] = 1; return o;
  },
  look(e, t, u = [0, 1, 0]) {
    let zx = e[0] - t[0], zy = e[1] - t[1], zz = e[2] - t[2], l = 1 / hyp(zx, zy, zz); zx *= l; zy *= l; zz *= l;
    let xx = u[1] * zz - u[2] * zy, xy = u[2] * zx - u[0] * zz, xz = u[0] * zy - u[1] * zx; l = 1 / hyp(xx, xy, xz); xx *= l; xy *= l; xz *= l;
    const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
    return new Float32Array([xx, yx, zx, 0, xy, yy, zy, 0, xz, yz, zz, 0,
      -(xx * e[0] + xy * e[1] + xz * e[2]), -(yx * e[0] + yy * e[1] + yz * e[2]), -(zx * e[0] + zy * e[1] + zz * e[2]), 1]);
  },
  /** Polozenie, obroty (yaw wokol Y, pitch wokol X, roll wokol Z) i skala. */
  trs(x, y, z, ya = 0, pi = 0, ro = 0, sx = 1, sy = sx, sz = sx, o = new Float32Array(16)) {
    const cy = Math.cos(ya), sY = Math.sin(ya), cp = Math.cos(pi), sp = Math.sin(pi), cr = Math.cos(ro), sr = Math.sin(ro);
    o[0] = (cy * cr + sY * sp * sr) * sx; o[1] = cp * sr * sx; o[2] = (-sY * cr + cy * sp * sr) * sx; o[3] = 0;
    o[4] = (-cy * sr + sY * sp * cr) * sy; o[5] = cp * cr * sy; o[6] = (sY * sr + cy * sp * cr) * sy; o[7] = 0;
    o[8] = sY * cp * sz; o[9] = -sp * sz; o[10] = cy * cp * sz; o[11] = 0;
    o[12] = x; o[13] = y; o[14] = z; o[15] = 1; return o;
  },
};

// ---------- budowanie siatek ----------
class Builder {
  constructor() { this.v = []; this.n = 0; }
  vert(x, y, z, nx, ny, nz, c, m, u = 0, v = 0) { this.v.push(x, y, z, nx, ny, nz, c[0], c[1], c[2], m, u, v); this.n++; }
  /** Czworokat a-b-c-d przeciwnie do zegara patrzac z przodu. */
  quad(a, b, c, d, col, m = 0, uv) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    if (!nx && !ny && !nz) { const wx = c[0] - a[0], wy = c[1] - a[1], wz = c[2] - a[2]; nx = uy * wz - uz * wy; ny = uz * wx - ux * wz; nz = ux * wy - uy * wx; }
    const l = 1 / (hyp(nx, ny, nz) || 1); nx *= l; ny *= l; nz *= l;
    const t = uv || [0, 0, 0, 0, 0, 0, 0, 0];
    const p = [a, b, c, a, c, d], q = [0, 1, 2, 0, 2, 3];
    for (let i = 0; i < 6; i++) this.vert(p[i][0], p[i][1], p[i][2], nx, ny, nz, col, m, t[q[i] * 2], t[q[i] * 2 + 1]);
  }
  tri(a, b, c, col, m = 0) { this.quad(a, b, c, a, col, m); this.v.length -= 36; this.n -= 3; }
  /** Prostopadloscian: srodek podstawy (x,z), dol y. */
  box(x, y, z, w, h, d, col, m = 0, top = col, topM = 0, bottom = false) {
    const x0 = x - w / 2, x1 = x + w / 2, z0 = z - d / 2, z1 = z + d / 2, y1 = y + h;
    this.quad([x0, y, z1], [x1, y, z1], [x1, y1, z1], [x0, y1, z1], col, m);
    this.quad([x1, y, z0], [x0, y, z0], [x0, y1, z0], [x1, y1, z0], col, m);
    this.quad([x1, y, z1], [x1, y, z0], [x1, y1, z0], [x1, y1, z1], col, m);
    this.quad([x0, y, z0], [x0, y, z1], [x0, y1, z1], [x0, y1, z0], col, m);
    this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], top, topM);
    if (bottom) this.quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], col, m);
  }
  /** Bryla zwezana: dol (z0..z1, szer. w0), gora (t0..t1, szer. w1). */
  wedge(x, y0, y1, z0, z1, w0, t0, t1, w1, col, m, top = col, topM = m) {
    const a = w0 / 2, b = w1 / 2;
    this.quad([x - a, y0, z1], [x + a, y0, z1], [x + b, y1, t1], [x - b, y1, t1], col, m);
    this.quad([x + a, y0, z0], [x - a, y0, z0], [x - b, y1, t0], [x + b, y1, t0], col, m);
    this.quad([x + a, y0, z1], [x + a, y0, z0], [x + b, y1, t0], [x + b, y1, t1], col, m);
    this.quad([x - a, y0, z0], [x - a, y0, z1], [x - b, y1, t1], [x - b, y1, t0], col, m);
    this.quad([x - b, y1, t1], [x + b, y1, t1], [x + b, y1, t0], [x - b, y1, t0], top, topM);
  }
  /** Dach dwuspadowy; along: kalenica wzdluz 'x' albo 'z'. */
  gable(x, y, z, w, d, h, col, along = 'x', wall = col, o = .4) {
    const a = w / 2 + o, b = d / 2 + o;
    if (along === 'x') {
      this.quad([x - a, y, z + b], [x + a, y, z + b], [x + a, y + h, z], [x - a, y + h, z], col);
      this.quad([x + a, y, z - b], [x - a, y, z - b], [x - a, y + h, z], [x + a, y + h, z], col);
      this.tri([x + w / 2, y, z + d / 2], [x + w / 2, y, z - d / 2], [x + w / 2, y + h * .95, z], wall);
      this.tri([x - w / 2, y, z - d / 2], [x - w / 2, y, z + d / 2], [x - w / 2, y + h * .95, z], wall);
    } else {
      this.quad([x + a, y, z + b], [x + a, y, z - b], [x, y + h, z - b], [x, y + h, z + b], col);
      this.quad([x - a, y, z - b], [x - a, y, z + b], [x, y + h, z + b], [x, y + h, z - b], col);
      this.tri([x - w / 2, y, z + d / 2], [x + w / 2, y, z + d / 2], [x, y + h * .95, z + d / 2], wall);
      this.tri([x + w / 2, y, z - d / 2], [x - w / 2, y, z - d / 2], [x, y + h * .95, z - d / 2], wall);
    }
  }
  /** Walec lub stozek pionowy. */
  cyl(x, y, z, r0, r1, h, n, col, m = 0, cap = true) {
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU, b = (i + 1) / n * TAU, sa = Math.sin(a), ca = Math.cos(a), sb = Math.sin(b), cb = Math.cos(b);
      this.quad([x + sa * r0, y, z + ca * r0], [x + sb * r0, y, z + cb * r0], [x + sb * r1, y + h, z + cb * r1], [x + sa * r1, y + h, z + ca * r1], col, m);
      if (cap && r1 > .01) this.tri([x + sa * r1, y + h, z + ca * r1], [x + sb * r1, y + h, z + cb * r1], [x, y + h, z], col, m);
    }
  }
  flat(x0, z0, x1, z1, y, col, m = 0) { this.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], col, m); }
  disc(x, y, z, rx, rz, n, col, m = 0) {
    for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU; this.tri([x + Math.sin(a) * rx, y, z + Math.cos(a) * rz], [x + Math.sin(b) * rx, y, z + Math.cos(b) * rz], [x, y, z], col, m); }
  }
  pack() {
    const buf = new ArrayBuffer(this.n * 24), f = new Float32Array(buf), i8 = new Int8Array(buf), u8 = new Uint8Array(buf), u16 = new Uint16Array(buf), v = this.v;
    let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9;
    for (let i = 0, k = 0; i < this.n; i++, k += 12) {
      const b = i * 24; f[b / 4] = v[k]; f[b / 4 + 1] = v[k + 1]; f[b / 4 + 2] = v[k + 2];
      i8[b + 12] = v[k + 3] * 127; i8[b + 13] = v[k + 4] * 127; i8[b + 14] = v[k + 5] * 127;
      u8[b + 16] = clamp(v[k + 6], 0, 1) * 255; u8[b + 17] = clamp(v[k + 7], 0, 1) * 255; u8[b + 18] = clamp(v[k + 8], 0, 1) * 255; u8[b + 19] = v[k + 9];
      u16[b / 2 + 10] = v[k + 10] * 65535; u16[b / 2 + 11] = v[k + 11] * 65535;
      x0 = Math.min(x0, v[k]); x1 = Math.max(x1, v[k]); y0 = Math.min(y0, v[k + 1]); y1 = Math.max(y1, v[k + 1]); z0 = Math.min(z0, v[k + 2]); z1 = Math.max(z1, v[k + 2]);
    }
    return { buf, n: this.n, c: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], r: hyp(x1 - x0, y1 - y0, z1 - z0) / 2 };
  }
}

// ---------- shadery ----------
const VS = `#version 300 es
precision highp float;
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec4 aC; layout(location=3) in vec2 aU;
#ifdef INST
layout(location=4) in mat4 iM; layout(location=8) in vec4 iC;
#endif
uniform mat4 VP, SP;
out vec3 P, N; out vec3 C; out vec2 U; out vec4 S; out float E; flat out int Mt;
void main(){
  int m = int(aC.a*255.+.5); vec3 c = aC.rgb; vec4 p = vec4(aP,1.); vec3 n = aN; E = 0.;
#ifdef INST
  p = iM*p; n = normalize(mat3(iM)*(aN/vec3(dot(iM[0].xyz,iM[0].xyz),dot(iM[1].xyz,iM[1].xyz),dot(iM[2].xyz,iM[2].xyz))));
  if (m==9||m==7) c *= iC.rgb; E = m==7 ? iC.a : 0.;
#endif
  P=p.xyz; N=n; C=c; U=aU; Mt=m; S=SP*vec4(P+n*.06,1.); gl_Position=VP*p;
}`;
const FS = `#version 300 es
precision highp float; precision highp sampler2DShadow;
in vec3 P, N; in vec3 C; in vec2 U; in vec4 S; in float E; flat in int Mt;
uniform vec3 eye, sunD, sunC, skyC, gndC, fogC; uniform float night, time, fogK, shOn, wet;
uniform sampler2DShadow sm; uniform sampler2D atlas; uniform vec4 hl, hd;
out vec4 o;
float h21(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*7.13); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float band(float x,float a,float b,float w){ return smoothstep(a-w,a+w,x)*(1.-smoothstep(b-w,b+w,x)); }
void main(){
  vec3 n=normalize(N), c=C, em=vec3(0.); vec3 v=eye-P; float dist=length(v); v/=dist; float spec=0.;
  if(Mt==1||Mt==2){
    if(abs(n.y)<.5){
      float u=abs(n.x)>.5?P.z:P.x; vec2 q=vec2(u,P.y-.12)/3.; vec2 cell=floor(q), f=fract(q); float w=clamp(fwidth(u)/3.+fwidth(P.y)/3.,.004,1.); float far=smoothstep(.18,.6,w); w=min(w,.2);
      float id=h21(cell+floor(P.xz*abs(n.zx)/24.)*7.+n.xz*13.); float win, frame; bool shop=Mt==2&&cell.y<.5;
      if(Mt==1){ win=band(f.x,.17,.83,w)*band(f.y,.32,.82,w); frame=band(f.x,.12,.88,w)*band(f.y,.27,.87,w);
        float bal=step(mod(cell.x+floor(C.r*20.),4.),.5)*step(.5,cell.y); c=mix(c,mix(vec3(.55,.62,.66),vec3(.75,.42,.3),step(.5,fract(C.g*37.))),bal*band(f.y,.02,.36,w)*(1.-far));
        c*=1.-.13*(1.-far)*(1.-smoothstep(.0,.03,min(f.x,f.y))); }
      else if(shop){ win=band(f.x,.08,.92,w)*band(f.y,.1,.78,w); frame=win; c=mix(c,c*.6,.6); c=mix(c,mix(vec3(.7,.2,.18),vec3(.15,.4,.45),id),band(f.y,.82,.98,w)); }
      else { win=band(f.x,.3,.7,w)*band(f.y,.22,.84,w); frame=band(f.x,.23,.77,w)*band(f.y,.15,.92,w); c*=1.-.1*band(f.y,.0,.05,w); }
      win=mix(win,Mt==1?.33:.25,far); frame=mix(frame,.4,far);
      c=mix(c,Mt==1?vec3(.9):c*1.25,frame*.8); vec3 gl=mix(vec3(.12,.16,.2),skyC*.75,.35+.3*id); c=mix(c,gl,win);
      float lit=step(shop?.25:.5,id)*night; em+=win*lit*mix(vec3(1.,.78,.42),vec3(.75,.85,1.),step(.85,fract(id*7.)))*(.45+.4*fract(id*13.)); spec=win*.5;
    }
  } else if(Mt==3){ float k=vn(P.xz*1.3)*.5+vn(P.xz*7.)*.5; c*=.86+.26*k; spec=.12+wet*.5; }
  else if(Mt==4){ float k=vn(P.xz*.35)*.6+vn(P.xz*3.1)*.4; c*=.74+.5*k; }
  else if(Mt==11){ vec2 g=fract(P.xz/1.5); float w=clamp(fwidth(P.x)+fwidth(P.z),0.,1.); c*=.93+.1*h21(floor(P.xz/1.5)); c*=1.-.16*(1.-w)*(1.-step(.05,min(g.x,g.y))); }
  else if(Mt==5){ vec2 q=P.xz*.35; n=normalize(vec3(vn(q+time*.4)-.5,3.2,vn(q.yx-time*.33)-.5)); float fr=pow(1.-max(dot(n,v),0.),3.); c=mix(c,skyC,.25+.6*fr); spec=1.; }
  else if(Mt==6){ em+=c*night*1.3; }
  else if(Mt==7){ em+=c*(1.-0.35*night)*(.55+E); }
  else if(Mt==8){ float fr=pow(1.-max(dot(n,v),0.),2.); c=mix(c,skyC,.2+.5*fr); spec=.9; }
  else if(Mt==9){ spec=.55; em+=c*E; }
  else if(Mt==10){ vec4 t=texture(atlas,U); c=t.rgb; em+=t.rgb*night*.55; }
  float nl=max(dot(n,sunD),0.), sh=1.;
  if(shOn>.5&&nl>0.){ vec3 s=S.xyz/S.w*.5+.5; vec2 e=abs(s.xy-.5); float inb=1.-smoothstep(.42,.5,max(e.x,e.y));
    if(inb>0.){ float z=s.z-.0012, t=1./2048., a=texture(sm,vec3(s.xy+vec2(-t,-t)*.8,z))+texture(sm,vec3(s.xy+vec2(t,-t)*.8,z))+texture(sm,vec3(s.xy+vec2(-t,t)*.8,z))+texture(sm,vec3(s.xy+vec2(t,t)*.8,z)); sh=mix(1.,a*.25,inb); } }
  vec3 L=mix(gndC,skyC,n.y*.5+.5)*(.92-.2*night)+sunC*nl*sh*.92;
  if(night>.01&&P.x>-14.&&P.x<686.&&P.z>-14.&&P.z<686.){
    vec2 a=vec2(mod(P.x,28.)-14.,abs(mod(P.z+42.,84.)-42.)-7.6), b=vec2(mod(P.z,28.)-14.,abs(mod(P.x+42.,84.)-42.)-7.6);
    float g=exp(-dot(a,a)/62.)+exp(-dot(b,b)/62.); L+=vec3(1.,.72,.4)*g*night*exp(-P.y*.28)*.95*(.35+.65*max(n.y,.0)); }
  if(hl.w>0.){ vec3 d=P-hl.xyz; float l=length(d); d/=l; float k=smoothstep(.8,.97,dot(d,hd.xyz))*exp(-l*.035); L+=vec3(1.,.95,.8)*k*hl.w*(.35+.65*max(dot(n,-d),0.))*1.3; }
  vec3 r=c*L+em; r+=spec*pow(max(dot(reflect(-v,n),sunD),0.),40.)*sunC*sh*.7;
  float f=1.-exp(-dist*dist*fogK); r=mix(r,fogC,f);
  r=r*(1.06-.13*r); o=vec4(r,1.);
}`;
const SKY_VS = `#version 300 es
layout(location=0) in vec2 p; out vec2 q; void main(){ q=p; gl_Position=vec4(p,.99999,1.); }`;
const SKY_FS = `#version 300 es
precision highp float; in vec2 q; out vec4 o; uniform mat4 iVP; uniform vec3 top, hor, sunD, sunC; uniform float night, time;
float h(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*7.13); }
float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
void main(){ vec4 a=iVP*vec4(q,-1.,1.), b=iVP*vec4(q,1.,1.); vec3 d=normalize(b.xyz/b.w-a.xyz/a.w); float y=max(d.y,0.);
  vec3 c=mix(hor,top,pow(smoothstep(0.,.55,y),.7)); float s=max(dot(d,sunD),0.);
  c+=sunC*(pow(s,900.)*2.5+pow(s,18.)*.16)*(1.-night*.4);
  if(d.y>.015){ vec2 p=d.xz/(d.y+.12)*1.4+time*.006; float k=n(p)*.55+n(p*2.3)*.3+n(p*5.1)*.15; k=smoothstep(.5,.78,k)*smoothstep(.015,.2,d.y); c=mix(c,mix(vec3(1.),hor*1.1,.4)*(1.-night*.86),k*.6);
    vec2 g=floor(d.xz/(d.y+.3)*140.); c+=vec3(step(.9965,h(g)))*night*(1.-k)*.8; }
  o=vec4(c,1.); }`;
const SH_FS = `#version 300 es
precision mediump float; void main(){}`;

const E3 = {
  init(canvas) {
    const gl = this.gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
    if (!gl) return false;
    this.canvas = canvas; this.scale = 1; this.shadows = true;
    const prog = (v, f, d = '') => {
      const p = gl.createProgram();
      for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) {
        const h = gl.createShader(t); gl.shaderSource(h, s.replace('#version 300 es', '#version 300 es\n' + d)); gl.compileShader(h);
        if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h);
      }
      gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); }
      return { p, u };
    };
    this.stat = prog(VS, FS); this.inst = prog(VS, FS, '#define INST'); this.sStat = prog(VS, SH_FS); this.sInst = prog(VS, SH_FS, '#define INST'); this.sky = prog(SKY_VS, SKY_FS);
    this.skyVao = gl.createVertexArray(); gl.bindVertexArray(this.skyVao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.SM = 2048; this.smTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.smTex);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, this.SM, this.SM);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    this.smFb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.smFb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.smTex, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    this.chunks = []; this.meshes = [];
    this.env = { sunD: [.4, .8, .4], sunC: [1, 1, .9], skyC: [.6, .7, .9], gndC: [.3, .3, .3], fogC: [.7, .8, .9], top: [.3, .5, .9], hor: [.7, .8, .9], night: 0, fogK: 6e-6, hl: [0, 0, 0, 0], hd: [0, 0, 1, 0] };
    return true;
  },
  atlas(canvas) {
    const gl = this.gl; this.atlasTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.atlasTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  },
  _vao(pk) {
    const gl = this.gl, vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, pk.buf, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.BYTE, true, 24, 12);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 24, 16); gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 2, gl.UNSIGNED_SHORT, true, 24, 20);
    return vao;
  },
  chunk(b) { if (!b.n) return; const pk = b.pack(); this.chunks.push({ vao: this._vao(pk), n: pk.n, c: pk.c, r: pk.r }); },
  mesh(b, max = 256) {
    const gl = this.gl, pk = b.pack(), vao = this._vao(pk), ib = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, ib); gl.bufferData(gl.ARRAY_BUFFER, max * 80, gl.DYNAMIC_DRAW);
    for (let i = 0; i < 5; i++) { gl.enableVertexAttribArray(4 + i); gl.vertexAttribPointer(4 + i, 4, gl.FLOAT, false, 80, i * 16); gl.vertexAttribDivisor(4 + i, 1); }
    const m = { vao, ib, n: pk.n, data: new Float32Array(max * 20), count: 0, max }; this.meshes.push(m); return m;
  },
  put(m, mat, r = 1, g = 1, b = 1, e = 0) {
    if (m.count >= m.max) return; const o = m.count++ * 20, d = m.data; d.set(mat, o); d[o + 16] = r; d[o + 17] = g; d[o + 18] = b; d[o + 19] = e;
  },
  resize() {
    const c = this.canvas, w = Math.max(2, Math.round(c.clientWidth * this.scale)), h = Math.max(2, Math.round(c.clientHeight * this.scale));
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  },
  _planes(m) {
    const p = []; for (let i = 0; i < 3; i++) for (const s of [1, -1]) { const a = m[3] + s * m[i], b = m[7] + s * m[4 + i], c = m[11] + s * m[8 + i], d = m[15] + s * m[12 + i], l = 1 / hyp(a, b, c); p.push([a * l, b * l, c * l, d * l]); }
    return p;
  },
  _vis(c, pl) { for (const p of pl) if (p[0] * c.c[0] + p[1] * c.c[1] + p[2] * c.c[2] + p[3] < -c.r) return false; return true; },
  render(eye, at, fov, time) {
    const gl = this.gl, e = this.env; this.resize();
    for (const m of this.meshes) if (m.count) { gl.bindBuffer(gl.ARRAY_BUFFER, m.ib); gl.bufferSubData(gl.ARRAY_BUFFER, 0, m.data, 0, m.count * 20); }
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE);
    const S = 62, sd = e.sunD, fx = at[0] + (at[0] - eye[0]) * 2.2, fz = at[2] + (at[2] - eye[2]) * 2.2, q = 2 * S / this.SM;
    let sv = M4.look([sd[0] * 140, sd[1] * 140, sd[2] * 140], [0, 0, 0]);
    // srodek mapy cieni skacze o cale piksele, zeby krawedzie cieni nie drgaly
    const lx = Math.round((sv[0] * fx + sv[8] * fz) / q) * q, ly = Math.round((sv[1] * fx + sv[9] * fz) / q) * q, lz = sv[2] * fx + sv[10] * fz;
    sv = new Float32Array(sv); sv[12] -= lx; sv[13] -= ly; sv[14] -= lz;
    const sp = M4.mul(M4.ortho(S, 1, 320), sv);
    const draw = (st, ins, vp) => {
      const pl = this._planes(vp); gl.useProgram(st.p); gl.uniformMatrix4fv(st.u.VP, false, vp); this.drawn = 0;
      for (const c of this.chunks) if (this._vis(c, pl)) { gl.bindVertexArray(c.vao); gl.drawArrays(gl.TRIANGLES, 0, c.n); this.drawn += c.n; }
      gl.useProgram(ins.p); gl.uniformMatrix4fv(ins.u.VP, false, vp);
      for (const m of this.meshes) if (m.count && !(m.noShadow && st === this.sStat)) { gl.bindVertexArray(m.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, m.n, m.count); }
    };
    if (this.shadows) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.smFb); gl.viewport(0, 0, this.SM, this.SM); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2, 4);
      draw(this.sStat, this.sInst, sp); gl.disable(gl.POLYGON_OFFSET_FILL); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
    const c = this.canvas; gl.viewport(0, 0, c.width, c.height); gl.clearColor(...e.fogC, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const pr = M4.persp(fov, c.width / c.height, .25, 900), vw = M4.look(eye, at), vp = M4.mul(pr, vw);
    this.vp = vp;
    for (const s of [this.stat, this.inst]) {
      gl.useProgram(s.p); const u = s.u; gl.uniformMatrix4fv(u.SP, false, sp); gl.uniform3fv(u.eye, eye);
      for (const k of ['sunD', 'sunC', 'skyC', 'gndC', 'fogC']) gl.uniform3fv(u[k], e[k]);
      gl.uniform1f(u.night, e.night); gl.uniform1f(u.time, time % 1000); gl.uniform1f(u.fogK, e.fogK); gl.uniform1f(u.shOn, this.shadows ? 1 : 0); gl.uniform1f(u.wet, 0);
      gl.uniform4fv(u.hl, e.hl); gl.uniform4fv(u.hd, e.hd); gl.uniform1i(u.sm, 0); gl.uniform1i(u.atlas, 1);
    }
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.atlasTex); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.smTex);
    draw(this.stat, this.inst, vp);
    // niebo na koncu, tylko tam, gdzie nic nie narysowano
    const r = new Float32Array(vw); r[12] = r[13] = r[14] = 0;
    gl.useProgram(this.sky.p); gl.uniformMatrix4fv(this.sky.u.iVP, false, this._invVP(pr, r)); gl.uniform3fv(this.sky.u.top, e.top); gl.uniform3fv(this.sky.u.hor, e.hor);
    gl.uniform3fv(this.sky.u.sunD, sd); gl.uniform3fv(this.sky.u.sunC, e.sunC); gl.uniform1f(this.sky.u.night, e.night); gl.uniform1f(this.sky.u.time, time % 5000);
    gl.depthFunc(gl.LEQUAL); gl.bindVertexArray(this.skyVao); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.depthFunc(gl.LESS);
    for (const m of this.meshes) m.count = 0;
  },
  _invVP(p, r) { // odwrotnosc rzutu i samego obrotu
    const ip = new Float32Array(16); ip[0] = 1 / p[0]; ip[5] = 1 / p[5]; ip[11] = 1 / p[14]; ip[14] = -1; ip[15] = p[10] / p[14];
    const t = new Float32Array([r[0], r[4], r[8], 0, r[1], r[5], r[9], 0, r[2], r[6], r[10], 0, 0, 0, 0, 1]); return M4.mul(t, ip);
  },
  /** Punkt swiata na ekran (piksele CSS) albo null, gdy jest za kamera. */
  project(x, y, z) {
    const m = this.vp, w = m[3] * x + m[7] * y + m[11] * z + m[15]; if (w < .1) return null;
    return [((m[0] * x + m[4] * y + m[8] * z + m[12]) / w * .5 + .5) * this.canvas.clientWidth, (.5 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / w * .5) * this.canvas.clientHeight];
  },
};
