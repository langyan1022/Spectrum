uniform mat4 hip,chest,head;
uniform vec3 hands[10],feet[8],arc[48];

float frequency(float x){
  int k=int(clamp(x,0.,62.));
  return mix(levels[k],levels[k+1],smoothstep(0.,1.,fract(x)));
}
vec3 along(vec3 a,vec3 b,vec3 c,float t){
  // 在关节处留一段二次曲线，手肘和膝盖在屈伸时保持圆润。
  return a+(b-a)*(2.*t)+(a-2.*b+c)*(max(0.,2.*t-1.1)+.1*sq(sat((t-.45)*10.)));
}
vec3 rim(vec3 tangent,vec3 ref,vec2 xy){
  vec3 n=safe(cross(tangent,ref));
  return n*xy.x+safe(cross(tangent,n))*xy.y;
}
vec3 figure(vec2 uv,vec3 key){
  int k=int(key.x);
  float s=key.y,id=key.z,u=uv.x,v=uv.y;
  float a=v*TAU,w=v*2.-1.,beat=phase;
  vec2 cir=vec2(sin(a),cos(a));
  vec3 root=hip[3].xyz;
  int j=s<0.?0:5;
  if(k==0){
    float y=u*.654-.069;
    float neck=smoothstep(.453,.54,y);
    float h=mix(.105+.052*hill(y,.089)+.046*hill(y-.383,.112)+.026*hill(y-.445,.046),.046,neck);
    float d=mix(.082+.022*hill(y,.1)+.032*hill(y-.365,.087),.048,neck);
    vec3 q=vec3(h*cir.x,y,d*cir.y+.013*hill(y-.361,.116));
    return mix((hip*vec4(q,1.)).xyz,(chest*vec4(q,1.)).xyz,smoothstep(-.03,.286,y));
  }
  if(k==1){
    float h=sqrt(max(0.,sin(PI*u)));
    float x=.099*h*cir.x*(.76+.24*smoothstep(.08,.526,u));
    float z=.106*h*cir.y+.063*sq(1.-u)-.018*u;
    z+=.014*hill(u-.311,.093)*hill(x,.017)*smoothstep(.7,.98,cir.y);
    z+=.006*hill(u-.181,.039)*smoothstep(.8,1.,cir.y);
    return (head*vec4(x,.008+u*.253,z,1.)).xyz;
  }
  if(k==2){
    float h=.078*sqrt(max(0.,sin(PI*u)))*(.87+.16*cos(10.*u));
    return (head*vec4(cir.x*h+.014*sin(u*5.),.18+u*.184,-.046-u*.041+h*cir.y,1.)).xyz;
  }
  if(k==3||k==9){
    vec3 A=hands[j],B=hands[j+1],C=hands[j+2];
    float t=k==9?u*.957:u*1.152;
    vec3 q=along(A,B,C,min(1.,t))+hands[j+3]*.538*max(t-1.,0.);
    vec3 axis=safe(mix(B-A,C-B,smoothstep(.45,.55,t)));
    vec3 guide=cross(A-B,C-B);
    float h=.019+.023*(1.-smoothstep(.08,.94,t))+.006*hill(t-.618,.134);
    if(t>1.){
      h=mix(.018,.029,smoothstep(1.,1.079,t))*(1.-.39*smoothstep(1.123,1.16,t));
      axis=hands[j+3];
      guide=hands[j+4];
      cir.x*=.53;
    }
    if(k==9){
      float fan=pow(u,1.24)*(.24+.134*speed)*(1.-.78*groove);
      vec3 down=safe(vec3(.19*s+.11*sway,-1.,-.22));
      q+=fan*(.72-.76*cir.y)*down;
      q+=vec3(s*.36,-.071,.33*sin(2.*flow+s+6.*u))*fan*cir.x;
      h+=.014+fan*(.25+.061*sin(a*6.+u*3.));
    }
    return q+rim(axis,guide,cir*h);
  }
  if(k==4){
    vec3 A=hands[j+2],B=hands[j+3],C=hands[j+4];
    float digit=id-2.5;
    float len=.081-.009*sq(id-2.);
    float base=id==0.?.034:.072;
    float off=id==0.?-.021-.035*u:digit*(.014+.008*u);
    vec3 q=A+B*(base+u*len)+C*off+cross(C,B)*(.01*u-.022*u*u+.006*sin(id*3.))*s;
    return q+rim(B,C,cir*(id==0.?.009:.0073)*(1.-.31*u)*(1.-.88*smoothstep(.9,1.,u)));
  }
  if(k==5){
    float t=u*u,back=.5-.5*cir.y;
    float band=frequency(fract(v)*63.);
    float swell=(.26*speed+.08*energy+.079*bloom+.062*band);
    float whirl=trail*(.25+u*2.)+.11*sin(3.*u-beat*1.08);
    float pleat=sin(14.*a+5.*u+2.*sin(3.*a)-beat*.71)+.54*sin(23.*a-6.*u+beat);
    float open=smoothstep(.42,1.,groove)*(1.-smoothstep(.07,.8,back));
    float turn=a+whirl*u+id*.046;
    float width=.112+.102*u+(.188+.306*back+id*.085+swell)*t+(.009+.048*t)*pleat;
    width*=1.-.35*open;
    vec3 q=(hip*vec4(sin(turn)*width,.14,cos(turn)*width*.79,1.)).xyz;
    float wave=.019+.018*sin(5.*a+u*4.-beat)+.017*pleat+.075*id+.123*speed+.054*band;
    q.y=mix(q.y,.012+leap*.72,u)+t*(wave+.652*open);
    q.x-=t*(.146*sway+.214*trail);
    q.z-=t*(.16+.16*id);
    return q;
  }
  if(k==6){
    int start=s<0.?0:24;
    float at=u*22.99;
    int i=start+int(at);
    vec3 prev=mix(arc[i],arc[i+1],fract(at));
    float curl=flow*1.47-u*6.86+s*1.12;
    float width=sin(PI*(.035+.965*u))*(.143+.049*cos(u*8.-flow)+.052*mid)+.016;
    float bend=s*(1.76*u+.06*sin(u*PI*1.71))+.112*sin(curl)*u;
    float band=frequency(u*31.+(s>0.?32.:0.));
    float twist=curl+.34*sin(u*3.+flow);
    vec3 edge=vec3(.28*sin(twist),cos(twist),sin(twist));
    float airwave=.319*sin(u*6.74-1.55*flow+1.2*s)+.076*sin(curl*1.31);
    float lift=(.69*airwave-.155)*sin(u*PI)+u*(airwave-.189)+band*.041*sin(PI*u);
    float reach=1.-.39*groove;
    vec3 q=mix(prev,vec3(root.x+s*.26,1.36+.142*sin(curl),root.z-.18),u*(.39+u*.36));
    q+=reach*vec3(bend,lift,(-.71+.36*sin(curl))*u+.31*sin(curl)*sin(PI*u));
    q+=width*(.61+.81*band+.49*accent)*edge*reach*(w+.083*sin(3.*curl+w*6.));
    return q;
  }
  if(k==7){
    float l=.88-.13*id;
    float arcY=.047*sin(u*PI*2.+flow+id*.63);
    vec3 q=(head*vec4(s*(.017+id*.022+.055*w),.213,-.094-.014*id,1.)).xyz;
    q.y-=l*u*(1.-.43*speed)+arcY*u;
    q.z-=(.176+.11*sin(6.*u+flow+s))*u+.21*speed*u;
    q.x+=u*(.217*sin(1.67*flow-4.*u)+s*.06*id+.33*sway+trail*.95);
    return q;
  }
  if(k==8){
    vec3 p=vec3(s*.083,.223,-.023);
    float h=.0024+.007*hill(u-.9,.072);
    if(id<3.){
      float d=id*.45-.5;
      p+=u*vec3(s*(.071+.019*id),.049+d*.162,-.041);
      p.y+=.018*sin(PI*u);
    }else if(id<5.){
      p=vec3(s*.096,.105,-.006)+u*vec3(.017*sin(beat*2.+s)+s*.027*(id-3.),-.103+.04*(id-3.),.018*cos(2.5*beat));
      h*=.67;
    }else{
      p=vec3(s*(.076+.037*sin(2.*PI*u)),.236+.057*u-.014*(id-5.),.028+.047*sin(PI*u));
      h+=.002*sin(PI*u);
    }
    return (head*vec4(p+vec3(0.,cir.x,cir.y)*h,1.)).xyz;
  }
  if(k==10||k==11){
    int i=s<0.?0:4;
    vec3 A=feet[i],B=feet[i+1],C=feet[i+2],D=feet[i+3];
    if(k==11){
      float h=.034*(.92+.12*sin(u*7.))*(1.-.88*smoothstep(.91,1.,u));
      return mix(C,D,u)+rim(D-C,vec3(0,1,.05),h*cir);
    }
    float h=(.051+.032*hill(u-.25,.31)+.034*hill(u-.69,.19))*(1.-.47*smoothstep(.81,.99,u));
    vec3 axis=safe(mix(B-A,C-B,smoothstep(.45,.55,u)));
    return along(A,B,C,u)+rim(axis,vec3(0.,0.,1.),cir*h*(1.+.075*sin(a*7.+u*5.)));
  }
  vec3 q=(hip*vec4(.075*s,.159,.088,1.)).xyz;
  float drift=sin(beat-6.*u+1.46*s);
  q+=vec3(.223*s+.127*drift+.082*w,-.931+.155*groove,.292+.116*cos(4.*u+beat))*u;
  q.x+=.024*w*(1.-u);
  q.y+=.056*w*drift*u;
  return q;
}
