import test from 'node:test';
import assert from 'node:assert/strict';
import {openStore,hour} from '../store.mjs';
import {worlds,stories,progress} from '../public/worlds.js';
import {games} from '../games.mjs';

function setup(t){
  let time=Date.parse('2026-12-29T16:59:00Z');
  const now=()=>time,advance=ms=>time+=ms;
  const db=openStore(':memory:',now);
  t.after(()=>db.close());
  const [a,b,kid,owner,doctor,other]=['adult','adult','teen','owner','psychiatrist','psychiatrist'].map(c=>db.create(c));
  const {read,write}=db.care;
  const play=games(now,db.blocked);
  const apply={action:'requestCare',topic:'Emosi',availability:'Sore',doctor:doctor.id,consent:true};
  return {db,a,b,kid,owner,doctor,other,advance,read,write,apply,play};
}
test('WIB rollover, one daily mood, ownership, deletion and retention',t=>{
  const {a,b,doctor,owner,advance,read,write,db}=setup(t);
  const entry={action:'mood',score:4,memo:'Catatan privat'};
  assert.throws(()=>write(a,{...entry,score:6}));
  write(a,entry);write(a,{...entry,score:3});
  assert.equal(read(a).moods.length,1);
  assert.equal(read(a).moods[0].score,3);
  assert.equal(read(a).today,'2026-12-29');
  write(b,{action:'forget',day:read(a).today});
  for(const u of [b,owner,doctor])assert.ok(!JSON.stringify(read(u)).includes(entry.memo));
  advance(60000);write(a,entry);
  assert.equal(read(a).moods.length,2);
  write(a,{action:'forget',day:read(a).today});assert.equal(read(a).moods.length,1);
  advance(30*24*hour);db.prune();assert.equal(read(a).moods.length,0);
});
test('saved material is per member and only the owner publishes team letters',t=>{
  const {a,b,owner,doctor,write,read,db}=setup(t);
  const change={action:'favorite',num:11,saved:true};
  write(a,change);write(a,change);
  assert.deepEqual(read(a).favorites,[11]);assert.deepEqual(read(b).favorites,[]);
  assert.throws(()=>write(a,{...change,num:15}));
  write(a,{...change,saved:false});assert.deepEqual(read(a).favorites,[]);
  const letter={action:'letter',num:4,text:'Judul'};
  for(const u of [a,doctor])assert.throws(()=>write(u,letter));
  write(owner,letter);assert.equal(db.care.letters()[0].body,'Judul');
});
test('verification required for a clinician, who cannot enter general chats',t=>{
  const {a,owner,doctor,db}=setup(t);
  const form={cohort:'psychiatrist',checked:true};
  assert.throws(()=>db.act(owner,'invite',form));
  assert.throws(()=>db.act(a,'invite',{...form,verified:true}));
  const invite=db.act(owner,'invite',{...form,verified:true});
  assert.equal(db.lookup(db.signIn(invite.code)).cohort,'psychiatrist');
  assert.throws(()=>db.act(doctor,'send',{room:'education'}));
  assert.deepEqual(Object.keys(db.state(doctor,'education')),['me']);
});
test('consent, assignment, withdrawal and case closure isolate all other roles',t=>{
  const {a,b,owner,other,doctor,apply,read,write}=setup(t);
  assert.throws(()=>write(a,{...apply,consent:false}));
  assert.throws(()=>write(a,{...apply,doctor:b.id}));
  assert.throws(()=>write(owner,apply));
  assert.equal(write(a,apply),doctor.id);
  assert.throws(()=>write(a,apply));
  assert.equal(read(doctor).requests[0].alias,a.alias);
  for(const u of [b,owner,other])assert.ok(!read(u).requests?.length);
  const num=read(a).requests[0].num;
  const reply={action:'answer',num,status:'diterima',reply:'Sore'};
  for(const u of [a,b,other,owner])assert.throws(()=>write(u,reply));
  assert.equal(write(doctor,reply),a.id);assert.equal(read(a).requests[0].reply,'Sore');
  assert.throws(()=>write(b,{action:'withdraw',num}));
  assert.equal(write(a,{action:'withdraw',num}),doctor.id);
  assert.throws(()=>write(doctor,reply));assert.deepEqual(read(doctor).requests,[]);
  write(a,apply);write(doctor,{...reply,num:read(a).requests[0].num,status:'selesai'});
  assert.deepEqual(read(doctor).requests,[]);
});
test('a suspended member is hidden from the assigned provider, expired requests are purged',t=>{
  const {a,owner,doctor,read,write,apply,advance,db}=setup(t);
  write(a,apply);db.act(owner,'pause',{peer:a.id});
  assert.deepEqual(read(doctor).requests,[]);
  db.act(owner,'resume',{peer:a.id});
  advance(30*24*hour);db.prune();assert.deepEqual(read(doctor).requests,[]);
});
test('game sessions enforce age, blocks, room, distance, expiry and shared progress',t=>{
  const {a,b,kid,doctor,owner,play,advance,db}=setup(t);
  const join={cmd:'enter',game:'garden',multi:true};
  const {code,ticket}=play.step(a,join);
  for(const u of [kid,doctor,owner])assert.throws(()=>play.step(u,{...join,code}));
  assert.throws(()=>play.step(b,{...join,code,game:'world'}));
  assert.equal(play.step(b,{...join,code}).players.length,2);
  const use={cmd:'use',x:-4,z:-2,at:0,ticket};
  assert.equal(play.step(a,use).cells[0],0);
  advance(2000);play.step(a,use);
  assert.equal(play.step(b,{cmd:'tick',ticket,x:0,z:5}).cells[0],1);
  db.act(a,'block',{peer:b.id});
  assert.throws(()=>play.step(b,use));assert.throws(()=>play.step(b,{...join,code}));
  advance(91000);assert.throws(()=>play.step(a,use));
});
for(const [key,w] of Object.entries(worlds))test('solo can complete '+w.title,t=>{
  const {play,a,b,advance}=setup(t);
  let data=play.step(a,{cmd:'enter',game:key});
  assert.throws(()=>play.step(b,{cmd:'enter',game:key,code:data.ticket}));
  for(const [at,[x,z]] of w.points.entries()){
    advance(2000);
    const use={cmd:'use',ticket:data.ticket,x,z,at,choice:key==='friendship'?stories[at][2]:1};
    data=play.step(a,use);
    if(key==='garden')data=play.step(a,use);
  }
  assert.equal(progress(key,data.cells),w.goal);
});
