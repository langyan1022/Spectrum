in vec3 aGrid;
out vec3 coord;
void main(){
  float t=aGrid.x,c=aGrid.y*2.-1.,index=aGrid.z;
  vec3 p=ribbon(t,index,c);
  coord=vec3(t,c,index);
  gl_Position=clip(p);
}
