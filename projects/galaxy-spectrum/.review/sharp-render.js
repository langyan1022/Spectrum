// Column-major color transforms. Preserve the original grain colors at dusk.
const colorMaps=[
  [1,0,0, 0,1,0, 0,0,1],
  [.16,.82,.44, .10,.21,.49, .47,.10,.67],
  [1.08,.18,.07, .03,.72,.17, .25,.10,.51]
];
function gpuCloud(canvas,gl,field,ejecta) {
  const vertex=[
    'attribute vec3 position; attribute vec4 material;',
    'uniform mat4 modelView; uniform mat3 colorMap; uniform vec2 viewport, origin;',
    'uniform float radius,dpr,flux,limit,bass; uniform mediump float effect; varying mediump vec3 emission; varying mediump float flare;',
    'void main(){',
    ' vec3 p=(modelView*vec4(position,1.)).xyz; float perspective=3.6/(3.6-.52*p.z);',
    ' vec2 xy=origin+p.xy*radius*perspective;',
    ' gl_Position=vec4(2.*xy.x/viewport.x-1.,1.-2.*xy.y/viewport.y,0.,1.);',
    ' vec3 color=colorMap*material.rgb;',
    ' flare=material.w<0.?1.:0.;',
    ' float diam=clamp(abs(material.w)*radius*perspective,2.,limit);',
    ' gl_PointSize=effect>.5?max(1.,material.w*dpr):diam;',
    ' vec2 center=position.xy-vec2(-.045,.015); float hot=1.+.75*bass*exp(-48.*dot(center,center));',
    ' emission=effect>.5?color:color*hot*(flare>.5?.85:5.1*flux*perspective*perspective/(diam*diam));',
    '}'
  ].join('\n');
  const frag=[
    'precision mediump float; uniform float effect; varying vec3 emission; varying float flare;',
    'void main(){',
    ' if(effect>1.5){vec2 d=2.*gl_PointCoord-1.; float v=dot(d,d); if(v>=1.)discard; gl_FragColor=vec4(emission*exp(-3.8*v),1.);return;}',
    ' if(effect>.5){gl_FragColor=vec4(emission,1.);return;}',
    ' vec2 p=2.*gl_PointCoord-1.;float r=dot(p,p);if(r>=1.)discard;',
    ' float a=1.-r;float psf=a*a*a;',
    ' if(flare>.5){psf=exp(-20.*r)+.35*exp(-44.*min(abs(p.x),abs(p.y))-3.8*sqrt(r));}',
    ' gl_FragColor=vec4(emission*psf,1.);',
    '}'
  ].join('\n');
  const program=gl.createProgram();
  for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,frag]]) {
    const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
    gl.attachShader(program,s);gl.deleteShader(s);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const u={},pos=gl.getAttribLocation(program,'position'),mat=gl.getAttribLocation(program,'material');
  gl.enableVertexAttribArray(pos);gl.enableVertexAttribArray(mat);
  for(const name of 'modelView colorMap viewport origin radius dpr flux limit effect bass'.split(' '))u[name]=gl.getUniformLocation(program,name);
  const buffer=(values,usage)=>{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,values,usage);return b;};
  const appearance=buffer(field.look,gl.STATIC_DRAW),coords=buffer(field.positions,gl.DYNAMIC_DRAW);
  const tails=buffer(ejecta.vertices.byteLength,gl.DYNAMIC_DRAW);
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.clearColor(0,0,0,1);
  gl.uniform1f(u.limit,gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE)[1]);
  return (view,palette,changed)=>{
    const radius=view.scale*view.dpr;
    gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniformMatrix3fv(u.colorMap,false,colorMaps[palette]);
    gl.uniform2f(u.viewport,canvas.width,canvas.height);gl.uniform2f(u.origin,view.cx*view.dpr,view.cy*view.dpr);
    gl.uniform1f(u.radius,radius);gl.uniform1f(u.dpr,view.dpr);
    gl.uniform1f(u.flux,view.exposure*radius*radius/field.mainCount);gl.uniform1f(u.effect,0);gl.uniform1f(u.bass,field.drive[0]);
    gl.bindBuffer(gl.ARRAY_BUFFER,appearance);gl.vertexAttribPointer(mat,4,gl.FLOAT,false,0,0);
    gl.bindBuffer(gl.ARRAY_BUFFER,coords);gl.vertexAttribPointer(pos,3,gl.FLOAT,false,0,0);
    if(changed)gl.bufferSubData(gl.ARRAY_BUFFER,0,field.positions);
    for(const body of view.bodies){
      gl.uniformMatrix4fv(u.modelView,false,body.modelView);gl.drawArrays(gl.POINTS,body.first,body.count);
    }
    if(ejecta.count){
      gl.uniformMatrix4fv(u.modelView,false,view.bodies[0].modelView);
      gl.bindBuffer(gl.ARRAY_BUFFER,tails);gl.bufferSubData(gl.ARRAY_BUFFER,0,ejecta.vertices.subarray(0,ejecta.count*7));
      gl.vertexAttribPointer(pos,3,gl.FLOAT,false,28,0);gl.vertexAttribPointer(mat,4,gl.FLOAT,false,28,12);
      gl.uniform1f(u.effect,1);gl.drawArrays(gl.LINES,0,ejecta.count);
      gl.vertexAttribPointer(pos,3,gl.FLOAT,false,56,28);gl.vertexAttribPointer(mat,4,gl.FLOAT,false,56,40);
      gl.uniform1f(u.effect,2);gl.drawArrays(gl.POINTS,0,ejecta.count/2);
    }
  };
}

function canvasCloud(canvas,field,ejecta) {
  const ctx=canvas.getContext('2d',{alpha:false});
  let frame,clear,paletteUsed=-1;
  const colors=new Float32Array(field.count*3);
  const kernels=[];
  // Subpixel-normalized footprints reconstruct faint gas while the bright
  // stellar grains retain a one-pixel core on the software renderer.
  function buildKernels(row) {
    kernels.length=0;
    for(let d=2;d<=7;d+=.5)for(let py=0;py<4;py++)for(let px=0;px<4;px++){
      const offsets=[],weights=[];
      let sum=0;
      for(let y=-4;y<=4;y++)for(let x=-4;x<=4;x++){
        const dx=(x+.5-(px+.5)/4)*2/d,dy=(y+.5-(py+.5)/4)*2/d;
        const w=Math.max(0,1-dx*dx-dy*dy)**3;
        if(w>.0004){offsets.push((y*row+x)*4);weights.push(w);sum+=w;}
      }
      kernels.push({offset:new Int32Array(offsets),weight:new Float32Array(weights.map(v=>v/sum))});
    }
  }
  return (view,palette)=>{
    const {dpr,bodies}=view,w=canvas.width,h=canvas.height,scale=view.scale*dpr;
    if(!frame||frame.width!==w||frame.height!==h) {
      frame=ctx.createImageData(w,h);clear=new Uint32Array(frame.data.buffer);buildKernels(w);
    }
    const pixels=frame.data,pos=field.positions,look=field.look,c=colorMaps[palette];
    if(paletteUsed!==palette){
      for(let j=0;j<field.count;j++){
        const k=j*3,i=j*4,r=look[i],g=look[i+1],b=look[i+2];
        colors[k]=r*c[0]+g*c[3]+b*c[6];colors[k+1]=r*c[1]+g*c[4]+b*c[7];colors[k+2]=r*c[2]+g*c[5]+b*c[8];
      }
      paletteUsed=palette;
    }
    clear.fill(0xff000000);
    const ox=view.cx*dpr,oy=view.cy*dpr, flux=255*view.exposure*scale*scale/field.mainCount;
    function add(i,r,g,b,a){pixels[i]+=r*a;pixels[i+1]+=g*a;pixels[i+2]+=b*a;}
    let bodyIndex=0,m=bodies[0].modelView,next=bodies[0].count;
    for(let j=0;j<field.count;j++){
      if(j===next){const body=bodies[++bodyIndex];m=body.modelView;next=body.first+body.count;}
      const k=3*j,x=pos[k],y=pos[k+1],z=pos[k+2];
      const perspective=3.6/(3.6-.52*(m[2]*x+m[6]*y+m[10]*z+m[14])),s=scale*perspective;
      const px=ox+(m[0]*x+m[4]*y+m[8]*z+m[12])*s,py=oy+(m[1]*x+m[5]*y+m[9]*z+m[13])*s;
      if(px<4||py<4||px>=w-5||py>=h-5)continue;
      const ix=px|0,iy=py|0,fx=px-ix,fy=py-iy,i=(iy*w+ix)*4;
      const heat=1+field.drive[0]*.95/(1+38*((x+.045)**2+(y-.015)**2))**2;
      const v=flux*perspective*perspective*heat,r=colors[k]*v,g=colors[k+1]*v,b=colors[k+2]*v;
      const diameter=look[j*4+3]*s;
      if(diameter>2.2){
        const bin=Math.min(10,Math.round((diameter-2)*2));
        const {offset,weight}=kernels[bin*16+4*(fy*4|0)+(fx*4|0)];
        for(let a=0;a<offset.length;a++)add(i+offset[a],r,g,b,weight[a]);
      }else{
        add(i,r,g,b,(1-fx)*(1-fy));add(i+4,r,g,b,fx*(1-fy));
        add(i+w*4,r,g,b,(1-fx)*fy);add(i+w*4+4,r,g,b,fx*fy);
      }
      if(look[j*4+3]<0){add(i,210,195,190,.75);add(i-4,130,126,141,.52);add(i-w*4,130,126,141,.52);}
    }
    ctx.putImageData(frame,0,0);
    if(!ejecta.count)return;
    const v=ejecta.vertices;
    m=bodies[0].modelView;
    ctx.globalCompositeOperation='lighter';ctx.lineWidth=Math.max(1,dpr*.85);
    for(let i=0;i<ejecta.count*7;i+=14){
      ctx.beginPath();
      for(let j=0;j<2;j++) {
        const k=i+7*j,x=v[k],y=v[k+1],z=v[k+2],s=scale*3.6/(3.6-.52*(m[2]*x+m[6]*y+m[10]*z+m[14]));
        const xx=ox+(m[0]*x+m[4]*y+m[8]*z+m[12])*s,yy=oy+(m[1]*x+m[5]*y+m[9]*z+m[13])*s;
        if(j)ctx.lineTo(xx,yy);else ctx.moveTo(xx,yy);
      }
      const r=v[i+10],g=v[i+11],b=v[i+12];
      ctx.strokeStyle='rgb('+[c[0]*r+c[3]*g+c[6]*b,c[1]*r+c[4]*g+c[7]*b,c[2]*r+c[5]*g+c[8]*b].map(n=>Math.round(n*180)).join(',')+')';
      ctx.stroke();
    }
    ctx.globalCompositeOperation='source-over';
  };
}
