import {createServer} from 'node:http';
import {execFile} from 'node:child_process';
import {readFileSync,mkdirSync,existsSync} from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {join,resolve} from 'node:path';
import {openStore,Problem,requireOk,token,digest} from './store.mjs';
import {games} from './games.mjs';

const root=fileURLToPath(new URL('.',import.meta.url));
const assets={'/':'index.html','/style.css':'style.css','/main.css':'main.css','/garden.svg':'garden.svg','/app-proto.js':'app-proto.js','/live.js':'live.js','/poster.css':'poster.css','/poster.js':'poster.js'};

const protoAssets={
 '/style-v8.css':'style.css','/app-v8.js':'app.js','/proto/style.css':'proto/style.css','/proto/main.css':'proto/main.css','/proto/app.js':'proto/app.js','/proto/live.js':'proto/live.js','/proto/data.js':'proto/data.js','/proto/poster.css':'proto/poster.css','/proto/poster.js':'proto/poster.js',
 '/assets/moona.webp':'assets/moona.webp','/assets/moona-happy.webp':'assets/moona-happy.webp','/assets/moona-happy.gif':'assets/moona-happy.gif','/assets/moona-theme.mp3':'assets/moona-theme.mp3',
 '/learn/posters/kenali-perundungan.html':'learn-hub/posters/kenali-perundungan.html','/learn/posters/aman-di-dunia-digital.html':'learn-hub/posters/aman-di-dunia-digital.html','/learn/posters/jadi-teman-yang-peduli.html':'learn-hub/posters/jadi-teman-yang-peduli.html',
 '/learn/posters/poster.css':'proto/poster.css','/learn/posters/poster.js':'proto/poster.js',
};
Object.assign(assets,protoAssets);
for(const name of ['portal.css','portal.js','worlds.js','play.js','scene.js','mascot.svg','resources.js','vendor/three.module.js','vendor/three.core.js'])assets['/'+name]=name;
assets['/proto/']= 'proto/index.html';
assets['/v2/']= 'v2/index.html';
assets['/v2/index.html']= 'v2/index.html';
assets['/v2/portal.css']= 'v2/portal.css';
assets['/v2/app.js']= 'v2/app.js';
assets['/v2/style.css']= 'v2/style.css';

for(const id of ['garden','puzzle','draw','friendship','world'])assets['/maps/'+id+'.jpg']='maps/'+id+'.jpg';
const mime={jpg:'image/jpeg',html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',svg:'image/svg+xml',webp:'image/webp',gif:'image/gif',mp3:'audio/mpeg'};
const readCookie=(req,key)=>(req.headers.cookie||'').split(';').map(s=>s.trim()).find(c=>c.startsWith(key+'='))?.slice(key.length+1)||'';
async function parse(req){
  requireOk(req.headers['content-type']?.split(';')[0]==='application/json','Gunakan teks saja.',415);
  const chunks=[];
  let size=0;
  for await (const chunk of req){
    size+=chunk.length;
    requireOk(size<=4096,'Permintaan terlalu panjang.',413);
    chunks.push(chunk);
  }
  try{
    const input=JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if(input&&typeof input==='object'&&!Array.isArray(input))return input;
  }catch{}
  throw new Problem(400,'Periksa isianmu.');
}
export function createApp({demo=false,origin,file=':memory:',google=null,now=Date.now,remoteFetch=fetch}={}){
  const site=new URL(origin);
  const secure=site.protocol==='https:';
  if(site.origin!==origin||(!secure&&(!['localhost','127.0.0.1'].includes(site.hostname)||site.protocol!=='http:')))throw Error('APP_ORIGIN harus HTTPS atau alamat lokal tanpa path.');
  if(demo&&(secure||file!==':memory:'||google))throw Error('Demo hanya untuk loopback tanpa data persisten.');
  const store=openStore(file,now);
  const play=games(now,store.blocked);
  store.prune();
  const cookie=(name,s,max)=>name+'='+s+'; HttpOnly; SameSite=Lax; Path=/; Max-Age='+max+(secure?'; Secure':'');
  const sessionName=secure?'__Host-ra':'ra';
  const streams=new Set(),pending=new Map(),rates=new Map();
  const choices=demo?[
    store.create('adult','Awan Teduh'),store.create('adult','Lili Senja'),store.create('adult','Melati Pagi'),
    store.create('teen','Bintang Biru'),store.create('teen','Teratai Ungu'),store.create('owner','Pengelola'),
    store.create('psychiatrist','Pendamping Uji')
  ]:[];
  const files={...assets};
  if(existsSync(join(root,'public/moona.webp')))files['/moona.webp']='moona.webp';
  let lastSweep=now();
  function notify(u,a,data) {
    for(const s of streams){
      const visitor=store.lookup(s.sid);
      if(!visitor){s.res.end('event: expired\ndata: 1\n\n');continue}
      if(u.cohort==='owner'||visitor.id===u.id||
        (visitor.cohort==='owner'&&a==='report')||
        (visitor.cohort===u.cohort&&a!=='report'&&
          (a==='delete'||data.peer===visitor.id||
          (a==='send'&&(!data.room.startsWith('dm/')||data.room.slice(3)===visitor.id)))))
        s.res.write('event: update\ndata: 1\n\n');
    }
  }
  const timer=setInterval(()=>{
    const time=now();
    play.prune();
    for(const x of streams) {
      if(!store.lookup(x.sid)) x.res.end('event: expired\ndata: 1\n\n');
      else x.res.write(': keep-alive\n\n');
    }
    for(const [k,v] of rates)if(v.until<=time)rates.delete(k);
    for(const [k,v] of pending)if(v.until<=time)pending.delete(k);
    if(time-lastSweep>=60000){
      lastSweep=time;
      store.prune();
      for(const s of streams)s.res.write('event: update\ndata: 1\n\n');
    }
  },15000).unref();
  function limit(key,n) {
    let row=rates.get(key);
    if(!row||row.until<=now())rates.set(key,row={until:now()+60000,count:0});
    requireOk(++row.count<=n,'Tunggu satu menit sebelum mencoba lagi.',429);
  }
  const callback=origin+'/auth/google/callback';
  async function dispatch(req,res) {
    const url=new URL(req.url,origin);
    const path=url.pathname;
    const sid=readCookie(req,sessionName);
    const json=(v,status=200)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(v))};
    const login=newSid=>{
      res.setHeader('Set-Cookie',cookie(sessionName,newSid,12*3600));
      for(const s of streams){
        const active=store.lookup(s.sid);
        if(!active)s.res.end('event: expired\ndata: 1\n\n');
        else if(active.cohort==='owner')s.res.write('event: update\ndata: 1\n\n');
      }
    };
    res.setHeader('Cache-Control','no-store');
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('X-Frame-Options','DENY');
    res.setHeader('Content-Security-Policy',"default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; base-uri 'none'; frame-ancestors 'none'; form-action 'self'; object-src 'none'; media-src 'self' blob:; frame-src https://www.youtube-nocookie.com https://www.youtube.com");
    res.setHeader('Permissions-Policy','camera=(), microphone=(), geolocation=()');
    res.setHeader('Referrer-Policy','no-referrer');
    if(secure)res.setHeader('Strict-Transport-Security','max-age=31536000');
    requireOk(req.headers.host===site.host&&url.origin===origin);
    if(req.method==='GET'){
      if(Object.hasOwn(files,path)){
        const name=files[path];
        const bytes=readFileSync(join(root,'public',name));
        res.writeHead(200,{'Content-Type':mime[name.split('.').pop()]});res.end(bytes);return;
      }
      if(path==='/auth/google/callback'&&google){
        const key=readCookie(req,'ra-state');
        const attempt=pending.get(key);
        const fail=why=>{res.writeHead(303,{Location:'/?auth='+why});res.end()};
        if(!attempt||attempt.until<=now()||key!==url.searchParams.get('state'))return fail('invalid');
        pending.delete(key);
        try{
          const code=url.searchParams.get('code');
          if(!code)return fail('cancel');
          const r=await remoteFetch('https://oauth2.googleapis.com/token',{method:'POST',signal:AbortSignal.timeout(8000),body:new URLSearchParams({
            code,client_id:google.id,client_secret:google.secret,redirect_uri:callback,grant_type:'authorization_code',code_verifier:attempt.verifier
          })});
          if(!r.ok)return fail('invalid');
          const t=await r.json();
          if(!t.access_token)return fail('invalid');
          const info=await remoteFetch('https://openidconnect.googleapis.com/v1/userinfo',{signal:AbortSignal.timeout(8000),headers:{Authorization:'Bearer '+t.access_token}});
          if(!info.ok)return fail('invalid');
          const profile=await info.json();
          if(!profile.sub||typeof profile.sub!=='string')return fail('invalid');
          login(store.signIn(attempt.code,digest('google/'+profile.sub)));
          res.writeHead(303,{Location:'/'});res.end();return;
        }catch(e){return fail(e.status===409?'registered':e instanceof Problem?'invite':'invalid')}
      }
      const u=store.lookup(sid);
      if(path==='/api/setup')return json({demo,google:!!google,authenticated:!!u,mascot:!!files['/moona.webp'],choices:choices.map(p=>({alias:p.alias,cohort:p.cohort}))});
      if(path==='/api/letters')return json(store.care.letters());
      requireOk(u,'Silakan masuk kembali.',401);
      if(path==='/api/care')return json(store.care.read(u));
      if(path==='/api/state')return json(store.state(u,url.searchParams.get('room')||'education'));
      if(path==='/api/events'){
        requireOk([...streams].filter(s=>s.sid===sid).length<6,'Terlalu banyak tab aktif.',429);
        res.writeHead(200,{'Content-Type':'text/event-stream','X-Accel-Buffering':'no','Connection':'keep-alive'});
        const item={sid,res};
        streams.add(item);
        res.on('close',()=>streams.delete(item));
        res.write('retry: 2500\nevent: update\ndata: 1\n\n');
        return;
      }
      throw new Problem(404,'Tidak ditemukan.');
    }
    requireOk(req.method==='POST'&&req.headers.origin===origin&&req.headers['x-safe-talk']==='1');
    const input=await parse(req);
    if(path==='/api/login'){
      const ip=secure?req.headers['x-real-ip']||req.socket.remoteAddress:req.socket.remoteAddress;
      limit('login/'+ip,demo?120:30);
      requireOk(input.agree===true,'Baca dan setujui aturan ruang.');
      const code=typeof input.code==='string'?input.code.trim().slice(0,80):'';
      if(demo){
        requireOk(Number.isInteger(input.index)&&choices[input.index]);
        login(store.session(choices[input.index]));return json({});
      }
      if(google){
        const state=token(),verifier=token();
        pending.set(state,{code,verifier,until:now()+10*60000});
        res.setHeader('Set-Cookie',cookie('ra-state',state,600));
        const params=new URLSearchParams({client_id:google.id,redirect_uri:callback,response_type:'code',scope:'openid',state,
          prompt:'select_account',code_challenge:digest(verifier),code_challenge_method:'S256'});
        return json({redirect:'https://accounts.google.com/o/oauth2/v2/auth?'+params});
      }
      login(store.signIn(code));return json({});
    }
    const u=store.lookup(sid);
    requireOk(u,'Silakan masuk kembali.',401);
    if(path==='/api/logout'){
      play.leave(u.id);
      store.logout(sid);
      res.setHeader('Set-Cookie',cookie(sessionName,'',0));
      for(const s of streams)if(s.sid===sid)s.res.end('event: expired\ndata: 1\n\n');
      return json({});
    }
    if(path==='/api/play'){
      limit('game/'+u.id,480);
      if(input.cmd==='enter')limit('lobby/'+u.id,30);
      return json(play.step(u,input));
    }
    if(path==='/api/care'){
      limit('care/'+u.id,90);
      const target=store.care.write(u,input);
      if(target)for(const s of streams){
        if(store.lookup(s.sid)?.id===target)s.res.write('event: care\ndata: 1\n\n');
      }
      return json(store.care.read(u));
    }
    requireOk(path==='/api/action'&&typeof input.action==='string','Permintaan tidak dikenal.',400);
    for(const k of ['room','peer','client','reason'])if(Object.hasOwn(input,k)) requireOk(typeof input[k]==='string','Periksa isian.',400);
    if(['delete','report','remove','dismiss'].includes(input.action))requireOk(Number.isSafeInteger(input.num),'Pilih pesan.',400);
    if(['request','accept','block','unblock','end','pause','resume','renew'].includes(input.action))requireOk(typeof input.peer==='string','Pilih pengguna.',400);
    if(input.action==='send')requireOk(typeof input.room==='string'&&typeof input.client==='string'&&Object.keys(input).every(k=>['room','body','action','client'].includes(k)),'Hanya teks yang dapat dikirim.',400);
    limit('write/'+u.id,90);
    if(input.action==='request')limit('requests/'+u.id,5);
    const result=store.act(u,input.action,input);
    if(input.action==='pause')play.leave(input.peer);
    if(input.action==='block')play.leave(u.id);
    notify(u,input.action,input);
    return json(result||{});
  }
  const server=createServer((req,res)=>dispatch(req,res).catch(e=>{
    if(res.headersSent)return res.end();
    const expected=e instanceof Problem;
    if(!expected)console.error('Server error',e.code||e.name);
    res.writeHead(expected?e.status:500,{'Content-Type':'application/json'});
    res.end(JSON.stringify({error:expected?e.message:'Permintaan belum dapat diproses.'}));
  }));
  const stop=()=>{clearInterval(timer);for(const s of streams)s.res.end();server.close();store.close()};
  return {server,store,stop};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const demo=process.argv.includes('--demo');
  const port=Number(process.env.PORT|| (demo?4317:4318));
  const origin=demo?'http://127.0.0.1:'+port:process.env.APP_ORIGIN||'http://127.0.0.1:'+port;
  const {GOOGLE_CLIENT_ID:id,GOOGLE_CLIENT_SECRET:secret}=process.env;
  if(!demo&&!!id!==!!secret)throw Error('Lengkapi konfigurasi Google di server.');
  const dir=resolve(process.env.DATA_DIR||join(root,'data'));
  if(!demo)mkdirSync(dir,{recursive:true,mode:0o700});
  const app=createApp({demo,origin,file:demo?':memory:':join(dir,'talk.sqlite'),google:!demo&&id?{id,secret}:null});
  app.server.listen(port,'127.0.0.1',()=>{
    if(!demo&&(!app.store.ownerExists()||process.argv.includes('--owner-code'))){
      const owner=app.store.owner()||app.store.create('owner','Pengelola');
      if(!owner.subject)console.log('Undangan pengelola, sekali pakai, berlaku 15 menit:',app.store.invite(owner).code);
    }
    console.log('RuangAman '+(demo?'· simulasi lokal ':'· undangan ')+origin);
    if(process.platform==='win32'&&process.argv.includes('--open')&&origin==='http://127.0.0.1:'+port){
      execFile('explorer.exe',[origin+'/'],{windowsHide:true},()=>{});
    }
  });
  process.once('SIGINT',app.stop);
  process.once('SIGTERM',app.stop);
}
