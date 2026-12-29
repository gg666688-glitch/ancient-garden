@echo off
cd /d D:\AI3D-Workstation\changan-integrated
echo Starting local server for Chang'an (4 Hero GLB replacements + 98 original citizens)...
echo Open http://127.0.0.1:4173/ in your browser (press C to roam street level).
npx --yes http-server -p 4173 -c-1
