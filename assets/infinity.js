var SpectrumScene=(function(ye){"use strict";const Ve="moss.infinity.style",be=Math.PI*2,Se=["perceive","memory","route","tools","synthesize","affect"],Ue=["PERCEIVE","MEMORY","ROUTE","TOOLS","SYNTH","AFFECT"],ge=new Map,we=new Map,Te=new Map,Ae=new Map,$=(e,t,i)=>Math.min(i,Math.max(t,e)),Z=(e,t)=>Number.isFinite(Number(e))?Number(e):t;function _e(){try{return localStorage.getItem(Ve)==="aura"?"aura":"beam"}catch{return"beam"}}const He=`#version 300 es
precision highp float;
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aEnd;
uniform vec2 uSize;
uniform vec4 uCamera;
uniform float uT;
uniform float uCoh;
uniform float uHot[6];
uniform int uMode;
uniform int uStyle;
uniform int uActive;
uniform float uFlash;
out vec3 vColor;
out float vAlpha;
out float vSoft;
const float TAU = 6.28318530718;
const float LA = 4.6, LB = 1.95, LD = 1.8, W = .42, BS = 1.4;
float hash(float x) { return fract(sin(x * 127.1 + 17.7) * 43758.5453123); }
vec3 curve(float u) { return vec3(LA*cos(u), LB*sin(2.*u), LD*sin(2.*u)*cos(u)); }
vec3 tangent(float u) {
  return normalize(vec3(-LA*sin(u), 2.*LB*cos(2.*u),
    LD*(2.*cos(2.*u)*cos(u)-sin(2.*u)*sin(u))));
}
vec3 ribbon(float u, float across, float fiber) {
  vec3 t = tangent(u);
  vec3 n = normalize(cross(vec3(.0,.0,1.), t) + vec3(.0,.001,.0));
  vec3 b = normalize(cross(t,n));
  float bank = .85*sin(2.*u) + .3*sin(uT*.35 + u);
  float wd = W * (.78 + .22*sin(u*3. + fiber*.3));
  return curve(u) + across*wd*(n*cos(bank)+b*sin(bank));
}
float brainFade(vec3 p) {
  return mix(.04, 1., smoothstep(.70, 1.12,
    length((p - vec3(0., .1, 0.)) / vec3(1.40, .92, 1.12))));
}
float fold(vec3 p) {
  vec3 w = p + .08*sin(p.yzx*11. + sin(p.zxy*6.)*1.3);
  return .095*sin(w.y*25. + 2.8*sin(w.z*10.) + 1.2*sin(w.x*7.))
    + .027*sin(w.x*29. + w.z*13.);
}
vec3 brainPoint(int i) {
  float id = float(i), N = i < 20000 ? 20000. : 4000.;
  float j = i < 20000 ? id : id - 20000.;
  float y = 1. - 2.*(j+.5)/N;
  float a = j*2.3999632297;
  vec3 p = vec3(cos(a)*sqrt(max(.0,1.-y*y)), y, sin(a)*sqrt(max(.0,1.-y*y)));
  float vol = i < 20000 ? 1. : pow(hash(j*3.91+4.), .333)*.88;
  float fissure = 1. - .18*exp(-abs(p.z)*22.)*smoothstep(-.20,.55,p.y);
  float base = smoothstep(-.90,-.57,p.y);
  float r = (1. + fold(p))*vol;
  p *= vec3(1.0,.68,1.05)*r*BS;
  p.z *= fissure; p.y = max(p.y*mix(.78,1.,base),-.72);
  p.z *= .88 + .12*cos(p.x*1.6);
  return vec3(p.z,p.y+.05,-p.x);
}
vec3 nodePos(float q) { return curve(q*TAU/6. + .5 + uT*.06); }
vec3 bezier(vec3 a, vec3 b, float t, float side) {
  if(t<.5) {
    float u=t*2., s=1.-u;
    vec3 c=a*.38+vec3(0.,.35*side,.18);
    return s*s*a+2.*s*u*c;
  }
  float u=(t-.5)*2.,s=1.-u;
  vec3 c=b*.38+vec3(0.,-.35*side,-.18);
  return 2.*s*u*c+u*u*b;
}
vec3 beamTint(float fiber, float u) {
  float f = mod(fiber,5.);
  vec3 tint=f<1. ? vec3(.18,.92,1.) : f<2. ? vec3(.14,.56,.98)
    : f<3. ? vec3(1.,.24,.20) : f<4. ? vec3(1.,.68,.22) : vec3(.84,.96,1.);
  vec3 cyan=mix(vec3(.14,.58,.98),vec3(.10,.82,1.),.5+.5*sin(u*2.));
  vec3 crimson=mix(vec3(.96,.18,.18),vec3(1.,.42,.22),.5+.5*sin(u*2.));
  float right=smoothstep(-.15,.15,cos(u));
  float tintWeight=f<2. ? right : f<4. ? 1.-right : 1.;
  return mix(mix(crimson,cyan,right),tint,.22*tintWeight);
}
void main() {
  int id = gl_VertexID;
  vec3 p=vec3(0.); vec3 color=vec3(1.); float alpha=1., point=2., soft=.28;
  bool aura = uStyle == 1;
  if (uMode == 0) {
    p=brainPoint(id);
    float ridge=pow(.5+.5*sin(p.y*31.+2.2*sin(p.x*8.)+1.4*sin(p.z*9.)),5.);
    color = aura ? mix(vec3(.05,.36,.52),vec3(1.,.70,.26),ridge*.84)
      : mix(vec3(.06,.30,.48),vec3(.98,.22,.18),ridge*.84);
    float wave = .5+.5*sin(p.y*13. + p.z*8. - uT*(uCoh> .6 ? 4.5 : 2.0));
    color += (aura ? vec3(.28,.92,1.) : vec3(.22,.88,1.))
      *wave*.32*(1.-ridge*.78);
    for(int k=0;k<6;k++) {
      float a=float(k)*2.39996;
      vec3 hot=vec3(sin(a)*.70, cos(a*1.7)*.38+.12, cos(a)*.52);
      float h=exp(-dot(p-hot,p-hot)*17.)*uHot[k];
      color += (aura ? vec3(1.,.38,.22) : vec3(1.,.72,.24))*h*2.8
        + vec3(1.,.94,.76)*h*h*1.2;
    }
    float fissureShade=mix(.16,1.,smoothstep(.04,.15,abs(p.x)));
    if (id >= 20000) { color*=.65; alpha=.07; point=1.0; }
    else { alpha=(.045+.40*ridge)*(.72+.28*wave)*fissureShade;
      point=1.0+.7*hash(float(id)*.17); }
    color *= 1. + uFlash*.85;
  } else if (uMode == 1) {
    if (aura) {
      float f=float(id), h0=hash(f*1.43+7.), s1=hash(f*2.31+19.);
      float s2=hash(f*4.11+31.), s3=hash(f*7.33+43.);
      float speed=.04+.08*s1, u=fract(h0+uT*speed)*TAU;
      vec3 t=tangent(u), n=normalize(cross(vec3(0.,0.,1.),t)+vec3(0.,.001,0.));
      vec3 wd=normalize(cross(t,n));
      float rad; vec2 off; float lf=1.;
      if(id<9800) {
        rad=pow(s2,.72)*.95;
        off=vec2(cos(s1*TAU),sin(s1*TAU))*rad
          + .14*vec2(sin(u*2.+uT*.38+h0*TAU),cos(u*3.-uT*.27+s3*TAU));
      } else {
        rad=pow(s2,.7)*.85+pow(s3,6.)*1.8;
        float angle=hash(f*5.17+11.)*TAU;
        off=vec2(cos(angle),sin(angle))*rad;
        if(s1>.92) off*=2.8;
        float life=fract(uT*(.055+.085*s1)+s2*7.);
        lf=smoothstep(0.,.12,life)*(1.-smoothstep(.62,1.,life));
        p+=vec3(sin(life*5.+s1*20.)*.34*life,
          pow(life,1.45)*(1.0+2.1*s3),cos(life*4.+s2*20.)*.34*life);
      }
      p+=curve(u)+wd*off.x*W+n*off.y*W*.65;
      float tw=.18+1.25*pow(.5+.5*sin(uT*(.6+1.6*s1)+h0*40.),2.);
      float big=hash(f*9.13)<.10 ? (2.0+2.2*hash(f*4.77))
        : (.35+.65*hash(f*4.77));
      float bright=big/(1.+big*big*big*.28);
      float lobe=smoothstep(-.25,.25,cos(u));
      color=id<9800 ? mix(vec3(1.,.66,.20),vec3(.08,.80,.96),lobe)
        : mix(vec3(1.,.72,.26),vec3(.22,.90,1.),s1);
      if(id>=9800 && hash(f*13.71)<.12) color=vec3(1.,.28,.22);
      alpha=(id<9800 ? .26+.26*s3 : .28+.32*s3)*tw*bright*lf*brainFade(p);
      point=.7+1.7*big; soft=big>1.5?.88:.52;
    } else if (id < 48160) {
      float fiber = mod(float(id),22.);
      float along = floor(float(id)/22.)/ceil(48160./22.);
      float u = along*TAU + .013*fiber;
      float across = fiber/21. * 2.-1.;
      across += .025*sin(u*13. + fiber*2. + uT*6.)*uCoh;
      p = ribbon(u,across,fiber);
      p += .010*uCoh*sin(u*21.+fiber*1.7+uT*8.)*normalize(vec3(0.,1.,.5));
      float head=0.;
      int heads=int(mod(fiber,3.))+1;
      for(int j=0;j<3;j++) {
        if(j>=heads) continue;
        float hu=fract(uT*.26 + fiber*.071 + float(j)*.333)*TAU;
        float dist=mod(hu-u+TAU,TAU);
        head=max(head, exp(-dist*220.) + .45*exp(-dist*23.));
      }
      color=beamTint(fiber,u);
      color=mix(color,vec3(1.),clamp(head*.88,0.,1.));
      alpha=(.40*.95 + min(1.,head)*.68)*brainFade(p);
      point=1.05+head*4.0; soft=.38;
    } else {
      float f=float(id-48160), h0=hash(f*1.43+7.), s1=hash(f*2.31+19.);
      float s2=hash(f*4.11+31.), s3=hash(f*7.33+43.);
      float u=fract(h0+uT*(.06+.11*s1))*TAU;
      vec3 t=tangent(u), n=normalize(cross(vec3(0.,0.,1.),t)+vec3(0.,.001,0.));
      vec3 wd=normalize(cross(t,n));
      float angle=hash(f*5.17+11.)*TAU, rad=.25+.75*sqrt(s3);
      float life=fract(uT*(.075+.055*s1)+s2*7.);
      p=curve(u)+wd*cos(angle)*rad*W+n*sin(angle)*rad*W*.65;
      p+=vec3(.20*sin(life*5.+s1*20.)*life,pow(life,1.3)*(.4+.9*s3),
        .20*cos(life*4.+s2*20.)*life);
      color=h0<.5 ? vec3(.22,.90,1.) : vec3(1.,.72,.24);
      alpha=(.08+.22*hash(f*9.73))*smoothstep(0.,.16,life)
        *(1.-smoothstep(.82,1.,life))*brainFade(p);
      point=1.1+1.6*hash(f*3.71); soft=.45;
    }
  } else if (uMode == 2) {
    float f=float(id);
    float sy=hash(f*4.27)*2.-1., sa=hash(f*7.13)*TAU, sr=9.5+hash(f*2.37)*4.5;
    float sxy=sqrt(max(0.,1.-sy*sy));
    p=vec3(cos(sa)*sxy, sy, sin(sa)*sxy)*sr;
    color=aura ? vec3(.24,.67,.80) : vec3(.32,.59,.76);
    alpha=.13+.28*hash(f*1.91); point=.8+1.4*hash(f*8.3); soft=.1;
  } else if (uMode == 3) {
    p=aPos;
    float pulse=pow(.5+.5*sin(uT*(uCoh>.6?13.:5.)+float(id)*2.7),13.);
    vec3 firing=aura && hash(float(id)*4.13)<.12 ? vec3(1.,.28,.22)
      : vec3(1.,.72,.26);
    color=mix(aura?vec3(.06,.36,.52):vec3(.08,.49,.68),firing,pulse);
    alpha=.48+.52*pulse; point=2.2+2.5*pulse; soft=.45;
  } else if (uMode == 4) {
    p=aPos; color=aura ? mix(vec3(.06,.34,.49),vec3(1.,.70,.26),hash(float(id)*1.61)*.22)
      : mix(vec3(.08,.46,.62),vec3(.72,.20,.20),hash(float(id)*1.61)*.36);
    alpha=(.09+.13*uCoh); point=1.; soft=0.;
  } else if (uMode == 5) {
    float speed=uCoh>.6?2.7:1.2;
    float t=fract(uT*speed + hash(float(id)*3.73));
    p=mix(aPos,aEnd,t);
    color=aura && hash(float(id)*4.13)<.12 ? vec3(1.,.28,.22) : vec3(1.,.72,.24);
    alpha=(.22+.7*pow(.5+.5*sin(uT*5.+float(id)),6.))*uCoh;
    point=1.5+1.7*uCoh; soft=.55;
  } else if (uMode == 6) {
    int q=id/4, layer=id%4;
    p=nodePos(float(q));
    if(layer>=2) {
      float a=uT*1.5+float(q)*TAU/6.+float(layer)*3.14159;
      p+=vec3(cos(a),sin(a),.5*sin(a*1.5))*.17;
    }
    float inB=brainFade(p);
    color=aura ? mix(vec3(1.,.72,.26),vec3(.22,.90,1.),step(0.,p.x))
      : mix(vec3(1.,.32,.22),vec3(.18,.92,1.),step(0.,p.x));
    if (q==uActive) color=vec3(1.,.72,.24);
    alpha=(layer==0?.20:layer==1?.94:.7)*inB;
    point=layer==0?22.:layer==1?5.5:2.8;
    soft=layer==0?.85:.35;
  } else if (uMode == 7) {
    int arc=id/48, segment=(id%48)/2, endpoint=id%2;
    float t=(float(segment+endpoint))/24.;
    p=bezier(nodePos(float(arc)),nodePos(float((arc+3)%6)),t,arc%2==0?1.:-1.);
    color=aura ? (arc%2==0 ? vec3(.22,.90,1.) : vec3(1.,.72,.26))
      : (arc%2==0 ? vec3(.18,.92,1.) : vec3(1.,.46,.22));
    alpha=(.035+.24*uCoh)*(1.-.3*abs(t-.5))*brainFade(p); point=1.; soft=0.;
  }
  float cy=cos(uCamera.x), sy=sin(uCamera.x), cp=cos(uCamera.y), sp=sin(uCamera.y);
  float rx=cy*p.x+sy*p.z, rz=-sy*p.x+cy*p.z;
  float ry=cp*p.y-sp*rz, depth=sp*p.y+cp*rz;
  if (uMode == 2) {
    alpha *= smoothstep(5.5, 0.5, depth);
  }
  float viewZ=max(1.,uCamera.z-depth);
  float scale=uCamera.w/viewZ;
  gl_Position=vec4(rx*scale/(uSize.x*.5),ry*scale*.86/(uSize.y*.5),
    clamp((viewZ-2.)/20.*2.-1.,-1.,1.),1.);
  gl_PointSize=clamp(point*scale/(uCamera.w/uCamera.z),.5,40.);
  vColor=color; vAlpha=alpha; vSoft=soft;
}`,We=`#version 300 es
precision highp float;
in vec3 vColor;
in float vAlpha;
in float vSoft;
uniform int uLines;
out vec4 o;
void main() {
  float a=vAlpha;
  if(uLines==0) {
    float r=length(gl_PointCoord-.5)*2.;
    a *= (1.-smoothstep(.28,1.,r)) * mix(1.,exp(-r*r*2.4),vSoft);
  }
  o=vec4(vColor*a,a);
}`,ze=`#version 300 es
precision highp float;
out vec2 uv;
void main() {
  vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));
  uv=p; gl_Position=vec4(p*2.-1.,0.,1.);
}`,Ye=`#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D uInput;
uniform vec2 uDir;
out vec4 o;
void main() {
  vec3 c=texture(uInput,uv).rgb*.227027;
  c+=(texture(uInput,uv+uDir*1.384615).rgb+texture(uInput,uv-uDir*1.384615).rgb)*.316216;
  c+=(texture(uInput,uv+uDir*3.230769).rgb+texture(uInput,uv-uDir*3.230769).rgb)*.070270;
  o=vec4(c,1.);
}`,Ke=`#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D uScene;
uniform sampler2D uBloom0;
uniform sampler2D uBloom1;
uniform sampler2D uBloom2;
uniform vec2 uPixel;
uniform float uTransparent;
uniform int uStyle;
out vec4 o;
void main() {
  vec3 scene=texture(uScene,uv).rgb;
  vec2 chroma=vec2(uPixel.x*1.1,0.);
  scene.r=texture(uScene,uv+chroma).r;
  scene.b=texture(uScene,uv-chroma).b;
  vec3 bloom=texture(uBloom0,uv).rgb*.54 + texture(uBloom1,uv).rgb*.32
    + texture(uBloom2,uv).rgb*.19;
  vec3 c=scene+bloom;
  c=1.-exp(-c*1.35);
  c=pow(c,vec3(.94));
  if(uTransparent>.5) {
    float a=clamp(max(c.r,max(c.g,c.b))*1.55,0.,1.);
    o=vec4(c,a);
  } else {
    float d=length((uv-.5)*vec2(1.5,1.));
    vec3 glow=uStyle==1 ? vec3(.006,.018,.024) : vec3(.018,.012,.014);
    vec3 base=vec3(4.,7.,10.)/255. + glow*exp(-d*d*7.);
    c+=base;
    c*=1.-.20*smoothstep(.40,.88,d);
    o=vec4(c,1.);
  }
}`;function je(e,t,i){const a=e.createShader(t);return e.shaderSource(a,i),e.compileShader(a),a}function ee(e,t,i,a){const n=je(e,e.VERTEX_SHADER,t),o=je(e,e.FRAGMENT_SHADER,i),s=e.createProgram();return e.attachShader(s,n),e.attachShader(s,o),e.linkProgram(s),{name:a,prog:s,vs:n,fs:o}}function $e(e){let t=e>>>0;return()=>(t=Math.imul(t,1664525)+1013904223>>>0,t/4294967296)}function Ze(){const e=$e(1426108833),t=[];for(let n=0;n<120;n+=1){const o=e()*be,s=e()*2-1,r=Math.cbrt(e())*.79,u=Math.sqrt(1-s*s),p=Math.cos(o)*u*r*1.4,F=s*r*.9+.05,S=Math.sin(o)*u*r*1.08;t.push([S,F,-p])}const i=[],a=new Set;for(let n=0;n<t.length;n+=1){const o=[];for(let s=0;s<t.length;s+=1){if(n===s)continue;const r=t[n],u=t[s];o.push([s,(r[0]-u[0])**2+(r[1]-u[1])**2+(r[2]-u[2])**2])}o.sort((s,r)=>s[1]-r[1]);for(let s=0;s<3;s+=1){const r=o[s][0],u=Math.min(n,r),p=Math.max(n,r),F=`${u}:${p}`;a.has(F)||(a.add(F),i.push([u,p]))}}return{positions:new Float32Array(t.flat()),lines:new Float32Array(i.flatMap(([n,o])=>[...t[n],...t[o]])),starts:new Float32Array(i.flatMap(([n])=>t[n])),ends:new Float32Array(i.flatMap(([,n])=>t[n])),signals:i.length}}const te=Ze();function Me(e,t,i,a){const n=e.createTexture();e.bindTexture(e.TEXTURE_2D,n),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.texImage2D(e.TEXTURE_2D,0,a,t,i,0,e.RGBA,a===e.RGBA16F?e.HALF_FLOAT:e.UNSIGNED_BYTE,null);const o=e.createFramebuffer();if(e.bindFramebuffer(e.FRAMEBUFFER,o),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,n,0),e.checkFramebufferStatus(e.FRAMEBUFFER)!==e.FRAMEBUFFER_COMPLETE)throw e.deleteFramebuffer(o),e.deleteTexture(n),new Error("Infinity GPU framebuffer incomplete");return{tex:n,fbo:o,w:t,h:i}}function fe(e,t){const i=e.createBuffer();return e.bindBuffer(e.ARRAY_BUFFER,i),e.bufferData(e.ARRAY_BUFFER,t,e.STATIC_DRAW),i}function Be(e){return{x:4.6*Math.cos(e),y:1.95*Math.sin(2*e),z:1.8*Math.sin(2*e)*Math.cos(e)}}function Ee(e,t,i,a){const n=Math.cos(t.yaw),o=Math.sin(t.yaw),s=Math.cos(t.pitch),r=Math.sin(t.pitch),u=n*e.x+o*e.z,p=-o*e.x+n*e.z,F=s*e.y-r*p,S=r*e.y+s*p,M=t.focal/Math.max(1,t.zoom-S);return{sx:i*.5+u*M,sy:a*.5-F*M*.86,scale:M,depth:S}}function Je(e,t,i,a,n,o){const s=Array.isArray(n.memoryFragments)?n.memoryFragments:Array.isArray(n.memoryOrbs)?n.memoryOrbs:[];if(!s.length)return;const r=Math.min(18,s.length);e.save(),e.font='9px "JetBrains Mono", ui-monospace, monospace',e.textAlign="center",e.textBaseline="middle";for(let u=0;u<r;u+=1){const p=s[u];if(!p)continue;const F=u/Math.max(1,r)*be+a.t*.11+.35,S=Be(F),M=(u%3-1)*.34,g=Ee({x:S.x*1.06,y:S.y+M,z:S.z*1.06},a,t,i),U=!!(p.hit||p.pinned),w=String(p.id||`mem-${u}`),j=String(p.label||p.key||p.text||p.title||`MEM-${u+1}`).slice(0,18),z=U?"#f5b938":"#7bc9e8",k=U?5:3;e.fillStyle=z,e.fillRect(g.sx-k*.5,g.sy-k*.5,k,k);const D={id:w,kind:"memory",label:j,detail:String(p.detail||p.value||p.text||"").slice(0,80),sx:g.sx,sy:g.sy,r:U?10:7,hit:U};o.push(D),n.hoveredId===w&&(e.strokeStyle="#f5b938",e.lineWidth=1,e.strokeRect(g.sx-8,g.sy-8,16,16),e.fillStyle="#f2f6f8",e.fillText(j,$(g.sx,48,t-48),$(g.sy-16,12,i-12)))}e.restore()}function Qe(e){const t=Ae.get(e);t&&(t(),Ae.delete(e))}function ke(e){Te.get(e)?.(),Te.delete(e),we.delete(e)}function et(e,t){Ie(e),we.set(e,Date.now()+1200);const i=n=>n.preventDefault(),a=()=>ke(e);t.addEventListener?.("webglcontextlost",i),t.addEventListener?.("webglcontextrestored",a),Te.set(e,()=>{t.removeEventListener?.("webglcontextlost",i),t.removeEventListener?.("webglcontextrestored",a)})}class tt{constructor(t,i,a){this.canvas=t,this.key=i,this.gl=a,this.parallelExt=a.getExtension("KHR_parallel_shader_compile")||null,this.format=a.getExtension("EXT_color_buffer_float")&&a.getExtension("EXT_float_blend")?a.RGBA16F:a.RGBA8,this.pendingPrograms={points:ee(a,He,We,"particles"),bloom:ee(a,ze,Ye,"bloom"),comp:ee(a,ze,Ke,"compositor")},this.points=this.pendingPrograms.points.prog,this.bloom=this.pendingPrograms.bloom.prog,this.comp=this.pendingPrograms.comp.prog,this.ready=!1,this.failed=!1,this.warmed=!1,this.vao=a.createVertexArray(),a.bindVertexArray(this.vao),this.buffers={nodes:fe(a,te.positions),lines:fe(a,te.lines),starts:fe(a,te.starts),ends:fe(a,te.ends)},this.targets=[],this.hot=new Float32Array(6),this.flash=0,this.lastT=0,this.lastCross=-1,this.lastStage=-1,this.lastReplay=0,this.frameCount=0,this.webglErrors=[],this.width=0,this.height=0,this.hdr=this.format===a.RGBA16F,this.locations={},this.onContextLost=n=>{n.preventDefault(),et(i,t)},this.onContextRestored=()=>ke(i),t.addEventListener?.("webglcontextlost",this.onContextLost),t.addEventListener?.("webglcontextrestored",this.onContextRestored)}checkReady(t=!1){if(this.ready)return!0;if(this.failed)return!1;const i=this.gl;if(this.parallelExt&&!t){const a=this.parallelExt.COMPLETION_STATUS_KHR;for(const n of Object.values(this.pendingPrograms))if(!i.getProgramParameter(n.prog,a))return!1}for(const[a,n]of Object.entries(this.pendingPrograms)){if(i.deleteShader(n.vs),i.deleteShader(n.fs),!i.getProgramParameter(n.prog,i.LINK_STATUS))return this.failed=!0,!1;this.locations[a]={};const o=a==="points"?["uSize","uCamera","uT","uCoh","uHot","uMode","uStyle","uActive","uFlash","uLines"]:a==="bloom"?["uInput","uDir"]:["uScene","uBloom0","uBloom1","uBloom2","uPixel","uTransparent","uStyle"];for(const s of o)this.locations[a][s]=i.getUniformLocation(n.prog,s)}return this.pendingPrograms=null,this.ready=!0,!0}warmup(){if(this.warmed||!this.checkReady(!0))return!1;try{return this.resize(64,64),this.scenePass(64,64,{style:_e(),timeSec:.42,ambient:!0,reducedMotion:!0,transparentBg:!1}),this.passBloom(),this.composite(!1,_e()),this.gl.flush(),this.warmed=!0,!0}catch{return!1}}resize(t,i){if(t===this.width&&i===this.height)return;this.destroyTargets(),this.canvas.width=t,this.canvas.height=i,this.width=t,this.height=i;const a=this.gl,n=()=>{this.scene=Me(a,t,i,this.format),this.targets=[];for(let o=1;o<=6;o+=1){const s=Math.max(1,t>>o),r=Math.max(1,i>>o);this.targets.push([Me(a,s,r,this.format),Me(a,s,r,this.format)])}};try{n()}catch(o){if(this.format!==a.RGBA16F)throw o;this.destroyTargets(),this.format=a.RGBA8,this.hdr=!1,n()}}destroyTargets(){const t=this.gl;for(const i of[this.scene,...(this.targets||[]).flat()].filter(Boolean))t.deleteFramebuffer(i.fbo),t.deleteTexture(i.tex);this.scene=null,this.targets=[]}bindPosition(t,i=null){const a=this.gl;a.bindBuffer(a.ARRAY_BUFFER,t),a.enableVertexAttribArray(0),a.vertexAttribPointer(0,3,a.FLOAT,!1,0,0),i?(a.bindBuffer(a.ARRAY_BUFFER,i),a.enableVertexAttribArray(1),a.vertexAttribPointer(1,3,a.FLOAT,!1,0,0)):a.disableVertexAttribArray(1)}scenePass(t,i,a){const n=this.gl,o=this.locations.points;n.bindFramebuffer(n.FRAMEBUFFER,this.scene.fbo),n.viewport(0,0,this.width,this.height),n.clearColor(0,0,0,0),n.clear(n.COLOR_BUFFER_BIT),n.enable(n.BLEND),n.blendFunc(n.ONE,n.ONE),n.disable(n.DEPTH_TEST),n.useProgram(this.points),n.bindVertexArray(this.vao);const s=a.reducedMotion?.42:Z(a.timeSec,0),r=a.ambient!==!1,u=r?.35:.92,p=$(Math.round(Z(a.activeStageIdx,0)),0,5),F=this.lastT?$(Z(a.dtSec,s-this.lastT),0,.15):0;s<this.lastT&&(this.hot.fill(0),this.flash=0,this.lastCross=-1),this.lastT=s;for(let P=0;P<6;P+=1)this.hot[P]*=Math.exp(-F*(r?3:1.8));this.flash*=Math.exp(-F*9);const S=s*(r?.58:1.46),M=Math.floor((S-Math.PI*.5)/Math.PI);if(M>this.lastCross){const P=(M%6+6)%6;this.hot[P]=1,this.hot[(P+3)%6]=Math.max(this.hot[(P+3)%6],.58),this.lastCross=M}const U=(Array.isArray(a.memoryFragments)?a.memoryFragments:Array.isArray(a.memoryOrbs)?a.memoryOrbs:[]).filter(P=>P?.hit||P?.pinned).length;!r&&U>0&&(this.hot[1]=Math.max(this.hot[1],Math.min(.65,.14+U*.08))),a.isError&&(this.hot[p]=Math.max(this.hot[p],.85));const w=Z(a.replayProgress,1);!r&&(w>=.95&&this.lastReplay<.95||p===5&&this.lastStage!==5)&&(this.hot[p]=1,this.flash=1),this.lastReplay=w,this.lastStage=p;const j=Z(a.yaw,.28),z=Z(a.pitch,.26),k=$(Z(a.zoom,9.4),6.2,14),D=a.focal??Math.min(t/10.1,i/4.8)*8;n.uniform2f(o.uSize,t,i),n.uniform4f(o.uCamera,j,z,k,D),n.uniform1f(o.uT,s),n.uniform1f(o.uCoh,u),n.uniform1fv(o.uHot,this.hot),n.uniform1i(o.uStyle,a.style==="aura"?1:0),n.uniform1i(o.uActive,p),n.uniform1f(o.uFlash,this.flash),n.uniform1i(o.uLines,0);const _=(P,m,R=n.POINTS)=>{n.uniform1i(o.uMode,P),n.drawArrays(R,0,m)};return n.disableVertexAttribArray(0),n.disableVertexAttribArray(1),a.transparentBg||_(2,900),_(7,288,n.LINES),_(1,a.style==="aura"?28e3:56e3),this.bindPosition(this.buffers.lines),n.uniform1i(o.uLines,1),_(4,te.lines.length/3,n.LINES),n.uniform1i(o.uLines,0),this.bindPosition(this.buffers.nodes),_(3,120),this.bindPosition(this.buffers.starts,this.buffers.ends),_(5,te.signals),n.disableVertexAttribArray(0),n.disableVertexAttribArray(1),_(0,24e3),_(6,24),n.disable(n.BLEND),{yaw:j,pitch:z,zoom:k,focal:D,t:s}}passBloom(){const t=this.gl,i=this.locations.bloom;t.useProgram(this.bloom),t.bindVertexArray(this.vao),t.activeTexture(t.TEXTURE0),t.uniform1i(i.uInput,0);let a=this.scene;for(const[n,o]of this.targets)t.bindFramebuffer(t.FRAMEBUFFER,n.fbo),t.viewport(0,0,n.w,n.h),t.bindTexture(t.TEXTURE_2D,a.tex),t.uniform2f(i.uDir,0,0),t.drawArrays(t.TRIANGLES,0,3),t.bindFramebuffer(t.FRAMEBUFFER,o.fbo),t.bindTexture(t.TEXTURE_2D,n.tex),t.uniform2f(i.uDir,1/n.w,0),t.drawArrays(t.TRIANGLES,0,3),t.bindFramebuffer(t.FRAMEBUFFER,n.fbo),t.bindTexture(t.TEXTURE_2D,o.tex),t.uniform2f(i.uDir,0,1/n.h),t.drawArrays(t.TRIANGLES,0,3),a=n}composite(t,i){const a=this.gl,n=this.locations.comp;a.bindFramebuffer(a.FRAMEBUFFER,null),a.viewport(0,0,this.width,this.height),a.useProgram(this.comp),a.bindVertexArray(this.vao);const o=[this.scene.tex,...this.targets.map(s=>s[0].tex)];["uScene","uBloom0","uBloom1","uBloom2"].forEach((s,r)=>{a.activeTexture(a.TEXTURE0+r),a.bindTexture(a.TEXTURE_2D,o[r]),a.uniform1i(n[s],r)}),a.uniform2f(n.uPixel,1/this.width,1/this.height),a.uniform1f(n.uTransparent,t?1:0),a.uniform1i(n.uStyle,i==="aura"?1:0),a.drawArrays(a.TRIANGLES,0,3)}targetsFor(t,i,a,n){const o=Array.isArray(t.stages)?t.stages:[],s=[{id:"brain",kind:"brain",label:"550W BRAIN",detail:"QUANTUM NEURAL CORE",...Ee({x:0,y:0,z:0},i,a,n),r:Math.max(17,i.focal/i.zoom*.65),hit:!0}];for(let r=0;r<6;r+=1){const u=Be(r*be/6+.5+i.t*.06),p=o.find(F=>F?.id===Se[r])||o[r]||{};s.push({id:Se[r],kind:"node",label:String(p.name||p.short||Ue[r]),detail:String(p.sub||p.detail||p.short||Ue[r]),...Ee(u,i,a,n),r:Math.max(8,i.focal/i.zoom*.13),hit:r===t.activeStageIdx||!!p.fired})}return s}render(t,i,a,n){this.resize(Math.max(1,Math.round(i)),Math.max(1,Math.round(a)));const o=this.scenePass(i,a,n);this.passBloom(),this.composite(!!n.transparentBg,n.style),n.transparentBg&&t.clearRect(0,0,i,a),t.drawImage(this.canvas,0,0,i,a);const s=this.targetsFor(n,o,i,a);Je(t,i,a,o,n,s),t.save(),t.font='9px "JetBrains Mono", ui-monospace, monospace',t.textAlign="center",t.textBaseline="middle",t.fillStyle="#7bc9e8",t.fillText("550W BRAIN",i*.5,a*.5+Math.min(40,a*.17));const r=s.find(u=>u.id===n.hoveredId)||(n.ambient===!1?s[$(Math.round(Z(n.activeStageIdx,0))+1,1,6)]:null);if(r&&r.id!=="brain"&&r.kind!=="memory"&&(t.fillStyle="#f5b938",t.fillText(r.label,$(r.sx,40,i-40),$(r.sy-18,12,a-12))),t.restore(),this.warmed=!0,this.frameCount+=1,this.frameCount===1||this.frameCount%120===0){const u=this.gl.getError();u!==this.gl.NO_ERROR&&this.webglErrors.push(u)}return{rendered:!0,mode:"webgl2",hitTargets:s}}destroy(){this.canvas.removeEventListener?.("webglcontextlost",this.onContextLost),this.canvas.removeEventListener?.("webglcontextrestored",this.onContextRestored);const t=this.gl;if(this.destroyTargets(),this.pendingPrograms){for(const i of Object.values(this.pendingPrograms))t.deleteShader(i.vs),t.deleteShader(i.fs);this.pendingPrograms=null}for(const i of Object.values(this.buffers))t.deleteBuffer(i);t.deleteVertexArray(this.vao),t.deleteProgram(this.points),t.deleteProgram(this.bloom),t.deleteProgram(this.comp)}}function Ie(e){if(e==null){for(const a of new Set([...ge.keys(),...we.keys(),...Ae.keys()]))Ie(a);return}const t=String(e);Qe(t),ke(t);const i=ge.get(t);i&&(ge.delete(t),i.destroy())}const nt=`#version 300 es
precision highp float;
precision highp int;
layout(location=0) in vec4 mote;
layout(location=1) in vec4 velocity;
uniform vec4 gold, ice;
uniform vec4 orbit;      // 相位、角速度、鼓点冲量、星尾采样时间
uniform vec3 wake[36];
uniform vec2 link;       // 穿过双星占光程的比例、两颗星共同收到的能量
uniform vec2 packets[6];
uniform vec2 screen;
uniform vec4 lens;       // 焦点、比例和相机距离
uniform mat3 camera;
uniform vec4 sound;      // 低音、中音、高音和鼓点
uniform vec4 config;     // 灵气比例、双星亮度、曝光、采样密度
uniform vec4 clock;      // 时间、轨道相位、棱晶亮度、高音起音
uniform vec4 taiji;      // 显现程度、自转角、流动时间、起音强度
uniform mat3 tide;
uniform vec2 surges[6];
vec3 body(float u,vec2 section,float time,float beat);
uniform sampler2D spectrum;
uniform int layer;
uniform int steps;
out vec3 radiance;
out float type;
const float TAU=6.28318530718;

uint mixBits(uint x) {
  x ^= x >> 16;
  x *= 0x7feb352du;
  x ^= x >> 15;
  x *= 0x846ca68bu;
  return x ^ (x >> 16);
}
float hash(uint x) {return float(mixBits(x)) * (1./4294967296.);}
vec3 noise3(uint x) {return vec3(hash(x),hash(x+671991u),hash(x+87337u));}
float square(float x) {return x*x;}
vec3 plasma(float side,float hue,float heat,float aura) {
  vec3 red = mix(vec3(1.,.003,.08),vec3(1.,.052,.014),hue);
  vec3 blue = mix(vec3(.023,.056,1.),vec3(.009,.555,1.),hue);
  vec3 fire = mix(vec3(1.,.067,.005),vec3(1.,.63,.08),hue);
  vec3 water = mix(vec3(.008,.063,.49),vec3(.009,1.,.56),hue);
  vec3 low = mix(mix(red,blue,side),mix(fire,water,side),aura);
  vec3 hi = mix(mix(vec3(1.,.47,.34),vec3(.36,.92,1.),side),
                mix(vec3(1.,.91,.51),vec3(.61,1.,.97),side),aura);
  return mix(low,hi,heat*heat);
}

// 同一对引力源同时影响光纤、云幕和亮点，越靠近星面，轨迹的弯曲越明显。
vec3 gravitate(vec3 p, float scale) {
  vec3 da=gold.xyz-p, db=ice.xyz-p;
  float wa=1.14/(.36+dot(da,da));
  float wb=1./(.36+dot(db,db));
  vec3 force=da*wa*wa+db*wb*wb;
  vec3 axis=vec3(.223,-.613,.758);
  return p+scale*(force+.54*cross(axis,force))/(1.+.53*length(force));
}
vec3 starTail(float side,float life) {
  float index=max(0.,life*34.-orbit.w);
  int i=min(34,int(index));
  vec3 samplePos=mix(wake[i],wake[i+1],fract(index));
  samplePos=mix(gold.xyz,samplePos,smoothstep(0.,max(.001,orbit.w),life*34.));
  return samplePos*mix(1.,-1.14,side);
}

// 外圈和星间的光流使用同一个切线。入射方向追随星尾，出射方向随公转向前转动。
vec3 launch(float side,float pole,vec3 lateral) {
  float arm=side*2.-1.;
  vec3 dir=vec3(.76*arm,pole,.29*pole*arm);
  return normalize(dir-pole*arm*lateral*(.46+.18*orbit.z));
}

struct Route {
  vec3 center;
  float width;
  float dye;
  float neck;
  float bow;
};
Route route(float progress, float x, float y, vec3 path, float strand, float ribbon) {
  vec3 axis=normalize(ice.xyz-gold.xyz);
  vec3 lateral=normalize(cross(vec3(.223,-.613,.758),axis));
  vec3 normal=cross(axis,lateral);
  float extent=4.6*3.14159265*cos(.25*TAU*link.x);
  if (progress<link.x) {
    // 两条方向相反的三次 Hermite 曲线连接同一对星面。
    float side=step(0.,y);
    float arm=side*2.-1.;
    float t=progress/link.x;
    vec3 a=mix(gold.xyz,ice.xyz,side);
    vec3 b=mix(ice.xyz,gold.xyz,side);
    vec3 inDir=-launch(side,1.,lateral);
    vec3 outDir=launch(1.-side,-1.,lateral);
    float arch=t*(1.-t);
    vec3 center=mix(a,b,t*t*(3.-2.*t))+arch*extent*link.x*mix(inDir,-outDir,t);
    float coil=16.*arch*arch;
    float angle=(.5-t)*arm*5.15+.51*sin(2.*orbit.x)+.39*sin(clock.y*1.15);
    angle+=ribbon*(.54+.26*orbit.z);
    vec3 curl=lateral*cos(angle)+normal*sin(angle);
    float radius=.285+.085*orbit.z+.082*ribbon+.023*sin(strand+clock.y);
    center+=arm*curl*(coil*radius);
    float dye=mix(side,1.-side,smoothstep(.53,.995,t));
    return Route(center,4.*arch*(.14+.07*orbit.z),dye,1.,coil);
  }
  float side=step(0.,x);
  float arm=side*2.-1.;
  float pole=sign(x*y);
  float dist=min(progress-link.x,1.-progress);
  float blend=smoothstep(0.,.274,dist);
  vec3 host=mix(gold.xyz,ice.xyz,side);
  vec3 origin=starTail(side,.94*dist);
  vec3 lead=host+launch(side,pole,lateral)*(extent*dist);
  // 越靠外的光丝越晚响应星核的位移，弧度沿着两条悬臂传播。
  float give=smoothstep(.0,.135,dist);
  vec3 center=mix(lead,path,blend);
  center+=give*(.125*origin+(origin-host)*(.65-.54*blend));
  float neck=1.-smoothstep(0.,.238,dist);
  float coil=sin(dist*17.+clock.y*1.28+ribbon*1.32);
  center+=arm*normal*coil*(.12+.06*orbit.z)*ribbon*give;
  float width=smoothstep(0.,.167,dist)*.75+.25*smoothstep(0.,.045,dist);
  float dye=mix(side,1.-side,.21*give*neck);
  return Route(center,width,dye,neck,0.);
}

// 相隔半圈的两组粒子读取同一批起音。波峰束紧光丝，尾部将光丝解开。
vec2 disturbance(float progress) {
  vec2 value=vec2(0.);
  for (int i=0;i<6;i++) {
    float age=packets[i].x-progress;
    float strength=packets[i].y;
    value.x+=strength*(1.-smoothstep(.0,.026,abs(age)));
    value.y+=strength*(1.-smoothstep(.0,.085,abs(age-.054)));
  }
  return min(vec2(1.),value);
}

void main() {
  int index = gl_VertexID;
  uint uid = uint(index) + uint(layer)*459901u;
  vec3 rnd = noise3(uid);
  float key = hash(uid+887391u);
  float aura = config.x;
  float binary = config.y;
  float time = clock.x;
  float travel = clock.y;
  float bass = sound.x, mid = sound.y, air = sound.z, kick = sound.w;
  vec3 p = vec3(0.);
  vec3 color = vec3(1.);
  float alpha = 1., size = 1.5;
  type = 0.;
  if (layer == 0) {
    // 远景和前景悬浮尘粒共用镜头，保留透视差。
    float theta = rnd.x*TAU+time*.008;
    float r = 1.2+pow(rnd.y,.8)*10.5;
    p = vec3(cos(theta)*r, sin(theta)*r*.66, (rnd.z-.64)*12.4);
    p.y += .115*sin(time*.27+key*22.);
    float power = hash(uid+77u);
    float side = smoothstep(-1.,1.,p.x);
    color = mix(plasma(side,.72,.12,aura),vec3(.65,.8,.95),.26+key*.63);
    alpha = (.064+.46*power*power)*(.49+.51*square(sin(11.*key+time*.42)));
    size = .52+pow(key,3.)*1.48;
    if (key>.992) { size = 9.+16.*power; type=2.; alpha*=1.76; }
    if(binary>.001 && dot(p,p)<12.) {
      float influence=binary*(1.-smoothstep(1.6,3.45,length(p)));
      p=gravitate(p,influence*(.46+.28*orbit.z));
      alpha*=1.+influence*1.8;
    }
  } else if (layer <= 5) {
    bool filament = layer==1;
    bool veil = layer==2;
    bool ember = layer==3;
    bool tracer = layer==4;
    bool node = layer==5;
    int lane = index/steps;
    bool opposite=tracer && lane>=38;
    if (opposite) lane-=38;
    bool packet=node && index>=6;
    float energy=0.;
    float strand = float(lane);
    float along = (float(index%steps)+.5)/float(steps);
    vec3 family = noise3(uint(lane+11));
    float u;
    float tail = 0.;
    if (filament) {
      u = TAU*along+.1*family.y;
    } else if (tracer) {
      tail = along;
      u = TAU*fract(family.x+travel*(.085+.074*family.z)) - tail*(.075+.34*family.y);
      if (opposite) u+=.5*TAU;
    } else if (packet && taiji.x>binary) {
      vec2 signal=surges[(index-6)/2];
      u=.5*TAU*(.435+signal.x+float(index%2));
      energy=signal.y*smoothstep(.0,.033,signal.x)*(1.-smoothstep(.971,1.,signal.x));
    } else if (packet) {
      vec2 wave=packets[(index-6)/2];
      float position=min(1.,wave.x);
      u=TAU*(.75-.25*link.x+.5*position+.5*float(index%2));
      energy=wave.y*smoothstep(.0,.035,position)*(1.-smoothstep(.975,1.,position));
    } else if (node) {
      u = TAU*float(index)/6.+.50+travel*.145;
    } else {
      u = TAU*fract(rnd.x + travel*(.033+.048*family.y+.004*rnd.y));
    }
    float x = cos(u), y = sin(u);
    float sin2 = 2.*x*y, cos2 = x*x-y*y;
    float side = smoothstep(-.28,.28,x);
    float flight = fract((u + .25*TAU)/3.14159265);
    vec4 past = texture(spectrum,vec2(.036+.93*flight,.75));
    past *= smoothstep(0.,.097,min(flight,1.-flight));
    float pos = mix(.05+.46*family.x,.51+.47*family.x,side);
    vec2 band = texture(spectrum,vec2(pos,.25)).rg;
    float shock = past.r;
    float bend = past.g;
    float high = past.b;
    float pulse = .24*past.a+.55*shock+.21*band.r;
    // 原 ∞ 曲线的切线、横向和副法线组成三维标架。
    vec3 path = vec3(4.6*x,1.95*sin2,1.8*sin2*x);
    path.z += y*exp(-.77*path.x*path.x)*.29;
    vec3 tangent = normalize(vec3(-4.6*y,3.9*cos2,1.8*(2.*cos2*x-sin2*y)));
    vec3 n = normalize(vec3(-tangent.y,tangent.x,0.));
    vec3 b = cross(tangent,n);
    float twist = .97*sin(2.*u+time*.24)+.42*sin(3.*u-time*.16)
      +.51*sin(5.*u+travel*.35)+.75*bend+.82*shock;
    float swell = 1.+.027*bass+(.066-.029*binary)*shock;
    path *= vec3(swell,1.+.051*bass+(.089-.025*binary)*bend,1.+.08*mid);
    path += n*(.035*sin(5.*u-time*.77)+.06*sin(7.*u+travel*.58)*bend+
      .08*past.a*sin(3.*u-time)+.115*shock*cos(4.*u));
    float wide = (.38+.086*sin(3.*u+time*.41)+.05*cos(8.*u-.7*time))*(1.+.52*pulse+.26*bend);
    float hue = clamp(family.y*.58+.21+.18*sin(3.*u+.7*strand),0.,1.);
    float heat = 0.;
    vec2 off;
    if (filament || tracer) {
      float group = mod(strand,22.);
      float across = (group-10.5)/10.5;
      float strandPhase = TAU*family.z;
      float angle = twist+across*.72+.37*sin(3.*u+strandPhase*.38+travel*.24);
      float loosen = float(lane>=22);
      float radius = across * wide * .85;
      radius += loosen*sign(across)*(.21+.5*family.x)*(.57+.43*cos(2.*u+family.y*3.+travel*.26));
      radius += .022*sin(12.*u+strandPhase+travel*.6)+.065*band.r*sin(u*7.+strandPhase);
      off = vec2(cos(angle),sin(angle))*radius
        +vec2(.045*sin(u*5.+strandPhase+time),.14*sin(3.*u+strandPhase+time*.36));
      off += aura*vec2(.14*cos(5.*u+travel*.3+strand),.08*sin(8.*u+strand));
      if (filament) {
        float tick = fract(family.x+travel*(.076+.069*family.y)-u/TAU);
        float head = exp(-tick*128.)+.49*exp(-tick*16.);
        heat = clamp(.04+.34*family.x+.77*head+.29*shock,0.,1.);
        alpha = (.57+.25*family.y+.47*head+.39*pulse+.53*band.r)*mix(1.,.23,loosen);
        alpha *= mix(1.,.043,aura) * (.74+.26*sin(4.*u+strand*.45+travel*.56));
        alpha *= 2900./float(steps);
        size = 2.05+.27*band.r+.45*head;
      } else {
        heat = .28+.69*exp(-tail*4.);
        alpha = (.78+4.*exp(-tail*10.))*square(1.-tail)*(1.+1.22*band.r+.99*high);
        alpha *= mix(1.,.09,aura)*(.52+.48*family.y);
        size = 1.55+1.2*exp(-tail*4.);
        if (index%steps==0) {size=17.+28.*family.y; type=2.; alpha*=1.42;}
        if (opposite) alpha*=binary;
        else if (lane>=19) alpha*=1.-binary;
      }
    } else if (node) {
      off=vec2(0.);
      heat = .96;
      alpha = 2.46+2.2*shock+1.4*band.r;
      type = 2.;
      size = 45.+30.*band.r+19.*kick;
      if (packet) {
        size=42.+37.*energy;
        alpha=5.1*energy*max(binary,taiji.x);
      } else alpha*=1.-.48*binary;
    } else {
      // 同一批粒子可以从束状流线展开为不断翻卷的多层薄幕。
      float life = fract(key*5.91+travel*(.105+.092*family.x));
      float phi = mix(TAU*family.x,TAU*mod(strand,7.)/7.,aura);
      float a = twist + phi + .79*sin(3.*u+phi+time*.24) + .27*sin(9.*u+phi*2.-travel*.45);
      vec2 arm = vec2(cos(a),sin(a));
      vec2 normal = vec2(-arm.y,arm.x);
      float dist = rnd.y*2.-1.;
      float envelope = sin(3.*u+family.x*TAU+time*.38)*.5+.5;
      float spread = pow(rnd.z,3.)*sign(dist);
      float taper = .65+.35*envelope;
      float r = wide*(.48+.86*family.z)*dist;
      float jitter = (.022+.068*family.y)*spread;
      vec2 thread = vec2(cos(twist+.54*dist),sin(twist+.54*dist))*r;
      thread += (.11+.22*family.y)*vec2(sin(phi+u*4.+travel*.27),cos(phi+u*3.-time*.52));
      thread += normal*(.064+.21*high+.054*pulse)*spread;
      float fold = sin(4.*u-time*.27+phi)+.4*sin(7.*u+travel*.32+phi*2.);
      float d = dist*(.12+.88*abs(dist));
      float pressure = .29+.24*fold+.17*cos(3.*u+phi*2.-time*.28)+.17*bend;
      float sway = .12*sin(9.*u+3.*d+time*.52+phi);
      float curl = 1.22*d+.25*fold+.21*sin(11.*u-time*.64+phi*2.);
      float width = .39+.19*envelope+.18*bend+.16*shock;
      vec2 silk = arm*(pressure+sway+.71*width*sin(curl*2.)+jitter*.47)
        +normal*(.14*fold+width*d*cos(curl*1.85)+.04*spread+.14*sin(5.*u+phi-time*.53));
      silk += .068*vec2(sin(13.*u+5.*d+phi-time),cos(10.*u+7.*d+phi+time))*(.57+.66*bend);
      off = mix(thread,silk,aura);
      float twistLight = .48+.52*square(cos(5.*u-.86*travel+phi));
      heat = clamp(.06+.32*key+.23*family.z+.26*shock+.12*band.r,0.,1.);
      hue = mix(hue,.52+.44*sin(phi+u*2.+time*.36),aura);
      if (veil) {
        size = .76+1.25*square(key)+.33*high;
        alpha = (.082+.36*pow(rnd.z,3.)+.11*family.y)*twistLight*taper;
        alpha *= (1.+.43*band.r+.55*pulse+1.32*high+.46*band.g)*mix(.81,2.45,aura);
        float crest = pow(1.-abs(dist),5.);
        alpha *= 1.+aura*.88*crest;
        heat = min(1.,heat+aura*.42*crest);
        if (key>.989) {
          alpha *= 2.1;
          size *= 1.29;
        }
        if (key>.998) {
          type=2.; size=6.+19.*rnd.z; alpha*=1.9;
        } else if (rnd.z<.022) {
          size = (6.+10.*family.z)*(1.+.43*air);
          alpha *= .076;
          type=1.;
        }
      } else {
        float rise = life*life;
        float scatter = (.81+1.86*family.y) * (1.+.72*high+.38*air+.14*shock);
        off += arm*(rise*scatter)*(.6+.4*rnd.z);
        off += normal*(sin(3.8*life+phi+.6*time)*.38*life);
        path.y += rise*(.42+aura*.95)*(.55+.78*rnd.z);
        path.z += .94*rise*dist;
        float fade = smoothstep(0.,.13,life)*(1.-smoothstep(.38,1.,life));
        size = .74+1.25*key+.62*high;
        alpha = (.21+.8*key)*fade*(.85+1.27*high+.6*band.g);
        if (key>.963) {
          size=5.+11.*rnd.x; type=2.; alpha*=1.68;
        }
      }
    }
    p = path+n*off.x+b*off.y;
    color = plasma(side, hue, heat, aura);
    if (node) color=mix(color,vec3(.93,.96,1.),.59);
    float journey=fract(flight+.065);
    float flare=0.;
    if (taiji.x>.001) {
      for(int j=0;j<6;j++) {
        float lag=surges[j].x-journey;
        flare+=surges[j].y*(1.-smoothstep(.0,.046,abs(lag-.014)));
      }
      flare=min(1.35,flare)*taiji.x;
      p=mix(p,path,.29*min(flare,1.));
      color=mix(color,plasma(side,.86,.97,aura),.36*flare);
      alpha*=1.+.87*flare;
      size*=1.+.14*flare;
    }
    if (taiji.x>.001 && abs(path.x)<3.38) {
      // 沿鱼尾的切线汇入圆周。两条外环的流向分别对应上方入口和下方出口。
      float d=abs(path.x);
      float pole=sign(x*y);
      float reach=taiji.x*(1.-smoothstep(.92,2.64,d));
      float turn=square(1.-min(1.,d/2.48));
      float theta=step(x,0.)*.5*TAU+sign(y)*.42;
      theta+=turn*(1.03+.16*taiji.w+.33*family.y)-taiji.y;
      theta+=turn*.2*sin(2.*theta);
      float ribbon=2.*family.y-1.;
      float swirl=.035*sin(taiji.z*1.7+2.*theta+ribbon);
      float radius=.966+swirl+.082*d*d+.052*ribbon;
      vec3 inlet=tide*vec3(radius*vec2(cos(theta),sin(theta)),.09*ribbon+.062*pole);
      float fan=ember ? .85 : veil ? .46 : .21;
      vec3 stream=inlet+fan*(p-path);
      p=mix(p,stream,reach);
      float tip=pow(abs(sin(theta)),10.);
      vec3 tint=plasma(.5-.5*cos(theta),.84,.46+.26*tip,aura);
      color=mix(color,tint,reach*turn);
      float fade=smoothstep(.065,1.21,d);
      float weight=filament ? .61 : veil ? .53 : 1.;
      float power=mix(1.,fade*weight*(1.+.47*tip+.4*taiji.w),reach);
      // 一部分光丝从外环进入鱼眼，再沿真实的鱼身截面游到尾尖并接入另一翼。
      bool bridge=node || tracer || (filament && lane%4==1) || (veil && lane%5==2);
      float transit=fract(journey+.07);
      if(bridge && transit<.27) {
        float t=clamp((transit-.07)/.13,0.,1.);
        float handoff=smoothstep(0.,.07,transit)*(1.-smoothstep(.2,.27,transit));
        float orient=sign(y);
        float a=sin(t*3.14159)*(.64*ribbon+.36*sin(t*8.+taiji.z+family.x));
        float normal=sign((camera*tide[2]).z);
        vec3 backbone=body((1.+2.*t)/3.,vec2(sin(a),cos(a)*normal),taiji.z,taiji.w);
        backbone.z*=smoothstep(.0,.23,t);
        backbone.xy*=orient;
        vec3 anchor=tide*backbone;
        vec3 axis=normalize(tide[2]);
        vec3 curl=cross(axis,anchor-p);
        float sweep=handoff*(1.-handoff);
        vec3 transfer=mix(p,anchor,handoff)+curl*(sweep*(1.87+.34*ribbon));
        // 出射段沿圆周外侧绕行，避免抄近路穿过另一条鱼的腹部。
        if(transit>.20) {
          vec3 radial=transfer-axis*dot(axis,transfer);
          float r=length(radial);
          transfer+=radial*max(0.,length(tide[0])*.987-r)/max(r,.01)*smoothstep(0.,.083,sweep);
        }
        p=mix(p,transfer,taiji.x);
        float dye=mix(step(0.,y),step(y,0.),smoothstep(.0,.81,t));
        vec3 light=plasma(dye,.8,.46+min(.49,flare*.43),aura);
        color=mix(color,light,taiji.x*handoff*(node ? .42 : .9));
        float gain=node ? 1.29 : tracer ? .34 : filament ? mix(.26,1.83,aura) : .126;
        power=mix(power,gain,taiji.x*handoff);
        if (!node) power*=1.-2.38*sweep*taiji.x;
      }
      alpha*=power;
    }
    if (clock.z>.001 && abs(path.x)<2.68) {
      float d=abs(path.x);
      float near=clock.z*(1.-smoothstep(.46,2.65,d));
      float focus=near*(1.-smoothstep(.58,1.42,d));
      float exitBeam=1.-smoothstep(-.54,.0,path.x*y);
      float wavelength=family.x*2.-1.;
      // 从上方进入的光流集中到晶面，出射的光流沿不同角度展开。
      float fan=exitBeam*smoothstep(.19,1.3,d)*near;
      float spread=filament || node || tracer ? .13 : veil ? .34 : .77;
      vec3 inside=vec3(path.x,.61*path.x*y,.4*path.z)+(p-path)*spread;
      p=mix(p,inside,near);
      p.y+=wavelength*fan*(.4+.18*air+.09*sin(travel*.83));
      p.z+=wavelength*fan*.46;
      vec3 spectrumColor=.53+.47*cos(vec3(0.,-2.09,-4.19)+family.x*5.17+.41);
      color=mix(color,spectrumColor,fan*(filament || tracer ? .94 : .66));
      float flash=exp(-square((d-.53)*7.))*focus;
      color=mix(color,vec3(1.),flash*(.22+.18*kick));
      float flux=filament ? mix(.50,2.47,aura) : veil ? .49 : 1.;
      alpha*=mix(1.,flux,focus)*(1.+.65*flash+fan*.71);
    }
    if(binary>.001) {
      float progress=fract(flight+.5*link.x);
      vec2 wave=disturbance(progress);
      float ribbon=node ? 0. : 2.*family.y-1.;
      Route beam=route(progress,x,y,path,strand,ribbon);
      float neck=beam.neck;
      float bow=beam.bow;
      bool wire=filament || tracer || node;
      float spread=beam.width*(1.-.12*wave.x+.155*wave.y);
      vec3 bound=beam.center+(p-path)*spread;
      // 让一股纤维带着上一颗恒星的颜色穿过另一侧，在外圈缠回主束。
      bool carry=(filament || tracer) && mod(strand,22.)<4.;
      if(carry) {
        float source=progress<link.x ? step(0.,y) : step(x,0.);
        beam.dye=mix(source,1.-source,smoothstep(.37,.82,progress));
        float spiral=TAU*(1.62*progress-.061*travel)+.16*ribbon;
        vec3 thread=cos(spiral)*n+sin(spiral)*b;
        float w=.34+.031*mod(strand,4.)+.054*wave.y;
        bound=beam.center+(w*thread+.2*(p-path))*beam.width;
      }
      if (!wire) {
        vec3 bent=gravitate(p,neck*(.48+.19*orbit.z));
        float freedom=veil ? mix(.14,.73,aura) : .88;
        bound=mix(bound,bent,freedom*neck*(.48+.52*family.z));
      }
      p=mix(p,bound,binary);
      float radius=min(length(p-gold.xyz),length(p-ice.xyz));
      float edge=smoothstep(.04,.38,radius);
      float envelope=neck*(1.-edge);
      float heatWave=mix(.32,.18,aura)*wave.x+.064*wave.y;
      float tint=clamp(heat+.054*neck+.06*bow+heatWave,0.,.96);
      if(filament) tint*=1.-.33*neck;
      vec3 hot=plasma(beam.dye,hue,tint,aura);
      if(node) hot=mix(hot,vec3(1.),packet ? .61 : .36);
      color=mix(color,hot,binary);
      float gain=1.+.64*wave.x+.2*wave.y;
      if(filament) {
        gain*=mix(1.,mix(.76,2.18,aura),neck)*(1.-.935*envelope);
        gain*=.93-.36*bow+.16*orbit.z*neck;
        if(carry) gain*=.70;
      } else if (tracer) {
        gain*=(1.-.83*envelope)*(1.-.42*neck);
      } else if (!node) {
        gain*=1.-neck*mix(.75,.815,aura);
        gain*=1.-.77*envelope;
      }
      alpha*=mix(1.,gain,binary);
      size*=1.+binary*(.072*wave.x-.044*neck);
    }
  } else if (layer==9) {
    // 亮点的速度决定星迹长度，颜色记录最近一次经过的星核。
    float lag=float(index)/9.;
    float brightness=hash(uint(gl_InstanceID)+193u);
    vec3 speed=velocity.xyz;
    p=mote.xyz-speed*lag*(.017+.023*brightness);
    float heat=min(1.,.14+.072*length(speed)+.155*orbit.z);
    color=plasma(velocity.w,.78,heat,aura);
    size=1.14+brightness*.87;
    alpha=binary*mote.w*pow(1.-lag,1.65)*(.085+1.11*pow(brightness,4.));
    if(index==0 && brightness>.946) {
      size=7.+11.*key;
      type=2.;
      alpha*=2.4;
    }
  } else {
    float side = float(index/steps);
    float signX = side*2.-1.;
    float band = texture(spectrum,vec2(.16+.59*side,.25)).r;
    float life = layer==7 ? pow(rnd.x,1.1) : 0.;
    vec4 star=mix(gold,ice,side);
    p=star.xyz;
    float partner=mix(ice.w,gold.w,side);
    float charge=star.w+.56*partner+.38*orbit.z+.54*link.y;
    color=plasma(side,.65,.36,aura);
    if (layer==6) {
      type=4.;
      size=(157.-13.*side)*(1.+.034*band+.112*charge);
      alpha=1.04+.36*band+.64*charge;
    } else if(layer==7) {
      p=starTail(side,life);
      float strand=float(index%7);
      float angle = strand*2.39+life*12.+.86*sin(time*1.25+strand);
      float width = (.019+.21*life+.073*life*mid)*(.65+.52*rnd.y);
      p += (cos(angle)*p+sin(angle)*vec3(.223,-.613,.758))*width;
      p += width*(noise3(uid+771u)-.5)*(.25+.61*life);
      color=plasma(side,.77,.16+.52*exp(-life*8.),aura);
      size=.87+1.1*key;
      alpha=(.105+.21*rnd.z)*pow(1.-life,1.11)*(.5+.53*band+.37*min(orbit.y,5.));
    } else {
      float r = .106+.314*pow(rnd.z,1.55);
      float a = rnd.y*TAU+travel*.52/(r+.05)+2.*orbit.x;
      float spiral = .56+.44*cos(2.*a+23.*r-3.*orbit.x);
      r+=.036*spiral+.041*charge;
      vec3 disc = vec3(cos(a),sin(a)*.57,sin(a)*.82)*r;
      float lean = .65*signX+.47*cos(orbit.x);
      p+=vec3(cos(lean)*disc.x+sin(lean)*disc.y,-sin(lean)*disc.x+cos(lean)*disc.y,disc.z);
      p+=vec3(.03,.13,.059)*(noise3(uid+155u)-.5)*(.47+air);
      size=.69+1.25*key;
      alpha=(.10+.46*spiral)*(.71+.4*band+.38*charge)*(1.-rnd.z);
    }
    alpha*=binary;
  }
  vec3 view = camera*p;
  float z = lens.w-view.z;
  float persp = lens.w/max(.2,z);
  vec2 pt = vec2(view.x,view.y*.89)*persp;
  vec2 pos = lens.xy+pt*lens.z;
  gl_Position = vec4(2.*pos/screen-1.,0.,1.);
  float pixel = clamp(lens.z/110.,.41,2.85)*clamp(persp,.5,2.35);
  float sz = size*pixel;
  float diameter = clamp(sz,1.64,type==4.?480.:92.);
  gl_PointSize = diameter;
  float coverage = min(1.24,sz/diameter);
  if (layer==0) coverage=max(.68,coverage);
  if (layer==1) coverage=max(coverage,.66);
  float attenuation = smoothstep(.12,1.7,z)*clamp(.98+.105*view.z,.33,1.35);
  radiance = color*(alpha * coverage*coverage * config.z * attenuation);
  if (layer==2 || layer==3 || layer>=7) radiance /= config.w;
  if (alpha<.0001 || z<=.1) gl_Position=vec4(3.,3.,0.,1.);
}
`,at=`#version 300 es
precision highp float;
in vec3 radiance;
in float type;
out vec4 ink;
void main(){
  float a=1.;
  {
    vec2 p=2.*gl_PointCoord-1.;
    float q=dot(p,p);
    if(q>1.) discard;
    if(type==4.) {
      float r=sqrt(q);
      float spikes=exp(-abs(p.y)*173.-abs(p.x)*4.)+.34*exp(-abs(p.x)*205.-abs(p.y)*5.);
      float rays=.68+.32*pow(abs(cos(atan(p.y,p.x)*13.)),5.);
      float halo=.85*exp(-6.9*r)*rays+.11*exp(-3.*r)+.8*spikes;
      float star=7.*(1.-smoothstep(.071,.098,r))+.82*exp(-q*93.);
      vec3 heat=mix(radiance,vec3(max(max(radiance.r,radiance.g),radiance.b)),.87);
      ink=vec4((heat*star+radiance*halo)*(1.-q),1.);
      return;
    }
    if (type==1.) a=exp(-4.3*q)*(1.-q);
    else if (type==2.) {
      float d=sqrt(q);
      float flare=exp(-abs(p.y)*113.-abs(p.x)*3.4)+.46*exp(-abs(p.x)*146.-abs(p.y)*6.);
      a=(exp(-190.*q)*1.2+exp(-7.5*d)*.35+.7*flare)*(1.-q);
    } else a=(1.-q)*(1.-q);
  }
  ink=vec4(a*radiance,1.);
}
`,it=`#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D sceneTex, b1, b2, b3, b4, b5, b6;
uniform vec2 screen;
uniform vec4 config;
uniform vec4 lens;
uniform mat3 camera;
uniform vec4 clock;
uniform vec4 sound;
out vec4 color;

// 用凸多面体的各个切面裁剪视线，得到进出晶体的两处交点。
struct Hit {
  float enter; float leave; float edge; float farEdge;
  vec3 n; vec3 back;
};
void plane(inout Hit hit, vec3 ro, vec3 rd, vec3 normal, float h) {
  float d=dot(normal,rd);
  float t=(h-dot(ro,normal))/(abs(d)<.00001 ? .00001 : d);
  if (d<0.) {
    if(t>hit.enter) {
      hit.edge=hit.enter; hit.enter=t; hit.n=normal;
    } else hit.edge=max(hit.edge,t);
  } else {
    if(t<hit.leave) {
      hit.farEdge=hit.leave; hit.leave=t; hit.back=normal;
    } else hit.farEdge=min(hit.farEdge,t);
  }
}
Hit traceGem(vec3 ro,vec3 rd) {
  Hit hit=Hit(-1e4,1e4,-1e4,1e4,vec3(0.),vec3(0.));
  // 两圈五边形错开 36 度。围绕腰部的十个三角面把两端的光分成不同色束。
  for(int i=0;i<10;i++) {
    float a=.628318531*float(i);
    float signY=i%2==0 ? 1. : -1.;
    vec3 face=vec3(cos(a),0.,sin(a));
    plane(hit,ro,rd,face+vec3(0.,.218*signY,0.),.597);
    plane(hit,ro,rd,face+vec3(0.,.662*signY,0.),.726);
  }
  return hit;
}
vec3 illumination(vec3 dir,vec3 pos,vec3 left,vec3 right) {
  vec3 tint=mix(left,right,smoothstep(-.16,.16,dir.x));
  vec3 sky=mix(vec3(.034,.009,.21),vec3(.008,.073,.17),config.x);
  float a=abs(dir.y+.53*dir.x+.21*pos.y-.18*pos.x);
  float b=abs(dir.x-.33*dir.z+.53*pos.x);
  float c=dot(dir,normalize(vec3(-.4,.75,.45)));
  float ribbon=1.64*exp(-a*15.)+.69*exp(-b*18.);
  float white=1.73*exp(-a*135.)+.83*exp(-b*124.)+pow(max(c,0.),38.)*2.;
  return tint*(.006+.11*max(0.,dir.y)+ribbon)+sky*abs(dir.z)+vec3(white);
}
float glint(vec2 p,vec3 tip) {
  vec2 delta=abs(p-tip.xy*vec2(1.,.89)*lens.w/(lens.w-tip.z));
  float rays=exp(-delta.x*11.-delta.y*280.)+.48*exp(-delta.x*320.-delta.y*20.);
  return 2.33*rays+1.49*exp(-length(delta)*27.);
}
vec3 crystal(vec2 p,vec3 background,float amount) {
  float size=.75+.185*amount+.04*sound.x+.032*sound.w;
  float turn=clock.y*.343+.26;
  float lean=.19*sin(clock.x*.37)+.205;
  float pitch=.3*cos(clock.x*.28)+.115;
  float c=cos(turn),s=sin(turn);
  mat3 rotor=mat3(c,0.,-s,0.,1.,0.,s,0.,c);
  c=cos(lean);s=sin(lean);
  mat3 tilt=mat3(c,s,0.,-s,c,0.,0.,0.,1.);
  c=cos(pitch);s=sin(pitch);
  mat3 pitchAxis=mat3(1.,0.,0.,0.,c,s,0.,-s,c);
  mat3 pose=camera*tilt*pitchAxis*rotor;
  vec3 left=mix(vec3(1.,.023,.147),vec3(1.,.42,.038),config.x);
  vec3 right=mix(vec3(.009,.37,1.),vec3(.001,.91,.75),config.x);
  vec3 tip=pose[1]*(size*.726/.662);
  float flash=.53+.47*cos(turn*5.+pitch);
  vec3 gleam=glint(p,tip)*(.26+flash)*mix(right,vec3(1.),.52)
            +glint(p,-tip)*(1.26-flash)*mix(left,vec3(1.),.52);
  gleam*=1.+clock.w;
  vec3 eye=transpose(pose)*vec3(0.,0.,lens.w/size);
  vec3 ray=transpose(pose)*normalize(vec3(p.x,p.y/.89,-lens.w));
  Hit first=traceGem(eye,ray);
  float gap=first.enter-first.leave;
  if (gap>0.) return background+amount*gleam;
  vec3 front=eye+first.enter*ray;
  vec3 n=normalize(first.n);
  vec3 bounce=illumination(pose*reflect(ray,n),pose*front,left,right);
  vec3 rd=refract(ray,n,1./1.54);
  vec3 ro=front;
  vec3 facets=vec3(.006,.008,.026);
  float energy=1.;
  // 全反射的光线继续追踪下一个切面，出射光线读取同一帧的粒子纹理。
  for(int j=0;j<4;j++) {
    Hit inside=traceGem(ro,rd);
    vec3 crossPoint=ro+rd*inside.leave;
    vec3 facet=normalize(inside.back);
    vec3 outRay=refract(rd,-facet,1.54);
    vec3 mirrorRay=reflect(rd,facet);
    bool tir=dot(outRay,outRay)<.001;
    vec3 lightDir=pose*(tir?mirrorRay:outRay);
    vec3 exitPoint=pose*crossPoint;
    vec3 tint=mix(left,right,smoothstep(-.19,.19,lightDir.x));
    float internal=exp(-abs(inside.farEdge-inside.leave)*lens.z*.91);
    float weight=tir?.115:.84;
    vec2 optics=exitPoint.xy*size+.86*lightDir.xy;
    vec2 pixel=lens.z/screen;
    vec2 coord=uv+(optics-p)*pixel;
    vec2 shift=(.022+.014*float(j))*lightDir.xy*pixel;
    vec3 through=vec3(texture(sceneTex,coord+shift).r,texture(sceneTex,coord).g,
                      texture(sceneTex,coord-shift).b)/config.z;
    through+=.29*texture(b3,coord).rgb/config.z;
    vec3 env=illumination(lightDir,exitPoint,left,right);
    float caustic=exp(-abs(dot(exitPoint.xy,normalize(lightDir.xy+vec2(.0001)))-.42)*32.);
    facets+=energy*(weight*(.74*through+.8*env)+(.55*internal+.36*caustic)*tint);
    rd=mirrorRay;
    ro=crossPoint-.0001*facet;
    energy*=tir?.84:.22;
    if(energy<.045)break;
  }
  float fresnel=pow(clamp(1.+dot(n,ray),0.,1.),3.);
  float lines=exp(-abs(first.enter-first.edge)*lens.z*3.22);
  float edge=exp(gap*lens.z*1.09);
  vec3 foil=mix(left,right,smoothstep(-.33,.33,p.x));
  vec3 tint=mix(left,right,smoothstep(-.22,.22,(pose*n).x));
  facets+=bounce*(.17+1.48*fresnel)+tint*(.014+.29*fresnel)+background*.032;
  facets+=mix(foil,vec3(1.),.68)*(lines*1.2+edge*2.62)*(1.+.72*clock.w);
  return mix(background,facets+gleam,amount);
}
void main() {
  vec2 p=(uv*screen-lens.xy)/lens.z;
  float aura=config.x;
  vec3 sharp=texture(sceneTex,uv).rgb;
  vec3 light=.17*texture(b1,uv).rgb+.23*texture(b2,uv).rgb+.29*texture(b3,uv).rgb
    +.36*texture(b4,uv).rgb+.29*texture(b5,uv).rgb+.31*texture(b6,uv).rgb;
  vec3 hdr=(1.25*sharp+light*mix(.82,.96,aura))/config.z;
  if (clock.z>.001 && dot(p,p)<1.62) hdr=crystal(p,hdr,clock.z);
  vec3 cool=mix(vec3(.018,.11,.31),vec3(.011,.175,.16),aura);
  vec3 warm=mix(vec3(.27,.035,.062),vec3(.29,.126,.036),aura);
  vec3 sky=vec3(.0024,.0048,.011);
  sky+=mix(warm,cool,smoothstep(-1.,1.,p.x))*.102*exp(-dot(p,p)*.046-abs(p.y)*.26);
  float luma=dot(hdr,vec3(.26,.59,.15));
  hdr=max(vec3(0.),mix(vec3(luma),hdr,1.073));
  vec3 mapped=1.-exp(-hdr*1.045);
  mapped=pow(mapped,vec3(.84));
  float vignette=1.-.46*smoothstep(.37,.79,length(uv-.5));
  color=vec4(vignette*(mapped+sky),1.);
}
`,ot=`#version 300 es
precision highp float;
precision highp int;
uniform mat3 camera, tide;
uniform vec4 taiji, sound, config, lens;
uniform vec2 screen;
uniform int layer, steps;
out vec3 position;
out vec4 path;
out vec4 grain;
const float TAU=6.28318530718;

float hash(uint x) {
  x^=x>>16;
  x*=0x7feb352du;
  x^=x>>15;
  x*=0x846ca68bu;
  x^=x>>16;
  return float(x)*(1./4294967296.);
}

vec3 body(float u,vec2 section,float time,float beat);

void main() {
  int i=gl_VertexID;
  int ring=gl_InstanceID;
  float side=float(ring%2);
  float u=0.,theta=0.,radius=1.,size=1.,alpha=1.,hot=0.;
  float time=taiji.z, beat=taiji.w;
  uint id=uint(i+ring*129833+layer*424521);
  vec3 rnd=vec3(hash(id),hash(id+7313u),hash(id+773017u));
  uint lane=uint(ring/2+19*layer);
  float seed=hash(lane+9317u);
  float phase=TAU*hash(lane+17u);
  float f=(float(i)+.5)/float(steps);
  float spark=0.;
  vec3 p;
  if (layer==0) {
    // 相邻截面共用三角形顶点，旋转到侧面时可以看到透光的鱼腹。
    u=float(i/2)/float(steps);
    theta=TAU*float(ring/2+i%2)/96.;
  } else if (layer==1) {
    // 体内星尘沿尾部向鱼头游动，越接近表面，星尘越密。
    u=fract(rnd.x-time*(.09+.065*rnd.y));
    theta=TAU*rnd.z+.63*sin(7.*u+time*1.06+3.*rnd.y);
    radius=.98-.84*pow(rnd.y,3.2);
    float fleck=hash(id+945u);
    float glint=pow(fleck,9.);
    size=.72+1.08*fleck+.36*sound.z;
    float filament=.18+.82*pow(.5+.5*cos(14.*theta+14.*u+time*1.7),2.);
    alpha=(.092+.79*glint)*filament*(.82+.27*sound.y+.44*beat);
    hot=.18+.7*glint;
    if (fleck>.9975) {
      size=6.+13.*rnd.z;
      spark=1.;
      alpha*=1.6;
    }
  } else if (layer==2) {
    // 光丝在椭圆截面上扭转。每股光丝有不同的深度和行进速度。
    u=f;
    theta=phase+.48*sin(7.*u+time*.95+phase)+.19*cos(14.*u+2.*phase+time*1.4)
        +(.69+.48*seed)*u*u+.32*beat*sin(5.*u+phase);
    radius=.86+.17*seed+.033*sin(16.*u+time*1.72+phase);
    float flow=fract(u+time*(.25+.11*seed)+phase);
    hot=exp(-flow*32.);
    alpha=(.056+.31*seed)*(.57+.43*sin(11.*u+phase+time*1.4))+.31*hot;
    size=1.54+.38*seed+.6*hot;
  } else if (layer==3) {
    u=f;
    float edge=float((ring/2)%2);
    float gap=float(ring/4);
    theta=.5*TAU*edge+.034*gap*sin(10.*u+phase+time);
    radius=1.+gap*(.017*sin(16.*u+phase+time*1.4)+.009);
    hot=.36+.64*pow(.5+.5*sin(17.*u+time*2.43+edge),4.);
    alpha=(.16+.17*hot)/(1.+gap*.87);
    size=1.62+.3*hot;
  }
  if (layer<4) {
    p=body(u,vec2(cos(theta),sin(theta))*radius,time,beat);
    if (layer>0) {
      float area=smoothstep(.004,.245,u)*(1.-smoothstep(.55,.997,u));
      alpha*=layer==3 ? .44+.56*area : pow(area,.73);
      if (layer==1) p+=(vec3(rnd.y,rnd.z,rnd.x)-.5)*.021;
    }
  } else if (layer==4 || layer==6) {
    // 从尾尖散开的轻纱。较远的微粒沿外缘延伸，并逐渐融入两翼。
    bool line=layer==6;
    u=line ? f : fract(rnd.x+time*(.085+.082*seed));
    float t=.59+u*(.68+.28*seed);
    theta=(.5-.75*t)*TAU;
    float wave=sin(6.*u+phase+time*1.78);
    float w=.018+u*(.08+.12*seed+.22*u);
    radius=1.+u*(.08+.23*seed)+w*(.68*wave+.4*beat);
    if(!line) radius+=w*(rnd.y-.5)*1.34;
    float depth=.055+.24*u*cos(6.*u+phase+time)+(line ? 0. : 1.5*w*(rnd.z-.5));
    p=vec3(radius*vec2(cos(theta),sin(theta)),depth);
    vec3 spine=body(min(t,1.),vec2(.99,0.),time,beat);
    p=mix(spine,p,smoothstep(0.,.34,u));
    float fade=smoothstep(.053,.31,u)*pow(1.-u,1.69);
    hot=line ? pow(.5+.5*sin(time*3.2+phase-13.*u),3.) : pow(rnd.z,4.);
    size=line ? 1.45+.47*hot : .76+1.22*rnd.z;
    alpha=fade*(line ? .16+.22*hot : .13+.63*hot);
    if (!line && rnd.z>.995) {size=12.;spark=1.;}
  } else {
    p=vec3(0.,.5,0.);
  }
  p.xy*=1.-2.*side;
  mat3 pose=camera*tide;
  position=pose*p;
  float perspective=lens.w/(lens.w-position.z);
  vec2 pixel=lens.xy+position.xy*vec2(1.,.89)*perspective*lens.z;
  gl_Position=vec4(pixel/screen*2.-1.,0.,1.);
  float scale=clamp(lens.z/110.,.42,3.2)*perspective;
  float diameter=clamp(size*scale,1.52,62.);
  float coverage=min(1.,size*scale/diameter);
  if (layer==5) {
    diameter=.53*length(pose[0])*lens.z*perspective;
    alpha=smoothstep(.035,.43,abs(normalize(pose[2]).z));
  } else if (layer>0) {
    alpha*=coverage*coverage*(.78+.38*smoothstep(-.34,.34,position.z));
    if (layer==1 || layer==4) alpha/=config.w;
  }
  gl_PointSize=diameter;
  float toEye=length(position.xy-pose[1].xy*(.5-side))/length(pose[0]);
  if (layer!=5) alpha*=smoothstep(.069,.201,toEye);
  path=vec4(u,theta,side,toEye);
  grain=vec4(alpha,hot,spark,radius);
}
`,st=`#version 300 es
precision highp float;
precision highp int;
uniform vec4 config,taiji,sound;
uniform vec2 surges[6];
uniform int layer;
in vec3 position;
in vec4 path;
in vec4 grain;
out vec4 ink;
const float TAU=6.28318530718;

vec3 pigment(float side,float light) {
  vec3 fire=mix(vec3(1.,.028,.043),vec3(1.,.39,.033),config.x);
  vec3 frost=mix(vec3(.014,.17,.94),vec3(.008,.54,.46),config.x);
  vec3 silk=mix(vec3(1.,.58,.44),vec3(1.,.92,.61),config.x);
  vec3 ice=mix(vec3(.28,.87,1.),vec3(.27,1.,.84),config.x);
  return mix(mix(fire,frost,side),mix(silk,ice,side),clamp(light,0.,1.));
}

void main() {
  float u=path.x, theta=path.y, side=path.z;
  float time=taiji.z, beat=taiji.w;
  float flow=TAU*u*1.63+time*2.88;
  float wave=pow(.5+.5*cos(flow),5.);
  float crest=0.;
  for(int j=0;j<6;j++) {
    float distanceToTail=surges[j].x-.195*(u-.333333);
    crest+=surges[j].y*(1.-smoothstep(0.,.043,abs(distanceToTail)));
  }
  vec3 color;
  float opacity=0.;
  if (layer==0) {
    vec3 n=normalize(cross(dFdx(position),dFdy(position)));
    if (n.z<0.) n=-n;
    float fresnel=pow(1.-clamp(n.z,0.,1.),2.18);
    float soft=max(0.,dot(n,normalize(vec3(-.53,.68,.49))));
    float reflectance=pow(max(0.,dot(n,normalize(vec3(-.39,.43,.82)))),18.);
    float seam=theta+.31*sin(flow*.52+theta)+.24*cos(12.*u+time+2.*theta);
    float threads=.5+.5*sin(27.*seam+4.*sin(seam*8.+time+5.*u));
    float silk=.5+.5*sin(8.*seam+2.*cos(12.*u+theta)+time);
    float intensity=.023+.077*soft+.15*reflectance+.28*fresnel+.091*silk*silk+.026*threads;
    float nearEye=smoothstep(.075,.23,path.w);
    float face=.42+.58*smoothstep(-.27,.28,position.z);
    float heat=.05+.45*soft+.4*fresnel+.13*wave;
    color=pigment(side,heat)*intensity*face*mix(1.06,.46,side);
    color*=nearEye*(.82+.26*wave+.14*beat)*(.92-.47*smoothstep(.7,1.,u));
    opacity=.23*face;
  } else if (layer==5) {
    // 两端的星云在鱼眼内旋进，保留一圈暗部，衬托相反颜色的星核。
    vec2 p=vec2(2.,-2.)*(gl_PointCoord-.5);
    float r=length(p);
    if(r>1.) discard;
    float radius=.4+.045*beat;
    vec2 q=p/radius;
    float d=length(q);
    float z=sqrt(max(0.,1.-d*d));
    float a=atan(q.y,q.x);
    float swirl=pow(.5+.5*sin(4.*a+14.*d-time*3.),3.);
    float rim=exp(-abs(1.-d)*25.);
    float glow=exp(-d*d*4.5);
    float rays=exp(-abs(q.y)*64.-abs(q.x)*1.9)+.37*exp(-abs(q.x)*76.-abs(q.y)*3.);
    vec3 jewel=pigment(1.-side,.13+.72*glow);
    color=jewel*(.86*z*z+.9*rim+2.27*glow+.5*swirl*exp(-abs(d-.89)*3.));
    color+=vec3(1.,.97,.88)*(3.9*exp(-d*d*24.)+.96*rays);
    color*=.98+.43*beat;
    opacity=1.-smoothstep(1.07,2.28,d);
    opacity*=grain.x;
    color*=grain.x;
  } else {
    vec2 p=gl_PointCoord*2.-1.;
    float r2=dot(p,p);
    if(r2>=1.) discard;
    float dotLight=(1.-r2)*(1.-r2);
    if (grain.z>.5) {
      float spike=exp(-abs(p.x)*6.-abs(p.y)*88.)+.52*exp(-abs(p.x)*96.-abs(p.y)*7.);
      dotLight=exp(-97.*r2)*2.6+exp(-7.*sqrt(r2))+.87*spike;
    }
    float heat=.23+.75*grain.y+.17*wave;
    if (layer==3) heat=.6+.27*grain.y;
    color=pigment(side,heat)*dotLight*grain.x*(.78+.47*wave+.22*beat);
    color*=mix(1.08,.84,side);
  }
  if(layer!=5) color*=1.+.54*min(1.,crest);
  ink=vec4(color*config.z,opacity)*taiji.x;
}
`,Le=`// 头部是半椭球，后半段在两条相切圆弧之间逐渐收窄。外圈光丝沿相同截面穿过阴阳鱼。
vec3 body(float u,vec2 section,float time,float beat) {
  float a=(.75*u-.25)*TAU;
  vec2 center,across;
  float r,z;
  if (a<0.) {
    center=vec2(.478*sin(a),.5);
    across=vec2(0.,1.);
    r=.472*cos(a);
    z=.355*cos(a);
  } else {
    float w=cos(.5*a);
    center=vec2(.75*sin(a),.75*cos(a)-.25);
    across=vec2(sin(.5*a),w);
    r=.472*w;
    z=.355*pow(max(0.,w),1.78);
  }
  float flex=smoothstep(.31,1.,u);
  float ripple=sin(14.*u+time*2.13)+.44*sin(21.*u+time*3.6);
  float wave=(.016+.028*beat)*ripple*flex;
  float depth=.11*flex*sin(8.*u+time*2.12)+.034*flex*ripple;
  center+=wave*across;
  vec2 q=center+across*r*section.x-vec2(0.,.5);
  float spiral=(1.-smoothstep(.052,.545,length(q)))*(2.24+.37*sin(1.87*time)+.55*beat);
  q=mat2(cos(spiral),sin(spiral),-sin(spiral),cos(spiral))*q;
  return vec3(q+vec2(0.,.5),depth+z*section.y*(1.+.1*beat));
}
`;function Re(e,t){const{prog:i,vs:a,fs:n,name:o}=t;if(!e.getProgramParameter(i,e.LINK_STATUS))throw new Error([o,e.getShaderInfoLog(a),e.getShaderInfoLog(n),e.getProgramInfoLog(i)].join(" "));e.deleteShader(a),e.deleteShader(n);const s={};for(let r=0;r<e.getProgramParameter(i,e.ACTIVE_UNIFORMS);r++){const u=e.getActiveUniform(i,r).name;s[u]=e.getUniformLocation(i,u)}return{prog:i,uniforms:s}}function rt(e,t,i,a){const n=Math.cos(e),o=Math.sin(e),s=Math.cos(t),r=Math.sin(t),u=Math.cos(i),p=Math.sin(i);a.set([n*u-o*r*p,n*p+o*r*u,-o*s,-s*p,s*u,r,o*u+n*r*p,o*p-n*r*u,n*s])}function De(e){const t=e.canvas,i=new tt(t,"standalone",e),a=ee(e,nt+`
`+Le,at,"粒子"),n=ee(e,ze,it,"合成"),o=ee(e,ot+`
`+Le,st,"太极"),s=t.clientWidth<690?.58:1,r=new Float32Array(9),u=new Float32Array(4),p=new Float32Array(300),F=p.subarray(0,6),S=new Float32Array(3),M=Re(e,a),g=Re(e,n),U=Re(e,o),w=new Float32Array(3);if(!i.checkReady(!0))throw Error("无法编译正无穷着色器");const j=e.createVertexArray(),z=e.createBuffer(),k=e.createVertexArray();e.bindVertexArray(k),e.bindBuffer(e.ARRAY_BUFFER,z);for(let c=0;c<2;c++)e.enableVertexAttribArray(c),e.vertexAttribPointer(c,4,e.FLOAT,!1,32,c*16),e.vertexAttribDivisor(c,1);e.bindVertexArray(j);const D=e.createTexture();e.bindTexture(e.TEXTURE_2D,D),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.texStorage2D(e.TEXTURE_2D,1,e.RGBA8,64,2);const _=["sceneTex","b1","b2","b3","b4","b5","b6"];function P(c,l,h){e.activeTexture(e.TEXTURE0+l),e.bindTexture(e.TEXTURE_2D,c),e.uniform1i(h,l)}function m(c,l,h){const x=t.width,A=t.height;if(e.uniform2f(c.screen,x,A),e.uniform4fv(c.lens,u),e.uniform4f(c.config,l.aura,l.binary,i.hdr?1:.33,s),e.uniformMatrix3fv(c.camera,!1,r),e.uniform4fv(c.sound,h.energy),c.clock&&e.uniform4f(c.clock,h.time,h.travel,l.prism,h.impulses[2]),c.taiji){const d=h.fish;d?(e.uniformMatrix3fv(c.tide,!1,d.frame),e.uniform4f(c.taiji,l.taiji,d.angle,d.current,d.light),e.uniform2fv(c["surges[0]"],d.pulses)):e.uniform4f(c.taiji,0,0,0,0)}}function R(c,l){const[h,x,A]=c,d=r,y=d[2]*h+d[5]*x+d[8]*A,T=u[2]*u[3]/(u[3]-y);p[l]=(u[0]+T*(d[0]*h+d[3]*x+d[6]*A))/t.width,p[l+1]=1-(u[1]+T*.89*(d[1]*h+d[4]*x+d[7]*A))/t.height,p[l+2]=.32*T/t.width}function E(c,l,h=1,x=e.POINTS){e.uniform1i(M.uniforms.layer,c),e.uniform1i(M.uniforms.steps,h),e.drawArrays(x,0,l*h)}function v(c,l){const h=U.uniforms,x=l.fish.frame;e.useProgram(U.prog),e.bindVertexArray(j),m(h,c,l),e.blendFunc(e.ONE,e.ONE_MINUS_SRC_ALPHA),e.uniform1i(h.layer,0),e.uniform1i(h.steps,184),e.drawArraysInstanced(e.TRIANGLE_STRIP,0,370,192);const A=(d,y,T)=>{e.uniform1i(h.layer,d),e.uniform1i(h.steps,T),e.drawArraysInstanced(e.POINTS,0,T,y*2)};if(A(1,1,Math.round(55700*s)),A(2,56,620),A(3,8,810),A(4,20,Math.round(780*s)),A(6,14,690),A(5,1,1),c.taiji>.5){for(let d=0;d<2;d++){for(let y=0;y<3;y++)w[y]=x[3+y]*(.5-d);R(w,d*3)}for(let d=0;d<98;d++){const y=.224+.682*(d%49)/48,T=Math.PI*(.435+y+Math.floor(d/49)),C=Math.cos(T),q=Math.sin(2*T);S[0]=4.6*C,S[1]=1.95*q,S[2]=1.8*q*C;const H=6+3*d;R(S,H),p[H+2]=y}}}function B(c,l){const{width:h,height:x}=t,A=[1,9,18,27,36,49,64];let d=-1,y=0;for(let T=0;T<6;T++){let C=0;for(let q=A[T];q<A[T+1];q++)C=Math.max(C,l.drive[q*4]);i.hot[T]=C/255,C>d&&(y=T,d=C)}i.flash=l.energy[3],i.scenePass(h,x,{style:c.kind,ambient:!c.playing,activeStageIdx:y,timeSec:l.classicTime,yaw:c.yaw,pitch:c.pitch,zoom:9.65,focal:Math.min(h/10.1,x/5.4)*7.5*c.zoom}),i.passBloom(),i.composite(!1,c.kind)}return function(l,h){const{width:x,height:A}=t;if(i.resize(x,A),l.classic)return B(l,h);e.bindFramebuffer(e.FRAMEBUFFER,i.scene.fbo),e.viewport(0,0,x,A),e.clearColor(0,0,0,1),e.clear(e.COLOR_BUFFER_BIT),e.enable(e.BLEND),e.blendFunc(e.ONE,e.ONE),e.bindVertexArray(j),e.useProgram(M.prog);const d=M.uniforms;rt(l.yaw,l.pitch,l.roll,r),u[0]=l.x*x,u[1]=l.y*A,u[2]=l.scale*(1+.017*h.energy[0]+.012*h.energy[3]),u[3]=14/Math.max(1e-4,1-l.taiji),m(d,l,h);const y=h.pair;e.uniform4fv(d.gold,y.gold),e.uniform4fv(d.ice,y.ice),e.uniform4f(d.orbit,y.phase,y.speed,y.pressure,y.fraction);const T=l.binary>.001;if(T&&(e.uniform3fv(d["wake[0]"],y.trail),e.uniform2fv(d["packets[0]"],y.packets),e.uniform2f(d.link,y.crossing,y.exchange)),P(D,0,d.spectrum),e.texSubImage2D(e.TEXTURE_2D,0,0,0,64,2,e.RGBA,e.UNSIGNED_BYTE,h.drive),E(0,9300),E(1,44,(T||h.fish)&&s===1?5800:2900),E(2,48,Math.round(6140*s)),E(3,33,Math.round(1750*s)),E(4,T?57:38,217),E(5,T||h.fish?6+y.packets.length:6),T&&(E(6,2),E(7,2,Math.round(15800*s)),E(8,2,Math.round(7300*s)),e.bindVertexArray(k),e.bindBuffer(e.ARRAY_BUFFER,z),e.bufferData(e.ARRAY_BUFFER,y.dust,e.DYNAMIC_DRAW),e.uniform1i(d.layer,9),e.drawArraysInstanced(e.POINTS,0,10,y.dust.length/8)),h.fish&&v(l,h),e.disable(e.BLEND),i.passBloom(),e.bindFramebuffer(e.FRAMEBUFFER,null),e.viewport(0,0,x,A),e.useProgram(g.prog),m(g.uniforms,l,h),P(i.scene.tex,0,g.uniforms.sceneTex),i.targets.forEach(([C],q)=>P(C.tex,q+1,g.uniforms[_[q+1]])),e.drawArrays(e.TRIANGLES,0,3),l.taiji>.5)return p;if(l.binary>.5)return R(y.gold,0),R(y.ice,3),F}}const he=(e,t)=>1-Math.exp(-e/t);function lt(){const e=new Float32Array(64),t=new Float32Array(3).fill(2),i=new Float32Array(3),a=new Float32Array(3),n=new Float32Array(3),o=new Float32Array(256),s=Array.from({length:17},(w,j)=>Math.exp(-.5*((j-8)/3.35)**2)),r=new Uint8Array(512),u=new Float32Array(4);let p=1,F=0,S=0,M=0,g=0;function U(w,j,z,k,D){const _=D?.18:1;for(let m=0;m<3;m++){const R=Math.min(1,k.response*z[m]),E=Math.max(0,R-i[m]);i[m]+=(R-i[m])*he(w,m?.17:.24),u[m]=R*_,t[m]+=w,n[m]*=Math.exp(-w*(m?7.1:5.8)),!D&&E>.048+.09*i[m]&&t[m]>(m?.12:.255)&&(n[m]=Math.min(1,E*4.9+R*.33),t[m]=0),a[m]+=(R-a[m])*he(w,.12+.042*m)}u[3]=n[0];for(let m=0;m<64;m++){const E=Math.min(1,j[m]*k.response/255)-e[m];e[m]+=E*he(w,E>0?.044:.145),r[m*4]=Math.round(255*e[m]*_),r[m*4+1]=Math.min(255,Math.max(0,980*E))*_}for(g+=w;g>=.0125;)g-=.0125,o.copyWithin(4,0,252),o[0]=u[3],o[1]=(.69*a[1]+.31*n[1])*_,o[2]=n[2]*.8+u[2]*.2,o[3]=a[0]*_;for(let m=0;m<64;m++){let R=0,E=0,v=0,B=0,c=0;for(let h=Math.max(0,m-8);h<=Math.min(63,m+8);h++){const x=s[h-m+8];E+=x*o[4*h],v+=x*o[4*h+1],B+=x*o[4*h+2],c+=x*o[4*h+3],R+=x}const l=256+4*m;r[l]=Math.round(255*E/R),r[l+1]=Math.round(255*v/R),r[l+2]=Math.round(255*B/R),r[l+3]=Math.round(255*c/R)}const P=1+1.68*u[0]**2+.58*u[1]+.6*u[3];return p+=(P-p)*he(w,P>p?.28:.89),D||(F+=w,S+=w*p*k.rotation,M+=w*k.rotation*(.95+u[0]*1.5+u[3])),{drive:r,energy:u,ages:t,impulses:n,time:F,travel:S,classicTime:M}}return{advance:U}}const ct=2*Math.PI,Ce=(e,t)=>1-Math.exp(-e/t),ue=1/34,Ne=1.14,Oe=.14;function ft(e){const t=new Float32Array(4),i=new Float32Array(4),a=new Float32Array(108),n=new Float32Array(e*8),o=new Float32Array(12);let s=0,r=10;const u=new Float32Array(e),p=new Float32Array(e);let F=.36,S=.81,M=0,g=0,U=0,w=0,j=374930467;const z=()=>(j=Math.imul(j,1664525)+1013904223>>>0)/4294967296,k={gold:t,ice:i,trail:a,dust:n,packets:o,crossing:Oe,phase:F,speed:S,pressure:g,fraction:0,exchange:0};function D(v,B){v>0&&B>.08&&(o[s]=0,o[s+1]=Math.min(1.32,B),s=(s+2)%o.length);let c=0;for(let l=0;l<o.length;l+=2){if(!o[l+1])continue;const h=o[l]+=v*(.84+.22*U);if(h>1.1){o[l+1]=0;continue}const x=Math.min(h,Math.abs(h-Oe),Math.abs(h-1));c+=o[l+1]*Math.exp(-x*x*860)}k.exchange=Math.min(1,c)}function _(v,B,c,l){const x=v+.095*Math.sin(v)+.0045125*Math.sin(2*v),A=Math.cos(x)-.095,d=.9955*Math.sin(x),y=r<2?Math.sin(12*r)*Math.exp(-3.7*r):0,T=-.822*(1-.078*B-.36*y);c[l]=(.94*A-.259*d)*T,c[l+1]=(.342*A+.713*d)*T,c[l+2]=.652*d*T}function P(){_(F,g,t,0);for(let v=0;v<3;v++)i[v]=-Ne*t[v]}function m(v,B){const c=v*8,l=v%2,h=2*l-1,x=B?.22+2.65*z():1.97+1.06*z(),A=Math.sqrt(1-(x/4.6)**2),d=3.9/4.6*x*A,y=1.12+1.42*z(),T=z()-.5;n[c]=h*x+T*.17,n[c+1]=d+T*.81+.17*(z()-.5),n[c+2]=h*1.8*d*x/8.969999999999999+(z()-.5)*.75,n[c+3]=B?.3:0,n[c+4]=-h*y+(z()-.5)*.62,n[c+5]=-y*(.51+.57*z()),n[c+6]=-h*y*.39+(z()-.5)*.62,n[c+7]=l,p[v]=1.56+1.64*z(),u[v]=B?.17+.44*z():0}function R(v,B){const c=t[0],l=t[1],h=t[2],x=i[0],A=i[1],d=i[2],y=2.28+1.86*g;let T=0,C=0;for(let N=0,I=0;N<e;N++,I+=8){u[N]+=v;const f=n[I],b=n[I+1],X=n[I+2],V=c-f,G=l-b,L=h-X,O=x-f,W=A-b,J=d-X,Y=V*V+G*G+L*L,K=O*O+W*W+J*J,se=f*f+b*b+X*X;if(Y<.023||K<.019){const Q=Y<K?t:i;if(Y<K?T++:C++,z()<.18+.32*g){const Fe=z()-.5,de=-Q[1]+Q[2]*.25+.58*Fe,me=Q[0]-.42*Fe,ve=Q[0]*.62+1.2*Fe,xe=1/Math.sqrt(de*de+me*me+ve*ve+.001),Pe=(4.2+2.8*z()+1.05*g)*xe;n[I]=Q[0]+.18*de*xe,n[I+1]=Q[1]+.18*me*xe,n[I+2]=Q[2]+.18*ve*xe,n[I+3]=1,n[I+4]=de*Pe,n[I+5]=me*Pe,n[I+6]=ve*Pe,n[I+7]=Y<K?0:1,u[N]=.16,p[N]=.6+.42*z()}else m(N,!1);continue}if(u[N]>=p[N]||se>20){m(N,!1);continue}const re=Y+.041,ae=K+.041,ie=y*Ne/(re*Math.sqrt(re)),le=y/(ae*Math.sqrt(ae)),pe=n[I+4]+v*(ie*V+le*O),ce=n[I+5]+v*(ie*G+le*W),Xe=n[I+6]+v*(ie*L+le*J);n[I+4]=pe,n[I+5]=ce,n[I+6]=Xe,n[I]=f+v*pe,n[I+1]=b+v*ce,n[I+2]=X+v*Xe;const Ge=Math.min(Y,K),pt=Math.min(1,u[N]*6,(p[N]-u[N])*3,(20-se)*.18);n[I+3]=pt*(.11+.56/(1+Ge*2.75)+.14*B+.22*g),n[I+7]+=((Y<K?0:1)-n[I+7])*Math.min(1,v*2.35/(.08+Ge))}const q=Math.exp(-v*8.2),H=17/e;t[3]=Math.min(1,t[3]*q+T*H),i[3]=Math.min(1,i[3]*q+C*H)}function E(v,B,c,l,h,x,A=!1){if(h)return k;const d=A?1.32:Math.min(1.16,B*l.response);A&&(r=0),M=Math.min(1.22,M+d);const y=l.rotation,T=Math.max(1,Math.ceil(v*Math.max(1,y)*115)),C=v/T;for(let q=0;q<T;q++){M*=Math.exp(-C/.187),g+=(M-g)*Ce(C,M>g?.031:.082);const H=.81+.62*c[0]**2+.29*c[1];U+=(H-.81-U)*Ce(C,.42),S=.81+U+4.65*g;const N=C*y;F=(F+N*S)%ct,N&&(r+=N,P(),w+=N,w>=ue&&(w-=ue,a.copyWithin(3,0,a.length-3),_(F-S*w,g,a,0)),x&&R(N,c[2]))}return k.phase=F,k.speed=S*y,k.pressure=g,k.fraction=w/ue,D(v*y,x?d:0),k}P();for(let v=0;v<a.length;v+=3)_(F-S*(v/3)*ue,0,a,v);for(let v=0;v<e;v++)m(v,!0);return{advance:E,state:k}}function ht(){const e=new Float32Array(9),t=new Float32Array(12),i={frame:e,pulses:t,angle:-.38,current:0,light:0};let a=0,n=.24,o=0,s=1;function r(u,p,F,S,M,g){const U=S?0:u*F;s+=U,U>0&&(M!==null||g>.19&&s>.31)&&(t[o]=M??0,t[o+1]=M===null?Math.min(1,g):1.42,M===0&&(a=1),o=(o+2)%t.length,s=0),a*=Math.exp(-U*2.85);for(let x=0;x<t.length;x+=2)t[x+1]&&(t[x]+=U*(.61+.12*p.energy[0]),t[x]>=1&&(a=Math.max(a,Math.min(1,t[x+1]*.68)),t[x]-=1,t[x+1]=t[x+1]>1?.85:0));const[w,j]=p.energy,z=p.pair.pressure,k=.24+.39*w*w+.18*j+1.06*z+2.1*a;n+=(k-n)*(1-Math.exp(-u*8)),i.angle=(i.angle+U*n)%(2*Math.PI),i.current+=U*(.87+.72*j+.82*z+1.67*a),i.light=Math.min(1,z+.19*w+a);const D=i.current,_=.23+.16*Math.sin(.48*D+.6),P=.29*Math.cos(.38*D+.53),m=Math.cos(i.angle),R=Math.sin(i.angle),E=Math.cos(P),v=Math.sin(P),B=Math.cos(_),c=Math.sin(_),l=1.32+.036*Math.sin(.86*D)+.045*w+.064*i.light,h=l*1.095;return e[0]=l*(E*m+v*c*R),e[1]=h*B*R,e[2]=l*(-v*m+E*c*R),e[3]=l*(-E*R+v*c*m),e[4]=h*B*m,e[5]=l*(v*R+E*c*m),e[6]=l*v*B,e[7]=-h*c,e[8]=l*E*B,i}return{advance:r}}const oe=(e,t,i)=>Math.min(i,Math.max(t,e)),qe=2*Math.PI,ne=e=>e-Math.round(e/qe)*qe;function ut(e,t,i,a=location.hash.slice(1)){const n=matchMedia("(prefers-reduced-motion: reduce)"),o={response:1,rotation:1,center:"flow",classic:!1,aura:+(document.documentElement.dataset.mode==="aura")},s=t.getContext("webgl2",{powerPreference:"high-performance",alpha:!1,antialias:!1,depth:!1,stencil:!1}),r=document.querySelector("#notice");if(!s)return r.textContent="请在开启硬件加速、支持 WebGL 2 的浏览器中打开。",r.hidden=!1,{reset(){},adjust(){},draw(){}};let u=De(s);const p=lt(),F=ft(e.clientWidth<690?1740:3540),S=ht();let M=0,g=0,U=1,w=0,j=0,z=1,k=0,D=0,_=!1,P=0,m=!1,R=o.aura,E=0,v=+(a==="binary"),B=+(a==="prism"),c=+(a==="taiji");const l=new Map;let h,x=null,A=null;const d=()=>!o.classic&&(o.center==="binary"||o.center==="taiji")&&o.rotation>0&&!n.matches;function y(f,b){if(!h||!d())return null;const X=t.clientWidth,V=t.clientHeight;let G=null;for(let L=0;L<6;L+=3)if(Math.hypot(h[L]*X-f,h[L+1]*V-b)<Math.max(23,h[L+2]*X))return 0;if(o.center==="taiji"){let L=Math.max(20,h[2]*X*1.74);for(let O=6;O<h.length;O+=3){const W=Math.hypot(h[O]*X-f,h[O+1]*V-b);W<L&&(L=W,G=h[O+2])}}return G}function T(){const f=Math.max(1,e.clientWidth),b=Math.max(1,e.clientHeight),X=Math.min(devicePixelRatio||1,2,Math.sqrt(38e5/(f*b)));t.width=Math.round(f*X),t.height=Math.round(b*X)}function C(f){m=f,i.setAttribute("aria-pressed",String(f)),i.title=f?"停止环绕（O）":"自动环绕（O）",k=D=0,_=!0}function q(){C(!1),_=!1,w=M-ne(M),j=g-ne(g),z=1}function H(){const[f,b]=l.values();return Math.hypot(f.x-b.x,f.y-b.y)}function N(f,b){w+=f,j+=b}i.addEventListener("click",()=>m?q():C(!0)),t.onpointerdown=f=>{if(f.button!==0)return;t.setPointerCapture(f.pointerId),A=null;for(const X of l.values())X.tap=null;const b=l.size?null:y(f.offsetX,f.offsetY);l.set(f.pointerId,{x:f.clientX,y:f.clientY,tap:b}),P=performance.now(),k=D=0},t.onpointermove=f=>{const b=l.get(f.pointerId);if(!b){f.pointerType==="mouse"&&(A={x:f.offsetX,y:f.offsetY});return}if(b.tap!==null&&Math.hypot(f.clientX-b.x,f.clientY-b.y)<7)return;b.tap=null;const X=l.size===2?H():0,V=(f.clientX-b.x)*.0052,G=(f.clientY-b.y)*.0048;if(b.x=f.clientX,b.y=f.clientY,X){z=oe(z*H()/X,.48,3.2);return}m&&C(!1),_=!0;const L=performance.now(),O=1e3/Math.max(16,L-P);P=L,N(V,G),k=oe(V*O,-2,2),D=oe(G*O,-1.5,1.5)},t.onpointerleave=()=>{A=null},t.onpointerup=t.onpointercancel=t.onlostpointercapture=f=>{const b=l.get(f.pointerId);f.type==="pointerup"&&b&&b.tap!==null&&Math.hypot(f.clientX-b.x,f.clientY-b.y)<7&&(x=b.tap),l.delete(f.pointerId),performance.now()-P>72&&(k=D=0)},t.ondblclick=q,t.onwheel=f=>{f.ctrlKey||(f.preventDefault(),z=oe(z*Math.exp(-85e-5*f.deltaY),.48,3.2))},t.onkeydown=f=>{const b={ArrowLeft:[-.17,0],ArrowRight:[.17,0],ArrowUp:[0,.17],ArrowDown:[0,-.17]};if(f.key==="Enter"&&d())f.repeat||(x=0);else if(f.key==="Home")q();else if(b[f.key])C(!1),N(...b[f.key]);else return;f.preventDefault()},t.addEventListener("webglcontextlost",f=>{f.preventDefault(),r.textContent="正在恢复图形设备…",r.hidden=!1}),t.addEventListener("webglcontextrestored",()=>{u=De(s),r.hidden=!0}),new ResizeObserver(T).observe(e),T();function I(f,b,X,V,G){if(s.isContextLost())return;const L=n.matches,O=p.advance(f,b,X,o,L),W=L?1:1-Math.exp(-f*12);if(m&&!l.size?N(f*.24,f*.12):!l.size&&!L&&(k*=Math.exp(-f*6),D*=Math.exp(-f*6),N(f*k,f*D)),!_){const ce=o.center==="taiji"&&!o.classic?.22:1;w=w-ne(w)+ce*((o.classic?.24:.049)+.105*Math.sin(O.time*.149)),j=j-ne(j)+ce*((o.classic?.17:.04)+.086*Math.sin(O.time*.217))}M+=(w-M)*W,g+=(j-g)*W,U+=(z-U)*W;const J=L?1:1-Math.exp(-f*7);v+=(+(o.center==="binary")-v)*J,c+=(+(o.center==="taiji")-c)*J;const Y=d()?x:null;O.pair=F.advance(f,G,O.energy,o,L,v>.002&&!o.classic,Y!==null&&o.center==="binary"),c>.001&&!o.classic&&(O.fish=S.advance(f,O,o.rotation,L,o.center==="taiji"?Y:null,G*o.response)),x=null,B+=(+(o.center==="prism")-B)*J,R+=oe(o.aura-R,L?-1:-f*1.08,L?1:f*1.08);const K=document.fullscreenElement&&e.parentElement.classList.contains("immersed");E+=(Number(K)-E)*(L?1:1-Math.exp(-f*4));const{width:se,height:re}=t,ae=se/re<.84,ie=R*R*(3-2*R),le=Math.min(se*(ae?.083:.077+E*.004),re*(.142+.033*E-.015*c*(1-E)))*U,pe=(.016+(ae?.11:.017)*Math.sin(.13*O.time)+.008*ie)*(1-.87*c);h=u({yaw:ne(M),pitch:ne(g),zoom:U,roll:pe,scale:le,x:.5,y:.5+(1-c)*(1-E)*(ae?.033:.047),classic:o.classic,binary:v,prism:B,taiji:c,playing:V,aura:ie,kind:o.aura?"aura":"beam"},O),t.toggleAttribute("data-pulse",!!A&&y(A.x,A.y)!==null)}return{reset:q,draw:I,pulse(){d()&&(x=0)},adjust(f,b){o[f]=b}}}return ye.createScene=ut,Object.defineProperty(ye,Symbol.toStringTag,{value:"Module"}),ye})({});
