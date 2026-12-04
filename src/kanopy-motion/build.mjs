import {build} from 'esbuild';
import fs from 'node:fs';
await build({entryPoints:['entry.jsx'],bundle:true,minify:true,format:'iife',target:['es2020'],jsx:'automatic',outfile:'../../public/kanopy/motion.js',define:{'process.env.NODE_ENV':'"production"'},legalComments:'linked'});
fs.copyFileSync('THIRD-PARTY-NOTICES.txt','../../public/kanopy/THIRD-PARTY-NOTICES.txt');
