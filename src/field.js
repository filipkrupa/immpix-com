// The pin field: heights are simulated on the CPU (springs + ripples), light is computed per pin, WebGL2 draws it.
import { SHAPES } from './shapes.js';
import { createAscii } from './ascii.js';
export const S = 10; // edge of the block in world units
const V = `#version 300 es
precision highp float;precision highp sampler2D;
layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;
uniform mat4 uVP;uniform sampler2D uH,uA,uE;uniform float uS,uFly;uniform vec4 uBox;uniform highp int uSolo;
out vec3 vW,vN;flat out ivec2 vC;out float vY;flat out vec3 vA,vL;
float h1(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.55);}
float ph(ivec2 c,float n){vec2 u=(vec2(c)+.5)/n*2.-1.;return clamp(uFly*1.8-(min(1.,length(u)/1.42)*.55+h1(vec2(c))*.25),0.,1.);}
// voxels between two stops: each leaves its pin, travels and is stacked on another one
void fly(int n,float cs){int id=gl_InstanceID*2;ivec2 a=ivec2(id%n,id/n);a.x=min(n-1,a.x+(a.y&1));float m=ph(a,float(n)),e=m*m*(3.-2.*m),r1=h1(vec2(a)+3.),r2=h1(vec2(a)+9.),r3=h1(vec2(a)+17.);
vec2 t=abs(vec2(a)+(vec2(r1,r2)-.5)*float(n)*.7);t=min(t,2.*float(n)-2.-t);ivec2 b=ivec2(t);
float sz=cs*.955*(r3>.965?4.:r3>.84?2.:1.)*smoothstep(0.,.14,m)*(1.-smoothstep(.86,1.,m));
vec3 A=vec3((float(a.x)+.5)*cs-uS*.5,texelFetch(uH,a,0).r,(float(a.y)+.5)*cs-uS*.5),B=vec3((float(b.x)+.5)*cs-uS*.5,texelFetch(uH,b,0).r,(float(b.y)+.5)*cs-uS*.5),p=mix(A,B,e);
float up=sin(m*3.14159);p.y+=up*(.5+r2*r2*3.4);float w=up*(.35+r1*.7),c0=cos(w),s0=sin(w);p.xz=mat2(c0,s0,-s0,c0)*p.xz*(1.+up*.18*r3);
vec3 q=vec3(aP.x,aP.y>1.5?.5:aP.y>.5?.43:-.5,aP.z),N=aN;float g=e*3.14159*(r1>.5?1.:-1.),c1=cos(g),s1=sin(g);mat2 R=mat2(c1,s1,-s1,c1);if(r2>.5){q.xy=R*q.xy;N.xy=R*N.xy;}else{q.yz=R*q.yz;N.yz=R*N.yz;}
vec4 z=uVP*vec4(p,1.);sz*=1.-smoothstep(.56,.76,z.y/max(z.w,.01));p+=q*sz;vA=mix(texelFetch(uA,a,0).rgb,texelFetch(uA,b,0).rgb,e);vL=mix(texelFetch(uE,a,0).rgb,texelFetch(uE,b,0).rgb,e);vC=a;vY=1.;vW=p;vN=N;gl_Position=sz<.0005?vec4(0.,0.,9.,1.):uVP*vec4(p,1.);}
void main(){vA=vL=vec3(0.);if(uSolo==2){int n=textureSize(uH,0).x;fly(n,uS/float(n));return;}int n=textureSize(uH,0).x;float cs=uS/float(n);vec3 p;
if(uSolo==1){vC=ivec2(-1);vec3 q=vec3(aP.x,(aP.y>1.5?.5:aP.y>.5?.5-.07:-.5),aP.z);p=uBox.xyz+q*uBox.w;vY=1.;}
else{vC=ivec2(gl_InstanceID%n,gl_InstanceID/n);float h=texelFetch(uH,vC,0).r;if(uFly>0.&&((vC.x+vC.y)&1)==0)h-=sin(ph(vC,float(n))*3.14159)*.32;p=vec3((float(vC.x)+.5)*cs-uS*.5+aP.x*cs*.955,aP.y>1.5?h:aP.y>.5?h-cs*.075:-1.1,(float(vC.y)+.5)*cs-uS*.5+aP.z*cs*.955);vY=h-p.y;}
vW=p;vN=aN;gl_Position=uVP*vec4(p,1.);}`;
const F = `#version 300 es
precision highp float;precision highp sampler2D;
in vec3 vW,vN;flat in ivec2 vC;in float vY;flat in vec3 vA,vL;out vec4 o;
uniform sampler2D uH,uA,uE,uG;uniform vec3 uEye,uSun,uSunC,uSkyT,uSkyB,uPix;uniform vec4 uBox;uniform vec2 uFoc;uniform float uS,uMask;uniform highp int uSolo;
float hs(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*43758.55);}
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
vec3 enc(vec3 c){return mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031,c));}
void main(){float dist=length(uEye-vW);float coc=clamp((abs(dist-uFoc.x)-uFoc.y*.25)/uFoc.y,0.,1.);
vec3 N=normalize(vN),E=(uEye-vW)/dist;
if(uSolo==1){float f=max(dot(N,E),0.);vec3 b=uPix*(vN.y>.5?1.5:abs(vN.x)>.5?.95:.72);o=vec4(enc(aces(b)),0.);return;}
if(uSolo==2){vec3 L=normalize(uSun),B=vA*vA,e=vL*vL*3.,m=mix(uSkyB*.55,uSkyT*.75+.25,N.y*.5+.5);m=mix(vec3(dot(m,vec3(.3,.5,.2))),m,.55);vec3 pl=uBox.xyz-vW;float pd=dot(pl,pl);
vec3 k=B*(m*.74+uSunC*max(dot(N,L),0.))+uSunC*pow(max(dot(N,normalize(L+E)),0.),60.)*.5+B*uPix*uBox.w*1.6/(pd+.35)+e*.8;o=vec4(enc(aces(k*.92)),max(coc,uMask));if(uMask>1.)o.rgb*=mix(1.,smoothstep(.02,.25,max(e.r,e.g))*.72+.28,uMask-1.);return;}
int n=textureSize(uH,0).x;vec4 H=texelFetch(uH,vC,0);vec3 A=texelFetch(uA,vC,0).rgb;A*=A;vec3 Em=texelFetch(uE,vC,0).rgb;Em=Em*Em*3.;
float r1=hs(vec2(vC)),r2=hs(vec2(vC)+7.);A*=.93+.12*r1;N=normalize(N+vec3(r1-.5,0.,r2-.5)*.035);
float ao=H.g,sh=H.b;
if(vN.y<.5){ivec2 d=ivec2(sign(vN.x)*step(.5,abs(vN.x)),sign(vN.z)*step(.5,abs(vN.z)));ivec2 c=vC+d;
 if(c.x>=0&&c.y>=0&&c.x<n&&c.y<n){float hn=texelFetch(uH,c,0).r;float g=smoothstep(hn-.22,hn+.5,vW.y);ao=mix(.05,ao*.6+.4,g);sh*=smoothstep(hn-.05,hn+.12,vW.y);}
 else {ao=.55+.45*smoothstep(-1.1,.4,vW.y);sh=1.;}}
vec2 uv=vW.xz/uS+.5;vec3 gl=textureLod(uG,uv,0.).rgb;gl=gl*gl*3.;
vec3 L=normalize(uSun);float nl=max(dot(N,L),0.);
vec3 amb=mix(uSkyB*.55,uSkyT*.75+.25,N.y*.5+.5);amb=mix(vec3(dot(amb,vec3(.3,.5,.2))),amb,.55);
vec3 c=A*(amb*ao*.78+uSunC*nl*sh);
vec3 Hf=normalize(L+E);float sp=pow(max(dot(N,Hf),0.),70.+60.*r2)*1.1;float fr=pow(clamp(1.-dot(N,E),0.,1.),5.);
c+=uSunC*sp*sh*nl+mix(uSkyB,uSkyT,N.y*.5+.5)*(.03+.3*fr)*ao;
c+=A*gl*(vN.y>.5?1.:.75)*mix(.55,1.,ao)+gl*.02;
vec3 pl=uBox.xyz-vW;float pd=dot(pl,pl);c+=A*uPix*(max(dot(N,pl)/sqrt(pd),0.)*.85+.15)*uBox.w*2.6/(pd+.35)*mix(.4,1.,ao);
c+=Em*(vN.y>.5?1.:.35+.65*exp(-vY*1.6));
o=vec4(enc(aces(c*.92)),max(coc,uMask));if(uMask>1.)o.rgb*=mix(1.,smoothstep(.02,.25,max(Em.r,Em.g))*.72+.28,uMask-1.);}`;
const BV = `#version 300 es
precision highp float;out vec2 u;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);u=p;gl_Position=vec4(p*2.-1.,.9999,1.);}`;
const BF = `#version 300 es
precision highp float;in vec2 u;out vec4 o;uniform vec3 uT,uB,uEye;uniform mat4 uInv;uniform float uSh,uS;
float hs(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*43758.55);}
void main(){vec3 c=mix(uB,uT,smoothstep(0.,1.,u.y));
vec4 a=uInv*vec4(u*2.-1.,1.,1.);vec3 d=normalize(a.xyz/a.w-uEye);
if(d.y<-.001){float t=(-2.3-uEye.y)/d.y;vec2 g=(uEye+d*t).xz-vec2(.6,.9);vec2 q=abs(g)-uS*.5+1.2;float s=length(max(q,0.))+min(max(q.x,q.y),0.);float k=1.-smoothstep(-1.8,3.6,s);c=mix(c,c*c*.62,k*uSh);}
o=vec4(c+(hs(gl_FragCoord.xy)-.5)/255.*1.5,0.);}`;
const HV = `#version 300 es
precision highp float;uniform mat4 uVP;uniform vec4 uBox;uniform vec2 uA;uniform float uR;out vec2 q;void main(){q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vec4 p=uVP*vec4(uBox.xyz,1.);p.xy+=q*uA*uR;gl_Position=p;}`;
const HF = `#version 300 es
precision highp float;in vec2 q;out vec4 o;uniform vec3 uPix;uniform float uK;void main(){float d=length(q);float a=pow(max(1.-d,0.),3.2)*uK;o=vec4(sqrt(uPix)*a,0.);}`;
const DF = `#version 300 es
precision highp float;in vec2 u;out vec4 o;uniform sampler2D uT;uniform vec2 uD;
void main(){vec4 s=texture(uT,u)*.227;s+=(texture(uT,u+uD*1.385)+texture(uT,u-uD*1.385))*.316;s+=(texture(uT,u+uD*3.231)+texture(uT,u-uD*3.231))*.0702;o=s;}`;
const PF = `#version 300 es
precision highp float;in vec2 u;out vec4 o;uniform sampler2D uT,uQ;uniform float uP,uTi;
float hs(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*43758.55);}
void main(){vec4 s=texture(uT,u);if(uP>.5){vec4 b=texture(uQ,u);s.rgb=mix(s.rgb,b.rgb,smoothstep(0.,1.,max(s.a,b.a*.7))*.92);s.rgb+=max(b.rgb-.9,0.)*.35;}
s.rgb+=(hs(gl_FragCoord.xy+uTi)-.5)*.018;o=vec4(s.rgb,1.);}`;

// ---- tiny matrix helpers (column major)
const mul = (a, b) => { const o = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; o[i * 4 + j] = s; } return o; };
const inv = m => { const a = Array.from({ length: 4 }, (_, r) => [m[r], m[4 + r], m[8 + r], m[12 + r], +(r === 0), +(r === 1), +(r === 2), +(r === 3)]); for (let c = 0; c < 4; c++) { let p = c; for (let r = c; r < 4; r++) if (Math.abs(a[r][c]) > Math.abs(a[p][c])) p = r;[a[c], a[p]] = [a[p], a[c]]; const d = a[c][c] || 1e-9; for (let k = 0; k < 8; k++) a[c][k] /= d; for (let r = 0; r < 4; r++) if (r !== c) { const f = a[r][c]; for (let k = 0; k < 8; k++) a[r][k] -= f * a[c][k]; } } const o = new Float32Array(16); for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) o[c * 4 + r] = a[r][4 + c]; return o; };
const norm = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

function pin() { // bevelled pillar without a bottom
  const p = [], b = .5, i = .43, q = (A, B, C, D, n) => { for (const v of [A, B, C, A, C, D]) p.push(...v, ...n); };
  q([-i, 2, i], [i, 2, i], [i, 2, -i], [-i, 2, -i], [0, 1, 0]);
  const r = [[[-1, 1], [1, 1], [0, 1]], [[1, 1], [1, -1], [1, 0]], [[1, -1], [-1, -1], [0, -1]], [[-1, -1], [-1, 1], [-1, 0]]];
  for (const [A, B, n] of r) { q([A[0] * b, 1, A[1] * b], [B[0] * b, 1, B[1] * b], [B[0] * i, 2, B[1] * i], [A[0] * i, 2, A[1] * i], [n[0] * .7, .714, n[1] * .7]); q([A[0] * b, 0, A[1] * b], [B[0] * b, 0, B[1] * b], [B[0] * b, 1, B[1] * b], [A[0] * b, 1, A[1] * b], [n[0], 0, n[1]]); }
  q([-b, 0, -b], [b, 0, -b], [b, 0, b], [-b, 0, b], [0, -1, 0]); // a bottom, only for loose voxels (last 6 vertices)
  return new Float32Array(p);
}

export function createField(canvas, { n = 128, dpr = 2, post = true } = {}) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(x)); return x; };
  const prog = (v, f) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, v)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, f)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p)); const u = {}, c = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < c; i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); } return { p, u }; };
  const P = { pin: prog(V, F), back: prog(BV, BF), halo: prog(HV, HF), blur: prog(BV, DF), post: prog(BV, PF) };
  let type = null, face = 'monospace'; // characters, built on first use
  const verts = pin(), count = verts.length / 6 - 6, vao = gl.createVertexArray(), empty = gl.createVertexArray();
  gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, verts, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
  const N2 = n * n, G = 32;
  const tex = (f) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, f); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); return t; };
  const T = { h: tex(gl.NEAREST), a: tex(gl.NEAREST), e: tex(gl.NEAREST), g: tex(gl.LINEAR) };
  const mk = () => ({ h: new Float32Array(N2), a: new Float32Array(N2 * 3), e: new Float32Array(N2 * 3) });
  const X = mk(), Y = mk(), H = new Float32Array(N2), Vv = new Float32Array(N2), W = new Float32Array(N2), Wv = new Float32Array(N2);
  const hb = new Float32Array(N2 * 4), ab = new Uint8Array(N2 * 4), eb = new Uint8Array(N2 * 4), A = new Float32Array(N2 * 3), E = new Float32Array(N2 * 3), g0 = new Float32Array(G * G * 3), g1 = new Float32Array(G * G * 3), gb = new Uint8Array(G * G * 4);
  const delay = new Float32Array(N2); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = (i + .5) / n * 2 - 1, y = (j + .5) / n * 2 - 1; delay[j * n + i] = Math.min(1, Math.hypot(x, y) / 1.42) * .75 + ((Math.sin(i * 12.9 + j * 78.2) * 43758.5) % 1 + 1) % 1 * .25; }

  let w = 0, hh = 0, cur = dpr, fb = null, usePost = post, samples = Math.min(4, gl.getParameter(gl.MAX_SAMPLES));
  const target = (W0, H0) => { const t = tex(gl.LINEAR); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, W0, H0, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w: W0, h: H0 }; };
  function resize() {
    const d = Math.min(cur, window.devicePixelRatio || 1), cw = Math.max(1, Math.round(canvas.clientWidth * d)), ch = Math.max(1, Math.round(canvas.clientHeight * d));
    if (cw === w && ch === hh) return; w = canvas.width = cw; hh = canvas.height = ch;
    if (fb) { for (const k of [fb.full, fb.q1, fb.q2]) { gl.deleteTexture(k.t); gl.deleteFramebuffer(k.f); } gl.deleteRenderbuffer(fb.c); gl.deleteRenderbuffer(fb.d); gl.deleteFramebuffer(fb.ms); }
    const qw = Math.max(1, w >> 2), qh = Math.max(1, hh >> 2); fb = { full: target(w, hh), q1: target(qw, qh), q2: target(qw, qh), ms: gl.createFramebuffer(), c: gl.createRenderbuffer(), d: gl.createRenderbuffer() };
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb.ms); gl.bindRenderbuffer(gl.RENDERBUFFER, fb.c); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.RGBA8, w, hh); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, fb.c);
    gl.bindRenderbuffer(gl.RENDERBUFFER, fb.d); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.DEPTH_COMPONENT24, w, hh); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, fb.d);
  }

  let first = true;
  function simulate(st, k, t, dt, s, sun, calm) {
    const i0 = Math.floor(st); SHAPES[i0](X, n, t, s); const two = k > .001 && i0 < SHAPES.length - 1; if (two) SHAPES[i0 + 1](Y, n, t, s);
    const steps = Math.max(1, Math.ceil(dt * 60 - .1)), f1 = Math.min(1.2, dt * 60 / steps), dV = .74 ** f1, dWv = .965 ** f1, dW = .985 ** f1, col = first ? 1 : 1 - Math.exp(-dt * 10);
    for (let q = 0; q < N2; q++) {
      let h = X.h[q], m = 0; const p = q * 3;
      if (two) { m = (k * 1.7 - delay[q] * .7); m = m < 0 ? 0 : m > 1 ? 1 : m * m * (3 - 2 * m); h += (Y.h[q] - h) * m; if (!calm) h += Math.sin(m * Math.PI) * .55; }
      if (first || calm) { H[q] = h; Vv[q] = 0; } else for (let z = 0; z < steps; z++) { Vv[q] = (Vv[q] + (h - H[q]) * .075 * f1) * dV; H[q] += Vv[q] * f1; }
      for (let c = 0; c < 3; c++) { const a = two ? X.a[p + c] + (Y.a[p + c] - X.a[p + c]) * m : X.a[p + c], e = two ? X.e[p + c] + (Y.e[p + c] - X.e[p + c]) * m : X.e[p + c]; A[p + c] += (a - A[p + c]) * col; E[p + c] += (e - E[p + c]) * col; }
    }
    first = false;
    if (!calm) for (let z = 0; z < steps; z++) { // ripples from touch
      for (let j = 1; j < n - 1; j++) for (let i = 1, q = j * n + 1; i < n - 1; i++, q++) Wv[q] = (Wv[q] + (W[q - 1] + W[q + 1] + W[q - n] + W[q + n] - 4 * W[q]) * .2 * f1) * dWv;
      for (let q = 0; q < N2; q++) { W[q] = (W[q] + Wv[q] * f1) * dW; }
    }
    // light per pin: soft occlusion + sun shadow marched over the relief
    const cs = S / n, sx = sun[0], sz = sun[2], sl = Math.max(Math.abs(sx), Math.abs(sz)) || 1, dx = sx / sl, dz = sz / sl, rise = sun[1] / sl * cs, marches = 26;
    for (let j = 0, q = 0; j < n; j++) for (let i = 0; i < n; i++, q++) {
      const h = H[q] + W[q]; hb[q * 4] = h; let oc = 0;
      const nb = (a, b, wt) => { if (a >= 0 && b >= 0 && a < n && b < n) { const d = H[b * n + a] - h; if (d > 0) oc += d / (d + wt); } };
      nb(i - 1, j, .35); nb(i + 1, j, .35); nb(i, j - 1, .35); nb(i, j + 1, .35); nb(i - 3, j - 2, .9); nb(i + 3, j + 2, .9); nb(i - 2, j + 3, .9); nb(i + 2, j - 3, .9);
      hb[q * 4 + 1] = 1 - oc / 8 * .92;
      let l = 1; for (let m = 1; m <= marches; m++) { const f = m < 8 ? m : 7 + (m - 7) * 1.8, a = Math.round(i + dx * f), b = Math.round(j + dz * f); if (a < 0 || b < 0 || a >= n || b >= n) break; const g = h + rise * f - H[b * n + a], soft = .04 + f * .022; if (g < soft) { l = Math.min(l, (g + soft) / (2 * soft)); if (l <= 0) { l = 0; break; } } }
      hb[q * 4 + 2] = l; const p = q * 3, o = q * 4;
      for (let c = 0; c < 3; c++) { ab[o + c] = Math.sqrt(Math.min(1, A[p + c])) * 255; eb[o + c] = Math.sqrt(Math.min(1, E[p + c] / 3)) * 255; }
    }
    // light spilled on neighbours
    g0.fill(0); const r = n / G; for (let j = 0, q = 0; j < n; j++) { const b = Math.floor(j / r); for (let i = 0; i < n; i++, q++) { const g = (b * G + Math.floor(i / r)) * 3, p = q * 3; g0[g] += E[p]; g0[g + 1] += E[p + 1]; g0[g + 2] += E[p + 2]; } }
    const nrm = 1 / (r * r); for (let z = 0; z < 2; z++) for (const [a, b, d] of [[g0, g1, 1], [g1, g0, G]]) for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) { const at = d === 1 ? i : j; for (let c = 0; c < 3; c++) { let v = 0; for (let m = -3; m <= 3; m++) { const y = at + m; if (y >= 0 && y < G) v += a[((j * G + i) + m * d) * 3 + c] * [.3, .22, .1, .03][Math.abs(m)]; } b[(j * G + i) * 3 + c] = v; } }
    for (let q = 0; q < G * G; q++) for (let c = 0; c < 3; c++) gb[q * 4 + c] = Math.sqrt(Math.min(1, g0[q * 3 + c] * nrm * 1.25 / 3)) * 255;
    const up = (tx, i, f, ty, sz, d) => { gl.bindTexture(gl.TEXTURE_2D, tx); gl.texImage2D(gl.TEXTURE_2D, 0, i, sz, sz, 0, f, ty, d); };
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); up(T.h, gl.RGBA32F, gl.RGBA, gl.FLOAT, n, hb); up(T.a, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, n, ab); up(T.e, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, n, eb); up(T.g, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, G, gb);
  }

  let VP = null, iVP = null, eye = [0, 0, 1];
  function camera(c) { // c: az, el, dist, tx,ty,tz, fov, sx, sy (screen shift in NDC)
    const ce = Math.cos(c.el), d = [Math.sin(c.az) * ce, Math.sin(c.el), Math.cos(c.az) * ce]; eye = [c.tx + d[0] * c.dist, c.ty + d[1] * c.dist, c.tz + d[2] * c.dist];
    const z = norm(d), up = [-Math.sin(c.az) * Math.sin(c.el), ce, -Math.cos(c.az) * Math.sin(c.el)], x = norm(cross(up, z)), y = cross(z, x);
    const view = new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1]);
    const f = 1 / Math.tan(c.fov / 2), asp = w / hh, nr = Math.max(.05, c.dist * .02), fr = c.dist + 60; const proj = new Float32Array([f / asp, 0, 0, 0, 0, f, 0, 0, -c.sx, -c.sy, (fr + nr) / (nr - fr), -1, 0, 0, 2 * fr * nr / (nr - fr), 0]);
    VP = mul(proj, view); iVP = inv(VP); return f / asp;
  }
  function draw(L) { // L: skyT, skyB (0..1 display), sun, sunC, pix, box, focus, range, t
    const lin = c => c.map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4), T3 = lin(L.skyT), B3 = lin(L.skyB);
    const pins = mask => {
      gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); const q = P.pin; gl.useProgram(q.p); gl.bindVertexArray(vao);
      [T.h, T.a, T.e, T.g].forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); }); gl.uniform1i(q.u.uH, 0); gl.uniform1i(q.u.uA, 1); gl.uniform1i(q.u.uE, 2); gl.uniform1i(q.u.uG, 3);
      gl.uniformMatrix4fv(q.u.uVP, false, VP); gl.uniform1f(q.u.uS, S); gl.uniform1f(q.u.uMask, mask); gl.uniform3fv(q.u.uEye, eye); gl.uniform3fv(q.u.uSun, L.sun); gl.uniform3fv(q.u.uSunC, L.sunC); gl.uniform3fv(q.u.uSkyT, T3); gl.uniform3fv(q.u.uSkyB, B3); gl.uniform3fv(q.u.uPix, L.pix); gl.uniform4fv(q.u.uBox, L.box); gl.uniform2f(q.u.uFoc, L.focus, L.range);
      gl.uniform1f(q.u.uFly, L.fly); gl.uniform1i(q.u.uSolo, 0); gl.drawArraysInstanced(gl.TRIANGLES, 0, count, N2);
      if (L.fly > 0 && L.fly < 1) { gl.uniform1i(q.u.uSolo, 2); gl.drawArraysInstanced(gl.TRIANGLES, 0, count + 6, N2 >> 1); }
    };
    const A = L.ascii; if (!A || A.k < 1) solid(L, pins);
    if (A) { if (!type) { type = createAscii(gl, prog, empty); type.font(face); } type.resize(w, hh, w / canvas.clientWidth, A.cell); const t = type.target(); gl.bindFramebuffer(gl.FRAMEBUFFER, t.f); gl.viewport(0, 0, t.w, t.h); gl.disable(gl.BLEND); gl.depthMask(true); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); pins(1 + A.glow); type.draw(L); }
  }
  function solid(L, pins) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb.ms); gl.viewport(0, 0, w, hh); gl.disable(gl.BLEND); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT); gl.disable(gl.DEPTH_TEST);
    let q = P.back; gl.useProgram(q.p); gl.bindVertexArray(empty); gl.uniform3fv(q.u.uT, L.skyT); gl.uniform3fv(q.u.uB, L.skyB); gl.uniform3fv(q.u.uEye, eye); gl.uniformMatrix4fv(q.u.uInv, false, iVP); gl.uniform1f(q.u.uSh, L.shadow); gl.uniform1f(q.u.uS, S); gl.drawArrays(gl.TRIANGLES, 0, 3);
    pins(0); q = P.pin;
    if (L.box[3] > .01) { gl.uniform1i(q.u.uSolo, 1); gl.disable(gl.CULL_FACE); gl.drawArraysInstanced(gl.TRIANGLES, 0, count, 1); }
    gl.disable(gl.CULL_FACE); gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); q = P.halo; gl.useProgram(q.p); gl.bindVertexArray(empty); gl.uniformMatrix4fv(q.u.uVP, false, VP); gl.uniform4fv(q.u.uBox, L.box); gl.uniform1f(q.u.uR, L.box[3] * 4); gl.uniform2f(q.u.uA, L.fx, L.fx * w / hh); gl.uniform3fv(q.u.uPix, L.pix); gl.uniform1f(q.u.uK, L.halo); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, fb.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, fb.full.f); gl.blitFramebuffer(0, 0, w, hh, 0, 0, w, hh, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    const pass = (dst, src, x, y) => { gl.bindFramebuffer(gl.FRAMEBUFFER, dst.f); gl.viewport(0, 0, dst.w, dst.h); gl.bindTexture(gl.TEXTURE_2D, src.t); gl.uniform2f(P.blur.u.uD, x / dst.w, y / dst.h); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    gl.activeTexture(gl.TEXTURE0); if (usePost) { gl.useProgram(P.blur.p); gl.uniform1i(P.blur.u.uT, 0); pass(fb.q1, fb.full, .4, .4); pass(fb.q2, fb.q1, 1, 0); pass(fb.q1, fb.q2, 0, 1); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, hh); q = P.post; gl.useProgram(q.p); gl.uniform1i(q.u.uT, 0); gl.uniform1i(q.u.uQ, 1); gl.uniform1f(q.u.uP, usePost ? 1 : 0); gl.uniform1f(q.u.uTi, L.t % 7); gl.bindTexture(gl.TEXTURE_2D, fb.full.t); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, fb.q1.t); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.activeTexture(gl.TEXTURE0);
  }
  // screen (NDC) -> relief coordinates -1..1, marching the ray down to the actual surface
  function pick(nx, ny) {
    if (!iVP) return null; const u = z => { const m = iVP, v = [0, 1, 2, 3].map(r => m[r] * nx + m[4 + r] * ny + m[8 + r] * z + m[12 + r]); return [v[0] / v[3], v[1] / v[3], v[2] / v[3]]; };
    const a = u(-1), b = u(1), d = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]); if (d[1] >= -.01) return null;
    let t = (4 - a[1]) / d[1]; if (t < 0) t = 0; const end = (0 - a[1]) / d[1];
    for (let i = 0; i < 90; i++) { const x = a[0] + d[0] * t, y = a[1] + d[1] * t, z = a[2] + d[2] * t, c = Math.floor((x / S + .5) * n), r = Math.floor((z / S + .5) * n); const ins = c >= 0 && r >= 0 && c < n && r < n; if (ins && y <= H[r * n + c]) return [x / S * 2, z / S * 2, y]; t += (end - (4 - a[1]) / d[1]) / 88; if (t > end) return ins ? [x / S * 2, z / S * 2, 0] : null; }
    return null;
  }
  function press(x, y, r, f) { const c = (x + 1) / 2 * n, d = (y + 1) / 2 * n, R = r * n / 2; for (let j = Math.max(1, Math.floor(d - R)); j < Math.min(n - 1, d + R); j++) for (let i = Math.max(1, Math.floor(c - R)); i < Math.min(n - 1, c + R); i++) { const k = 1 - Math.hypot(i + .5 - c, j + .5 - d) / R; if (k > 0) Wv[j * n + i] += f * k * k * (3 - 2 * k); } }
  const height = (x, y) => { const i = Math.min(n - 1, Math.max(0, Math.floor((x + 1) / 2 * n))), j = Math.min(n - 1, Math.max(0, Math.floor((y + 1) / 2 * n))); return H[j * n + i] + W[j * n + i]; };
  return { n, gl, font(f) { face = f; type?.font(f); }, resize, simulate, camera, draw, pick, press, height, get dpr() { return cur; }, quality(d, p) { cur = d; usePost = p; }, project: (x, y, z) => { const v = [0, 1, 3].map(r => VP[r] * x + VP[4 + r] * y + VP[8 + r] * z + VP[12 + r]); return [v[0] / v[2], v[1] / v[2]]; }, get eye() { return eye; } };
}
