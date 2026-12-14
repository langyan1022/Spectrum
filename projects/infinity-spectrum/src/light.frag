#version 300 es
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
