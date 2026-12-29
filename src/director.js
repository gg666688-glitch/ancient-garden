import * as T from 'three';
// seconds, title, start & end [eye, target, vertical field of view, focus distance, iris]
const cuts=[
 [9,'华灯初上',[3.38,9.46,41.6,-3.86,6.1,-12,42,31,.63],[.36,6.63,30,-.82,5.31,-15,41,28,.42]],
 [6,'灯下炊烟',[.21,2.34,32.26,-4.48,1.81,28.68,42,5,.68],[-1.53,2.05,29.66,-5.11,1.58,28.95,44,3.7,.64]],
 [7,'锦绣游街',[-1.64,2.67,16.4,1.38,1.75,8.81,43,8,.48],[-1.53,2.46,10.18,2.53,1.57,8.34,49,4.1,.61]],
 [6,'花间小院',[3.5,2.29,-8.36,11.6,3.12,-7.99,51,8,.39],[8.1,2.61,-9.8,13.3,2.97,-6.27,53,5.7,.58]],
 [6,'回望南市',[1.85,4.68,-20,-2.72,2.19,3,42,17,.44],[-1.75,2.77,-14.32,.94,2.8,15,46,18,.44]],
 [8,'火树银花',[-1,5.4,-19,0,10.62,-52,49,33,.38],[2.3,12.35,2.86,-1.61,10.95,-50,45,39,.51]]
];
export const duration=cuts.reduce((a,b)=>a+b[0],0);
export function direct(camera,seconds){
  let u=seconds%duration,index=0;
  while(u>=cuts[index][0]){u-=cuts[index][0];index++}
  const [length,name,a,b]=cuts[index],t=u/length;
  const smooth=.4*t+.6*t*t*(3-2*t);
  const [x,y,z,tx,ty,tz,fov,focus,iris]=a.map((v,i)=>T.MathUtils.lerp(v,b[i],smooth));
  camera.position.set(x,y+.054*Math.sin(t*Math.PI),z);camera.lookAt(tx,ty,tz);
  camera.fov=fov+Math.max(0,1.23-camera.aspect)*20;camera.updateProjectionMatrix();
  const fade=Math.min(1,Math.min(u,length-u)*3.8);
  return {focus,iris,fade:.012+.988*fade*fade,name,index}
}
