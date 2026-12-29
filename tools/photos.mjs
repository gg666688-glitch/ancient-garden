import {open,still} from './browser.mjs';
import {writeFile,mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
const {p,b,errors}=await open(1440,1920);
try{
 await mkdir('shots',{recursive:true});
 for(const [name,w,h,params] of [
  ['07-长安灯市竖幅',1440,1920,[2.47,8.94,41,-2.83,3.7,-21,49,2.17]],
  ['08-朱雀长街',1920,1080,[-.86,1.73,32,0,4.85,0,59,2.34]],
  ['09-东市蜜饯',1920,1080,[-1.53,2.26,24,-5.44,2.04,19.7,52,2.42]],
  ['10-城门',1920,1080,[1.7,3.66,-28,0,7.34,-52,53,2.48]]
 ]){
  await p.setViewportSize({width:w,height:h});await p.waitForTimeout(150);
  await p.evaluate(v=>shot(...v),params);
  await writeFile('shots/'+name+'.jpg',await still(p,null,.965))
 }
 assert.equal(errors.length,0)
}finally{await b.close()}
