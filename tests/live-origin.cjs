const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const source=fs.readFileSync('src/js/live.js','utf8');
function run(value,saved){
 const storage=new Map(saved?[['cb-live-base',saved]]:[]),els=new Map();
 const el=id=>{if(!els.has(id))els.set(id,{textContent:'',hidden:false});return els.get(id)};
 const ctx={URL,URLSearchParams,window:{CB_I18N:{live:{}},CB:{}},document:{getElementById:el},location:{search:value?'?live='+encodeURIComponent(value):'',origin:'https://contextbot.app',pathname:'/dashboard/'},localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},sessionStorage:{getItem:()=>null},console};
 vm.runInNewContext(source,ctx);return storage.get('cb-live-base');
}
for(const value of ['https://evil.example','https://mcp.contextbot.app.evil.example','https://mcp.contextbot.app/path','https://user:pass@mcp.contextbot.app','https://mcp.contextbot.app?x=1','https://mcp.contextbot.app/#x','http://192.168.1.1','https://mcp.contextbot.app:8443'])test('reject URL and stored base: '+value,()=>{assert.equal(run(value),undefined);assert.equal(run('',value),undefined)});
for(const value of ['https://mcp.contextbot.app/','http://localhost:8787','http://127.0.0.1:8787/'])test('accept base: '+value,()=>assert.equal(run(value),new URL(value).origin));

test('disconnect revokes the refresh token it just cleared locally',async()=>{
 const calls=[];
 const storage=new Map([['cb-live',JSON.stringify({base:'https://mcp.contextbot.app',access:'access-token',refresh:'refresh-token',exp:Date.now()+3600000})],['cb-live-client',JSON.stringify({base:'https://mcp.contextbot.app',redirect:'https://contextbot.app/dashboard/',id:'client-1'})]]);
 const els=new Map();
 const el=id=>{if(!els.has(id))els.set(id,{textContent:'',hidden:false,onclick:null});return els.get(id)};
 const bots=[{name:'Cafe\u0301',purpose:'',color:'verde',status:'',updated:''}];
 let saved=0;
 const ctx={URL,URLSearchParams,setInterval:()=>0,clearInterval(){},confirm:()=>false,fetch:async(url,opt)=>{calls.push({url:String(url),body:opt&&opt.body?String(opt.body):''});const u=String(url);if(u.includes('oauth-authorization-server'))return{ok:true,json:async()=>({revocation_endpoint:'https://mcp.contextbot.app/oauth/token',token_endpoint:'https://mcp.contextbot.app/oauth/token',authorization_endpoint:'https://mcp.contextbot.app/authorize'})};if(u.endsWith('/mcp/api/statuses'))return{ok:true,status:200,json:async()=>({bots:[{bot_name:'Caf\u00e9',colour:'red',updated_at:'2026-11-04T12:00:00.000Z'}]})};return{ok:true,status:200,json:async()=>({})}},window:{CB_I18N:{live:{connect:'Connect',disconnect:'Disconnect',off:'Off',on:'On {t}',loading:'…',none:'none',fail:'fail',expired:'expired',from_:'live',note:'est',turns:'{n}',share:'{n}',routines:'{n}',compacted:'c'},locale:'en-US'},CB:{bots,save(){saved++},stamp:()=>'now'}},document:{getElementById:el,hidden:false},location:{search:'',origin:'https://contextbot.app',pathname:'/dashboard/',hash:''},localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},sessionStorage:{getItem:()=>null,removeItem(){}},history:{replaceState(){}},console};
 vm.runInNewContext(source,ctx);
 for(let i=0;i<5;i++)await new Promise(r=>setImmediate(r));
 assert.equal(bots.length,1);
 assert.equal(bots[0].name,'Cafe\u0301');
 assert.equal(bots[0].color,'rojo');
 assert.equal(saved>0,true);
 els.get('live-go').onclick();
 for(let i=0;i<5;i++)await new Promise(r=>setImmediate(r));
 assert.equal(storage.has('cb-live'),false);
 const revoke=calls.find(c=>c.body.includes('refresh-token'));
 assert.ok(revoke,'revocation request');
 assert.match(revoke.body,/token_type_hint=refresh_token/);
 assert.match(revoke.body,/client_id=client-1/);
});
