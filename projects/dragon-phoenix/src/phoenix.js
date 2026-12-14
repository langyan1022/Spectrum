import {Matrix4,Quaternion} from 'three';
import {palette,vector as V,mix,smooth} from './sculpt.js';
import {sculptPhoenix,tailJoints,tailStart,segment} from './plumage.js';

const {sin,cos,PI,atan2,hypot}=Math;
export function createPhoenix(renderer,actor){
  const mesh=renderer.upload(sculptPhoenix(),true),rig=palette(9+tailJoints);
  const {bones,joint}=rig;
  const turn=new Matrix4(),pose=new Matrix4(),fly=new Quaternion(),soloView=new Quaternion();
  const v=V(),focus=V(),pivot=V();
  let wing=0,wave=0;
  function draw(view,s,dt,t,configure){
    const {pos,mouse,spin,portrait}=view;
    const {point,dir,phase,scale,solo,approach,motion,fade,effort,bank:steer,gaze,cry}=pos[1];
    wave+=dt*(2.18+.94*s.mid+.83*s.air+.62*motion);
    wing+=dt*(2.67+1.29*s.air+1.47*s.bass+2.1*s.kick+1.72*s.burst+1.85*effort*(1-solo));
    const glide=Math.max(approach,pos[1].answer*.65)*(1-solo);
    const lift=sin(wing);
    const yaw=atan2(-dir.z,dir.x),pitch=atan2(dir.y,hypot(dir.x,dir.z));
    const swing=.48*sin(.5*PI*phase-.34)+.21*cos(.75*PI*phase)+steer*(1-solo);
    const bank=mix(swing,-.69*smooth((point.z-1.115)/.49),glide)+pos[1].answer*.34;
    pose.makeRotationY(yaw).multiply(turn.makeRotationZ(.61*pitch+.024*sin(wing)));
    pose.multiply(turn.makeRotationX(bank+.064*sin(.72*wave)));
    fly.setFromRotationMatrix(pose);
    pose.makeRotationX(spin[1]).multiply(turn.makeRotationY(PI+spin[0]-.33*mouse[0]+.38*sin(.41*t)));
    pose.multiply(turn.makeRotationZ(-.24-.154*portrait+.058*cos(wave*.51)));
    pose.multiply(turn.makeRotationX(.57+.239*sin(.46*t)+.19*mouse[1]));
    soloView.setFromRotationMatrix(pose);
    const size=scale*mix(.102,.117+.012*portrait,solo);
    focus.set(-.142+.053*portrait,-.056+.013*portrait,.02);
    focus.applyMatrix4(turn.makeRotationY(spin[0]));
    focus.lerp(point,1-solo);
    focus.y+=.017*lift*(1-.67*glide)+.051*solo*lift;
    bones[0].makeRotationFromQuaternion(fly.slerp(soloView,solo)).scale(v.setScalar(size)).setPosition(focus);
    // 颈部稳定视线，肩、肘、腕依次发力。迎风滑翔时放平双翼。
    joint(1,0,pivot.set(.612,-.217,0),-.41*bank*(1-solo),.103*sin(wave*.57)-.094*swing-.63*gaze,
      -.16*pitch*(1-solo)+.089*cos(wing-.41)-.056*s.kick+.049-.21*cry);
    joint(8+tailJoints,1,pivot.set(1.276,-.516,0),0,0,.34*cry+.035*s.air);
    for(const side of [-1,1]){
      const first=side<0?2:5;
      const w=wing+side*.118;
      const flap=mix(1.09,.37,glide);
      const stroke=.185+flap*(.806*sin(w)+.084*sin(2*w))+.052*s.air;
      const fold=(.5+.5*cos(w-.34))*(1-.74*glide);
      joint(first,0,pivot.set(.24,.015,side*.235),side*stroke,.091*side*sin(w-.67),-.065*sin(w));
      joint(first+1,first,pivot.set(-.06,-.17,1.361*side),side*(.274*sin(w-1.528)-.106)*flap,
        -side*(.11+.476*fold),.113*cos(w));
      joint(first+2,first+1,pivot.set(.261,-.176,side*2.366),side*(.401*sin(w-2.11)+.147)*flap,
        side*(.114+.284*fold),-.167*sin(w-1.57));
    }
    for(let i=0;i<tailJoints;i++){
      const u=i/(tailJoints-1),w=wave-5.57*u;
      const sweep=mix(swing,.147,solo);
      const a=(.164+.067*s.air)*sin(w)+.066*lift*(1-u);
      joint(8+i,i?7+i:0,pivot.set(tailStart-i*segment,.18,0),.114*cos(w+.457),
        .107*sin(w*.92+.32)+.21*sweep*(1-.56*u),a+.036*sin(w*1.62)+.038*solo);
    }
    actor.mouth.set(1.865,-.499,0).applyMatrix4(bones[1]);
    actor.eye.set(1.326,-.707,bones[1].elements[10]>0?.252:-.252).applyMatrix4(bones[1]);
    actor.tip.set(-6.236,.163,0).applyMatrix4(bones[7+tailJoints]);
    if(fade>.002)renderer.draw(mesh,rig,configure,1);
  }
  function sparks(configure){renderer.draw(mesh,rig,configure,1,true)}
  return {draw,sparks};
}
