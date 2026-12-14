// Geometry rotates in each disk's own plane. The slower cluster orbit also
// transports the companion centers. The observer's camera stays independent.
function makeGalacticMotion(systems) {
  const tau=2*Math.PI, periods=[128,-94,157];
  let orbit=0,speed=1;
  const bodies=systems.map((s,i)=>({...s,angle:0,rate:tau/periods[i],modelView:new Float32Array(16)}));
  function advance(dt,levels,reduced) {
    if(reduced)return false;
    const bass=Math.min(1,Math.max(0,levels[0]));
    const target=1+2.2*bass*bass+.35*levels[1];
    speed+=(target-speed)*(1-Math.exp(-dt/(target>speed?.70:2.25)));
    orbit=(orbit+dt*tau/540*(1+.32*(speed-1)))%tau;
    for(const body of bodies)body.angle=(body.angle+dt*body.rate*speed)%tau;
    return true;
  }
  function compose(camera) {
    const co=Math.cos(orbit),so=Math.sin(orbit);
    for(const body of bodies) {
      const [x,y,z]=body.axis, [cx,cy,cz]=body.center;
      const c=Math.cos(body.angle),s=Math.sin(body.angle),d=1-c,m=body.modelView;
      // Rodrigues rotation, then the shared orbit, both in world space.
      const local=[c+d*x*x,d*x*y+s*z,d*x*z-s*y,
        d*x*y-s*z,c+d*y*y,d*y*z+s*x,
        d*x*z+s*y,d*y*z-s*x,c+d*z*z];
      const tx=cx-local[0]*cx-local[3]*cy-local[6]*cz;
      const ty=cy-local[1]*cx-local[4]*cy-local[7]*cz;
      const tz=cz-local[2]*cx-local[5]*cy-local[8]*cz;
      for(let col=0;col<4;col++){
        const a=col===3?tx:local[3*col],b=col===3?ty:local[3*col+1],h=col===3?tz:local[3*col+2];
        const u=co*a-so*b,v=so*a+co*b;
        for(let row=0;row<3;row++)m[col*4+row]=camera[row]*u+camera[3+row]*v+camera[6+row]*h;
      }
      m[15]=1;
    }
  }
  return {bodies,advance,compose};
}
