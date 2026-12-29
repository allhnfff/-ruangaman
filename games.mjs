import {randomBytes} from 'node:crypto';
import {requireOk} from './store.mjs';
import {isMember} from './care.mjs';
import {worlds,actOn,progress} from './public/worlds.js';

export function games(now,blocked) {
  const sessions=new Map(), matches=new Map();
  function leave(id){
    const match=sessions.get(id);
    if(!match)return;
    sessions.delete(id);
    match.members.delete(id);
    if(!match.members.size)matches.delete(match.code);
  }
  function prune(){
    for(const [id,match] of sessions)if(now()-match.members.get(id).seen>90000)leave(id);
  }
  function step(user,body){
    requireOk(isMember(user));
    prune();
    const {id,cohort,alias}=user;
    requireOk(['leave','tick','use','enter'].includes(body.cmd),'Aksi permainan tidak dikenal.',400);
    if(body.cmd==='leave'){if(sessions.get(id)?.code===body.ticket)leave(id);return {}}
    let m=sessions.get(id),hint='';
    if(body.cmd==='enter'){
      const key=body.game;
      requireOk(typeof key==='string'&&Object.hasOwn(worlds,key),'Peta tidak ditemukan.',404);
      let match;
      if(body.code){
        match=matches.get(body.code);
        requireOk(match&&match.key===key&&match.cohort===cohort&&match.multi&&
          [...match.members.keys()].every(x=>!blocked(id,x)),'Undangan tidak tersedia untuk peta atau kelompok ini.',404);
        requireOk(match.members.size<8||match.members.has(id),'Ruang penuh.',409);
      }
      if(m===match&&m)return snapshot(m,id,'');
      leave(id);
      if(!match){
        const code=randomBytes(5).toString('hex').toUpperCase();
        match={code,key,cohort,multi:body.multi===true,cells:worlds[key].points.map(()=>0),members:new Map()};
        matches.set(code,match);
      }
      m=match;
      const used=new Set([...m.members.values()].map(p=>p.color));
      const color=[0,1,2,3,4,5,6,7].find(i=>!used.has(i));
      const x=[0,-1.65,1.65,-3.3,3.3,-4.95,4.95,0][color];
      m.members.set(id,{alias,x,z:color===7?3.25:Math.sqrt(25-x*x),seen:now(),moved:now(),color});
      sessions.set(id,m);
    }else{
      requireOk(m&&m.code===body.ticket,'Sesi bermain selesai. Masuk lagi dari daftar permainan.',409);
      const p=m.members.get(id);
      if([...m.members.keys()].some(x=>blocked(id,x))){leave(id);requireOk(false,'Ruang ditutup.',409)}
      const {x,z}=body;
      requireOk(Number.isFinite(x)&&Number.isFinite(z)&&Math.hypot(x,z)<=6.81,'Posisi tidak valid.',400);
      const delta=Math.hypot(x-p.x,z-p.z);
      if(delta<=Math.min(14,(now()-p.moved)*.008+0.6)){
        p.x=x;p.z=z;p.moved=now();
      }
      p.seen=now();
      if(body.cmd==='use'){
        const at=body.at,point=worlds[m.key].points[at];
        requireOk(Number.isInteger(at)&&point,'Pilih objek dahulu.',400);
        if(Math.hypot(p.x-point[0],p.z-point[1])>1.53)hint='Dekati objek terlebih dahulu.';
        else if(progress(m.key,m.cells)<worlds[m.key].goal)hint=actOn(m.key,m.cells,at,body.choice);
      }
    }
    return snapshot(m,id,hint);
  }
  function snapshot(m,id,hint){
    return {ticket:m.code,code:m.multi?m.code:'',game:m.key,cells:[...m.cells],hint,
      players:[...m.members].map(([who,p])=>({me:id===who,alias:p.alias,color:p.color,x:p.x,z:p.z}))};
  }
  return {step,leave,prune};
}
