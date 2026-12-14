in vec2 st;
flat in vec3 color;
out vec4 rgba;
void main(){
  float y=abs(st.y);
  float v=hill(y,.21)*smoothstep(.0,.43,st.x);
  v+=hill(st.x-.43,.033)*hill(y,.73);
  v+=hill(y,.34)*smoothstep(.46,.7,st.x)*(1.-smoothstep(.87,1.,st.x));
  rgba=vec4(color*v,1.);
}
