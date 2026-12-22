// Zeichenstil: Siebdruck. Flächige Farben, Rasterpunkte im Schatten, Tuschekontur. Alles in einem Durchgang.
import * as THREE from '../vendor/three.module.min.js';
export { THREE };
THREE.ColorManagement.enabled = false;

export const INK = '#1f1a3d';
export const G = { // für alle Materialien gemeinsam
  uDot: { value: 5 }, uFogC: { value: new THREE.Color('#ffd9a8') }, uFogR: { value: new THREE.Vector2(60, 220) },
  uShade: { value: new THREE.Color('#7a5fa8') }, uTime: { value: 0 }, uFine: { value: 1 }, uInk: { value: new THREE.Color(INK) }, uInkW: { value: 1 }, uRimA: { value: new THREE.Vector4(0, 0, 0, 0) }, uRimB: { value: new THREE.Vector4(0, 0, 0, 0) }, uSunC: { value: new THREE.Color('#ffffff') }, uBig: { value: new THREE.Vector4(1, 0, 99, 0) }, uSunW: { value: new THREE.Vector3(0, 1, 0) },
};
const HALF = `
float halftone(float tone){ vec2 g=mat2(.866,-.5,.5,.866)*gl_FragCoord.xy/uDot; float d=length(fract(g)-.5); float r=(1.-tone)*.76; float a=.9/uDot; return 1.-smoothstep(r-a,r+a,d); }
`;
const VERT = `
attribute vec4 col; varying vec4 vCol; varying vec3 vN; varying vec3 vW; varying vec3 vO; varying float vD;
#include <common>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
void main(){
  vCol=col; vO=position;
  #ifdef USE_INSTANCING_COLOR
  vCol.rgb*=instanceColor.rgb;
  #endif
  #include <beginnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <defaultnormal_vertex>
  #include <begin_vertex>
  #include <skinning_vertex>
  #include <project_vertex>
  vec4 worldPosition=vec4(transformed,1.);
  #ifdef USE_INSTANCING
  worldPosition=instanceMatrix*worldPosition;
  #endif
  worldPosition=modelMatrix*worldPosition;
  #include <shadowmap_vertex>
  vN=transformedNormal; vW=worldPosition.xyz; vD=-mvPosition.z;
}`;
const FHEAD = `
#include <common>
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
uniform float uDot,uTime,uGhost,uFlash,uGloss; uniform vec3 uFogC,uShade,uTint,uSunC; uniform vec2 uFogR;
varying vec4 vCol; varying vec3 vN; varying vec3 vW; varying vec3 vO; varying float vD; uniform vec4 uBig,uRimA,uRimB; uniform float uFine;
float hash(vec2 p){ return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y); }
float hatch(float w){ float a=(gl_FragCoord.x*.8+gl_FragCoord.y)/uDot; float n=vn(gl_FragCoord.xy/uDot*vec2(.12,.12)); return smoothstep(w-.12,w+.12,abs(fract(a*.55+n*.6)-.5)*2.); }
// Großer Schlagschatten der Umgebung, entlang des Lichts auf den Boden projiziert
uniform vec3 uSunW;
float bigShade(vec3 w){ vec2 p=w.xz-uSunW.xz/uSunW.y*w.y; float t=dot(p,vec2(uBig.y,-uBig.x)); float e=dot(p,uBig.xy)-uBig.z+step(.5,fract(t*.09))*2.6+step(.62,fract(t*.23+.2))*1.1; return 1.-smoothstep(-.12,.12,e)*uBig.w*step(w.y,6.); }
vec3 finish(vec3 c){ return mix(c,uFogC,smoothstep(uFogR.x,uFogR.y,vD)); }
`;
const FRAG = FHEAD + `
void main(){
  if(uGhost>0.){ vec2 q=fract(gl_FragCoord.xy/uDot/1.2)-.5; if(length(q)>.5-uGhost*.34) discard; }
  vec3 N=normalize(vN); float ndl=dot(N,directionalLights[0].direction);
  float sun=getShadowMask()*bigShade(vW); float l=min(ndl*.5+.52,mix(.3,1.,sun));
  float br=0.; if(uFine>.5){ br=vn(vO.xy*vec2(7.,13.)+vO.z*9.)*.6+vn(vO.zy*vec2(19.,7.)+vO.x*11.)*.4-.5; l+=br*.09; }
  float up=dot(N,(viewMatrix*vec4(0.,1.,0.,0.)).xyz);
  vec3 base=vCol.rgb*uTint; float em=vCol.a;
  if(em>.2&&em<.4){ // Hochhausfenster
    vec2 uv=abs(up)>.5?vec2(0.):vec2(vW.x+vW.z,vW.y); vec2 c=floor(uv/vec2(1.7,2.4)); vec2 f=fract(uv/vec2(1.7,2.4));
    float w=step(.22,f.x)*step(f.x,.8)*step(.3,f.y)*step(f.y,.82)*step(abs(up),.5); float on=step(.62,hash(c)); base=mix(base,mix(base*.55,vec3(1.,.86,.45),on),w); em=w*on*.9;
  }
  if(em>1.5){ // Ball: Flecken scharf aus der Richtung berechnet
    vec3 d=normalize(vCol.rgb*2.-1.); vec3 a=abs(d); float m=max(max(a.x*.5257+a.y*.8507,a.y*.5257+a.z*.8507),a.z*.5257+a.x*.8507); float w=fwidth(m)+.001;
    base=mix(vec3(1.,.985,.94),vec3(1.,.33,.25),smoothstep(.918-w,.918+w,m)); base=mix(base,vec3(.12,.1,.24),smoothstep(.935-w,.935+w,m))*uTint; em=0.;
  }
  base*=1.+br*.16; float ink=1.-smoothstep(.43,.455,l); if(uFine>.5&&l<.6) ink=max(ink,hatch(.55)*(1.-smoothstep(.45,.6,l))*.5);
  vec3 c=mix(base*uSunC*(1.+.05*up),base*uShade,ink*(1.-em));
  float fr=1.-abs(dot(N,normalize(vec3(0.,.12,1.)))); c+=smoothstep(.6,.72,fr)*step(.46,l)*(.06+.17*uGloss)*(1.-em)*uSunC;
  if(uRimA.w>0.){ float side=smoothstep(-.9,.9,vW.z); float f1=smoothstep(.45,.62,fr); c=mix(c,uRimA.rgb*1.15,f1*smoothstep(.0,.35,-N.x)*(1.-side*.55)*uRimA.w); c=mix(c,uRimB.rgb*1.15,f1*smoothstep(.0,.35,N.x)*(.45+side*.55)*uRimB.w); }
  c=mix(c,vec3(1.),uFlash);
  gl_FragColor=vec4(finish(c),1.);
}`;
function uni(extra) {
  const u = THREE.UniformsUtils.merge([THREE.UniformsLib.lights, { uGhost: { value: 0 }, uFlash: { value: 0 }, uGloss: { value: 0 }, uTint: { value: new THREE.Color(1, 1, 1) } }]);
  return Object.assign(u, G, extra || {});
}
export function inkMat(extra, frag = FRAG, o = {}) { return new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: frag, uniforms: uni(extra), lights: true, ...o }); }

export function outlineMat(w = 1, ghost) {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide, uniforms: { uInk: G.uInk, uInkW: G.uInkW, uW: { value: w }, uFogC: G.uFogC, uFogR: G.uFogR, uDot: G.uDot, uGhost: ghost || { value: 0 } },
    vertexShader: `attribute vec3 onorm; uniform float uW,uInkW; varying float vD;
    #include <common>
    #include <skinning_pars_vertex>
    void main(){ vec3 objectNormal=onorm;
      #include <skinbase_vertex>
      #include <skinnormal_vertex>
      #include <defaultnormal_vertex>
      #include <begin_vertex>
      #include <skinning_vertex>
      #include <project_vertex>
      vD=-mvPosition.z; mvPosition.xyz+=transformedNormal/max(length(transformedNormal),.0001)*step(.01,dot(onorm,onorm))*uW*uInkW*.0021*clamp(vD,3.,45.); gl_Position=projectionMatrix*mvPosition; }`,
    fragmentShader: `uniform vec3 uInk,uFogC; uniform vec2 uFogR; uniform float uDot,uGhost; varying float vD;
    void main(){ if(uGhost>0.){ vec2 q=fract(gl_FragCoord.xy/uDot/1.2)-.5; if(length(q)>.5-uGhost*.34) discard; } gl_FragColor=vec4(mix(uInk,uFogC,smoothstep(uFogR.x,uFogR.y,vD)*.9),1.); }`,
  });
}

// Spielfeld: Linien werden im Shader gerechnet und bleiben aus jeder Nähe scharf. Das Motiv kommt aus einer kleinen Textur.
export function pitchMat(F, a, art) {
  return inkMat({
    uF: { value: new THREE.Vector4(F.L, F.W, F.gw, F.box) }, uR: { value: F.R }, uA: { value: new THREE.Color(a.a) }, uB: { value: new THREE.Color(a.b) }, uC2: { value: new THREE.Color(a.c) }, uD: { value: new THREE.Color(a.d) }, uLine: { value: new THREE.Color(a.line) },
    uT0: { value: new THREE.Color('#ee5a2c') }, uT1: { value: new THREE.Color('#2c74d8') }, uKind: { value: a.kind }, uSlick: { value: 0 }, uArt: { value: art },
  }, FHEAD + `
  uniform vec4 uF; uniform float uR,uKind,uSlick; uniform vec3 uA,uB,uC2,uD,uLine,uT0,uT1; uniform sampler2D uArt;
  float ln(float d,float w){ float a=fwidth(d); return 1.-smoothstep(w-a,w+a,abs(d)); }
  float rbox(vec2 p,vec2 b,float r){ vec2 q=abs(p)-b+r; return min(max(q.x,q.y),0.)+length(max(q,0.))-r; }
  void main(){
    vec2 p=vW.xz; float L=uF.x,W=uF.y; vec3 c; float px=fwidth(p.x)+fwidth(p.y), nearK=1.-smoothstep(.03,.2,px);
    vec2 uv=p/vec2(L,W)*.5+.5; float grime=vn(p*.55)*.55+vn(p*2.1)*.3+vn(p*8.)*.15; vec3 art=texture2D(uArt,uv).rgb;
    c=mix(uA,uB,art.r); c=mix(c,uC2,art.g); c=mix(c,uD,art.b);
    if(uKind<.5){ // bemalter Beton
      float wear=smoothstep(.56,.62,grime+vn(p*17.)*.12); c=mix(c,uA*.93,wear*.55*max(art.r,max(art.g,art.b))); c*=.9+.2*grime; c*=1.+(vn(p*31.)-.5)*.12*nearK; vec2 sl=abs(fract(p/4.+.5)-.5)*4.; c*=1.-.22*(1.-smoothstep(.02,.03+px,min(sl.x,sl.y))); }
    else if(uKind<1.5){ c*=.93+.14*grime; c*=1.+(vn(p*vec2(40.,26.))-.5)*.16*nearK; float lp=length(p/vec2(L,W)); c*=mix(1.22,.7,smoothstep(.1,1.4,lp)); }
    else { // kleine Fliesen
      float T=.25; vec2 id=floor(p/T); float r0=hash(id); c*=.93+.13*r0; c*=.92+.16*grime; vec2 q=abs(fract(p/T)-.5); float g=smoothstep(.43-px*2.,.475,max(q.x,q.y))*(1.-smoothstep(.12,.42,px)); c=mix(c,c*1.22+.03,g*.55); vec2 q2=abs(fract(p/2.)-.5)*2.; c=mix(c,c*.86,(1.-smoothstep(.015,.02+px,min(q2.x,q2.y)-0.))*.0);
      float ln2=abs(fract(p.y/(W*.4)+.5)-.5)*W*.4; c=mix(c,c*.72,1.-smoothstep(.16,.16+px,ln2)); float zone=smoothstep(.56,.75,vn(p*.16+3.)); vec2 w=p*1.15+vec2(sin(p.y*1.1+uTime*.8),cos(p.x*.9-uTime*.7))*.6; float ca=abs(sin(w.x+sin(w.y*1.3+uTime*.5)))*abs(sin(w.y+sin(w.x*1.2-uTime*.45))); c+=vec3(.42,.46,.42)*(1.-smoothstep(.01,.09,ca))*zone; }
    float bx=step(L-uF.w,abs(p.x))*step(abs(p.y),uF.z+2.2); vec3 tc=mix(uT0,uT1,step(0.,p.x)); c=mix(c,mix(c*.8,tc*.8,.42),bx);
    float m=0.; float r=length(p); m=max(m,ln(p.x,.075)); m=max(m,ln(r-min(W*.3,3.4),.075)); m=max(m,1.-smoothstep(.22,.26,r));
    vec2 bp=vec2(abs(p.x)-L,p.y); m=max(m,ln(rbox(bp,vec2(uF.w,uF.z+2.2),.05),.075)); m=max(m,ln(rbox(p,vec2(L,W)-.16,uR),.09));
    m=max(m,ln(length(vec2(max(0.,L-uF.w-abs(p.x)),p.y))-1.7,.06)*step(abs(p.x),L-uF.w)*.8);
    m=max(m,ln(abs(p.x)-L,.075)*step(abs(p.y),uF.z));
    c=mix(c,uLine,m*(.72+.28*smoothstep(.3,.45,vn(p*6.)))); 
    if(uSlick>0.){ float w=sin(p.x*1.3+sin(p.y*1.1)*2.)*sin(p.y*1.7+uTime*.6); c=mix(c,vec3(.8,.95,1.),uSlick*(.45+.35*step(.55,w))); }
    float sh=min(getShadowMask(),bigShade(vW)); float e=1.-smoothstep(.3,.6,sh+(vn(p*9.)-.5)*.2); c=mix(c*uSunC,c*uShade,uFine>.5&&sh<.95?max(e,hatch(.6)*(1.-smoothstep(.6,.95,sh))*.5):e);
    gl_FragColor=vec4(finish(c),1.);
  }`);
}
// Beckenwand
export function tileMat(a) {
  return inkMat({ uA: { value: new THREE.Color(a.a) }, uB: { value: new THREE.Color(a.b) }, uTop: { value: new THREE.Color(a.top) }, uH: { value: a.h } }, FHEAD + `
  uniform vec3 uA,uB,uTop; uniform float uH;
  void main(){ vec3 N=normalize(vN); vec2 p=vec2(vO.x+vO.z,vW.y); float px=fwidth(p.x)+fwidth(p.y); float T=.25; vec2 id=floor(p/T); float r0=hash(id); float y=vW.y/uH; vec3 c=mix(uB,uA,smoothstep(.0,.55,y)); c=mix(c,uB*.72,step(.6,y)*step(y,.68)); c=mix(c,uTop,step(.78,y)); c*=.92+.14*r0; c*=.88+.2*(vn(p*.7)*.6+vn(p*3.)*.4);
    vec2 q=abs(fract(p/T)-.5); c=mix(c,c*1.2+.03,smoothstep(.43-px*2.,.475,max(q.x,q.y))*(1.-smoothstep(.12,.42,px))*.5);
    float sun=bigShade(vW); float ndl=dot(N,directionalLights[0].direction); float e=ndl>.05?1.-sun:1.; c=mix(c*uSunC,c*uShade,e);
    float zone=smoothstep(.5,.7,vn(p*vec2(.22,.5)+7.))*step(y,.76); vec2 w=p*1.3+vec2(sin(p.y*1.1+uTime*.8),cos(p.x*.9-uTime*.7))*.5; float ca=abs(sin(w.x+sin(w.y*1.3+uTime*.5)))*abs(sin(w.y+sin(w.x*1.2-uTime*.45))); c+=vec3(.4,.45,.42)*(1.-smoothstep(.01,.09,ca))*zone;
    gl_FragColor=vec4(finish(c),1.); }`);
}

// Zaun und Tornetz: Gitter mit weggeworfenen Pixeln, blendet nahe der Kamera aus.
export function netMat(color, cell, w, diag, near = 0, op = 0.8) {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide, transparent: true, depthWrite: false,
    uniforms: { uC: { value: new THREE.Color(color) }, uS: { value: new THREE.Vector4(cell, w, diag ? 1 : 0, near) }, uHit: { value: new THREE.Vector4(0, 0, 0, 0) }, uOp: { value: op }, uFogC: G.uFogC, uFogR: G.uFogR },
    vertexShader: `varying vec2 vUv; varying float vD; varying vec3 vW; uniform vec4 uHit; void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.); float h=exp(-distance(w.xyz,uHit.xyz)*1.1)*uHit.w; w.xyz+=normalize(vec3(sign(uHit.x),0.,0.001))*h; vW=w.xyz; vec4 m=viewMatrix*w; vD=-m.z; gl_Position=projectionMatrix*m; }`,
    fragmentShader: `uniform float uOp; uniform vec3 uC,uFogC; uniform vec4 uS; uniform vec2 uFogR; varying vec2 vUv; varying float vD; varying vec3 vW;
    void main(){ vec2 u=uS.z>.5?vec2(vUv.x+vUv.y,vUv.x-vUv.y)*.707:vUv; u/=uS.x; vec2 a=fwidth(u); vec2 g=abs(fract(u)-.5); vec2 l=smoothstep(vec2(.5)-uS.y-a,vec2(.5)-uS.y,g); float k=max(l.x,l.y); float far=clamp(max(a.x,a.y)*1.6,0.,1.); k=mix(k,uS.y*3.2,far);
      float f=uS.w>0.?smoothstep(uS.w*.45,uS.w,vD):1.; gl_FragColor=vec4(mix(uC,uFogC,smoothstep(uFogR.x,uFogR.y,vD)),k*f*uOp); if(gl_FragColor.a<.02) discard; }`,
  });
}

// Lichtkegel und Leuchtschein, additiv und ohne Tiefe
export function beamMat(color, k = 0.22) {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uC: { value: new THREE.Color(color) }, uK: { value: k }, uTime: G.uTime, uDot: G.uDot },
    vertexShader: 'varying vec2 vUv; varying vec3 vN2,vV; void main(){ vUv=uv; vec4 m=modelViewMatrix*vec4(position,1.); vN2=normalMatrix*normal; vV=m.xyz; gl_Position=projectionMatrix*m; }',
    fragmentShader: 'uniform vec3 uC; uniform float uK; varying vec2 vUv; varying vec3 vN2,vV; void main(){ float e=abs(dot(normalize(vN2),normalize(vV))); float a=pow(vUv.y,1.4)*smoothstep(.0,.55,e)*uK; gl_FragColor=vec4(uC*a,1.); }' });
}
export function glowMat(color, k = 0.8) {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uC: { value: new THREE.Color(color) }, uK: { value: k } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; vec4 m=modelViewMatrix*vec4(0.,0.,0.,1.); vec2 s=vec2(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz)); m.xy+=position.xy*s; gl_Position=projectionMatrix*m; }',
    fragmentShader: 'uniform vec3 uC; uniform float uK; varying vec2 vUv; void main(){ float d=length(vUv-.5)*2.; float a=pow(max(0.,1.-d),2.2)*uK; gl_FragColor=vec4(uC*a,1.); }' });
}

export function skyMat(c) {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { uTop: { value: new THREE.Color(c.top) }, uMid: { value: new THREE.Color(c.mid) }, uLow: { value: new THREE.Color(c.low) }, uSun: { value: new THREE.Color(c.sun) }, uSunD: { value: new THREE.Vector3(...c.sunDir).normalize() }, uSunR: { value: c.sunR }, uCloud: { value: new THREE.Color(c.cloud) }, uCl: { value: c.clouds }, uDot: G.uDot, uTime: G.uTime },
    vertexShader: `varying vec3 vP; void main(){ vP=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }`,
    fragmentShader: `uniform vec3 uTop,uMid,uLow,uSun,uSunD,uCloud; uniform float uSunR,uDot,uTime,uCl; varying vec3 vP;
    float h(vec2 p){ return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5); }
    float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y); }
    void main(){ vec3 d=normalize(vP); float y=d.y; vec2 u=vec2(atan(d.z,d.x)*3.,y*9.); float b=n(u*vec2(2.,5.))*.6+n(u*vec2(6.,15.))*.4-.5; float t=y+b*.05;
      vec3 c=mix(uLow,uMid,smoothstep(.0,.26,t)); c=mix(c,uTop,smoothstep(.2,.75,t)); c*=1.+b*.05;
      float sr=acos(clamp(dot(d,uSunD),-1.,1.)); c=mix(c,uSun,(1.-smoothstep(uSunR-.006,uSunR,sr+b*.01))*step(.001,uSunR)); c+=uSun*.16*(1.-smoothstep(uSunR,uSunR+.5,sr))*step(.001,uSunR);
      if(uCl>0.&&y>.02){ vec2 q=u*vec2(.8,1.3)+vec2(uTime*.012,0.); float k=n(q*1.3)*.55+n(q*3.1)*.28+n(q*8.)*.17; float m=smoothstep(.55,.575,k)*smoothstep(.04,.14,y)*(1.-smoothstep(.45,.7,y)); float lit=smoothstep(.56,.68,k+n(q*vec2(5.,9.))*.08); c=mix(c,mix(mix(uCloud,uMid,.45),uCloud,lit),m*uCl); }
      gl_FragColor=vec4(c,1.); }`,
  });
}

// ---------- Geometrie-Baukasten ----------
const V = THREE.Vector3;
const smoothN = (p, n) => n;
export const prim = {
  box(w, h, d) {
    const g = new THREE.BoxGeometry(w, h, d), p = [...g.attributes.position.array], n = [...g.attributes.normal.array], o = [];
    for (let i = 0; i < p.length; i += 3) { const v = new V(Math.sign(p[i]), Math.sign(p[i + 1]), Math.sign(p[i + 2])).normalize(); o.push(v.x, v.y, v.z); }
    return { p, n, o, i: [...g.index.array] };
  },
  ball(r, a = 14, b = 10, flat = false) {
    let g = new THREE.SphereGeometry(r, a, b); const p0 = g.attributes.position.array; let n = [...g.attributes.normal.array], p = [...p0], o = n, i = [...g.index.array];
    if (flat) { g = g.toNonIndexed(); o = [...g.attributes.normal.array]; g.computeVertexNormals(); p = [...g.attributes.position.array]; n = [...g.attributes.normal.array]; i = p.map((_, k) => k).slice(0, p.length / 3); }
    return { p, n, o, i };
  },
  // Rundes Kissen: Quader mit weichen Kanten
  pill(w, h, d, r, s = 4) {
    const g = new THREE.BoxGeometry(w, h, d, s, s, s), p = [...g.attributes.position.array], n = [];
    const a = w / 2 - r, b = h / 2 - r, c = d / 2 - r, cl = (v, m) => Math.max(-m, Math.min(m, v));
    for (let i = 0; i < p.length; i += 3) {
      const cx = cl(p[i], a), cy = cl(p[i + 1], b), cz = cl(p[i + 2], c), v = new V(p[i] - cx, p[i + 1] - cy, p[i + 2] - cz).normalize();
      p[i] = cx + v.x * r; p[i + 1] = cy + v.y * r; p[i + 2] = cz + v.z * r; n.push(v.x, v.y, v.z);
    }
    return { p, n, o: n, i: [...g.index.array] };
  },
  // Drehkörper aus [Radius, Höhe]-Punkten, harte Kanten zwischen den Segmenten wenn hard
  lathe(pts, seg = 14, hard = true) {
    if (pts[pts.length - 1][1] < pts[0][1]) pts = [...pts].reverse();
    const p = [], n = [], o = [], idx = [], N = pts.length, sn = [];
    for (let k = 0; k < N - 1; k++) { const dx = pts[k + 1][0] - pts[k][0], dy = pts[k + 1][1] - pts[k][1], l = Math.hypot(dx, dy) || 1; sn.push([dy / l, -dx / l]); }
    const avg = k => { const a = sn[Math.max(0, k - 1)], b = sn[Math.min(N - 2, k)], x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
    for (let k = 0; k < N - 1; k++) {
      const base = p.length / 3;
      for (const e of [0, 1]) for (let s = 0; s <= seg; s++) {
        const a = s / seg * Math.PI * 2, c = Math.cos(a), z = Math.sin(a), [r, y] = pts[k + e], nn = hard ? sn[k] : avg(k + e), oo = avg(k + e);
        p.push(c * r, y, z * r); n.push(c * nn[0], nn[1], z * nn[0]); o.push(c * oo[0], oo[1], z * oo[0]);
      }
      for (let s = 0; s < seg; s++) { const a = base + s, b = a + 1, c = a + seg + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    }
    return { p, n, o, i: idx };
  },
  cyl(r0, r1, h, seg = 12) { return prim.lathe([[0, 0], [r0, 0], [r1, h], [0, h]], seg); },
  torus(R, r, a = 18, b = 8, arc = Math.PI * 2) { const g = new THREE.TorusGeometry(R, r, b, a, arc), n = [...g.attributes.normal.array]; return { p: [...g.attributes.position.array], n, o: n, i: [...g.index.array] }; },
};

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), NM = new THREE.Matrix3(), c3 = new THREE.Color();
export class Geo {
  constructor() { this.p = []; this.n = []; this.o = []; this.c = []; this.b = []; this.w = []; this.i = []; }
  // at: [x,y,z], o: {r:[rx,ry,rz], s:Skalierung, em:Leuchten 0..1, bone, weight:fn(x,y,z)->[b0,b1,w1], col:fn(x,y,z)->Farbe}
  add(g, color, at = [0, 0, 0], o = {}) {
    const s = o.s === undefined ? [1, 1, 1] : typeof o.s === 'number' ? [o.s, o.s, o.s] : o.s, r = o.r || [0, 0, 0];
    M.compose(new V(...at), Q.setFromEuler(E.set(r[0], r[1], r[2])), new V(...s)); NM.getNormalMatrix(M);
    const base = this.p.length / 3, v = new V(); c3.set(color); const em = o.em || 0;
    for (let k = 0; k < g.p.length; k += 3) {
      if (o.col) { c3.set(o.col(g.p[k], g.p[k + 1], g.p[k + 2])); }
      v.set(g.p[k], g.p[k + 1], g.p[k + 2]).applyMatrix4(M); this.p.push(v.x, v.y, v.z);
      if (o.weight) { const w = o.weight(v.x, v.y, v.z); this.b.push(w[0], w[1], 0, 0); this.w.push(1 - w[2], w[2], 0, 0); } else { this.b.push(o.bone | 0, 0, 0, 0); this.w.push(1, 0, 0, 0); }
      v.set(g.n[k], g.n[k + 1], g.n[k + 2]).applyMatrix3(NM).normalize(); this.n.push(v.x, v.y, v.z);
      v.set(g.o[k], g.o[k + 1], g.o[k + 2]).applyMatrix3(NM).normalize(); if (o.flat) v.set(0, 0, 0); this.o.push(v.x, v.y, v.z);
      this.c.push(c3.r, c3.g, c3.b, em);
    }
    const flip = s[0] * s[1] * s[2] < 0;
    for (let k = 0; k < g.i.length; k += 3) flip ? this.i.push(base + g.i[k], base + g.i[k + 2], base + g.i[k + 1]) : this.i.push(base + g.i[k], base + g.i[k + 1], base + g.i[k + 2]);
    return this;
  }
  build(skin) {
    const g = new THREE.BufferGeometry(), f = (a, n) => new THREE.Float32BufferAttribute(a, n);
    g.setAttribute('position', f(this.p, 3)); g.setAttribute('normal', f(this.n, 3)); g.setAttribute('onorm', f(this.o, 3)); g.setAttribute('col', f(this.c, 4));
    if (skin) { g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.b, 4)); g.setAttribute('skinWeight', f(this.w, 4)); }
    g.setIndex(this.i); g.computeBoundingSphere(); return g;
  }
  mesh(outline = 1, o = {}) {
    const g = this.build(), grp = new THREE.Group(), m = new THREE.Mesh(g, o.mat || inkMat()); m.castShadow = !!o.cast; m.receiveShadow = !!o.recv; grp.add(m);
    if (outline) { const l = new THREE.Mesh(g, outlineMat(outline)); grp.add(l); }
    grp.main = m; return grp;
  }
}
