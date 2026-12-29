// Only the assigned professional can read a request. Mood entries stay separate.
export const isMember = user => ['teen','adult'].includes(user.cohort);
const day = 86400000;
const today = ms => new Date(ms+7*3600000).toISOString().slice(0,10);
const note = (s, max) => typeof s === 'string' ? s.trim().replace(/[\p{Cc}\p{Cf}]+/gu,' ').slice(0,max) : '';

export function careStore({db,one,many,run,now,requireOk}) {
  db.exec([
    'CREATE TABLE IF NOT EXISTS moods(user TEXT REFERENCES people(id), day TEXT, score INTEGER CHECK(score BETWEEN 1 AND 5), memo TEXT, PRIMARY KEY(user,day))',
    'CREATE TABLE IF NOT EXISTS favorites(user TEXT REFERENCES people(id), item INTEGER, PRIMARY KEY(user,item))',
    'CREATE TABLE IF NOT EXISTS letters(slot INTEGER PRIMARY KEY, body TEXT)',
    'CREATE TABLE IF NOT EXISTS referrals(num INTEGER PRIMARY KEY AUTOINCREMENT, user TEXT REFERENCES people(id), doctor TEXT REFERENCES people(id), topic TEXT, availability TEXT, agreed INTEGER, status TEXT, reply TEXT)',
    "CREATE UNIQUE INDEX IF NOT EXISTS one_request ON referrals(user) WHERE status IN ('baru','diterima')"
  ].join(';'));
  const letters=()=>many('SELECT slot,body FROM letters ORDER BY slot');
  const topics=['Perundungan','Pertemanan','Akademik','Emosi','Lainnya'];
  function read(u){
    if(isMember(u)){
      const providers=many("SELECT id,alias FROM people WHERE cohort='psychiatrist' AND paused=0 ORDER BY alias");
      const moods=many('SELECT day,score,memo FROM moods WHERE user=? AND day>=? ORDER BY day DESC',u.id,today(now()-29*day));
      const requests=many('SELECT r.num,r.topic,r.availability,r.agreed,r.status,r.reply,p.alias FROM referrals r JOIN people p ON p.id=r.doctor WHERE r.user=? ORDER BY r.num DESC',u.id);
      return {today:today(now()),providers,moods,topics,requests,favorites:many('SELECT item FROM favorites WHERE user=?',u.id).map(r=>r.item)};
    }
    if(u.cohort==='psychiatrist'){
      // A withdrawn request is deleted immediately. Closed cases have no clinician access.
      return {requests:many("SELECT r.num,r.topic,r.availability,r.agreed,r.status,r.reply,p.alias FROM referrals r JOIN people p ON p.id=r.user WHERE r.doctor=? AND p.paused=0 AND r.status IN ('baru','diterima') ORDER BY r.num DESC",u.id)};
    }
    return {letters:letters()};
  }
  function write(u,input){
    const {action,num}=input;
    if(action==='letter'){
      requireOk(u.cohort==='owner'&&Number.isInteger(num)&&num>=1&&num<=6);
      run('INSERT OR REPLACE INTO letters VALUES(?,?)',num,note(input.text,360));
      return;
    }
    if(action==='answer'){
      requireOk(u.cohort==='psychiatrist'&&Number.isSafeInteger(num)&&['diterima','selesai','ditolak'].includes(input.status));
      const reply=note(input.reply,240);
      requireOk(reply,'Tulis tanggapan administratif terlebih dahulu.',400);
      const result=run("UPDATE referrals SET status=?, reply=? WHERE num=? AND doctor=? AND status IN ('baru','diterima') AND user IN (SELECT id FROM people WHERE paused=0)",input.status,reply,num,u.id);
      requireOk(result.changes,'Permohonan sudah ditutup atau izin ditarik.',404);
      return one('SELECT user FROM referrals WHERE num=?',num).user;
    }
    requireOk(isMember(u));
    switch(action){
      case 'mood':
        requireOk(Number.isInteger(input.score)&&input.score>=1&&input.score<=5,'Pilih satu perasaan.',400);
        run('INSERT OR REPLACE INTO moods VALUES(?,?,?,?)',u.id,today(now()),input.score,note(input.memo,300));
        break;
      case 'forget':
        requireOk(typeof input.day==='string');
        run('DELETE FROM moods WHERE user=? AND day=?',u.id,input.day);
        break;
      case 'favorite':
        requireOk(Number.isInteger(num)&&num>=0&&num<15&&typeof input.saved==='boolean');
        if(input.saved)run('INSERT OR IGNORE INTO favorites VALUES(?,?)',u.id,num);
        else run('DELETE FROM favorites WHERE user=? AND item=?',u.id,num);
        break;
      case 'requestCare':{
        requireOk(input.consent===true,'Berikan persetujuan untuk mengajukan.',400);
        requireOk(typeof input.doctor==='string'&&one("SELECT id FROM people WHERE id=? AND cohort='psychiatrist' AND paused=0",input.doctor),'Pendamping tidak tersedia.',404);
        requireOk(topics.includes(input.topic)&&['Pagi','Siang','Sore'].includes(input.availability),'Pilih topik dan waktu.',400);
        requireOk(!one("SELECT num FROM referrals WHERE user=? AND status IN ('baru','diterima')",u.id),'Selesaikan atau tarik permohonan yang masih aktif.',409);
        run("INSERT INTO referrals(user,doctor,topic,availability,agreed,status,reply) VALUES(?,?,?,?,?,'baru','')",u.id,input.doctor,input.topic,input.availability,now());
        return input.doctor;
      }
      case 'withdraw':{
        const removed=Number.isSafeInteger(num)&&one('DELETE FROM referrals WHERE user=? AND num=? RETURNING doctor',u.id,num);
        requireOk(removed,'Permohonan tidak ditemukan.',404);
        return removed.doctor;
      }
      default: requireOk(false,'Tindakan tidak tersedia.',400);
    }
  }
  function prune(){
    run('DELETE FROM moods WHERE day<?',today(now()-29*day));
    run('DELETE FROM referrals WHERE agreed<=?',now()-30*day);
  }
  return {letters,read,write,prune};
}
