import {build} from 'esbuild';
import {readdir,readFile,writeFile} from 'node:fs/promises';
const soundBank={name:'street-recordings',setup(b){
  b.onResolve({filter:/^changan:audio$/},()=>({path:'sounds',namespace:'packed'}));
  b.onLoad({filter:/.*/,namespace:'packed'},async()=>{
    const [foley,voices]=await Promise.all([readdir('assets/foley'),readFile('assets/voices/index.json','utf8')]);
    const rows=[...foley.filter(f=>f.endsWith('.mp3')).map(file=>({file,dir:'foley',kind:file.slice(0,-4)})),...JSON.parse(voices.replace(/^\uFEFF/,''))];
    const data=await Promise.all(rows.map(async row=>{
      const bytes=await readFile('assets/'+(row.dir||'voices')+'/'+row.file);
      return {...row,encoded:bytes.toString('base64')}
    }));
    return {contents:JSON.stringify(data),loader:'json'}
  });
}};
const heroPack={name:'four-hero-glbs',setup(b){
  b.onResolve({filter:/^changan:heroes$/},()=>({path:'heroes',namespace:'packed-heroes'}));
  b.onLoad({filter:/.*/,namespace:'packed-heroes'},async()=>{
    const files=['char_01_child_girl_rigged.glb','char_02_adult_male_lod0_opt.glb','char_03_elder_merchant_lod0_opt.glb','char_04_adult_female_lod0_opt.glb'];
    const out={};
    for(const f of files){
      const buf=await readFile('assets/four_hero_glbs/'+f);
      out[f]=buf.toString('base64');
    }
    return {contents:JSON.stringify(out),loader:'json'};
  });
}};
const propsPack={name:'tang-props-glbs',setup(b){
  b.onResolve({filter:/^changan:props$/},()=>({path:'props',namespace:'packed-props'}));
  b.onLoad({filter:/.*/,namespace:'packed-props'},async()=>{
    const files=[
      'tang_touhu_pot.glb',
      'tang_arrow.glb',
      'tang_hand_lantern.glb',
      'tang_iron_forge.glb',
      'tang_spirit_lantern.glb',
      'tang_tea_cup.glb',
      'tang_tanghulu.glb',
      'tang_jujube_cake.glb',
      'tang_soup_bowl.glb',
      'tang_umbrella.glb',
      'tang_fan.glb',
    ];
    const out={};
    for(const f of files){
      const buf=await readFile('assets/props/'+f);
      out[f]=buf.toString('base64');
    }
    return {contents:JSON.stringify(out),loader:'json'};
  });
}};
const [prog,html,license]=await Promise.all([
build({entryPoints:['src/main.js'],bundle:true,format:'iife',target:['chrome110','safari16'],minify:true,write:false,loader:{'.webp':'dataurl'},plugins:[soundBank,heroPack,propsPack]}),
readFile('src/template.html','utf8'),readFile('assets/THREE-LICENSE.txt','utf8')]);
const code=prog.outputFiles[0].text.replaceAll('</script','<\\/script');
await writeFile('长安万家灯火.html',html.replace('/*PROGRAM*/',()=> '/*! three.js\n'+license+'*/\n'+code));
