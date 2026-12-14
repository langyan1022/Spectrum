uniform sampler2D sky;
in vec2 uv;
out vec4 rgba;
void main(){
  float ar=viewport.x/viewport.y;
  vec2 p=uv-.5;
  vec2 st=p*vec2(min(1.,.51+ar*.28),min(1.,1.78/ar))*.976;
  st.x+=.008*sin(time*.111)+.013*look.x;
  st.y+=.005*cos(time*.102)+.012*look.y;
  vec3 c=texture(sky,st+.5).rgb;
  float fog=noise(p*vec2(8,14)+vec2(time*.062,0.));
  vec2 d=p*vec2(ar,1.);
  float center=exp(-dot(d,d)*7.);
  c*=.65+.14*fog+.11*mid+.084*kick;
  c+=vec3(.029,.069,.106)*center*(.58+fog+.33*bass+.26*surge);
  c+=vec3(.035,.022,.019)*bell(length(d)*8.-2.)*(.34+.61*air);
  rgba=vec4(c,1.);
}
