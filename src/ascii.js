// The ASCII look: the same scene, rendered small and set in characters. Each cell of the screen picks the glyph whose
// shape (ink in 2 x 3 parts of the cell) is closest to what the scene does there, so edges stay edges.
const GL = ' .`\'^,:;-_~=+*"/\\()<>[]{}?ilcxoszvnuYTLJ7IMPX04#%&@$8B', SX = 4, SY = 6, MAXR = 40;
const BV = `#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}`;
// between a dark and a light stop every cell flips from glowing to inked on its own
const CF = `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
layout(location=0) out vec4 oG;layout(location=1) out vec4 oB;
uniform sampler2D uT,uV;uniform float uPa;uniform vec2 uCell;uniform vec4 uR[${MAXR}];uniform float uRs[${MAXR}];uniform int uRn;uniform vec4 uC;uniform vec3 uY;
void main(){ivec2 c=ivec2(gl_FragCoord.xy);float uP=uPa<=0.?0.:uPa>=1.?1.:step(fract(sin(dot(vec2(c),vec2(12.99,78.23)))*43758.55),uPa);float v[6];vec3 sum=vec3(0.);float ms=0.,mx=0.;
for(int r=0;r<3;r++)for(int k=0;k<2;k++){vec4 s=vec4(0.);for(int a=0;a<4;a++)s+=texelFetch(uT,c*ivec2(${SX},${SY})+ivec2(k*2+(a&1),r*2+(a>>1)),0);s*=.25;
 sum+=s.rgb;ms+=s.a;float y=s.a>.01?dot(s.rgb/s.a,vec3(.2126,.7152,.0722)):0.;float t=clamp((mix(y,1.-y,uP)-mix(.16,.1,uP))/mix(.78,.58,uP),0.,1.);float hi=max(s.r,max(s.g,s.b)),sa=hi>.01?1.-min(s.r,min(s.g,s.b))/hi:0.;t=max(t,uP*smoothstep(.3,.62,sa)*.9);float i=s.a*mix(mix(.15,.19,uP),1.,t);v[(2-r)*2+k]=i;mx=max(mx,i);}
ms/=6.;vec3 col=ms>.005?sum/6./ms:vec3(0.);
if(mx>.001)for(int i=0;i<6;i++)v[i]=pow(v[i]/mx,1.7)*mx;
vec2 p=(vec2(c)+.5)*uCell;float cut=0.;for(int i=0;i<uRn;i++){vec4 r=uR[i];if(p.x>r.x&&p.y>r.y&&p.x<r.z&&p.y<r.w)cut=max(cut,uRs[i]);}
int best=0;float bd=9.;int n=textureSize(uV,0).x;for(int g=0;g<n;g++){vec4 a=texelFetch(uV,ivec2(g,0),0),b=texelFetch(uV,ivec2(g,1),0);float d=0.,e;
 e=a.x-v[0];d+=e*e;e=a.y-v[1];d+=e*e;e=a.z-v[2];d+=e*e;e=b.x-v[3];d+=e*e;e=b.y-v[4];d+=e*e;e=b.z-v[5];d+=e*e;if(d<bd){bd=d;best=g;}}
float l=dot(col,vec3(.2126,.7152,.0722));vec3 sat=clamp(l+(col-l)*1.35,0.,1.);
vec3 dark=mix(sat*mix(1.,.34/max(l,.34),.85),vec3(.07,.07,.23),.3),light=mix(sat,vec3(.957,.953,.973),.3);
bool on=p.x>uC.x&&p.y>uC.y&&p.x<uC.z&&p.y<uC.w;
oG=vec4(mix(light,dark,uP),float(best)/255.);oB=vec4(col,ms*mix(.16,.3,uP)*(1.-cut));
if(on){oG.rgb=vec3(.071,.071,.227);oB=vec4(uY,1.-cut);}
if(cut>.35)oG.a=0.;}`;
const FF = `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;out vec4 o;
uniform sampler2D uG,uB,uA;uniform vec3 uSt,uSb;uniform ivec2 uCell;uniform vec2 uSize,uO;uniform float uK,uDir;
float hs(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*43758.55);}
void main(){ivec2 f=ivec2(gl_FragCoord.xy),c=f/uCell,q=f-c*uCell;vec3 paper=mix(uSb,uSt,smoothstep(0.,1.,gl_FragCoord.y/uSize.y));
vec4 g=texelFetch(uG,c,0),b=texelFetch(uB,c,0);int i=int(g.a*255.+.5);
vec3 r=mix(paper,b.rgb,b.a);r=mix(r,g.rgb,texelFetch(uA,ivec2(i*uCell.x+q.x,uCell.y-1-q.y),0).r);
if(uK<1.){vec2 m=(vec2(c)+.5)*vec2(uCell);float d=length(m-uO)/length(max(uO,uSize-uO))+(hs(vec2(c))-.5)*.16;float w=uDir>0.?uK*1.3-.1-d:d-(1.-uK)*1.3+.1;
 if(w<0.)discard;if(w<.07)r=mix(paper,b.rgb,step(.01,b.a));}
o=vec4(r+(hs(gl_FragCoord.xy)-.5)/255.,1.);}`;

export function createAscii(gl, prog, empty) {
  const C = prog(BV, CF), O = prog(BV, FF), N = GL.length; let cw = 0, ch = 0, gw = 0, gh = 0, W = 0, H = 0, T = null, face = 'monospace', stale = true;
  const tex = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); return t; };
  const atlas = tex(), vec = tex(), rects = new Float32Array(MAXR * 4), power = new Float32Array(MAXR);
  function glyphs() { // draw the alphabet once per cell size and measure where each glyph has its ink
    stale = false; const c = document.createElement('canvas'); c.width = N * cw; c.height = ch; const g = c.getContext('2d', { willReadFrequently: true });
    let px = ch * .8; const f = () => g.font = `600 condensed ${px}px ${face}`; f(); px = Math.min(px * cw / g.measureText('M').width, ch * .95); f();
    g.fillStyle = '#000'; g.fillRect(0, 0, c.width, ch); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    const m = g.measureText('M'), base = Math.round((ch + m.actualBoundingBoxAscent) / 2);
    for (let i = 0; i < N; i++) { g.save(); g.beginPath(); g.rect(i * cw, 0, cw, ch); g.clip(); g.fillText(GL[i], (i + .5) * cw, base); g.restore(); }
    const d = g.getImageData(0, 0, c.width, ch), v = new Float32Array(N * 6), top = new Float32Array(6);
    for (let i = 0; i < N; i++) { const k = new Float32Array(6); for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) { const r = Math.min(2, Math.floor(y / ch * 3)) * 2 + (x < cw / 2 ? 0 : 1); v[i * 6 + r] += d.data[(y * c.width + i * cw + x) * 4]; k[r]++; } for (let r = 0; r < 6; r++) { v[i * 6 + r] /= k[r] * 255; top[r] = Math.max(top[r], v[i * 6 + r]); } }
    const b = new Uint8Array(N * 2 * 4); for (let i = 0; i < N; i++) for (let r = 0; r < 6; r++) b[((r > 2 ? N : 0) + i) * 4 + r % 3] = v[i * 6 + r] / (top[r] || 1) * 255;
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.bindTexture(gl.TEXTURE_2D, atlas); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, c.width, ch, 0, gl.RGBA, gl.UNSIGNED_BYTE, d.data);
    gl.bindTexture(gl.TEXTURE_2D, vec); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, N, 2, 0, gl.RGBA, gl.UNSIGNED_BYTE, b);
  }
  function resize(w, h, ratio, cell) { // ratio = device pixels per css pixel, cell = width of a character in css pixels
    const a = Math.max(4, Math.round(cell * ratio)), b = Math.round(a * 1.9), x = Math.ceil(w / a), y = Math.ceil(h / b); W = w; H = h;
    if (a !== cw || b !== ch) { cw = a; ch = b; stale = true; } if (stale) glyphs();
    if (T && x === gw && y === gh) return; gw = x; gh = y;
    if (T) { [T.s, T.g, T.b].forEach(t => gl.deleteTexture(t)); [T.ms, T.fs, T.fc].forEach(f => gl.deleteFramebuffer(f)); [T.c, T.d].forEach(r => gl.deleteRenderbuffer(r)); }
    const sw = gw * SX, sh = gh * SY, sm = Math.min(4, gl.getParameter(gl.MAX_SAMPLES)); T = { s: tex(), g: tex(), b: tex(), ms: gl.createFramebuffer(), fs: gl.createFramebuffer(), fc: gl.createFramebuffer(), c: gl.createRenderbuffer(), d: gl.createRenderbuffer() };
    const im = (t, a, b) => { gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, a, b, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); }; im(T.s, sw, sh); im(T.g, gw, gh); im(T.b, gw, gh);
    gl.bindFramebuffer(gl.FRAMEBUFFER, T.ms); [[T.c, gl.RGBA8, gl.COLOR_ATTACHMENT0], [T.d, gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT]].forEach(([r, f, at]) => { gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, sm, f, sw, sh); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, at, gl.RENDERBUFFER, r); });
    gl.bindFramebuffer(gl.FRAMEBUFFER, T.fs); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, T.s, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, T.fc); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, T.g, 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, T.b, 0); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
  }
  return {
    resize, font(f) { face = f; stale = true; },
    // the small render target; its viewport covers exactly the same picture as the full-size one
    target: () => ({ f: T.ms, w: Math.round(W / cw * SX), h: Math.round(H / ch * SY) }),
    draw(L) { // L.ascii: k 0..1, dir, o [x, y], paper 0..1, cuts [[x0, y0, x1, y1, strength]], cursor [x0, y0, x1, y1] — canvas pixels, origin bottom left
      const a = L.ascii, sw = gw * SX, sh = gh * SY; gl.bindFramebuffer(gl.READ_FRAMEBUFFER, T.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, T.fs); gl.blitFramebuffer(0, 0, sw, sh, 0, 0, sw, sh, gl.COLOR_BUFFER_BIT, gl.NEAREST);
      gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.bindVertexArray(empty);
      const bind = (u, i, t) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u, i); }, n = Math.min(MAXR, a.cuts.length);
      for (let i = 0; i < n; i++) { for (let z = 0; z < 4; z++) rects[i * 4 + z] = a.cuts[i][z]; power[i] = a.cuts[i][4]; }
      gl.bindFramebuffer(gl.FRAMEBUFFER, T.fc); gl.viewport(0, 0, gw, gh); gl.useProgram(C.p); bind(C.u.uT, 0, T.s); bind(C.u.uV, 1, vec); gl.uniform1f(C.u.uPa, a.paper); gl.uniform2f(C.u.uCell, cw, ch); gl.uniform4fv(C.u['uR[0]'], rects); gl.uniform1fv(C.u['uRs[0]'], power); gl.uniform1i(C.u.uRn, n); gl.uniform4fv(C.u.uC, a.cursor); gl.uniform3f(C.u.uY, 1, .824, .29); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.useProgram(O.p); bind(O.u.uG, 0, T.g); bind(O.u.uB, 1, T.b); bind(O.u.uA, 2, atlas); gl.uniform3fv(O.u.uSt, L.skyT); gl.uniform3fv(O.u.uSb, L.skyB); gl.uniform2i(O.u.uCell, cw, ch); gl.uniform2f(O.u.uSize, W, H); gl.uniform2fv(O.u.uO, a.o); gl.uniform1f(O.u.uK, a.k); gl.uniform1f(O.u.uDir, a.dir); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.activeTexture(gl.TEXTURE0);
    }
  };
}
