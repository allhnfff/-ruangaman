import {worlds,inks,stories,progress} from './worlds.js';
const $=id=>document.getElementById(id);
const bindings={arrowup:[0,-1],w:[0,-1],arrowdown:[0,1],s:[0,1],arrowleft:[-1,0],a:[-1,0],arrowright:[1,0],d:[1,0]};
const colors=['Ungu','Merah muda','Kuning','Hijau','Biru'];

export function play({main,api,key,multi,code,e,exit}){
  const w=worlds[key],held=new Set(),reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
  let data,scene,stopped=false,finished=false,frameId,last=0,posted=0,inFlight=false,goal=null,ink=0,action=null;
  const pos={x:0,z:5};
  const distance=([x,z])=>Math.hypot(pos.x-x,pos.z-z);
  function hint(msg){$('hints').textContent=msg}
  function leave(){if(data)api('play',{cmd:'leave',ticket:data.ticket}).catch(()=>{})}
  function stop(){
    if(stopped)return;
    stopped=true;
    cancelAnimationFrame(frameId);
    window.removeEventListener('keydown',down);
    window.removeEventListener('keyup',up);
    window.removeEventListener('blur',blur);
    scene?.dispose();
    leave();
  }
  function target(x,z,at){
    if(!finished)goal={x,z,at};
  }
  function interact(at){
    if(finished||action)return;
    if(at===undefined)at=w.points.findIndex(p=>distance(p)<=Math.min(1.5,...w.points.map(distance)));
    if(at<0||distance(w.points[at])>1.51)return hint('Dekati salah satu objek atau pilih nomornya.');
    if(key==='friendship'&&!data.cells[at]){
      const [question,choices]=stories[at];
      hint(question);
      $('choices').innerHTML=choices.map(c=>`<button>${c}</button>`).join('');
      Array.from($('choices').children).forEach((b,choice)=>b.onclick=()=>{
        action={at,choice};$('choices').replaceChildren();
      });
    }else action={at,choice:ink};
  }
  function down(ev){
    if($('dialog').open||ev.target.closest('input,textarea,button,select,a,summary')&&ev.key===' ')return;
    const k=ev.key.toLowerCase();
    if(Object.hasOwn(bindings,k)){ev.preventDefault();held.add(k);goal=null}
    if(k===' '&&!ev.repeat){ev.preventDefault();interact()}
  }
  function up(ev){held.delete(ev.key.toLowerCase())}
  function blur(){held.clear()}
  function walk(dt){
    if(finished)return;
    let dx=0,dz=0;
    for(const k of held){dx+=bindings[k][0];dz+=bindings[k][1]}
    if(goal){
      dx=goal.x-pos.x;dz=goal.z-pos.z;
      if(Math.hypot(dx,dz)<(goal.at===undefined ? .08 : key==='draw' ? .55 : 1.02)){
        const at=goal.at;goal=null;
        if(at!==undefined)interact(at);
        return;
      }
    }
    const d=Math.hypot(dx,dz);
    if(d===0)return;
    const pad=goal?.at!==undefined&&key!=='draw'?1:0;
    const step=Math.min(dt*5.3,d-pad)/d;
    pos.x+=step*dx;pos.z+=step*dz;
    const scale=Math.max(1,Math.hypot(pos.x,pos.z)/6.7);
    pos.x/=scale;pos.z/=scale;
  }
  function drawState(previous){
    const p=progress(key,data.cells);
    const members=data.players.map(x=>x.me?'Kamu':x.alias).join(' · ');
    if($('players').textContent!==members)$('players').textContent=members;
    if(data.hint)hint(data.hint);
    const changed=previous?data.cells.findIndex((x,i)=>previous[i]!==x):-1;
    if(!previous||changed!==-1){
      $('points').textContent=p+' / '+w.goal;
      scene?.update(data.cells);
      Array.from($('targets').children).forEach((b,i)=>{
        const v=data.cells[i];
        b.textContent=(i+1)+(v===0?'':key==='garden'&&v===1?' •':' ✓');
      });
      if(p===w.goal){
        finished=true;hint('Berhasil! Semua tantangan selesai. Pilih dunia lain untuk melanjutkan.');
        $('doIt').hidden=true;$('choices').replaceChildren();
      }else if(previous)hint(key==='garden'?(data.cells[changed]===1?'Pilih tunas sekali lagi agar mekar.':'Bunga mekar! Rawat pot berikutnya.'):'Bagus, lanjutkan!');
    }
  }
  async function transmit(){
    inFlight=true;
    const cmd=action?'use':'tick',previous=data.cells;
    try{
      const sent={...pos};
      const pending=api('play',{cmd,ticket:data.ticket,...sent,...action});
      action=null;
      const fresh=await pending;
      if(stopped)return;
      data=fresh;
      const me=data.players.find(p=>p.me);
      if(Math.hypot(me.x-sent.x,me.z-sent.z)>.03){pos.x=me.x;pos.z=me.z}
      drawState(previous);
    }catch(err){
      if(!stopped){
        hint(err.status?err.message:'Koneksi terganggu. Menyambungkan kembali…');
        if(err.status)stop();
      }
    }finally{inFlight=false}
  }
  function frame(t){
    if(stopped)return;
    const dt=Math.min(.18,(t-last)/1000);
    last=t;walk(dt);
    if(!inFlight&&t-posted>=(action?135:multi?220:400)){
      posted=t;transmit();
    }
    scene?.draw(t,pos,data.players,dt);
    frameId=requestAnimationFrame(frame);
  }
  async function begin(){
    try{
      data=await api('play',{cmd:'enter',game:key,multi,code});
      if(stopped){leave();return}
      const initial=data.players.find(p=>p.me);
      pos.x=initial.x;pos.z=initial.z;
      main.innerHTML=`<section id="game" class="pad">
       <div class="gamebar"><h2>${w.title}</h2>
       ${data.code?`<strong>Kode ruang <code id="lobbyCode">${data.code}</code></strong>`:'<span>Solo</span>'}
       <strong id="points"></strong><button id="exitGame">Kembali</button></div>
       <p>${w.desc} Ketuk objek untuk mendekat, atau gunakan WASD dan spasi.</p>
       <div id="world"><div id="players"></div></div>
       <div class="spread"><div><div id="hints" role="status"></div><div id="choices"></div></div>
       <button id="doIt" class="primary">${w.verb}</button></div>
       <details id="mapList"><summary>Pilih objek dengan nomor</summary><div id="targets" class="actions">${w.points.map((_,i)=>`<button>${i+1}</button>`).join('')}</div></details>
       </section>`;
      $('exitGame').onclick=exit;
      $('doIt').onclick=()=>interact();
      Array.from($('targets').children).forEach((b,i)=>b.onclick=()=>target(...w.points[i],i));
      if(key==='draw'){
        $('choices').innerHTML=inks.map((_,i)=>`<button aria-pressed="${i===ink}">${colors[i]}</button>`).join('');
        Array.from($('choices').children).forEach((b,i)=>b.onclick=()=>{
          $('choices').children[ink].setAttribute('aria-pressed',false);ink=i;b.setAttribute('aria-pressed',true);
        });
      }
      try{
        const {createScene}=await import('./scene.js');
        if(stopped)return;
        scene=createScene($('world'),key,target,reduce);
      }catch(err){
        if(stopped)return;
        console.warn('WebGL',err.message);
        $('world').classList.add('simple');
        $('world').append('3D tidak tersedia di perangkat ini. Gunakan daftar objek untuk bermain.');
        $('mapList').open=true;
      }
      drawState();
      window.addEventListener('keydown',down);
      window.addEventListener('keyup',up);
      window.addEventListener('blur',blur);
      frameId=requestAnimationFrame(frame);
    }catch(err){
      if(stopped)return;
      main.innerHTML=`<div class="pad"><p role="alert">${e(err.status?err.message:'Gagal memuat dunia.')}</p><button id="back">Kembali</button></div>`;
      $('back').onclick=exit;stop();
    }
  }
  begin();
  return {stop};
}
