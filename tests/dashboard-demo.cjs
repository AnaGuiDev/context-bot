// Run the actual dashboard handlers against a minimal DOM/storage adapter.
// No network, browser automation, packages or user data.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const {execFileSync}=require('node:child_process');
const translations=JSON.parse(execFileSync('python3',['-c','import json; from src.i18n import EN, ES; print(json.dumps([EN["DASH"], ES["DASH"]]))'],{encoding:'utf8'}));
for(const T of translations)for(const demo of [true,false])test(`${T.locale}: edits ${demo?'do not overwrite':'persist to'} local data`,()=>{
 const elements=new Map(),writes=[];
 function el(id){if(!elements.has(id))elements.set(id,{value:'',textContent:'',innerHTML:'',hidden:false,classList:{add(){},remove(){}},handlers:{},addEventListener(t,f){(this.handlers[t]??=[]).push(f)}});return elements.get(id)}
 const original=[{name:'Saved bot',color:'amarillo',status:'original',updated:'test'}];
 const saved=new Map([['context-bot:bots',JSON.stringify(original)]]);
 const sandbox={window:{CB_I18N:T},document:{getElementById:el,querySelectorAll:()=>[]},location:{search:demo?'?demo':''},URLSearchParams,structuredClone,localStorage:{getItem:k=>saved.get(k)??null,setItem:(k,v)=>{writes.push(k);saved.set(k,v)}},console};
 vm.runInNewContext(fs.readFileSync('src/js/dashboard.js','utf8'),sandbox);
 const fire=(id,type,target)=>el(id).handlers[type].forEach(f=>f({target}));
 fire('list','input',{dataset:{i:'0'},value:'light: yellow\nEdited status',classList:{contains:n=>n==='st'}});
 fire('ho-edit','input',{dataset:{g:'memory'},value:'Edited handoff'});
 assert.equal(sandbox.window.CB.bots[0].status,'light: yellow\nEdited status');
 if(demo){assert.deepEqual(writes,[]);assert.deepEqual(JSON.parse(saved.get('context-bot:bots')),original);assert.equal(el('live').hidden,true)}
 else {assert.equal(writes.length,2);assert.equal(JSON.parse(saved.get('context-bot:bots'))[0].handoff.memory[0],'Edited handoff')}
});

test('Spanish handoff keeps routines out of files',()=>{
 const T=translations[1];
 const elements=new Map();
 function el(id){if(!elements.has(id))elements.set(id,{value:'',textContent:'',innerHTML:'',hidden:false,classList:{add(){},remove(){}},handlers:{},addEventListener(t,f){(this.handlers[t]??=[]).push(f)}});return elements.get(id)}
 const sandbox={window:{CB_I18N:T},document:{getElementById:el,querySelectorAll:()=>[],activeElement:null},location:{search:''},URLSearchParams,structuredClone,localStorage:{getItem:()=>null,setItem(){}},console,URL:{createObjectURL:()=>'blob:x',revokeObjectURL(){}}};
 vm.runInNewContext(fs.readFileSync('src/js/dashboard.js','utf8'),sandbox);
 const example=fs.readFileSync('examples/TRASPASO.md.example','utf8');
 const parsed=JSON.parse(JSON.stringify(sandbox.window.CB.parseHandoff(example)));
 assert.deepEqual(parsed.items.routines,['Informe semanal · Lunes 9:00']);
 assert.ok(parsed.items.files.some(x=>x.includes('capitulo3.md')));
 assert.equal(parsed.items.files.some(x=>/informe semanal/i.test(x)),false);
 assert.equal(parsed.name,'Bot de la tesis');
 const migrator=['# TRASPASO','source_bot: Bot antiguo','light_at_handoff: yellow','','## Reglas de trabajo y preferencias','- Tono cercano','','## Cómo se hace','- bash scripts/build-site.sh','','## Tareas','- [en curso] Cerrar el capítulo','','## Archivos y rutas clave','- /workspace/tesis/capitulo3.md','','## Skills','- context-bot — instalada','','## Rutinas','- Informe semanal — lunes — activa','','## Secretos','secrets_excluded: sí'].join('\n');
 const moved=JSON.parse(JSON.stringify(sandbox.window.CB.parseHandoff(migrator)));
 assert.equal(moved.name,'Bot antiguo');
 assert.equal(moved.color,'amarillo');
 assert.deepEqual(moved.items.memory,['Tono cercano','bash scripts/build-site.sh']);
 assert.deepEqual(moved.items.tasks,['[en curso] Cerrar el capítulo']);
 assert.deepEqual(moved.items.files,['/workspace/tesis/capitulo3.md']);
 assert.deepEqual(moved.items.routines,['Informe semanal — lunes — activa']);
});
