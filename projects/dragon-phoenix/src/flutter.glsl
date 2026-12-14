vec3 flutter(vec3 rest,float u,float kind,float seed,float accent){
  vec3 p=rest;
  if(abs(kind-6.)<.2||kind>=10.&&kind<=14.){
    float wave=sin(time*3.62-u*6.+seed*11.+rest.z*.51);
    float distanceFromBody=mix(1.,.32+.68*smoothstep(1.25,3.2,length(p)),bird);
    p.y+=u*u*wave*(.047+.032*signal.z+.074*burst+.153*accent)*distanceFromBody;
    p.z+=u*u*(.049+.063*burst+.084*accent)*cos(3.1*time-u*7.+seed*8.)*distanceFromBody;
  }
  return p;
}
