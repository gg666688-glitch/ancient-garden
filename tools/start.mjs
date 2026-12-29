import {spawn} from 'node:child_process';
import {resolve} from 'node:path';
const command=process.platform==='win32'?'explorer.exe':process.platform==='darwin'?'open':'xdg-open';
spawn(command,[resolve('长安万家灯火.html')],{detached:true,stdio:'ignore'}).unref();
