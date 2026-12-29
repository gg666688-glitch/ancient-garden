import {open,still} from './browser.mjs';
import {writeFile,mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
const {b,p,errors}=await open(1920,1080);
try{
  await mkdir('round2/stills',{recursive:true});
  const shots=[
    ['01-上元',2.32,8.9,40,-3.4,6.08,-12,42.7,2.02],
    ['02-果子铺',-1.2,1.55,23,-4.5,1.5,20,49,3],
    ['03-清风楼下',1.69,1.51,30.35,4.12,1.23,30.65,49,4.6],
    ['04-逐灯',.59,1.21,33.15,-.8,.86,28.28,39,5.82],
    ['05-花间',7.63,2.32,-9.6,13.3,2.85,-6.27,52,8.9],
    ['06-城楼',1.3,6.2,-20,0,11,-51,56,15.61]];
  for(const [file,...v] of shots){
    await p.evaluate(v=>shot(...v),v);await writeFile('round2/stills/'+file+'.jpg',await still(p,null,.97))
  }
  assert.equal(errors.length,0)
}finally{await b.close()}
