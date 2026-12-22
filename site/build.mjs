import { cp, mkdir, rm } from 'node:fs/promises';

await rm('dist',{recursive:true,force:true});
await mkdir('dist/server/data',{recursive:true});
await mkdir('dist/.openai',{recursive:true});
await cp('web','dist/client',{recursive:true,filter:source=>!source.endsWith('.md')&&!source.endsWith('.gitignore')&&!source.endsWith('.nojekyll')});
await cp('worker','dist/server',{recursive:true});
for(const file of ['study.js','course-progress.js','data/course.js'])await cp('web/'+file,'dist/server/'+file);
await cp('.openai/hosting.json','dist/.openai/hosting.json');
