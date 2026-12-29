import {build} from 'esbuild';
import {readFile,writeFile} from 'node:fs/promises';
const html=await readFile('round3-child/src/view.html','utf8');
const r=await build({entryPoints:['round3-child/src/view.js'],bundle:true,write:false,format:'iife',minify:true,loader:{'.webp':'dataurl','.vrm':'dataurl','.glb':'dataurl','.png':'dataurl'}});
await writeFile('round3-child/儿童样板.html',html.replace('/*PROGRAM*/',()=>r.outputFiles[0].text.replaceAll('</script','<\\/script')));
