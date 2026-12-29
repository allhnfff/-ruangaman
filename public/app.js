import {createPortal} from './portal.js';
const $ = id => document.getElementById(id);
const rooms={
 education:['Education','Belajar dan diskusi','Apa hal baru yang kamu pelajari hari ini?','Aku ingin berbagi tips belajar.','Boleh aku bertanya soal tugas?'],
 motivation:['Motivation','Semangat dan harapan','Ada hal kecil yang membuatmu bangga hari ini?','Aku ingin berbagi kabar baik.','Aku butuh sedikit semangat.'],
 friendship:['Friendship','Cerita pertemanan','Bagaimana caramu menjadi teman yang baik?','Aku ingin mendengar pendapat teman-teman.','Aku mau cerita tentang pertemanan.'],
 hobby:['Hobi & kreativitas','Temukan kesukaanmu','Hal apa yang membuatmu lupa waktu?','Aku sedang mencoba hobi baru.','Aku ingin bertukar ide.'],
 reflection:['Ruang refleksi','Dengar tanpa menghakimi','Kamu boleh bercerita sedikit demi sedikit.','Aku hanya ingin didengarkan.','Hari ini aku merasa…']
};
const icons={
 music:'M9 17V5l12-2v12M9 8l12-2M9 17a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0M21 15a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0',
 games:'M5 6q7-2 14 0c2 1 4 10 3 12q-2 3-6-2H8q-5 5-6 2C1 16 3 7 5 6ZM6 11h4M8 9v4m7-2h.2M18 10h.2',
 mood:'M22 12a10 10 0 1 0 0 .1M8 10h.2M16 10h.2M8 14q4 6 8 0',
 heart:'M12 21 3 12C-3 4 7-1 12 6 17-1 27 4 21 12Z',
 shield:'M12 2 3 6V12Q4 19 12 22 20 19 21 12V6ZM8 12l3 3 5-6',
 send:'M3 3 22 12 3 21l3-9ZM6 12H21',
 education:'M12 6Q7 3 2 5V19Q7 17 12 20 17 17 22 19V5Q17 3 12 6V20',
 friendship:'M4 20v-2a6 6 0 0 1 12 0v2M6 7a4 4 0 1 0 8 0 4 4 0 1 0-8 0M17 4a3 3 0 0 1 0 6m1 3q4 1 4 7',
 motivation:'M2 18h20M5 18a7 7 0 0 1 14 0M12 3v4M4 7l2 2M20 7l-2 2M12 11v7',
 hobby:'M5 14 15 4q3-3 5 0t-1 5L9 19l-6 2ZM13 6l5 5M5 14l4 5',
 reflection:'M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12ZM17 4v6M14 7h6',
 menu:'M3 5h18M3 12h18M3 19h18',close:'M5 5 19 19M5 19 19 5',
 info:'M12 2a10 10 0 1 0 .01 0M12 11v5m0-9v.4',
 more:'M5 12h.5m6.3 0h.5m6.3 0h.5',dm:'M20 15Q18 19 11 19L4 22 5 17C-2 8 6 2 12 3Q23 4 20 15Z'
};
const icon=k=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="'+(k==='more'?3:1.8)+'" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+icons[k]+'"/></svg>';
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const avatar=name=>'<span class="avatar" aria-hidden="true">'+escape(name.split(' ').slice(0,2).map(s=>s[0]).join(''))+'</span>';
const symbol=k=>'<span class="symbol '+k+'">'+icon(k)+'</span>';
const labels={adult:'Dewasa',teen:'Remaja',owner:'Owner',psychiatrist:'Psikiater'};
const button=(op,label,id='',cls='')=>'<button class="'+cls+'" data-op="'+op+'" data-id="'+escape(id)+'">'+escape(label)+'</button>';
const time=t=>new Date(t).toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Jakarta'});
const stamp=t=>new Date(t).toLocaleDateString('id-ID',{day:'numeric',month:'short',timeZone:'Asia/Jakarta'})+' · '+time(t)+' WIB';
let config,state,stream,room='education',dmTab=false,seq=0,shown='',tId,online=false;
const modal=$('dialog');
function show(title,content){
  $('dialogTitle').textContent=title;$('content').innerHTML=content;$('err').textContent='';
  if(!modal.open)modal.showModal();
  modal.scrollTop=0;
}
function toast(text){
  $('toast').textContent=text;clearTimeout(tId);
  tId=setTimeout(()=>$('toast').textContent='',4200);
}
function closeSide(){
  $('chat').classList.remove('open');$('room').inert=false;$('drawer').setAttribute('aria-expanded','false');
}
function logoutView(){
  stream?.close();stream=null;seq++;state=null;shown='';retry=null;modal.close();
  for(const id of ['feed','people','history','reports','roomList','content','profile'])$(id).replaceChildren();
  $('message').value='';$('join').reset();$('loginError').textContent='';
  $('title').textContent='';$('writeError').textContent='';$('roomIcon').replaceChildren();
  $('profile').hidden=$('chat').hidden=$('owner').hidden=true;portal.reset();
}
async function api(path,body){
  const r=await fetch('/api/'+path,body?{method:'POST',headers:{'Content-Type':'application/json','X-Safe-Talk':'1'},body:JSON.stringify(body)}:{});
  const v=await r.json();
  if(!r.ok){
    if(r.status===401&&path!=='login')logoutView();
    throw Object.assign(new Error(v.error),{status:r.status});
  }
  return v;
}
function feedback(error){
  const message=error.status?error.message:'Koneksi terganggu. Periksa jaringan dan coba lagi.';
  if(modal.open)$('err').textContent=message;
  else if(!$('login').hidden)$('loginError').textContent=message;
  else if(!$('chat').hidden)$('writeError').textContent=message;
  else toast(message);
}
function status(value){
  online=value;
  $('connected').textContent=(value?'Terhubung':'Menyambungkan…')+(config.demo?' · Uji lokal':'')+(state?.me.cohort==='teen'?' · Remaja':'');
  $('connected').classList.toggle('live',value);
}
async function boot(){
  config=await api('setup');
  $('env').textContent=config.demo?'Uji lokal':'Uji terbatas Tazkia';
  if(config.mascot)document.querySelectorAll('img.art').forEach(e=>e.src='/moona.webp');
  $('mode').textContent=config.demo?'Simulasi lokal. Gunakan cerita fiktif. Buka jendela privat untuk mencoba akun kedua.':config.google?'Gunakan undangan pada login Google pertama. Jika sudah terdaftar, biarkan kode kosong.':'Khusus peserta Tazkia. Minta kode sekali pakai dari pengelola.';
  $('choose').hidden=!config.demo;$('invite').hidden=config.demo;$('code').required=!config.demo&&!config.google;
  $('actor').innerHTML=config.choices.map((p,i)=>'<option value="'+i+'">'+escape(p.alias)+(p.cohort==='owner'?'':' · '+labels[p.cohort])+'</option>').join('');
  $('enter').textContent=config.google?'Masuk dengan Google':config.demo?'Masuk ke demo':'Gunakan undangan';
  const err=new URL(location.href).searchParams.get('auth');
  if(err){
    $('loginError').textContent=({invite:'Periksa kode undangan dan status akunmu.',registered:'Akun sudah tercatat. Masuk tanpa kode.',cancel:'Login dibatalkan.'})[err]||'Login belum berhasil. Coba lagi.';
    history.replaceState(null,'','/#login');
  }
  if(config.authenticated){
    const back=sessionStorage.getItem('next');
    sessionStorage.removeItem('next');
    if(back&&!location.hash)history.replaceState(null,'','/#'+back);
    await connect();
  }else portal.sync();
}
$('join').onsubmit=async e=>{
  e.preventDefault();$('enter').disabled=true;
  try{
    const data=await api('login',{agree:$('consent').checked,index:Number($('actor').value),code:$('code').value});
    $('code').value='';
    if(data.redirect){sessionStorage.setItem('next',location.hash.slice(1)||'account');location.assign(data.redirect);return}
    await connect();
  }catch(err){feedback(err)}finally{$('enter').disabled=false}
};
async function connect(){
  room='education';dmTab=false;shown='';closeSide();
  $('writeError').textContent='';$('counter').textContent='0/250';
  await refresh();
  stream?.close();
  stream=new EventSource('/api/events');
  stream.onopen=()=>status(true);
  stream.onerror=()=>{status(false);api('setup').then(v=>{if(!v.authenticated)logoutView()}).catch(()=>{})};
  stream.addEventListener('expired',logoutView);
  stream.addEventListener('care',portal.change);
  stream.addEventListener('update',()=>refresh().catch(feedback));
}
async function refresh(){
  const current=++seq;
  let data;
  try{data=await api('state?room='+encodeURIComponent(room))}
  catch(e){
    if(current!==seq)return;
    if(room.startsWith('dm/')&&e.status===403){go('education');return}
    throw e;
  }
  if(current!==seq)return;
  if(state&&state.me.id!==data.me.id){location.reload();return}
  const initial=!state;
  state=data;
  const owner=state.me.cohort==='owner';
  if(initial)portal.sync();
  $('profile').hidden=false;
  $('profile').innerHTML=avatar(state.me.alias)+'<span class="truncate">'+escape(state.me.alias)+'</span>';
  $('profile').setAttribute('aria-label','Akun '+state.me.alias);
  if(owner){ownerView();return}
  if(state.me.cohort==='psychiatrist'){portal.checkRequests();return}
  renderSide();renderRoom();status(online);
}
function sideTab(dm){
  dmTab=dm;renderSide();
}
function renderSide(){
  const links=state.links;
  document.querySelectorAll('.tabs button').forEach((b,i)=>{
    b.classList.toggle('selected',Boolean(i)===dmTab);b.setAttribute('aria-pressed',String(Boolean(i)===dmTab));
  });
  const incoming=links.filter(p=>!p.accepted&&p.sender!==state.me.id).length;
  $('badge').textContent=incoming||'';
  $('drawer').setAttribute('aria-label',incoming?'Pilih ruang, '+incoming+' permintaan baru':'Pilih ruang');
  const row=(key,name,desc,picture)=>'<button class="rowRoom '+(key===room?'selected':'')+'" aria-pressed="'+(key===room)+'" data-op="room" data-id="'+key+'">'+picture+'<span>'+escape(name)+'<small>'+escape(desc)+'</small></span></button>';
  let html='';
  if(!dmTab)html=Object.entries(rooms).map(([k,r])=>row(k,r[0],r[1],symbol(k))).join('');
  else if(state.me.cohort==='teen')html='<p class="listNote">Pesan pribadi ditutup untuk peserta remaja. Kamu tetap bisa berdiskusi di grup.</p>';
  else{
    html=links.map(p=>p.accepted?row('dm/'+p.id,p.alias,'Percakapan pribadi',avatar(p.alias)):
      '<div class="line"><div><strong>'+escape(p.alias)+'</strong><small>'+(p.sender===state.me.id?'Menunggu jawaban':'Ingin mengobrol')+'</small></div><div class="buttons">'+
      (p.sender===state.me.id?button('end','Batalkan',p.id):button('accept','Terima',p.id,'primary')+button('end','Tolak',p.id)+button('block','Blokir',p.id,'danger'))+'</div></div>').join('');
    html+='<p class="listNote">Untuk mengajak teman, buka menu pada pesannya di grup. Obrolan dimulai setelah kalian berdua setuju.</p>';
  }
  if($('roomList').innerHTML!==html)$('roomList').innerHTML=html;
}
function go(target){
  room=target;dmTab=room.startsWith('dm/');closeSide();
  $('feed').replaceChildren();$('message').value='';resize();$('writeError').textContent='';$('latest').hidden=true;
  $('send').disabled=true;shown='';
  refresh().then(()=>$('title').focus()).catch(feedback);
}
function bottom(){
  $('feed').scrollTop=$('feed').scrollHeight;$('latest').hidden=true;
}
function renderRoom(){
  const direct=room.startsWith('dm/');
  const peer=direct?state.links.find(p=>p.id===room.slice(3)):null;
  if(direct&&!peer){go('education');return}
  const [name,desc,prompt,...chips]=direct?[peer.alias,'Pesan pribadi','Kalian sudah menyetujui obrolan ini. Tetap jaga informasi pribadi.','Hai, terima kasih sudah mau mendengar.']:rooms[room];
  $('title').textContent=name;$('title').tabIndex=-1;
  $('roomIcon').innerHTML=direct?avatar(peer.alias):symbol(room);
  const feed=$('feed'),first=shown!==room;
  const low=feed.scrollHeight-feed.clientHeight-feed.scrollTop<75;
  const oldLast=feed.lastElementChild?.dataset.num;
  const list=state.messages;
  if(!list.length){
    if(!feed.querySelector('.welcome'))feed.innerHTML='<div class="welcome"><img class="art" src="'+(config.mascot?'/moona.webp':'/garden.svg')+'" alt=""><h3>'+escape(direct?name:prompt)+'</h3><p>'+escape(direct?prompt:'Belum ada pesan di ruang ini. Mulai dengan kalimatmu sendiri atau pilih pembuka di bawah.')+'</p>'+chips.map((s,i)=>button('starter',s,i)).join('')+'</div>';
  }else{
    const live=new Set(list.map(m=>String(m.num)));
    for(const node of [...feed.children])if(!live.has(node.dataset.num))node.remove();
    for(const m of list){
      if(feed.querySelector('[data-num="'+m.num+'"]'))continue;
      const mine=m.author===state.me.id;
      const el=document.createElement('article');
      el.dataset.num=m.num;el.className='message'+(mine?' mine':'');
      el.innerHTML=(mine?'':avatar(m.alias))+'<div class="msgBody"><div class="msgHead"><strong>'+escape(mine?'Kamu':m.alias)+'</strong><time>'+time(m.created)+' WIB</time></div><div class="bubble"></div></div><button class="more flat" data-op="options" data-id="'+m.num+'" aria-label="Pilihan pesan '+escape(m.alias)+'">'+icon('more')+'</button>';
      el.querySelector('.bubble').textContent=m.body;feed.append(el);
    }
  }
  shown=room;
  if(!list.length){feed.scrollTop=0;$('latest').hidden=true}
  else if(first||low||list.at(-1)?.author===state.me.id&&oldLast!==String(list.at(-1)?.num))bottom();
  else if(oldLast!==feed.lastElementChild?.dataset.num)$('latest').hidden=false;
  $('send').disabled=false;
}
$('feed').onscroll=()=>{const el=$('feed');if(el.scrollHeight-el.clientHeight-el.scrollTop<50)$('latest').hidden=true};
function resize(){
  const m=$('message');m.style.height='auto';m.style.height=Math.min(118,m.scrollHeight+2)+'px';$('counter').textContent=m.value.length+'/250';
}
$('message').oninput=resize;
$('message').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();$('composer').requestSubmit()}};
const act=(action,data={})=>api('action',{action,...data});
let retry;
$('composer').onsubmit=async e=>{
  e.preventDefault();
  const m=$('message'),body=m.value.trim();
  if(!body||$('send').disabled||m.readOnly)return;
  $('writeError').textContent='';
  if(!retry||retry.body!==body||retry.room!==room)retry={body,room,client:crypto.randomUUID()};
  const payload=retry;
  m.readOnly=true;$('send').disabled=true;
  try{
    await act('send',payload);
    retry=null;
    if(room===payload.room){m.value='';resize()}
    await refresh();
  }catch(error){feedback(error)}
  finally{m.readOnly=false;$('send').disabled=false;m.focus()}
};

function ownerView(){
  const line=(title,note,buttons='')=>'<div class="line"><div><strong>'+escape(title)+'</strong><small>'+escape(note)+'</small></div><div class="buttons">'+buttons+'</div></div>';
  $('reports').innerHTML=state.reports.map(r=>'<div>'+line(r.alias+' · '+r.reason,stamp(r.created),button('remove','Hapus pesan',r.num,'danger')+button('dismiss','Tutup laporan',r.num))+'<p>'+escape(r.body)+'</p></div>').join('')||'<p>Belum ada laporan terbuka.</p>';
  $('people').innerHTML=state.people.map(p=>{
    const status=p.paused?'Dijeda':p.pending?'Kode aktif':p.quiet>Date.now()?'Jeda otomatis':'Terdaftar';
    const renew=!config.demo&&!p.linked&&!p.paused?button('renew','Ganti kode',p.id):'';
    return line(p.alias,labels[p.cohort]+' · '+status,renew+button(p.paused?'resume':'pause',p.paused?'Pulihkan':'Jeda akses',p.id,p.paused?'':'danger'));
  }).join('')||'<p>Belum ada peserta.</p>';
  $('history').innerHTML=state.activity.map(a=>line(a.action+' · '+a.alias,stamp(a.created))).join('')||'<p>Belum ada aktivitas.</p>';
}
function rules(){
  show('Aturan dan privasi','<p>Gunakan nama samaran yang diberikan. Grup hanya untuk peserta dalam kelompok usia yang sama.</p><ul><li>Dengarkan tanpa menghakimi. Hindari hinaan dan ancaman.</li><li>Jangan ungkapkan identitas, alamat, kontak, media sosial, atau informasi kesehatan pribadi.</li><li>Hanya teks. Filter otomatis bisa keliru dan tidak mengenali semua nama. Gunakan menu pesan untuk melaporkan atau memblokir.</li><li>Tiga peringatan dalam satu rangkaian pelanggaran memicu jeda lima menit.</li></ul><p>Catatan mood pribadi dan pengajuan pendampingan tersimpan maksimal 30 hari. Hanya pendamping pilihanmu yang bisa membuka pengajuan aktif. Materi favorit tersimpan sampai kamu melepasnya. Pengelola server memiliki akses teknis ke database.</p><h3>Siapa yang bisa membaca?</h3><p>Pesan grup terlihat oleh anggota grup. Pesan pribadi hanya untuk dua peserta dewasa yang setuju. Pesan yang dilaporkan bisa dibaca pengelola. Pesan tidak dienkripsi ujung ke ujung.</p><p>Pesan tersedia 24 jam. Salinan laporan disimpan hingga ditangani atau maksimal 7 hari. Catatan tindakan disimpan 30 hari. Data akun dan blokir tetap ada sampai dihapus pengelola.</p>'+(config.google?'<p>Untuk login, server memakai penanda akun Google yang disamarkan. Nama dan email Google tidak ditampilkan di ruang.</p>':'')+(config.demo?'<p>Demo ini memakai akun bersama untuk data fiktif. Semua data hilang saat server dimatikan.</p>':'')+button('close','Mengerti','','primary'));
}
function profile(){
  const me=state.me;
  show(me.alias,'<p>'+labels[me.cohort]+' · '+(config.demo?'Demo lokal':'Uji terbatas Tazkia')+'</p>'+button('dashboard','Dashboard akun','','primary')+button('rules','Aturan dan privasi')+
    (state.blocked?.length?'<h3>Diblokir</h3>'+state.blocked.map(p=>'<div class="line">'+escape(p.alias)+button('unblock','Buka blokir',p.id)+'</div>').join(''):'')+
    (!config.demo&&!config.google?'<p>Setelah keluar, minta kode baru untuk nama samaran ini dari pengelola.</p>':'')+button('logout','Keluar','','danger'));
}
function options(num){
  const m=state.messages.find(x=>x.num===num);
  if(!m)return;
  const mine=m.author===state.me.id;
  const canRequest=state.me.cohort==='adult'&&!state.links.some(p=>p.id===m.author);
  show(mine?'Pesanmu':m.alias,'<p>'+escape(m.body)+'</p>'+(mine?button('delete','Hapus pesan',num,'danger'):
    (canRequest?button('askDM','Ajukan obrolan pribadi',m.author):'')+button('askReport','Laporkan pesan',num)+button('askBlock','Blokir pengguna',m.author,'danger')));
}
function received(info){
  show('Undangan '+info.alias,'<p>Bagikan kode ini secara pribadi kepada peserta yang sudah diverifikasi. Kode hanya dapat digunakan sekali sebelum '+stamp(info.until)+'.</p><input readonly id="issued" aria-label="Kode undangan">'+button('copy','Salin kode','','primary'));
  $('issued').value=info.code;
}
async function handle(op,id){
  if(op==='close'){modal.close();return}
  if(op==='rules')return rules();
  if(op==='help')return show('Cari bantuan','<p>Jika kamu sedang tidak aman, cari orang tepercaya di dekatmu atau layanan darurat setempat. Untuk dukungan di kampus, hubungi pendamping yang kamu percaya.</p><h3>Pengaduan kekerasan</h3><p>SAPA 129 dari KemenPPPA menerima laporan kekerasan terhadap perempuan dan anak.</p><a class="btn" target="_blank" rel="noopener noreferrer" href="https://laporsapa129.kemenpppa.go.id/">Buka situs SAPA 129</a><p>Safe Talk belum menyediakan konseling atau pemantauan darurat.</p>');
  if(op==='profile')return profile();
  if(op==='dashboard'){modal.close();location.hash='account';return}
  if(op==='openSide'){
    $('chat').classList.add('open');$('room').inert=true;$('drawer').setAttribute('aria-expanded','true');
    document.querySelector('[data-op="closeSide"]').focus();return;
  }
  if(op==='closeSide'){closeSide();$('drawer').focus();return}
  if(op==='group'||op==='dm')return sideTab(op==='dm');
  if(op==='room')return go(id);
  if(op==='latest')return bottom();
  if(op==='starter'){$('message').value=document.querySelector('[data-op="starter"][data-id="'+id+'"]').textContent;resize();$('message').focus();return}
  if(op==='options')return options(Number(id));
  if(op==='info'){
    const direct=room.startsWith('dm/');
    return show($('title').textContent,'<p>'+(direct?'Hanya kalian berdua yang bisa membuka percakapan ini. Pesan yang dilaporkan dapat ditinjau pengelola.':rooms[room][1]+'. Grup ini untuk sesama peserta '+labels[state.me.cohort].toLowerCase()+'.')+'</p>'+button('rules','Lihat aturan')+(direct?button('askEnd','Akhiri percakapan',room.slice(3),'danger')+button('askBlock','Blokir',room.slice(3),'danger'):''));
  }
  if(op==='logout'){await api('logout',{});logoutView();return}
  if(op==='askReport')return show('Laporkan pesan','<p>Hanya pesan yang dipilih beserta nama samaran pengirim yang diteruskan ke panel pengelola. Identitas pelapor tidak ditampilkan.</p><label>Alasan<select id="reason"><option>Perundungan</option><option>Data pribadi</option><option>Ancaman</option><option>Spam</option><option>Lainnya</option></select></label>'+button('report','Kirim laporan',id,'primary'));
  if(op==='askBlock')return show('Blokir pengguna?','<p>Kalian tidak akan melihat pesan satu sama lain. Percakapan pribadi kalian akan dihapus. Laporan yang sudah dibuat tetap dapat ditangani.</p>'+button('block','Ya, blokir',id,'danger'));
  if(op==='askEnd')return show('Akhiri obrolan?','<p>Riwayat percakapan pribadi akan dihapus untuk kalian berdua. Laporan tetap dapat ditangani.</p>'+button('end','Akhiri percakapan',id,'danger'));
  if(op==='askDM')return show('Minta persetujuan','<p>Temanmu boleh menerima atau menolak. Jika ditolak, tunggu 24 jam. Jangan bertukar kontak atau mengajak pindah ke aplikasi lain.</p>'+button('request','Kirim permintaan',id,'primary'));
  if(op==='invite'){
    if(config.demo)return show('Undangan uji','<p>Gunakan mode undangan untuk membuat kode yang bisa ditukarkan. Dalam demo ini, buka jendela privat dan pilih akun lain.</p>'+button('close','Mengerti'));
    return show('Undang peserta','<label>Kelompok yang sudah diverifikasi<select id="cohort"><option value="teen">Remaja · grup saja</option><option value="adult">Dewasa 18+ · grup dan izin pribadi</option><option value="psychiatrist">Psikiater</option></select></label><label class="agree"><input type="checkbox" id="checked">Saya telah memeriksa keanggotaan Tazkia, usia peserta, dan persetujuan yang diperlukan di luar aplikasi.</label><label class="agree"><input type="checkbox" id="verified">Khusus psikiater, saya telah memeriksa identitas profesional, izin praktik dan kerja sama.</label>'+button('issue','Buat kode','','primary'));
  }
  if(op==='copy'){
    $('issued').select();
    try{await navigator.clipboard.writeText($('issued').value);$('err').textContent='Kode disalin.'}
    catch{$('err').textContent='Salin kode yang dipilih secara manual.'}return;
  }
  if(op==='renew')return show('Ganti kode masuk?','<p>Pastikan penerima adalah peserta yang sama. Kode lama akan dibatalkan. Penerima kode baru dapat mengakses percakapan akun ini.</p>'+button('confirmRenew','Sudah diperiksa, ganti kode',id,'primary'));
  if(op==='pause')return show('Jeda akses peserta?','<p>Sesi dan undangan peserta akan dicabut. Obrolan pribadi peserta juga akan dihapus.</p>'+button('confirmPause','Jeda akses',id,'danger'));
  const data=['remove','dismiss','delete','report'].includes(op)?{num:Number(id)}:{peer:id};
  if(op==='report')data.reason=$('reason').value;
  if(op==='issue'){data.cohort=$('cohort').value;data.checked=$('checked').checked;data.verified=$('verified').checked;op='invite'}
  if(op==='confirmPause')op='pause';
  if(op==='confirmRenew')op='renew';
  const result=await act(op,data);
  if(result.code)received(result);else modal.close();
  if(op==='accept')go('dm/'+id);
  else if((op==='block'||op==='end')&&room==='dm/'+id)go('education');
  else await refresh();
  if(op==='request')sideTab(true);
  if(!result.code)toast(({request:'Permintaan dikirim.',report:'Laporan diterima pengelola.',block:'Pengguna diblokir.',accept:'Permintaan diterima.',delete:'Pesan dihapus.'})[op]||'Perubahan disimpan.');
}
document.addEventListener('click',async event=>{
  const el=event.target.closest('[data-op]');
  if(!el||el.disabled)return;
  const {op,id}=el.dataset;
  if(el.dataset.busy)return;
  el.dataset.busy='1';
  try{await handle(op,id)}catch(err){feedback(err)}finally{delete el.dataset.busy}
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!modal.open&&$('chat').classList.contains('open')){closeSide();$('drawer').focus()}
});
matchMedia('(min-width:801px)').addEventListener('change',closeSide);
modal.addEventListener('close',()=>{if(!modal.open)$('content').replaceChildren()});
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
const portal=createPortal({api,show,toast,escape,icon,feedback,user:()=>state?.me,config:()=>config,closeSide,bottom});
boot().catch(e=>{$('login').hidden=false;feedback(e)});
