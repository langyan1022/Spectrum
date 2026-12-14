// 两道光尾和星尘使用同一条空间曲线。起点跟随鱼眼，尾端随强拍向外伸展。
vec3 current(float u,float lane,float side,out float force){
  float pole=turn+(1.5-side)*PI;
  float t=flow*.82;
  float stream=sin(8.6*u-t+side*.42+lane*1.13);
  float ridge=sin(15.*u+t*.64+lane*3.6+side);
  float bend=sin(PI*u);
  float flare=accent*exp(-sq((age-.61-.76*u)/.28));
  float back=accent*exp(-sq((age-1.22+.49*u)/.22));
  force=.61*pulse(.38+.51*u)+1.36*flare+.79*back;
  float arc=u*(3.1+.44*lane+.24*sin(.42*time+side));
  arc+=bend*(.081*stream+.024*ridge+.09*lane+flare*.13);
  float open=1.-exp(-10.*u);
  float width=.066+.076*bend+.038*air+.069*flare;
  float fold=lane+.42*stream+.23*ridge+.095*sin(u*29.-t*1.4+lane*5.);
  float lift=open*(.088+u*.107+width*fold+.113*flare-.039*back);
  lift+=bend*(.047+.043*sin(6.*u+t*.48));
  float r=spread.y*(.987+lift)+.27*sq(u)*u;
  float z=-.045+open*(.093*lane+.09*stream+.048*ridge)+.24*bend*sin(5.*u+.53*t+side*PI);
  return vec3(dir(pole+arc)*r,z);
}
