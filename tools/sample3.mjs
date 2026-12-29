import {build} from 'esbuild';
import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
const html=`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>长安 · 第三轮角色样板</title><style>body{margin:0;background:#122437;color:#ffe3b0;font:15px KaiTi,serif}canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none}#ui{position:fixed;bottom:20px;left:20px;right:20px;padding:15px 20px;background:#180e16d9;border:1px solid #bd8b51}b{font-size:23px;font-weight:normal}span{margin-left:20px;color:#ddab7b}p{display:flex;gap:8px;flex-wrap:wrap;margin:12px 0}button{font:inherit;color:#ffe3b0;padding:7px 13px;background:#59291f;border:1px solid #b98953;cursor:pointer}button:hover{background:#965329}small{color:#e4bf88}</style><div id="ui"></div><script>/*PROGRAM*/</script>`;
for(const edition of ['before','src']){
 const r=await build({entryPoints:['round3/src/sample.js'],bundle:true,write:false,format:'iife',minify:true,loader:{'.webp':'dataurl'},plugins:[{name:'staged-characters',setup(b){
   b.onLoad({filter:/[\\/]crowd.js$/},async()=>({contents:await readFile('round3/'+edition+'/crowd.js','utf8'),loader:'js',resolveDir:resolve('round3/'+edition)}));
 }}]});
 await writeFile(edition==='src'?'round3/角色样板.html':'round3/before/第二版角色复现.html',html.replace('/*PROGRAM*/',()=>r.outputFiles[0].text.replaceAll('</script','<\\/script')));
}
