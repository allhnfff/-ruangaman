import {DatabaseSync} from 'node:sqlite';
import {randomBytes,randomInt,createHash} from 'node:crypto';
import {checkMessage} from './moderation.mjs';
import {careStore,isMember} from './care.mjs';

export const rooms=['education','motivation','friendship','hobby','reflection'];
export const hour=3600000;
export const token=()=>randomBytes(32).toString('base64url');
export const digest=s=>createHash('sha256').update(s).digest('hex');
export class Problem extends Error {
  constructor(status,message) {super(message);this.status=status}
}
export function requireOk(value,message='Akses tidak tersedia.',status=403) {
  if(!value) throw new Problem(status,message);
}
const pair=(a,b)=>[a,b].sort();
const thread=(a,b)=>pair(a,b).join('.');
const plants=['Awan','Melati','Bintang','Lili','Anggrek','Embun','Senja','Pelangi','Purnama','Mentari','Teratai','Mawar'];
const adjectives=['Teduh','Biru','Ungu','Ceria','Lembut','Pagi','Tenang','Hangat','Sejuk','Jingga','Kecil','Damai'];
const pick=list=>list[randomInt(list.length)];
const inviteError='Kode tidak sesuai, sudah digunakan, atau kedaluwarsa.';
const id=()=>randomBytes(12).toString('hex');
export const reasons=['Perundungan','Data pribadi','Ancaman','Spam','Lainnya'];

export function openStore(file, now=Date.now) {
  const db=new DatabaseSync(file);
  db.exec("PRAGMA foreign_keys=ON;PRAGMA journal_mode=WAL;PRAGMA secure_delete=ON;PRAGMA busy_timeout=5000;");
  db.exec([
    "CREATE TABLE IF NOT EXISTS people(id TEXT PRIMARY KEY, alias TEXT UNIQUE NOT NULL, cohort TEXT NOT NULL CHECK(cohort IN ('adult','teen','owner','psychiatrist')), subject TEXT UNIQUE, paused INTEGER DEFAULT 0, quiet INTEGER DEFAULT 0, strikes INTEGER DEFAULT 0, lastStrike INTEGER DEFAULT 0, joined INTEGER NOT NULL)",
    "CREATE TABLE IF NOT EXISTS invites(hash TEXT PRIMARY KEY,person TEXT NOT NULL REFERENCES people(id),until INTEGER NOT NULL)",
    "CREATE TABLE IF NOT EXISTS sessions(hash TEXT PRIMARY KEY,person TEXT NOT NULL REFERENCES people(id),until INTEGER NOT NULL)",
    "CREATE TABLE IF NOT EXISTS blocks(src TEXT REFERENCES people(id),dst TEXT REFERENCES people(id),PRIMARY KEY(src,dst))",
    "CREATE TABLE IF NOT EXISTS links(a TEXT REFERENCES people(id),b TEXT REFERENCES people(id),sender TEXT,accepted INTEGER DEFAULT 0,created INTEGER,PRIMARY KEY(a,b))",
    "CREATE TABLE IF NOT EXISTS declined(src TEXT REFERENCES people(id),dst TEXT REFERENCES people(id),until INTEGER,PRIMARY KEY(src,dst))",
    "CREATE TABLE IF NOT EXISTS messages(num INTEGER PRIMARY KEY AUTOINCREMENT,room TEXT,author TEXT REFERENCES people(id),body TEXT NOT NULL,created INTEGER,client TEXT,UNIQUE(author,client))",
    "CREATE INDEX IF NOT EXISTS by_room ON messages(room,num)",
    "CREATE TABLE IF NOT EXISTS reports(num INTEGER PRIMARY KEY AUTOINCREMENT,msg INTEGER,reporter TEXT REFERENCES people(id),author TEXT REFERENCES people(id),body TEXT,reason TEXT,created INTEGER,closed INTEGER DEFAULT 0,UNIQUE(msg,reporter))",
    "CREATE TABLE IF NOT EXISTS actions(num INTEGER PRIMARY KEY AUTOINCREMENT,action TEXT,person TEXT,created INTEGER)",
  ].join(';'));
  const one=(sql,...args)=>db.prepare(sql).get(...args);
  const many=(sql,...args)=>db.prepare(sql).all(...args);
  const run=(sql,...args)=>db.prepare(sql).run(...args);
  const care=careStore({db,one,many,run,now,requireOk});
  function atomic(fn){
    db.exec('BEGIN IMMEDIATE');
    try{const val=fn();db.exec('COMMIT');return val}
    catch(e){db.exec('ROLLBACK');throw e}
  }
  const person=pid=>one('SELECT * FROM people WHERE id=?',pid);
  const ownerExists=()=>!!one("SELECT 1 FROM people WHERE cohort='owner'");
  function create(cohort,alias=null) {
    requireOk(['adult','teen','owner','psychiatrist'].includes(cohort));
    if(!alias) {
      do {alias=pick(plants)+' '+pick(adjectives)+' '+randomInt(10,100)}
      while(one('SELECT 1 FROM people WHERE alias=?',alias));
    }
    const pid=id();
    run('INSERT INTO people(id,alias,cohort,joined) VALUES(?,?,?,?)',pid,alias,cohort,now());
    return person(pid);
  }
  function invite(user) {
    const code=randomBytes(16).toString('base64url');
    const until=now()+(user.cohort==='owner'?0.25:24)*hour;
    run('DELETE FROM invites WHERE person=?',user.id);
    run('INSERT INTO invites VALUES(?,?,?)',digest(code),user.id,until);
    return {code,until,alias:user.alias};
  }
  function session(user) {
    requireOk(user&&!user.paused,'Akun dijeda. Hubungi pengelola.');
    const sid=token();
    run('INSERT INTO sessions VALUES(?,?,?)',digest(sid),user.id,now()+12*hour);
    return sid;
  }
  const lookup=sid=>one('SELECT p.* FROM people p JOIN sessions s ON s.person=p.id WHERE hash=? AND until>? AND paused=0',digest(sid),now());
  function signIn(code,subject=null){
    return atomic(()=>{
      if(subject){
        const known=one('SELECT * FROM people WHERE subject=?',subject);
        if(known){
          requireOk(!code,'Akun ini sudah terdaftar. Kosongkan kode dan masuk kembali.',409);
          return session(known);
        }
      }
      const found=one('SELECT p.* FROM people p JOIN invites i ON p.id=i.person WHERE i.hash=? AND i.until>?',digest(code),now());
      requireOk(found&&!found.subject,code?inviteError:'Masukkan undangan untuk login pertama.',401);
      if(subject)run('UPDATE people SET subject=? WHERE id=?',subject,found.id);
      run('DELETE FROM invites WHERE person=?',found.id);
      run('DELETE FROM sessions WHERE person=?',found.id);
      return session(found);
    });
  }
  const blocked=(a,b)=>!!one('SELECT 1 FROM blocks WHERE (src=? AND dst=?) OR (src=? AND dst=?)',a,b,b,a);
  const connected=(a,b)=>one('SELECT * FROM links WHERE a=? AND b=?',...pair(a,b));
  function peer(u,pid) {
    const p=person(pid);
    requireOk(p&&p.id!==u.id&&!p.paused&&p.cohort===u.cohort&&u.cohort!=='owner'&&!blocked(u.id,p.id),'Pengguna tidak tersedia.');
    return p;
  }
  function channel(u,r){
    requireOk(isMember(u));
    if(rooms.includes(r)) return u.cohort+'/'+r;
    requireOk(/^dm\/[0-9a-f]{24}$/.test(r)&&u.cohort==='adult','Percakapan tidak tersedia.');
    const p=peer(u,r.slice(3));
    requireOk(connected(u.id,p.id)?.accepted,'Kedua peserta perlu menyetujui percakapan.');
    return thread(u.id,p.id);
  }
  function view(u,m) {
    if(!m||u.cohort==='owner')return false;
    if(m.author!==u.id&&blocked(u.id,m.author))return false;
    if(m.room.startsWith(u.cohort+'/'))return true;
    const [a,b]=m.room.split('.');
    return u.cohort==='adult'&&(a===u.id||b===u.id)&&!!connected(a,b)?.accepted;
  }
  function state(u,r){
    const me={id:u.id,alias:u.alias,cohort:u.cohort,quiet:u.quiet};
    if(u.cohort==='psychiatrist')return {me};
    if(u.cohort==='owner') return {
      me,people:many("SELECT id,alias,cohort,paused,quiet,joined, subject IS NOT NULL AS linked, EXISTS(SELECT 1 FROM invites WHERE person=people.id AND until>?) AS pending FROM people WHERE cohort!='owner' ORDER BY joined DESC, rowid DESC",now()),
      reports:many('SELECT r.num,p.alias,r.author,r.reason,r.body,r.created FROM reports r JOIN people p ON p.id=r.author WHERE closed=0 ORDER BY r.num DESC'),
      activity:many('SELECT a.action,p.alias,a.created FROM actions a LEFT JOIN people p ON p.id=a.person ORDER BY a.num DESC LIMIT 15')
    };
    const room=channel(u,r);
    const messages=many('SELECT m.num,m.body,m.created,m.author,p.alias FROM messages m JOIN people p ON p.id=m.author WHERE room=? AND m.created>? AND NOT EXISTS(SELECT 1 FROM blocks WHERE (src=? AND dst=m.author) OR (dst=? AND src=m.author)) ORDER BY m.num DESC LIMIT 80',room,now()-24*hour,u.id,u.id).reverse();
    const links=many('SELECT p.id,p.alias,l.accepted,l.sender FROM links l JOIN people p ON p.id=CASE WHEN l.a=? THEN l.b ELSE l.a END WHERE (l.a=? OR l.b=?) AND p.paused=0 AND (l.accepted=1 OR l.created>?) ORDER BY l.created DESC',u.id,u.id,u.id,now()-24*hour);
    return {me,messages,room:r,links,blocked:many('SELECT p.id,p.alias FROM people p JOIN blocks b ON b.dst=p.id WHERE b.src=?',u.id)};
  }
  const activity=(action,pid)=>run('INSERT INTO actions(action,person,created) VALUES(?,?,?)',action,pid,now());
  function ownerAction(u,a,input){
    requireOk(u.cohort==='owner');
    if(a==='invite'){
      const clinician=input.cohort==='psychiatrist'&&input.verified===true;
      requireOk((['adult','teen'].includes(input.cohort)||clinician)&&input.checked===true,'Konfirmasikan verifikasi peserta dan kelompok usia.');
      return atomic(()=>{
        const target=create(input.cohort);
        activity('Undangan dibuat',target.id);
        return invite(target);
      });
    }
    if(['remove','dismiss'].includes(a)){
      const report=one('SELECT * FROM reports WHERE num=? AND closed=0',input.num);
      requireOk(report,'Laporan sudah ditangani.',409);
      return atomic(()=>{
        if(a==='remove'){
          run('DELETE FROM messages WHERE num=?',report.msg);
          run("UPDATE reports SET body='',closed=1 WHERE msg=?",report.msg);
        }else run("UPDATE reports SET closed=1,body='' WHERE num=?",report.num);
        activity(a==='remove'?'Pesan dihapus':'Laporan ditutup',report.author);
      });
    }
    const p=person(input.peer);
    requireOk(p&&p.cohort!=='owner');
    if(a==='renew'){
      requireOk(!p.subject&&!p.paused,'Akses ini sudah ditautkan ke Google atau sedang dijeda.');
      activity('Kode diganti',p.id);
      return invite(p);
    }
    requireOk(a==='pause'||a==='resume');
    return atomic(()=>{
      run('UPDATE people SET paused=? WHERE id=?',Number(a==='pause'),p.id);
      if(a==='pause'){
        run('DELETE FROM sessions WHERE person=?',p.id);
        run('DELETE FROM invites WHERE person=?',p.id);
        run('DELETE FROM links WHERE a=? OR b=?',p.id,p.id);
        run("DELETE FROM messages WHERE instr(room,'.')>0 AND (author=? OR instr(room,?)>0)",p.id,p.id);
      }
      activity(a==='pause'?'Akses dijeda':'Akses dipulihkan',p.id);
    });
  }
  function act(u,a,input){
    if(u.cohort==='owner')return ownerAction(u,a,input);
    requireOk(isMember(u));
    if(a==='send'){
      const room=channel(u,input.room);
      requireOk(/^[0-9a-z-]{12,64}$/i.test(input.client||''),'Identitas pesan tidak valid.',400);
      if(one('SELECT num FROM messages WHERE author=? AND client=?',u.id,input.client))return;
      requireOk(u.quiet<=now(),'Pengiriman dijeda sebentar. Coba lagi setelah jeda selesai.',429);
      requireOk(one('SELECT count(*) AS n FROM messages WHERE author=? AND created>?',u.id,now()-10000).n<6,'Terlalu cepat. Tunggu beberapa detik.',429);
      const result=checkMessage(input.body);
      if(result.error){
        if (!result.reason)throw new Problem(400,result.error);
        const strikes=u.lastStrike>now()-10*60000?u.strikes+1:1;
        const quiet=strikes>=3?now()+5*60000:0;
        run('UPDATE people SET strikes=?,lastStrike=?,quiet=? WHERE id=?',quiet?0:strikes,now(),quiet,u.id);
        if(quiet)activity('Jeda otomatis 5 menit',u.id);
        throw new Problem(422,result.error+(quiet?' Jeda 5 menit.':' Peringatan '+strikes+' dari 3.'));
      }
      run('INSERT INTO messages(room,author,body,created,client) VALUES(?,?,?,?,?)',room,u.id,result.text,now(),input.client);
      return;
    }
    if(a==='report'||a==='delete'){
      const msg=one('SELECT * FROM messages WHERE num=? AND created>?',input.num,now()-24*hour);
      requireOk(view(u,msg),'Pesan tidak ditemukan.',404);
      if(a==='delete'){
        requireOk(msg.author===u.id);
        run('DELETE FROM messages WHERE num=?',msg.num);
      }else{
        requireOk(msg.author!==u.id&&reasons.includes(input.reason));
        const res=run('INSERT OR IGNORE INTO reports(msg,reporter,author,body,reason,created) VALUES(?,?,?,?,?,?)',msg.num,u.id,msg.author,msg.body,input.reason,now());
        requireOk(res.changes,'Kamu sudah melaporkan pesan ini.',409);
      }
      return;
    }
    const other=input.peer;
    if(a==='unblock'){run('DELETE FROM blocks WHERE src=? AND dst=?',u.id,other);return}
    const p=peer(u,other);
    const [x,y]=pair(u.id,p.id);
    if(a==='block'||a==='end'){
      return atomic(()=>{
        const old=connected(x,y);
        if(a==='end'&&old&&(old.sender!==u.id||old.accepted))
          run('INSERT OR REPLACE INTO declined VALUES(?,?,?)',other,u.id,now()+24*hour);
        if(a==='block')run('INSERT OR IGNORE INTO blocks VALUES(?,?)',u.id,p.id);
        run('DELETE FROM links WHERE a=? AND b=?',x,y);
        run('DELETE FROM messages WHERE room=?',thread(x,y));
      });
    }
    requireOk(u.cohort==='adult','Pesan pribadi hanya untuk pengguna dewasa terverifikasi.');
    const link=connected(x,y);
    if(a==='request'){
      requireOk(!one('SELECT 1 FROM declined WHERE src=? AND dst=? AND until>?',u.id,other,now()),'Hormati pilihan temanmu. Permintaan baru dibatasi selama 24 jam.');
      requireOk(!link&&u.quiet<=now()&&one('SELECT COUNT(*) AS n FROM links WHERE sender=? AND accepted=0',u.id).n<3,'Permintaan tidak tersedia.');
      requireOk(one('SELECT 1 FROM messages WHERE author=? AND room LIKE ? AND created>?',other,'adult/%',now()-24*hour),'Pilih peserta melalui pesan grup.');
      run('INSERT INTO links(a,b,sender,created) VALUES(?,?,?,?)',x,y,u.id,now());
      return;
    }
    requireOk(a==='accept'&&link&&!link.accepted&&link.sender!==u.id&&link.created>now()-24*hour);
    run('UPDATE links SET accepted=1 WHERE a=? AND b=?',x,y);
  }
  function prune(){
    care.prune();
    run('DELETE FROM sessions WHERE until<=?',now());
    run('DELETE FROM invites WHERE until<=?',now());
    run('DELETE FROM declined WHERE until<=?',now());
    run('DELETE FROM messages WHERE created<=?',now()-24*hour);
    run('DELETE FROM links WHERE accepted=0 AND created<=?',now()-24*hour);
    run('DELETE FROM reports WHERE created<=?',now()-7*24*hour);
    run('DELETE FROM actions WHERE created<=?',now()-30*24*hour);
  }
  return {create,invite,session,signIn,lookup,ownerExists,state,act,prune,care,blocked,
    owner:()=>one("SELECT * FROM people WHERE cohort='owner'"),
    logout:sid=>run('DELETE FROM sessions WHERE hash=?',digest(sid)),
    close:()=>db.close()};
}
