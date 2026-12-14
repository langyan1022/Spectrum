in vec3 position;
uniform int layer;
out vec2 uv;
out vec2 local,oriented;
void main(){
  uv=position.xy*.5+.5;
  float z=layer<2?.0:-.057;
  local=position.xy*1.0666667;
  vec2 p;
  if(layer==0){
    // 只旋转字心，字形保持正立。
    local=dir(PI*.5-float(gl_InstanceID)*TAU/8.)*.555;
    vec2 delta=position.xy*.057;
    uv=(local+delta)/2.133333+.5;
    p=ringPoint(local,true)+delta;
  }else if(layer==3){
    p=rotate(-time*.048+.036*flow)*ringPoint(local,false);
  }else{
    p=ringPoint(local,layer==1);
  }
  oriented=p;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,z,1.);
}
