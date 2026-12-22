// Farbe und Licht: alle Oberflächen rechnen in linearem Licht, das Bild wird danach entwickelt (Leuchten, Tonwerte, Körnung).
import * as THREE from '../vendor/three.module.min.js';
THREE.ColorManagement.enabled = false;
export { THREE };
export const lin = h => { const c = new THREE.Color(h); return new THREE.Vector3(c.r ** 2.2, c.g ** 2.2, c.b ** 2.2); };
export const NP = 8;
const black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); black.needsUpdate = true;
export const W = { // gemeinsames Licht der Welt
  uTime: { value: 0 }, uSunD: { value: new THREE.Vector3(0.4, 0.8, 0.3).normalize() }, uSunC: { value: new THREE.Vector3(1, 1, 1) }, uAmbT: { value: new THREE.Vector3(0.3, 0.3, 0.4) }, uAmbB: { value: new THREE.Vector3(0.1, 0.1, 0.15) },
  uLM: { value: black }, uLMs: { value: new THREE.Vector4(0, 0, 0, 0) }, uPP: { value: Array.from({ length: NP }, () => new THREE.Vector4(0, -99, 0, 1)) }, uPC: { value: Array.from({ length: NP }, () => new THREE.Vector3()) },
  uFogC: { value: new THREE.Vector3(0.1, 0.1, 0.2) }, uFogR: { value: new THREE.Vector2(60, 200) }, uPx: { value: 1 / 900 }, uBrush: { value: null }, uFine: { value: 1 },
};
{ // Pinselstruktur: gestreckte Flecken, nahtlos
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'); x.fillStyle = '#808080'; x.fillRect(0, 0, S, S); let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 1500; i++) { const X = r() * S, Y = r() * S, w = 8 + r() * 46, h = 2 + r() * 9, a = -0.5 + r() * 0.5, g = r() > 0.5 ? 255 : 0; x.fillStyle = `rgba(${g},${g},${g},${0.05 + r() * 0.13})`; for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { x.save(); x.translate(X + ox, Y + oy); x.rotate(a); x.beginPath(); x.ellipse(0, 0, w, h, 0, 0, 7); x.fill(); x.restore(); } }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; W.uBrush.value = t;
}
export const LIGHT = `
uniform vec3 uSunD,uSunC,uAmbT,uAmbB,uFogC; uniform vec2 uFogR; uniform sampler2D uLM,uBrush; uniform vec4 uLMs; uniform vec4 uPP[${NP}]; uniform vec3 uPC[${NP}]; uniform float uTime,uFine;
vec3 toLin(vec3 c){ return c*c*(c*.305+.695); }
float brush(vec2 p){ return texture2D(uBrush,p).r-.5; }
vec4 pool(vec3 w){ float in_=1.-smoothstep(3.2,6.,w.y); vec4 m=texture2D(uLM,w.xz*uLMs.xy+uLMs.zw); return vec4(m.rgb*m.rgb*3.*in_,mix(1.,m.a,in_)); }
vec3 lamps(vec3 N,vec3 w,float wrap){ vec3 L=vec3(0.); for(int i=0;i<${NP};i++){ vec3 d=uPP[i].xyz-w; float r2=dot(d,d); float a=1./(1.+r2/(uPP[i].w*uPP[i].w)); a*=a; L+=uPC[i]*a*clamp(dot(N,d)*inversesqrt(r2+.01)*(1.-wrap)+wrap,0.,1.); } return L; }
vec3 soft(vec3 c,float k){ return mix(vec3(dot(c,vec3(.33))),c,k); }
vec3 shadeF(vec3 base,vec3 N,vec3 w,float sh,float b){ vec4 m=pool(w); float k=smoothstep(-.03,.13,dot(N,uSunD)+b*.22)*sh*mix(.55,1.,m.a); vec3 L=soft(mix(uAmbB,uAmbT,N.y*.5+.5),.6)*1.15+soft(uSunC,.45)*k*.72+soft(m.rgb,.6)*(.45+.3*N.y)+soft(lamps(N,w,.35),.6)*.8; float y=dot(L,vec3(.33)); L*=min(1.,1.5/max(y,.01)); return base*L; }
vec3 shadeW(vec3 base,vec3 N,vec3 w,float sh,float b){ vec4 m=pool(w); float k=smoothstep(-.03,.13,dot(N,uSunD)+b*.22)*sh*m.a; return base*(mix(uAmbB,uAmbT,N.y*.5+.5)+uSunC*k+m.rgb*(.62+.38*N.y)+lamps(N,w,.35)); }
vec3 fog(vec3 c,float d){ return mix(c,uFogC,smoothstep(uFogR.x,uFogR.y,d)); }
`;
const SHV = `
#include <common>
#include <batching_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
`;
const SHF = `
#include <common>
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
`;
export function uni(extra) { return Object.assign(THREE.UniformsUtils.merge([THREE.UniformsLib.lights]), W, extra || {}); }

// ---------- Umgebung: Scheitelfarben plus Leuchten (a) ----------
export function worldMat(o = {}) {
  return new THREE.ShaderMaterial({
    lights: true, side: o.side || THREE.FrontSide, uniforms: uni({ uTint: { value: new THREE.Vector3(1, 1, 1) }, uMap: { value: o.map || null }, uEm: { value: o.em || 0 }, uLum: { value: o.lum || 0 } }), defines: { ...(o.map ? { MAP: 1 } : {}), ...(o.ball ? { BALL: 1 } : {}) },
    vertexShader: SHV + `attribute vec4 col; varying vec4 vC; varying vec3 vN,vW,vO; varying float vD; varying vec2 vUv;
    void main(){ vC=col; vO=position; vUv=uv;
      #include <beginnormal_vertex>
      #include <defaultnormal_vertex>
      vec3 transformed=position; vec4 worldPosition=vec4(position,1.); vec3 nn=normal;
      #ifdef USE_INSTANCING
      worldPosition=instanceMatrix*worldPosition; nn=mat3(instanceMatrix)*nn;
      #endif
      #ifdef USE_INSTANCING_COLOR
      vC.rgb*=instanceColor;
      #endif
      worldPosition=modelMatrix*worldPosition; vN=mat3(modelMatrix)*nn; vW=worldPosition.xyz; vec4 mvPosition=viewMatrix*worldPosition; vD=-mvPosition.z; gl_Position=projectionMatrix*mvPosition;
      #include <shadowmap_vertex>
    }`,
    fragmentShader: SHF + LIGHT + `uniform vec3 uTint; uniform float uEm,uLum; varying vec4 vC; varying vec3 vN,vW,vO; varying float vD; varying vec2 vUv;
    #ifdef MAP
    uniform sampler2D uMap;
    #endif
    void main(){ if(vD<3.){ vec2 q=mod(floor(gl_FragCoord.xy*.5),4.); if(fract((q.x*5.+q.y*3.+q.x*q.y)*.1875)>(vD-1.4)/1.6) discard; } vec3 N=normalize(vN); if(!gl_FrontFacing) N=-N; vec3 a=abs(N); vec2 p=a.y>.6?vW.xz:(a.x>a.z?vW.zy:vW.xy); float b=uFine>.5?brush(p*.19)+brush(p*.63)*.6:0.; vec3 base=toLin(vC.rgb)*uTint; float em=vC.a*4.+uEm,vCa=vC.a;
      #ifdef MAP
      vec4 tx=texture2D(uMap,vUv); if(tx.a<.4) discard; base*=toLin(tx.rgb); { float lu=smoothstep(.74,.96,max(tx.r,max(tx.g,tx.b)))*uLum; em+=lu; vCa=max(vCa,min(1.,lu)); }
      #endif
      #ifdef BALL
      vec3 d=normalize(vO); vec3 q=abs(d); float m=max(max(q.x*.5257+q.y*.8507,q.y*.5257+q.z*.8507),q.z*.5257+q.x*.8507); float w=fwidth(m)+.001; base=mix(vec3(1.,.96,.88),vec3(1.,.17,.05),smoothstep(.915-w,.915+w,m)); base=mix(base,vec3(.012,.008,.035),smoothstep(.934-w,.934+w,m)); float se=min(min(abs(q.x*.5257-q.y*.8507+.28),abs(q.y*.5257-q.z*.8507+.28)),abs(q.z*.5257-q.x*.8507+.28)); base*=mix(.35,1.,smoothstep(.0,.02+w,se)); base*=uTint; b*=.4;
      #endif
      base*=1.+b*.42; vec3 c=shadeW(base,N,vW,getShadowMask(),b);
      #ifdef BALL
      float fr=1.-abs(dot(N,normalize(cameraPosition-vW))); c+=vec3(1.,.95,.85)*smoothstep(.62,.8,fr)*.55;
      #endif
      c=mix(c,base*(1.+em),clamp(vCa+uEm*.5,0.,1.)); gl_FragColor=vec4(fog(c,vD),1.);
    }`,
  });
}
// ---------- Boden: gemaltes Spielfeld, feuchter Glanz ----------
export function floorMat(map, o = {}) {
  return new THREE.ShaderMaterial({
    lights: true, uniforms: uni({ uMap: { value: map }, uGl: { value: o.gloss ?? 0.5 }, uGC: { value: lin(o.tint || '#ffffff') } }),
    vertexShader: SHV + `varying vec3 vW; varying vec2 vUv; varying float vD; void main(){ vUv=uv;
      #include <beginnormal_vertex>
      #include <defaultnormal_vertex>
      vec4 worldPosition=modelMatrix*vec4(position,1.); vW=worldPosition.xyz; vec4 mvPosition=viewMatrix*worldPosition; vD=-mvPosition.z; gl_Position=projectionMatrix*mvPosition;
      #include <shadowmap_vertex>
    }`,
    fragmentShader: SHF + LIGHT + `uniform sampler2D uMap; uniform float uGl; uniform vec3 uGC; varying vec3 vW; varying vec2 vUv; varying float vD;
    void main(){ vec3 base=toLin(texture2D(uMap,vUv).rgb)*uGC; vec2 p=vW.xz; float b=brush(p*.05),b2=brush(p*.31),b3=brush(p*1.3); float w=smoothstep(.0,.16,b*1.1+b2*.35); base*=1.+b*.35+b2*.30+b3*.22; vec3 N=vec3(0.,1.,0.); float sh=getShadowMask(); vec3 c=shadeW(base,N,vW,sh,0.);
      vec3 V=normalize(cameraPosition-vW); vec3 n2=normalize(vec3(b2*.10+b3*.05,1.,b3*.06-b2*.06)); vec3 R=reflect(-V,n2); vec3 g=vec3(0.); for(int i=0;i<${NP};i++){ vec3 d=normalize(uPP[i].xyz-vW); vec2 e=R.xz-d.xz; float q=R.y-d.y; g+=uPC[i]*exp(-(dot(e,e)*26.+q*q*5.))*.5; }
      float ks=max(0.,dot(R,uSunD)); g+=uSunC*pow(ks,180.)*sh*.55; float fr=pow(1.-max(0.,V.y),4.); c+=g*uGl*(.25+w)+uFogC*fr*uGl*.45*(.4+w);
      gl_FragColor=vec4(fog(c,vD),1.);
    }`,
  });
}
// ---------- Figuren ----------
// Bewegte Stoffe der besonderen Skins. K: Art, P: Punkt in Ruhelage, m: Stoffanteil, l: Helligkeit der gemalten Vorlage
const STOFF = `uniform float uArt,uVoll,uFarbe; varying vec3 vP;
float hs1(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
vec3 reg(float t){ return .5+.5*cos(6.283*(t+vec3(0.,.33,.67))); }
vec3 stoff(vec3 c,vec3 tx,vec3 N,vec3 V,vec3 lit,float m){ float l=dot(tx,vec3(.34,.5,.16)),k=smoothstep(.076,.100,l),t=uTime; float mk=clamp(uVoll>.5?1.:m,0.,1.); if(mk<.01) return c; vec3 o=c; float nv=max(0.,dot(N,V)); vec3 R=reflect(-V,N); vec2 q=vP.xy+vec2(vP.z*.6,0.);
  if(uArt<1.5){ vec3 h=reg(nv*1.1+vP.y*.9+t*.12); float s=smoothstep(.35,.5,abs(fract(vP.y*34.-t*1.4)-.5)); o=lit*(h*1.1+.25)+h*h*(.35+.55*s)*(1.-nv*.35); o+=vec3(1.)*smoothstep(.93,.99,hs1(floor(vP.xy*42.)+floor(t*5.)))*.9; }
  else if(uArt<2.5){ float n=brush(q*vec2(.75,.42)+vec2(0.,-t*.018))*1.7+brush(q*vec2(1.9,1.1)+.3)*.75; float cr=1.-smoothstep(.0,.11,abs(n)); float pu=.75+.25*sin(t*3.+vP.y*9.); o=lit*vec3(.055,.022,.026)+vec3(2.6,.55,.06)*cr*pu+vec3(2.8,1.7,.4)*smoothstep(.62,1.,cr)*pu; }
  else if(uArt<3.5){ vec2 u=vP.xy*1.3+V.xy*.35; float a=brush(u*.9+t*.006)+.5,b=brush(u*1.7-t*.01)+.5; o=vec3(.012,.006,.05)+vec3(.55,.06,.62)*smoothstep(.45,.80,a)*.55+vec3(.03,.28,.75)*smoothstep(.45,.80,b)*.5; vec2 g=vP.xy*46.+floor(V.xy*0.),i=floor(g); float r=hs1(i); float d=length(fract(g)-.5); o+=vec3(1.7,1.6,2.)*step(.90,r)*smoothstep(.42,.05,d)*(.45+.55*sin(t*3.+r*60.)); o+=lit*vec3(.05,.03,.10); }
  else if(uArt<4.5){ float f=brush(q*.8)+brush(q*2.2)*.6; vec3 ic=mix(vec3(.10,.38,.72),vec3(.72,.95,1.),smoothstep(-.25,.30,f+nv*.25-.1)); o=ic*(dot(lit,vec3(.4))*1.1+.28); o+=vec3(.8,.97,1.)*pow(1.-nv,2.2)*.85; o+=vec3(1.4)*smoothstep(.75,.95,R.y*.6+R.x*.5+f); o+=vec3(1.6)*step(.965,hs1(floor(vP.xy*60.)+floor(t*3.)))*.8; }
  else if(uArt<5.5){ float y=abs(fract(vP.y*9.+.18*sin(vP.x*9.))-.5),x=abs(fract((vP.x+vP.z*.4)*7.5)-.5); float ln=max(1.-smoothstep(.02,.055,y),(1.-smoothstep(.02,.05,x))*step(.5,hs1(floor(vP.yy*9.)))); float run=smoothstep(.55,1.,sin(vP.y*7.-t*5.)*.5+.5); o=lit*vec3(.035,.03,.07)+mix(vec3(.10,1.2,1.9),vec3(2.1,.12,1.3),smoothstep(.75,1.25,vP.y))*ln*(.55+1.3*run); }
  else if(uArt<6.5){ float g=R.y*.6+R.x*.45+brush(q*2.4)*.7; vec3 au=mix(vec3(.20,.065,.008),vec3(1.,.62,.13),smoothstep(-.55,.45,g)); o=au*(.45+dot(lit,vec3(.5)))*mix(.35,1.25,smoothstep(.05,.7,l)); o+=vec3(1.5,1.15,.5)*smoothstep(.62,.92,g)*.95; o+=vec3(1.6,1.3,.7)*step(.975,hs1(floor(vP.xy*55.)+floor(t*2.5)))*.9; }
  else if(uArt<7.5){ float n=brush(vec2(q.x*1.6,q.y*1.0-t*.10))+brush(vec2(q.x*3.4,q.y*2.2-t*.19))*.7; o=lit*vec3(.10,.05,.17)+vec3(.012,.004,.03)+vec3(.62,.16,1.5)*smoothstep(.02,.38,n)*(.35+.65*smoothstep(1.35,.7,vP.y)); o+=vec3(.6,.25,1.5)*pow(1.-nv,3.)*.8; }
  else if(uArt<8.5){ float s=fract((vP.x*.9+vP.y)*7.-t*.35),e=smoothstep(.0,.05,s)*(1.-smoothstep(.5,.55,s)); vec3 a=uFarbe>.5?vec3(.02,.42,.30):vec3(.85,.03,.20),b=uFarbe>.5?vec3(1.,.62,.06):vec3(1.,.86,.55); o=lit*mix(b,a,e)*mix(.45,1.15,smoothstep(.04,.4,l)); o+=vec3(1.7,1.4,.8)*step(.968,hs1(floor(vP.xy*48.)+floor(t*4.)))*.8; }
  else if(uArt<9.5){ float n1=brush(q*vec2(.62,.30)+vec2(floor(t*9.)*.137,-t*.05)),n2=brush(q*vec2(1.7,1.0)+vec2(-floor(t*9.)*.091,t*.07)); float a=1.-smoothstep(.0,.040,abs(n1+n2*.45)); float fl=step(.35,fract(sin(floor(t*13.))*91.7)); o=lit*vec3(.05,.08,.20)+vec3(.02,.05,.16)+vec3(.35,1.5,2.4)*a*(.35+fl)+vec3(2.)*smoothstep(.7,1.,a)*fl; }
  else { float b=step(.5,fract(vP.y*5.5+.2)),r=smoothstep(.02,.06,abs(fract(vP.y*5.5+.2)-.5)); vec3 w=mix(vec3(.80,.85,.92),vec3(.95,.22,.05),b*step(abs(vP.x),.14)); float g=R.y*.6+R.x*.5; o=lit*w*mix(.55,1.1,r)+vec3(1.)*smoothstep(.70,.95,g)*.6; o+=vec3(.1,1.1,1.9)*(1.-smoothstep(.010,.022,abs(abs(vP.x)-.155)))*(.6+.4*sin(t*6.-vP.y*14.)); }
  return mix(c,o,mk*mix(.16,1.,k)); }
`;
export function figMat(map, mask, spez) {
  return new THREE.ShaderMaterial({
    lights: true, uniforms: uni({ uMap: { value: map }, uMask: { value: mask }, uTeam: { value: new THREE.Vector3(1, 0.3, 0.05) }, uRim: { value: 1 }, uFlash: { value: 0 }, uGhost: { value: 0 }, uTintF: { value: new THREE.Vector3(1, 1, 1) }, uLift: { value: 0 }, uRa: { value: [0, 1, 2].map(() => new THREE.Vector3()) }, uRb: { value: [0, 1, 2].map(() => new THREE.Vector3()) }, uRk: { value: new THREE.Vector3() }, uFx: { value: 0 }, uArt: { value: spez ? spez.art : 0 }, uVoll: { value: spez && spez.voll ? 1 : 0 }, uFarbe: { value: spez && spez.farbe ? 1 : 0 } }), defines: spez ? { SPEZ: 1 } : {},
    vertexShader: SHV + `varying vec3 vP; varying vec2 vUv; varying vec3 vN,vW,vV; varying float vD; void main(){ vUv=uv; vP=position;
      #include <beginnormal_vertex>
      #include <skinbase_vertex>
      #include <skinnormal_vertex>
      #include <defaultnormal_vertex>
      #include <begin_vertex>
      #include <skinning_vertex>
      vec4 worldPosition=modelMatrix*vec4(transformed,1.); vN=mat3(modelMatrix)*objectNormal; vW=worldPosition.xyz; vec4 mvPosition=viewMatrix*worldPosition; vD=-mvPosition.z; vV=normalize(transformedNormal); gl_Position=projectionMatrix*mvPosition;
      #include <shadowmap_vertex>
    }`,
    fragmentShader: SHF + LIGHT + `uniform sampler2D uMap,uMask; uniform vec3 uTeam,uTintF,uRk; uniform vec3 uRa[3],uRb[3]; uniform float uRim,uFlash,uGhost,uLift,uFx; varying vec2 vUv; varying vec3 vN,vW,vV; varying float vD;
    #ifdef SPEZ
    ${STOFF}
    #endif
    void main(){ if(uGhost>0.){ vec2 q=mod(floor(gl_FragCoord.xy*.5),4.); float t=fract((q.x*5.+q.y*3.+q.x*q.y)*.1875); if(t<uGhost*.86) discard; }
      vec3 tx=texture2D(uMap,vUv).rgb; if(uRk.x+uRk.y+uRk.z>0.){ vec3 mk=texture2D(uMask,vUv).rgb*uRk; float lu=dot(tx,vec3(.34,.5,.16)); vec3 s0=mix(uRa[0],uRb[0],smoothstep(.12,.88,lu)),s1=mix(uRa[1],uRb[1],smoothstep(.12,.88,lu)),s2=mix(uRa[2],uRb[2],smoothstep(.12,.88,lu)); tx=mix(tx,s0,mk.r); tx=mix(tx,s1,mk.g); tx=mix(tx,s2,mk.b); }
      vec3 base=toLin(tx)*uTintF; vec3 N=normalize(vN),V=normalize(cameraPosition-vW); float b=uFine>.5?brush(vUv*9.):0.; float sh=getShadowMask(); vec3 c=shadeF(base,N,vW,mix(.35,1.,sh),b)+base*(uLift+.12+.16*max(0.,dot(N,normalize(V+vec3(0.,.5,0.)))));
      if(uFx>0.){ vec3 R=reflect(-V,N); float g=smoothstep(.25,.95,R.y*.6+R.x*.5+brush(vUv*3.)*.6); float mk=dot(texture2D(uMask,vUv).rgb,vec3(1.)); c+=base*g*2.2*uFx*min(1.,mk); }
      #ifdef SPEZ
      { vec3 mk=texture2D(uMask,vUv).rgb; c=stoff(c,tx,N,V,shadeF(vec3(1.),N,vW,mix(.35,1.,sh),b)+.14,mk.r+mk.g+mk.b); }
      #endif
      vec3 vn=normalize(vV); float fr=1.-abs(vn.z); float rl=smoothstep(.62,.76,fr+b*.10); float side=smoothstep(-.15,.45,vn.y*.55+abs(vn.x)*.75); c=mix(c,uTeam*.95,rl*side*uRim*.75);
      c=mix(c,vec3(2.2,2.1,1.9),uFlash); gl_FragColor=vec4(fog(c,vD),1.);
    }`,
  });
}
// Kontur in Bildschirmpixeln, hinter der Figur
export function shellMat(w, color, ghost) {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide, uniforms: { uPx: W.uPx, uW: { value: w }, uC: color, uGhost: ghost || { value: 0 } },
    vertexShader: `#include <common>
    #include <skinning_pars_vertex>
    uniform float uPx,uW; void main(){
      #include <beginnormal_vertex>
      #include <skinbase_vertex>
      #include <skinnormal_vertex>
      #include <begin_vertex>
      #include <skinning_vertex>
      vec4 m=modelViewMatrix*vec4(transformed,1.); vec3 n=normalize(normalMatrix*objectNormal); float d=max(1.5,-m.z); m.xyz+=n*uPx*uW*min(d,26.)/projectionMatrix[1][1]*2.; gl_Position=projectionMatrix*m; gl_Position.z+=.0006*gl_Position.w; }`,
    fragmentShader: `uniform vec3 uC; uniform float uGhost; void main(){ if(uGhost>.5) discard; gl_FragColor=vec4(uC,1.); }`,
  });
}
// ---------- einfache leuchtende Flächen ----------
export function glowMat(color, k = 1, o = {}) {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uC: { value: lin(color) }, uK: { value: k } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; vec4 m=modelViewMatrix*vec4(0.,0.,0.,1.); vec2 s=vec2(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz)); m.xy+=position.xy*s; gl_Position=projectionMatrix*m; }',
    fragmentShader: 'uniform vec3 uC; uniform float uK; varying vec2 vUv; void main(){ float d=length(vUv-.5)*2.; float a=pow(max(0.,1.-d),2.6); gl_FragColor=vec4(uC*a*uK,1.); }', ...o });
}
export function beamMat(color, k = 0.3) {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uC: { value: lin(color) }, uK: { value: k }, uTime: W.uTime, uBrush: W.uBrush },
    vertexShader: 'varying vec2 vUv; varying vec3 vN2,vV,vP; void main(){ vUv=uv; vec4 m=modelViewMatrix*vec4(position,1.); vP=(modelMatrix*vec4(position,1.)).xyz; vN2=normalMatrix*normal; vV=m.xyz; gl_Position=projectionMatrix*m; }',
    fragmentShader: 'uniform vec3 uC; uniform float uK,uTime; uniform sampler2D uBrush; varying vec2 vUv; varying vec3 vN2,vV,vP; void main(){ float e=abs(dot(normalize(vN2),normalize(vV))); float n=texture2D(uBrush,vP.xy*.06+vec2(uTime*.01,uTime*.006)).r; float a=pow(max(0.,vUv.y),1.6)*smoothstep(.0,.7,e)*uK*(.55+n*.9)*smoothstep(1.,6.,-vV.z); gl_FragColor=vec4(uC*a,1.); }' });
}
export function skyMat(c) {
  return new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { uTop: { value: lin(c.top) }, uMid: { value: lin(c.mid) }, uLow: { value: lin(c.low) }, uSun: { value: lin(c.sun) }, uSD: { value: new THREE.Vector3(...c.dir).normalize() }, uSR: { value: c.r }, uC1: { value: lin(c.c1) }, uC2: { value: lin(c.c2) }, uCl: { value: c.cl }, uSt: { value: c.stars || 0 }, uTime: W.uTime, uBrush: W.uBrush },
    vertexShader: 'varying vec3 vP; void main(){ vP=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
    fragmentShader: `uniform vec3 uTop,uMid,uLow,uSun,uSD,uC1,uC2; uniform float uSR,uCl,uTime,uSt; uniform sampler2D uBrush; varying vec3 vP; float n(vec2 p){ return texture2D(uBrush,p).r; } float h(vec2 p){ return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5); }
    void main(){ vec3 d=normalize(vP); float a=atan(d.z,d.x)/6.2832,y=d.y; vec2 u=vec2(a*3.,y*1.4); float b=n(u*vec2(2.,3.))-.5; float t=y+b*.10; vec3 c=mix(uLow,uMid,smoothstep(-.02,.24,t)); c=mix(c,uTop,smoothstep(.16,.72,t));
      float sr=acos(clamp(dot(d,uSD),-1.,1.)); c+=uSun*(.55*exp(-sr*3.2)); c=mix(c,uSun*2.6,1.-smoothstep(uSR-.004,uSR+.004,sr));
      if(uSt>0.){ vec2 q=vec2(a*240.,y*80.); vec2 i=floor(q); float r=h(i); vec2 f=fract(q)-.5; c+=vec3(.9,.95,1.)*step(.985,r)*smoothstep(.18,.0,length(f))*uSt*smoothstep(.1,.35,y); }
      if(uCl>0.&&y>.0){ vec2 q=vec2(a*5.+uTime*.0009,y*2.1); float k=n(q)*.55+n(q*2.3+.3)*.3+n(q*6.)*.15; float m=smoothstep(.50,.53,k)*smoothstep(.02,.12,y)*(1.-smoothstep(.5,.8,y)); float l=smoothstep(.505,.60,k+(n(q*vec2(9.,14.))-.5)*.10-y*.05); c=mix(c,mix(uC1,uC2,l),m*uCl); }
      gl_FragColor=vec4(c,1.); }` });
}
export function netMat(color, cell, w, diag, near = 0, op = 0.8) {
  return new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, uniforms: { uC: { value: lin(color) }, uS: { value: new THREE.Vector4(cell, w, diag ? 1 : 0, near) }, uHit: { value: new THREE.Vector4(0, 0, 0, 0) }, uOp: { value: op }, uFogC: W.uFogC, uFogR: W.uFogR, uTime: W.uTime },
    vertexShader: 'varying vec2 vUv; varying float vD; uniform vec4 uHit; void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.); float h=exp(-distance(w.xyz,uHit.xyz)*.9)*uHit.w; w.xyz+=normalize(vec3(sign(uHit.x),0.,0.001))*h; vec4 m=viewMatrix*w; vD=-m.z; gl_Position=projectionMatrix*m; }',
    fragmentShader: `uniform float uOp; uniform vec3 uC,uFogC; uniform vec4 uS; uniform vec2 uFogR; varying vec2 vUv; varying float vD; void main(){ vec2 u=uS.z>.5?vec2(vUv.x+vUv.y,vUv.x-vUv.y)*.707:vUv; u/=uS.x; vec2 a=fwidth(u); vec2 g=abs(fract(u)-.5); vec2 l=smoothstep(vec2(.5)-uS.y-a,vec2(.5)-uS.y,g); float k=max(l.x,l.y); float far=clamp(max(a.x,a.y)*1.6,0.,1.); k=mix(k,uS.y*3.2,far); float f=uS.w>0.?smoothstep(uS.w*.4,uS.w,vD):1.; gl_FragColor=vec4(mix(uC,uFogC,smoothstep(uFogR.x,uFogR.y,vD)*.7),k*f*uOp); if(gl_FragColor.a<.02) discard; }` });
}

// ---------- Entwicklung des Bildes ----------
export const LOOKS = { exp: 1, sat: 1.08, con: 1.05, lift: [0, 0, 0], gain: [1, 1, 1], bloom: 0.55, vig: 0.32 };
export class Post {
  constructor(r) {
    this.r = r; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); this.q = new THREE.Mesh(g); this.q.frustumCulled = false; this.sc = new THREE.Scene(); this.sc.add(this.q); this.rt = null; this.mips = []; this.bloom = true;
    const V = 'varying vec2 v; void main(){ v=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }', M = (f, u) => new THREE.ShaderMaterial({ vertexShader: V, fragmentShader: f, uniforms: u, depthTest: false, depthWrite: false });
    this.mBright = M('uniform sampler2D t; uniform vec2 px; varying vec2 v; void main(){ vec3 c=vec3(0.); for(int i=0;i<4;i++){ vec2 o=vec2(i==0||i==2?-1.:1.,i<2?-1.:1.); vec3 s=min(texture2D(t,v+o*px).rgb,vec3(7.)); c+=s/(1.+max(s.r,max(s.g,s.b))*.4); } c*=.25; float l=max(c.r,max(c.g,c.b)); gl_FragColor=vec4(c*smoothstep(.62,1.25,l),1.); }', { t: { value: null }, px: { value: new THREE.Vector2() } });
    this.mDown = M('uniform sampler2D t; uniform vec2 px; varying vec2 v; void main(){ vec3 c=texture2D(t,v).rgb*4.; c+=texture2D(t,v+px).rgb+texture2D(t,v-px).rgb+texture2D(t,v+vec2(px.x,-px.y)).rgb+texture2D(t,v+vec2(-px.x,px.y)).rgb; gl_FragColor=vec4(c/8.,1.); }', { t: { value: null }, px: { value: new THREE.Vector2() } });
    this.mUp = M('uniform sampler2D t,b; uniform vec2 px; varying vec2 v; void main(){ vec3 c=texture2D(t,v+vec2(px.x*2.,0.)).rgb+texture2D(t,v-vec2(px.x*2.,0.)).rgb+texture2D(t,v+vec2(0.,px.y*2.)).rgb+texture2D(t,v-vec2(0.,px.y*2.)).rgb+2.*(texture2D(t,v+px).rgb+texture2D(t,v-px).rgb+texture2D(t,v+vec2(px.x,-px.y)).rgb+texture2D(t,v+vec2(-px.x,px.y)).rgb); gl_FragColor=vec4(texture2D(b,v).rgb*.8+c/12.,1.); }', { t: { value: null }, b: { value: null }, px: { value: new THREE.Vector2() } });
    this.u = { t: { value: null }, b: { value: null }, uB: { value: 0.5 }, uExp: { value: 1 }, uSat: { value: 1 }, uCon: { value: 1 }, uLift: { value: new THREE.Vector3() }, uGain: { value: new THREE.Vector3(1, 1, 1) }, uVig: { value: 0.3 }, uTime: W.uTime, uAs: { value: 1.7 }, uKick: { value: 0 }, uLine: { value: 0 }, uFade: { value: 0 }, uFC: { value: new THREE.Vector3() }, uDes: { value: 0 } };
    this.mOut = M(`uniform sampler2D t,b; uniform float uB,uExp,uSat,uCon,uVig,uTime,uAs,uKick,uLine,uFade,uDes; uniform vec3 uLift,uGain,uFC; varying vec2 v; float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); } float h1(float x){ return fract(sin(x*78.23)*43758.5); }
    void main(){ vec2 d=v-.5; vec3 c; if(uKick>.002){ vec2 o=d*uKick*.028; c=vec3(texture2D(t,v+o).r,texture2D(t,v).g,texture2D(t,v-o).b); } else c=texture2D(t,v).rgb; c+=texture2D(b,v).rgb*uB; c*=uExp;
      if(uLine>.01){ vec2 p=vec2(d.x*uAs,d.y)*2.; float r=length(p),a=atan(p.y,p.x)*24.,i=floor(a),f=abs(fract(a)-.5),n=h1(i+floor(uTime*18.)*7.1),st=mix(1.7,.85,n)+(1.-uLine)*.7,w=.05+.34*max(0.,r-st); if(n>.5&&r>st&&f<w) c=mix(c,vec3(1.2,1.15,1.05),.55*uLine); }
      c=max(c,0.); c=(c*(2.35*c+.04))/(c*(2.2*c+.62)+.10); c=pow(c,vec3(1./2.2)); float l=dot(c,vec3(.3,.55,.15)); c=mix(vec3(l),c,uSat*(1.-uDes)); c=mix(c,c*c*(3.-2.*c),uCon); c=c*uGain+uLift*(1.-c);
      float vg=dot(d*vec2(1.,.9),d); c*=1.-uVig*smoothstep(.08,.62,vg*1.6); c+=(h(v*913.+fract(uTime))-.5)*.022; c=mix(c,uFC,uFade); gl_FragColor=vec4(c,1.); }`, this.u);
  }
  size(w, h, samples = 4) {
    this.free(); const o = { type: THREE.HalfFloatType, samples, depthBuffer: true, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false }; this.rt = new THREE.WebGLRenderTarget(w, h, o); let a = w, b = h; this.mips = []; for (let i = 0; i < 5; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); this.mips.push([0, 1].map(() => new THREE.WebGLRenderTarget(a, b, { type: THREE.HalfFloatType, depthBuffer: false }))); }
  }
  free() { if (this.rt) this.rt.dispose(); for (const m of this.mips) m.forEach(q => q.dispose()); }
  pass(m, to) { this.q.material = m; this.r.setRenderTarget(to); this.r.render(this.sc, this.cam); }
  look(L) { const l = { ...LOOKS, ...L }, u = this.u; u.uExp.value = l.exp; u.uSat.value = l.sat; u.uCon.value = l.con; u.uLift.value.set(...l.lift); u.uGain.value.set(...l.gain); this.bk = l.bloom; u.uVig.value = l.vig; }
  render(scene, cam) {
    const r = this.r; r.setRenderTarget(this.rt); r.clear(); r.render(scene, cam); const ac = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false;
    if (this.bloom) { const M = this.mips; this.mBright.uniforms.t.value = this.rt.texture; this.mBright.uniforms.px.value.set(0.5 / M[0][0].width, 0.5 / M[0][0].height); this.pass(this.mBright, M[0][0]); for (let i = 1; i < M.length; i++) { this.mDown.uniforms.t.value = M[i - 1][0].texture; this.mDown.uniforms.px.value.set(1 / M[i - 1][0].width, 1 / M[i - 1][0].height); this.pass(this.mDown, M[i][0]); } let up = M[M.length - 1][0]; for (let i = M.length - 2; i >= 0; i--) { this.mUp.uniforms.t.value = up.texture; this.mUp.uniforms.b.value = M[i][0].texture; this.mUp.uniforms.px.value.set(0.5 / up.width, 0.5 / up.height); this.pass(this.mUp, M[i][1]); up = M[i][1]; } this.u.b.value = up.texture; this.u.uB.value = this.bk * 0.32; } else { this.u.b.value = black; this.u.uB.value = 0; }
    this.u.t.value = this.rt.texture; this.pass(this.mOut, null); r.shadowMap.autoUpdate = ac;
  }
}
