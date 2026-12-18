const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const block=fs.readFileSync('src/templates/_head.html','utf8').match(/<script>\s*([\s\S]*?)<\/script>/)[1].replaceAll('{{ALT}}','/es/');

function choose(lang,saved,language){
 const replaced=[];
 const storage=new Map(saved?[['cb-lang',saved]]:[]);
 const ctx={document:{documentElement:{lang}},localStorage:{getItem:k=>storage.get(k)||null},navigator:{language,languages:[language]},location:{search:'',hash:'',replace:u=>replaced.push(u)}};
 vm.runInNewContext(block,ctx);
 return replaced;
}

test('spanish browser on the english page goes to spanish',()=>assert.deepEqual(choose('en','','es-ES'),['/es/']));
test('a saved english choice stays',()=>assert.deepEqual(choose('en','en','es-ES'),[]));
test('a saved spanish choice leaves the english page',()=>assert.deepEqual(choose('en','es','en-US'),['/es/']));
test('an unknown saved choice does not bounce',()=>{
 assert.deepEqual(choose('en','fr','en-US'),[]);
 assert.deepEqual(choose('es','fr','es-ES'),[]);
});
