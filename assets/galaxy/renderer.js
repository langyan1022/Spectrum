// WebGL point sprites, refracted accretion disk and a multiscale light pass.
function createRenderer(canvas, field, gl) {
  const modern = typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext;
  const hdr = !!(modern && gl.getExtension('EXT_color_buffer_float'));
  const rgba = hdr ? gl.RGBA16F : gl.RGBA,
    storage = hdr ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE;
  const gain = hdr ? 1 : 0.28;
  function shader(type, source) {
    const s = gl.createShader(type);
    let header = 'precision highp float;\n';
    if (modern) {
      header = '#version 300 es\n' + header;
      source = source.replaceAll('texture2D(', 'texture(');
      if (type === gl.VERTEX_SHADER)
        source = source.replaceAll('attribute ', 'in ').replaceAll('varying ', 'out ');
      else {
        header += 'out vec4 outputColor;\n';
        source = source.replaceAll('varying ', 'in ').replaceAll('gl_FragColor', 'outputColor');
      }
    }
    gl.shaderSource(s, header + source);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
    return s;
  }
  function program(vertex, fragment, attributes) {
    const p = gl.createProgram();
    for (const [type, source] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment],
    ]) {
      const s = shader(type, source);
      gl.attachShader(p, s);
      gl.deleteShader(s);
    }
    attributes.forEach((name, i) => gl.bindAttribLocation(p, i, name));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
    const u = {};
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
      const name = gl.getActiveUniform(p, i).name;
      u[name] = gl.getUniformLocation(p, name);
    }
    return { p, u };
  }
  const splats = program(
    `
    attribute vec4 orbit, light, matter;
    uniform vec2 screen,focus;
    uniform float scale, distanceToCore, time, spin, revolution, layer, gain, detail, motion, exposure;
    uniform vec3 audio, pulse, age;
    uniform mat3 camera,colorMap;
    uniform sampler2D forces;
    varying vec3 radiance;
    varying float type;
    mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
    vec3 plane(vec3 pos,float angle,float tilt){
      pos.yz=rot(tilt)*pos.yz;
      pos.xy=rot(angle)*pos.xy;
      return pos;
    }
    void main(){
      float r=orbit.x, a=orbit.y, z=orbit.z, kind=orbit.w;
      float arm=matter.x,seed=matter.y,loose=matter.z,grain=matter.w;
      float opacity=1.,shine=1.;
      type=kind;
      vec3 point;
      float size=light.w;
      vec3 rgb=light.rgb;
      if(layer==3.){
        vec2 xy=r*vec2(cos(a),sin(a));
        xy=rot(.021*time*(z<0.?.027:.19))*xy;
        vec2 parallax=vec2(camera[0].y,camera[1].y)*(.055+.026*z);
        point=vec3(xy+parallax,z);
        shine=(.80+.20*sin(2.*time+31.4*grain))*(1.+audio.z*step(0.,z));
      }else{
        float radial=clamp((r-.09)/1.1,.0,1.);
        vec4 drive=texture2D(forces,vec2(radial,.25));
        float melody=mix(drive.r,drive.g,arm);
        float frequency=mix(.27,.79,radial)+.053*arm+.019*sin(a*3.);
        vec2 band=texture2D(forces,vec2(frequency,.75)).rg*motion;
        float inner=1.-smoothstep(.10,.34,r);
        float hot=drive.b;
        float angle=spin+revolution;
        float drift=.039*sin(time*.28+r*4.+arm*2.);
        float twist=(melody*(.11+.62*r)+band.x*.085*r+drift)*(1.-inner);
        float vertical=.087*r*(melody+.25*drive.a)*sin(a*1.65+arm+time*.57);
        if(layer==1. || layer==2.){
          angle=spin*(layer==1.?-1.41:1.17);
          twist*=.45;
        }
        if(kind==4. || (kind==1. && loose<.015)){
          angle=spin*(2.1+1.95*inner);
          twist=.072*hot;
        }
        float spinUp=.15*hot*inner+.04*hot*(1.-inner);
        float radius=r*(1.+spinUp+.058*melody*r);
        float release=kind==7.?0.:loose*(drive.a*.14+hot*.045);
        a+=angle+twist+release*(grain-.5)*2.;
        z=z*(1.+inner*hot*.96)+vertical*(1.-inner)+release*sin(seed*35.+time*.66);
        radius+=release*cos(grain*36.+time*.59);
        if(kind==5.){
          float life=age.x*1.38+seed*.49;
          float l=max(0.,life-.38);
          float side=arm*2.-1.;
          float strength=(.47+.62*grain)*smoothstep(.04,.27,pulse.x+audio.x*.52);
          z=side*l*(.6+.68*grain);
          radius=.006+(.022+.078*grain)*l+abs(loose)*.012*l;
          a=12.*l+grain*2.3+angle*2.+arm*3.14;
          opacity=strength*(1.-smoothstep(.45,1.02,life))*smoothstep(.36,.49,life)*2.8;
          type=0.;
        }else if(kind==6.){
          float life=age.z*1.6+.34*seed;
          float releaseTime=max(0.,life-.26);
          a+=releaseTime*(.48+.47*grain);
          radius+=releaseTime*(.12+.43*grain);
          z+=releaseTime*loose*.103;
          opacity=(1.-smoothstep(.5,1.3,life))*smoothstep(.23,.36,life)*(.28+2.*audio.z);
          type=0.;
        }else if(kind==7.){
          float key=.21+arm*.27+seed*.37;
          float sound=texture2D(forces,vec2(key,.75)).r*motion;
          float front=fract(seed+time*(.093+.12*seed)+spin*.37);
          float tail=front-loose;
          float arc=smoothstep(-.002,.007,tail)*(1.-smoothstep(.01,.085+.08*sound,tail));
          float endFade=smoothstep(0.,.09,front)*(1.-smoothstep(.93,1.,front));
          opacity=arc*endFade*(.14+sound*2.8+drive.a*.47);
          type=0.;
        }
        point=vec3(radius*vec2(cos(a),sin(a)),z);
        if(layer==1. || layer==2.){
          bool left=layer==2.;
          vec3 center=left?vec3(-1.12,.45,-.20):vec3(.99,-.23,-.30);
          center.xy=rot(revolution)*center.xy;
          point=plane(point,left?.55:-.46,left?.27:.38)*(left?.151:.171)+center;
          shine=.86+.52*melody;
        }else{
          shine=.92+.36*melody+.28*band.x+hot*(.22+inner*.95);
          if(kind==3.)shine*=1.+drive.a*2.7+band.y*1.2;
          if(kind==2.)shine*=.83+.33*sin(time*1.38+seed*29.)+.63*audio.z;
          if(kind==4.)shine*=.82+.47*sin(3.*a+81.*r-time*.52);
        }
        point=camera*point;
      }
      float denom=distanceToCore-point.z;
      float perspective=distanceToCore/max(.11,denom);
      vec2 projected=point.xy*perspective;
      if(layer!=3.){
        float impact=length(projected);
        float behind=1.-smoothstep(-.07,.018,point.z);
        projected*=1.+behind*.0021/(.0025+impact*impact);
        opacity*=smoothstep(.045,.078,length(projected));
        opacity*=smoothstep(.13,.55,denom);
      }
      vec2 pos=focus+scale*projected;
      gl_Position=vec4(2.*pos/screen-1.,0.,1.);
      float naturalSize=size*(scale/590.)*perspective;
      if(layer==3.)naturalSize=size*clamp(scale/580.,.72,1.6)*clamp(perspective,.72,2.45);
      float diameter=clamp(naturalSize,1.72,kind==1.?72.:kind==2.?48.:6.);
      float weight=naturalSize/diameter;
      if(kind==2.)weight=1.;
      if(layer==3.)weight=max(weight,.78);
      if(kind==0.||kind==3.||kind==4.)weight=max(weight,.42*min(1.,scale/410.));
      float fade=1.-smoothstep(1.3,3.1,perspective)*.59;
      if(kind!=2.)weight=min(weight,1.26);
      float brightness=layer==3.?1.:exposure;
      radiance=max(colorMap*rgb,vec3(0.))*brightness*gain*shine*opacity*weight*weight*fade/detail;
      gl_PointSize=diameter;
      if(denom<.10||opacity<.001)gl_Position=vec4(3.,3.,0.,1.);
    }`,
    `
    varying vec3 radiance;
    varying float type;
    void main(){
      vec2 p=gl_PointCoord*2.-1.;
      float r2=dot(p,p);
      if(r2>1.)discard;
      float strength=0.;
      if(type==1.)strength=exp(-4.9*r2)*(1.-r2);
      else if(type==2.){
        float r=sqrt(r2);
        float halo=.18*exp(-6.*r)+1.6*exp(-170.*r2);
        float spikes=exp(-min(abs(p.x),abs(p.y))*116.-r*4.1);
        strength=(halo+.81*spikes)*(1.-r2);
      }else{
        float a=1.-r2;strength=a*a*(.84+.16*a);
      }
      gl_FragColor=vec4(radiance*strength,1.);
    }`,
    ['orbit', 'light', 'matter']
  );
  const quad = `
    attribute vec2 coord; varying vec2 uv;
    void main(){uv=.5+.5*coord;gl_Position=vec4(coord,0.,1.);}
  `;
  const core = program(
    quad,
    `
    varying vec2 uv;
    uniform vec2 screen,focus;
    uniform float scale, time, pitch, roll, gain, beat, bass;
    uniform mat3 colorMap;
    void main(){
      vec2 p=(uv*screen-focus)/scale;
      float rho=length(p);
      if(rho>.53)discard;
      float sn=sin(roll),cs=cos(roll);
      vec2 q=vec2(p.x*cs+p.y*sn,p.y*cs-p.x*sn);
      float r=.059+.003*bass+.0016*beat;
      float th=atan(q.y,q.x);
      float axis=abs(sin(pitch));
      float d=rho-r;
      float side=.63-.37*cos(th-.25);
      float threads=.83+.14*sin(57.*th+time*.98+210.*d)+.11*sin(20.*th-time*1.68);
      float rim=exp(-abs(d)*570.)*3.9+exp(-abs(d)*143.)*.79;
      rim+=.27*exp(-abs(d-.0054)*1160.)+.94*exp(-abs(d-.0018)*850.);
      vec3 gold=vec3(1.44,.51,.115),honey=vec3(1.28,.89,.51);
      vec3 color=mix(gold,honey,side*.69)*rim*side*threads;
      float ellipse=length(vec2(q.x,q.y/max(.13,axis)));
      float innerEdge=r+.016;
      float edge=exp(-abs(ellipse-innerEdge)*122.)+exp(-abs(ellipse-innerEdge-.027)*520.)*.62;
      float haze=.91*exp(-abs(ellipse-innerEdge)*12.);
      float plasma=(.54+.15*sin(ellipse*640.+th*4.-time*1.3)+.10*sin(1204.*ellipse+th*7.+time*.7));
      float x=q.x/r;
      float arc=q.y/r+(.12+.69*axis)*exp(-.32*x*x);
      float flow=sin(49.*arc+2.8*x-2.7*time)+.51*sin(123.*arc+6.1*x+1.8*time);
      float bridge=1.48*exp(-abs(arc)*28.)+(.44+.20*flow)*exp(-abs(arc)*8.);
      bridge+=.52*exp(-abs(arc+.097)*66.);
      float visibility=smoothstep(r-.002,r+.009,rho);
      color+=visibility*gold*(edge+haze*plasma)*(.32+.9*side);
      color+=mix(gold,honey,.28+.41*side)*bridge*(1.-smoothstep(.049,.175,abs(q.x)))*(.38+.90*side);
      color+=visibility*gold*.12*exp(-rho*7.);
      color*=1.+beat*.66+bass*.34;
      gl_FragColor=vec4(max(vec3(0.),colorMap*color)*gain,1.);
    }`,
    ['coord']
  );
  const reduce = program(
    quad,
    `
    varying vec2 uv; uniform sampler2D image; uniform vec2 pixel;
    void main(){
      vec2 t=pixel*.78;
      vec3 c=texture2D(image,uv+vec2(t.x,t.y)).rgb+texture2D(image,uv+vec2(t.x,-t.y)).rgb
            +texture2D(image,uv+vec2(-t.x,t.y)).rgb+texture2D(image,uv-t).rgb;
      gl_FragColor=vec4(c*.25,1.);
    }`,
    ['coord']
  );
  const present = program(
    quad,
    `
    varying vec2 uv;
    uniform sampler2D image,blur1,blur2,blur3,blur4,blur5,blur6,grain;
    uniform vec2 screen,focus;
    uniform vec3 backdrop;
    uniform float gain,scale,beat,bass,roll,pitch;
    float cloud(vec2 p){
      return .50*texture2D(grain,p).r+.27*texture2D(grain,p*2.14+.237).r
           +.16*texture2D(grain,p*4.71).r+.07*texture2D(grain,p*9.63).r;
    }
    void main(){
      vec2 q=(uv*screen-focus)/scale;
      vec3 stars=texture2D(image,uv).rgb;
      vec3 light=texture2D(blur1,uv).rgb*.16+texture2D(blur2,uv).rgb*.14
        +texture2D(blur3,uv).rgb*.18+texture2D(blur4,uv).rgb*.21
        +texture2D(blur5,uv).rgb*.29+texture2D(blur6,uv).rgb*.39;
      float r=length(q);
      float border=.059+.003*bass+.0016*beat;
      float dist=r/border;
      float inner=smoothstep(.67,1.13,dist);
      vec3 hdr=(stars+light*(.75+beat*.13)*mix(.055,1.,inner))/gain;
      float x=(cos(roll)*q.x+sin(roll)*q.y)/border;
      float line=abs((-sin(roll)*q.x+cos(roll)*q.y)/border+(.12+.69*abs(sin(pitch)))*exp(-.32*x*x));
      float shadow=max(.035+.965*inner,.99*exp(-line*3.9));
      hdr*=shadow;
      float haze=cloud(.064*q+.835);
      float stratum=exp(-1.85*abs(q.y-.27*q.x+.94*(haze-.5)));
      float dust=pow(max(0.,haze-.20),2.)*stratum;
      vec3 sky=vec3(.002,.003,.008)+backdrop*(.016+dust*.68);
      vec3 film=hdr*1.09;
      float luma=dot(film,vec3(.24,.59,.17));
      film=max(vec3(0.),mix(vec3(luma),film,1.11));
      film=1.-exp(-film);
      film=pow(max(film,vec3(0.)),vec3(.817));
      float vignette=1.-.46*smoothstep(.30,.77,length(uv-.5));
      vec3 result=(film+sky)*vignette;
      result*=.79+.21*smoothstep(0.,.19,uv.y);
      gl_FragColor=vec4(result,1.);
    }`,
    ['coord']
  );

  const buffer = gl.createBuffer(),
    triangle = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, field.data, gl.STATIC_DRAW);
  gl.bindBuffer(gl.ARRAY_BUFFER, triangle);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  function texture(w, h, format, data, wrap) {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, format, w, h, 0, gl.RGBA, data ? gl.UNSIGNED_BYTE : storage, data);
    return t;
  }
  function bind(unit, tex, loc) {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.uniform1i(loc, unit);
  }
  const forces = texture(64, 2, gl.RGBA, new Uint8Array(512), false);
  const noiseData = new Uint8Array(128 * 128 * 4);
  let seed = 99354;
  for (let i = 0; i < noiseData.length; i += 4) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    noiseData[i] = seed >>> 24;
  }
  const noise = texture(128, 128, gl.RGBA, noiseData, true);
  const targets = [];
  function resize() {
    for (const t of targets) {
      gl.deleteFramebuffer(t.fbo);
      gl.deleteTexture(t.tex);
    }
    targets.length = 0;
    let w = canvas.width,
      h = canvas.height;
    for (let i = 0; i < 7; i++) {
      const tex = texture(w, h, rgba, null, false),
        fbo = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE)
        throw Error('Frame buffer unavailable');
      targets.push({ tex, fbo, w, h });
      w = Math.max(1, w >> 1);
      h = Math.max(1, h >> 1);
    }
  }
  function setTarget(t) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, t ? t.fbo : null);
    gl.viewport(0, 0, t ? t.w : canvas.width, t ? t.h : canvas.height);
  }
  function common(u, v) {
    gl.uniform2f(u.screen, canvas.width, canvas.height);
    gl.uniform2f(u.focus, v.x, v.y);
    gl.uniform1f(u.scale, v.scale);
    gl.uniform1f(u.gain, gain);
  }
  function draw(v, s) {
    if (!targets.length || targets[0].w !== canvas.width || targets[0].h !== canvas.height) resize();
    setTarget(targets[0]);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.useProgram(splats.p);
    const u = splats.u;
    common(u, v);
    bind(0, forces, u.forces);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 64, 2, gl.RGBA, gl.UNSIGNED_BYTE, s.texture);
    gl.uniformMatrix3fv(u.camera, false, v.camera);
    gl.uniformMatrix3fv(u.colorMap, false, v.colors);
    gl.uniform1f(u.distanceToCore, v.distance);
    gl.uniform1f(u.detail, field.detail);
    gl.uniform1f(u.exposure, 0.51 + 0.49 * Math.min(1, Math.abs(Math.sin(v.pitch)) / 0.46));
    gl.uniform1f(u.time, s.clock);
    gl.uniform1f(u.spin, s.spin);
    gl.uniform1f(u.revolution, s.orbit);
    gl.uniform1f(u.motion, s.animated ? 1 : 0.18);
    gl.uniform3fv(u.audio, s.energy);
    gl.uniform3fv(u.pulse, s.impulses);
    gl.uniform3fv(u.age, s.age);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    for (let i = 0; i < 3; i++) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 48, 16 * i);
    }
    field.groups.forEach((group, index) => {
      if (index === 4 && s.age[0] > 1.2 && s.age[2] > 1) return;
      gl.uniform1f(u.layer, index);
      gl.drawArrays(gl.POINTS, group.start, group.count);
    });
    gl.disableVertexAttribArray(1);
    gl.disableVertexAttribArray(2);
    gl.bindBuffer(gl.ARRAY_BUFFER, triangle);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.useProgram(core.p);
    const b = core.u;
    common(b, v);
    gl.uniform1f(b.time, s.clock);
    gl.uniform1f(b.roll, v.roll);
    gl.uniform1f(b.pitch, v.pitch);
    gl.uniform1f(b.beat, s.impulses[0]);
    gl.uniform1f(b.bass, s.energy[0]);
    gl.uniformMatrix3fv(b.colorMap, false, v.colors);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.disable(gl.BLEND);
    gl.useProgram(reduce.p);
    for (let i = 1; i < targets.length; i++) {
      const prev = targets[i - 1];
      setTarget(targets[i]);
      bind(0, prev.tex, reduce.u.image);
      gl.uniform2f(reduce.u.pixel, 1 / prev.w, 1 / prev.h);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    setTarget(null);
    gl.useProgram(present.p);
    const c = present.u;
    common(c, v);
    gl.uniform3fv(c.backdrop, v.backdrop);
    gl.uniform1f(c.beat, s.impulses[0]);
    gl.uniform1f(c.roll, v.roll);
    gl.uniform1f(c.pitch, v.pitch);
    gl.uniform1f(c.bass, s.energy[0]);
    targets.forEach((t, index) => bind(index, t.tex, index ? c['blur' + index] : c.image));
    bind(7, noise, c.grain);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  return draw;
}
