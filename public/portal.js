import {resources} from './resources.js';
import {worlds} from './worlds.js';

const $=id=>document.getElementById(id);
const pages={home:'Beranda',learn:'Learn Hub',talk:'Safe Talk',games:'Moona Games',mood:'Mood Tracker',help:'Find Help',account:'Dashboard',login:'Masuk'};
const paths=[
 ['learn','education','Kenali dan cegah perundungan.'],
 ['talk','dm','Cerita tanpa menyebut nama.'],
 ['games','games','Jelajahi dunia bersama Moona.'],
 ['mood','mood','Catat perasaanmu hari ini.'],
 ['help','heart','Temukan dukungan untukmu.']
];
const letters=[
 ['Saat merasa sendiri','Kalau memulai percakapan terasa berat, kamu bisa mulai dari satu kalimat pendek. “Boleh duduk di sini?” juga cukup.'],
 ['Untuk hari yang berat','Ada hari ketika bangun dan menjalani rutinitas saja terasa melelahkan. Beri dirimu waktu untuk beristirahat.'],
 ['Saat sulit bercerita','Kamu boleh menuliskannya dulu. Saat siap, pilih orang tepercaya yang bisa mendengarkanmu.'],
 ['Tentang keberanian','Berani bisa berarti mengajak teman menjauh saat suasana mulai membuatmu tidak nyaman.'],
 ['Untuk yang mendengar','Terima kasih sudah memberi temanmu ruang untuk bercerita. Kadang satu kalimat sederhana sangat berarti. “Aku di sini, mau dengar.”'],
 ['Sebelum pulang','Ingat satu hal kecil yang membuatmu tersenyum hari ini. Kalau belum ada, mungkin besok kita bisa menemukannya bersama.']
];
const feelings=['Sedih','Gelisah','Biasa saja','Tenang','Senang'];
const faces=['M11 25q7-9 14 0','M10 24q4-6 8-1t8-2','M12 23h12','M12 21q6 6 12 0','M10 20q8 13 16 0'];
const face=i=>`<svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="17" fill="currentColor"/><g stroke="#463253" fill="none" stroke-width="2.2" stroke-linecap="round"><path d="M12 14v1m12-1v1${faces[i]}"/></g></svg>`;
const heading=(name,sub)=>`<header class="heading"><h1>${name}</h1><p>${sub}</p></header>`;
const formatDate=day=>new Date(day+'T05:00Z').toLocaleDateString('id-ID',{day:'numeric',month:'long',year:'numeric',timeZone:'Asia/Jakarta'});

export function createPortal({api,show,toast,escape:e,icon,feedback,user,config,closeSide,bottom}){
  const main=$('portal');
  let version=0,route='',returnTo='',game,requestKey,media='',checking=false;
  const member=()=>['adult','teen'].includes(user()?.cohort);
  const art=()=>config().mascot?'/moona.webp':'/mascot.svg';
  const href=(page,text=pages[page],style='')=>`<a class="btn ${style}" href="#${page}">${text}</a>`;
  const note='<p class="notice">Simulasi untuk uji coba. Gunakan data rekaan. Layanan konseling profesional belum dibuka.</p>';
  const quick=()=>`<div class="features">${paths.map(([page,symbol,txt])=>`<a href="#${page}"><span>${icon(symbol)}</span><b>${pages[page]}</b><p>${txt}</p><i>↗</i></a>`).join('')}</div>`;
  function home(){
    main.innerHTML=`<section class="hero">
      <div><span class="eyebrow"><i></i> Bersama melawan perundungan</span>
      <h1>Di sini, kamu boleh<br><em>jadi diri sendiri.</em></h1>
      <p>Bercerita dengan nama samaran, belajar memahami perasaan, dan saling menjaga bersama Moona.</p>
      <div class="actions">${href('talk',icon('dm')+' Mulai bercerita','primary')}<button id="explore">Jelajahi ruang ↓</button></div></div>
      <img class="float" src="${art()}" alt="Teman kecil memeluk bintang di atas bulan sabit">
    </section>
    <section id="spaces"><div class="spread"><h2>Pilih ruangmu</h2><span class="meta">Mulai dari yang kamu butuhkan hari ini.</span></div>${quick()}</section>
    <section class="pad studio split"><div><span class="eyebrow">Ruang ekspresi</span>
      <h2>Kalau kata-kata terasa sulit, coba gambar.</h2>
      <p>Gambar dan tulisan hanya ada di halaman ini. Simpan sebelum berpindah halaman.</p>
      <label>Tulis untuk dirimu<textarea id="journal" maxlength="250" rows="4" placeholder="Hal yang ingin aku ungkapkan hari ini…"></textarea></label>
      <button id="download" class="primary">Simpan sebagai gambar</button></div>
      <div><canvas id="paper" width="1000" height="630" aria-label="Kanvas menggambar"></canvas>
      <div class="actions"><label class="ink">Warna<input type="color" id="pen" value="#7851a9"></label><button id="rub" aria-pressed="false">Penghapus</button><button id="undo">Urungkan</button><button id="clear">Bersihkan</button></div></div>
    </section>
    <section class="letters"><h2>Surat kecil untukmu</h2><p>Pilih satu amplop untuk dibaca.</p>
      <div class="grid">${letters.map(([t],i)=>`<button data-letter="${i}"><span class="envelope">${icon('heart')}</span>${t}</button>`).join('')}</div>
    </section>
    <section class="pad"><h2>Tujuh cara saling menjaga</h2>
    ${['Peka|Perhatikan perubahan sikap teman dan tanyakan kabarnya secara pribadi.','Tolak|Hindari ikut menertawakan atau menyebarkan ejekan.','Dengar|Beri waktu teman untuk bicara tanpa memotong.','Suara|Jika situasinya aman, katakan bahwa ucapan itu menyakitkan.','Lindungi|Ajak teman ke tempat yang lebih aman dan cari bantuan.','Lapor|Sampaikan kejadian kepada orang dewasa tepercaya atau pengelola ruang.','Pulih|Luangkan waktu untuk diri sendiri dan cari dukungan saat membutuhkannya.'].map(t=>{const [a,b]=t.split('|');return `<details><summary>${a}</summary><p>${b}</p></details>`}).join('')}</section>
    <footer class="spread"><b>RuangAman</b><button class="flat" data-op="rules">Aturan dan privasi</button><button data-op="help">Cari bantuan</button></footer>`;
    $('explore').onclick=()=>$('spaces').scrollIntoView();
    const current=version;
    main.querySelectorAll('[data-letter]').forEach(b=>b.onclick=async()=>{
      const i=Number(b.dataset.letter);
      try{
        const saved=(await api('letters')).find(l=>l.slot===i+1)?.body;
        if(current===version)show(letters[i][0],`<p class="letter">${e(saved||letters[i][1])}</p><small>${saved?'Dari tim RuangAman':'Surat contoh · RuangAman'}</small>`);
      }catch(err){feedback(err)}
    });
    studio();
  }
  function learn(data) {
    let filter='Semua';
    main.innerHTML=heading('Learn Hub','Pelajari cara mengenali perundungan dan mendampingi teman.')+
      `<div class="spread toolbar"><div class="actions">${['Semua','Video','Artikel','Poster','Jurnal',...(member()?['Tersimpan']:[])].map(x=>`<button aria-pressed="${x===filter}">${x}</button>`).join('')}</div><input type="search" placeholder="Cari judul atau penerbit" aria-label="Cari materi" id="search"></div><div class="grid" id="catalog"></div>`;
    const render=()=>{
      const q=$('search').value.toLowerCase().trim();
      $('catalog').innerHTML=resources.map(({title,type,source,url},i)=>{
        const saved=data?.favorites?.includes(i);
        if(!(filter==='Semua'||filter===type||filter==='Tersimpan'&&saved)||!(title+' '+source).toLowerCase().includes(q))return '';
        return `<article class="pad resource"><span class="eyebrow">${type} · ${e(source)}</span><h2>${e(title)}</h2>
         <div class="spread"><a href="${e(url)}" target="_blank" rel="noopener noreferrer">Buka ${type.toLowerCase()} ↗</a>
         ${member()?`<button data-save="${i}" aria-pressed="${!!saved}">${saved?'Tersimpan':'Simpan'}</button>`:!user()?href('login','Masuk untuk simpan'):''}</div></article>`;
      }).join('')||'<p>Belum ada materi di sini.</p>';
    };
    $('search').oninput=render;
    main.querySelectorAll('.toolbar button').forEach(b=>b.onclick=()=>{
      filter=b.textContent;
      main.querySelectorAll('.toolbar button').forEach(v=>v.setAttribute('aria-pressed',v===b));render();
    });
    const current=version;
    $('catalog').onclick=async ev=>{
      const b=ev.target.closest('[data-save]');
      if(!b||b.disabled)return;
      b.disabled=true;
      try{
        const num=Number(b.dataset.save);
        data=await api('care',{action:'favorite',num,saved:!data.favorites.includes(num)});
        if(version===current)render();
      }catch(err){feedback(err)}finally{b.disabled=false}
    };
    render();
  }
  function mood(data){
    const today=data.moods.find(m=>m.day===data.today);
    main.innerHTML=heading('Mood Tracker','Satu catatan per hari, mengikuti waktu Indonesia Barat. Hanya kamu yang bisa membukanya di aplikasi.')+
    `<section class="split">
    <form class="pad stack" id="moodForm"><h2>Apa yang kamu rasakan?</h2><p>${formatDate(data.today)}</p>
     <div class="feelings">${feelings.map((f,i)=>`<label><input required type="radio" name="score" value="${i+1}" ${today?.score===i+1?'checked':''}>${face(i)}${f}</label>`).join('')}</div>
     <label>Catatan singkat (opsional)<textarea name="memo" rows="4" maxlength="300" placeholder="Hari ini aku…">${e(today?.memo||'')}</textarea></label>
     <button class="primary">${today?'Perbarui':'Simpan'} mood hari ini</button>${href('account','Ke dashboard')}</form>
    <section class="pad"><h2>30 hari terakhir</h2>
    <div id="moodList">${data.moods.map(m=>`<div class="line"><div><strong>${feelings[m.score-1]}</strong><small>${formatDate(m.day)}</small><p>${e(m.memo)}</p></div><button data-forget="${m.day}">Hapus</button></div>`).join('')||'<p>Catatan pertamamu akan muncul di sini.</p>'}</div></section></section>`;
    $('moodForm').onsubmit=ev=>{
      ev.preventDefault();const d=new FormData(ev.currentTarget);
      save({action:'mood',score:Number(d.get('score')),memo:d.get('memo')},ev.submitter);
    };
    main.querySelectorAll('[data-forget]').forEach(b=>b.onclick=()=>{
      if(confirm('Hapus catatan tanggal '+formatDate(b.dataset.forget)+'?'))save({action:'forget',day:b.dataset.forget},b);
    });
  }
  function requests(list,doctor){
    requestKey=JSON.stringify(list);
    $('requests').innerHTML=list.map(r=>`<div class="line"><div><strong>${e(r.alias)} · ${e(r.topic)}</strong><small>${new Date(r.agreed).toLocaleDateString('id-ID',{timeZone:'Asia/Jakarta'})} · ${r.availability} · ${r.status}</small><p>${e(r.reply)}</p></div><button data-id="${r.num}">${doctor?'Tanggapi':['baru','diterima'].includes(r.status)?'Tarik izin':'Hapus'}</button></div>`).join('')||'<p>Belum ada permohonan.</p>';
    $('requests').querySelectorAll('button').forEach(b=>b.onclick=()=>{
      const num=Number(b.dataset.id);
      if(!doctor){
        if(confirm('Hapus pengajuan dan tutup akses pendamping sekarang?'))save({action:'withdraw',num},b);
        return;
      }
      show('Tanggapi permohonan',`<form class="stack" id="answer"><label>Status<select name="status"><option value="diterima">Terima</option><option value="ditolak">Tolak</option><option value="selesai">Selesai</option></select></label><label>Pesan administratif<textarea required name="reply" maxlength="240" placeholder="Informasi jadwal tanpa data pribadi atau klinis"></textarea></label><button class="primary">Kirim tanggapan</button></form>`);
      $('answer').onsubmit=ev=>{ev.preventDefault();save({action:'answer',num,...Object.fromEntries(new FormData(ev.currentTarget))},ev.submitter)};
    });
  }
  function help(data){
    const active=data?.requests?.some(r=>['baru','diterima'].includes(r.status));
    main.innerHTML=heading('Find Help','Kamu bisa meminta seseorang yang kamu percaya untuk menemanimu.')+
    `<section class="split"><div class="pad stack"><h2>Butuh bantuan sekarang?</h2>
    <p>Jika kamu sedang tidak aman, cari orang tepercaya di dekatmu atau layanan darurat setempat. RuangAman tidak memantau keadaan darurat.</p>
    <button data-op="help">Lihat bantuan dan SAPA 129 ↗</button>
    ${member()?'<h2>Pengajuanmu</h2><div id="requests"></div>':''}</div>
    <div class="pad stack"><h2>Ajukan pendampingan</h2>${note}
    ${!user()?href('login','Masuk untuk mencoba','primary'):!member()?href('account'):active?'<p>Masih ada permohonan aktif. Kamu dapat menarik persetujuan kapan saja.</p>':!data.providers.length?'<p>Belum ada pendamping terverifikasi yang tersedia.</p>':
    `<form class="stack" id="careForm">
     <label>Pendamping<select name="doctor">${data.providers.map(p=>`<option value="${p.id}">${e(p.alias)}</option>`).join('')}</select></label>
     <label>Topik<select name="topic">${data.topics.map(t=>`<option>${t}</option>`).join('')}</select></label>
     <label>Pilihan waktu<select name="availability"><option>Pagi</option><option>Siang</option><option>Sore</option></select></label>
     <label class="agree"><input required type="checkbox" name="consent">Aku mengizinkan pendamping pilihan melihat nama samaran, topik dan waktu pengajuanku selama aktif, maksimal 30 hari. Catatan mood dan obrolan tetap terpisah.</label>
     <button class="primary">Kirim permohonan</button></form>`}</div></section>`;
    if(member())requests(data.requests,false);
    if($('careForm'))$('careForm').onsubmit=ev=>{
      ev.preventDefault();const d=new FormData(ev.currentTarget);
      save({action:'requestCare',...Object.fromEntries(d),consent:d.has('consent')},ev.submitter);
    };
  }
  function dashboard(data){
    if(!member()){
      main.innerHTML=heading('Dashboard Psikiater','Hanya pengajuan aktif dengan persetujuan untuk akun ini yang ditampilkan.')+note+'<section class="pad"><h2>Permohonan masuk</h2><div id="requests"></div></section>';
      requests(data.requests,true);return;
    }
    const today=data.moods.find(m=>m.day===data.today);
    main.innerHTML=heading('Halo, '+e(user().alias),'Dashboard User · '+(user().cohort==='teen'?'Remaja':'Dewasa'))+
    `<section class="grid">
      <article class="pad stack"><h2>Mood hari ini</h2><p>${today?feelings[today.score-1]:'Belum dicatat'}</p>${href('mood',today?'Perbarui catatan':'Catat sekarang')}</article>
      <article class="pad stack"><h2>Materi favorit</h2><p>${data.favorites.length} materi tersimpan</p>${href('learn')}</article>
      <article class="pad stack"><h2>Pendampingan</h2><p>${data.requests.length?'Status terakhir · '+data.requests[0].status:'Belum ada pengajuan'}</p>${href('help')}</article>
    </section><div class="spread"><h2>Semua ruang</h2><button data-op="profile">Pengaturan akun</button></div>${quick()}`;
  }

  function lobby(){
    main.innerHTML=heading('Moona Games','Pilih dunia untuk bermain sendiri atau bersama hingga delapan peserta dalam kelompok usia yang sama.')+`
      <section class="grid games">${Object.entries(worlds).map(([id,w])=>`<article class="pad stack">
      <img class="mapArt" width="622" height="357" src="/maps/${id}.jpg" alt=""><h2>${w.title}</h2><p>${w.desc}</p>
      <div class="actions"><button data-enter="${id}" class="primary">Solo</button><button data-enter="${id}" data-multi>Buat ruang</button><button data-join="${id}">Gabung</button></div></article>`).join('')}</section>`;
    main.querySelectorAll('[data-enter]').forEach(b=>b.onclick=()=>start(b.dataset.enter,b.hasAttribute('data-multi')));
    main.querySelectorAll('[data-join]').forEach(b=>b.onclick=()=>{
      show(worlds[b.dataset.join].title,'<form class="stack" id="joinRoom"><label>Kode ruang<input id="roomCode" autocomplete="off" required pattern="[0-9a-fA-F]{10}" maxlength="10"></label><button class="primary">Gabung</button></form>');
      $('joinRoom').onsubmit=ev=>{ev.preventDefault();const code=$('roomCode').value.toUpperCase();$('dialog').close();start(b.dataset.join,true,code)};
    });
  }
  async function start(key,multi,code){
    const current=++version;
    main.innerHTML='<p class="pad">Membuka dunia…</p>';
    try{
      const {play}=await import('./play.js');
      if(current!==version)return;
      game=play({main,api,key,multi,code,e,exit:sync});
    }catch(err){if(current===version){lobby();feedback(err)}}
  }
  async function save(body,button){
    const current=version;
    button.disabled=true;
    try{
      await api('care',body);
      if(current!==version)return;
      $('dialog').close();toast('Perubahan disimpan.');sync();
    }catch(err){feedback(err)}finally{button.disabled=false}
  }
  async function checkRequests(){
    if(checking||!$('requests')||!user())return;
    const current=version;
    checking=true;
    try{
      const data=await api('care');
      if(version!==current||JSON.stringify(data.requests)===requestKey)return;
      if($('answer'))$('dialog').close();
      if(member())help(data);else requests(data.requests,true);
    }catch(err){feedback(err)}finally{checking=false}
  }
  $('editLetters').onclick=async()=>{
    try{
      const {letters:items}=await api('care');
      if(user()?.cohort!=='owner')return;
      show('Surat dari tim',`<form id="publish" class="stack"><label>Judul<select id="slot">${letters.map(([title],i)=>`<option value="${i+1}">${title}</option>`).join('')}</select></label>
        <label>Isi surat untuk publik<textarea id="copy" rows="6" maxlength="360" placeholder="Kosongkan untuk menggunakan contoh"></textarea></label><button class="primary">Terbitkan di beranda</button></form>`);
      $('slot').onchange=()=>$('copy').value=items.find(l=>l.slot===Number($('slot').value))?.body||'';
      $('slot').onchange();
      $('publish').onsubmit=ev=>{ev.preventDefault();save({action:'letter',num:Number($('slot').value),text:$('copy').value},ev.submitter)};
    }catch(err){feedback(err)}
  };
  const audio=$('audio');
  function clearMusic(){
    audio.pause();audio.removeAttribute('src');audio.load();
    if(media)URL.revokeObjectURL(media);
    media='';
  }
  $('music').onclick=()=>{
    show('Pemutar musik','<p>Pilih lagu dari perangkatmu. File diputar di browser tanpa diunggah.</p><label>Pilih file audio<input type="file" accept="audio/*" id="song"></label><button id="toggle" class="primary">Putar</button><label>Volume<input id="volume" type="range" min="0" max="1" step=".05"></label><button id="stopSong">Hentikan dan lepaskan file</button>');
    const update=()=>{if($('toggle')){$('toggle').disabled=!media;$('toggle').textContent=audio.paused?'Putar':'Jeda';$('stopSong').disabled=!media}
      $('music').classList.toggle('playing',!audio.paused)};
    $('volume').value=audio.volume;
    $('volume').oninput=ev=>audio.volume=Number(ev.target.value);
    const startSong=()=>audio.play().catch(()=>{if($('toggle'))$('err').textContent='File tidak bisa diputar. Pilih audio lain.'});
    $('song').onchange=ev=>{
      const file=ev.target.files[0];if(!file)return;
      clearMusic();media=URL.createObjectURL(file);audio.src=media;update();startSong();
    };
    $('stopSong').onclick=()=>{clearMusic();$('song').value='';update()};
    $('toggle').onclick=()=>audio.paused?startSong():audio.pause();
    audio.onplay=audio.onpause=update;update();
  };
  const menu=open=>{
    $('navButton').setAttribute('aria-expanded',open);
    $('links').classList.toggle('expanded',open);
  };
  $('navButton').onclick=()=>menu(!$('links').classList.contains('expanded'));
  $('links').onclick=()=>menu(false);
  window.addEventListener('keydown',ev=>{if(ev.key==='Escape')menu(false)});
  async function sync(){
    menu(false);
    if(!config())return;
    const current=++version;
    game?.stop();game=null;
    $('dialog').close();closeSide();
    const from=route;
    route=location.hash.slice(1);
    if(route==='login'&&!user())returnTo=['learn','help'].includes(from)?from:'';
    if(route==='login'&&user()&&member()&&returnTo){
      route=returnTo;returnTo='';history.replaceState(null,'','/#'+route);
    }
    if(!Object.hasOwn(pages,route))route='home';
    if(user()&&(route==='login'||!member()&&['talk','games','mood'].includes(route))){
      route='account';history.replaceState(null,'','/#account');
    }
    $('signin').hidden=!!user();$('profile').hidden=!user();
    const target=!user()&&['login','talk','mood','games','account'].includes(route)?'login':
      route==='account'&&user()?.cohort==='owner'?'owner':route==='talk'?'chat':'portal';
    document.body.dataset.route=route;
    document.title=pages[route]+' · RuangAman';
    for(const link of $('links').children){
      if(link.hash==='#'+route)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');
    }
    for(const id of ['login','owner','chat','portal'])$(id).hidden=id!==target;
    main.replaceChildren();scrollTo(0,0);
    if(target==='chat')bottom();
    if(target==='login')$('join').querySelector('h2').textContent=route==='login'?'Masuk ke RuangAman':'Masuk ke '+pages[route];
    if(target!=='portal')return;
    if(route==='home')return home();
    if(route==='games')return lobby();
    main.innerHTML='<p class="pad">Memuat ruang…</p>';
    try{
      const data=user()?await api('care'):null;
      if(current===version)({learn,mood,help,account:dashboard})[route](data);
    }catch(err){
      if(version===current){main.innerHTML='<button id="retry">Coba lagi</button>';$('retry').onclick=sync;feedback(err)}
    }
  }
  function reset(){
    route='';returnTo='';clearMusic();
    history.replaceState(null,'','/#login');
    sync();
  }
  window.addEventListener('hashchange',sync);
  window.addEventListener('pagehide',()=>game?.stop());
  return {sync,reset,change:checkRequests,checkRequests};
}

function studio(){
  const canvas=$('paper'),ctx=canvas.getContext('2d'),past=[];
  const clear=()=>{ctx.fillStyle='#fff';ctx.fillRect(0,0,1000,630)};
  const remember=()=>{if(past.length===12)past.shift();past.push(ctx.getImageData(0,0,1000,630))};
  clear();
  $('clear').onclick=()=>{remember();clear()};
  $('undo').onclick=()=>{if(past.length)ctx.putImageData(past.pop(),0,0)};
  $('rub').onclick=()=>$('rub').setAttribute('aria-pressed',$('rub').getAttribute('aria-pressed')!=='true');
  $('pen').oninput=()=>$('rub').setAttribute('aria-pressed','false');
  const point=ev=>{
    const r=canvas.getBoundingClientRect();
    return [(ev.clientX-r.left)*1000/r.width,(ev.clientY-r.top)*630/r.height];
  };
  canvas.onpointerdown=ev=>{
    if(!ev.isPrimary)return;
    remember();canvas.setPointerCapture(ev.pointerId);
    const eraser=$('rub').getAttribute('aria-pressed')==='true';
    ctx.lineWidth=eraser?44:8;ctx.strokeStyle=eraser?'#fff':$('pen').value;ctx.lineCap=ctx.lineJoin='round';
    ctx.beginPath();ctx.moveTo(...point(ev));ctx.lineTo(...point(ev));ctx.stroke();
  };
  canvas.onpointermove=ev=>{
    if(ev.isPrimary&&canvas.hasPointerCapture(ev.pointerId)){ctx.lineTo(...point(ev));ctx.stroke()}
  };
  $('download').onclick=()=>{
    const copy=document.createElement('canvas'),pen=copy.getContext('2d');
    const lines=[''];
    pen.font='27px Arial';
    for(const c of $('journal').value){
      if(c==='\n'||pen.measureText(lines.at(-1)+c).width>920)lines.push('');
      if(c!=='\n')lines[lines.length-1]+=c;
    }
    copy.width=1000;copy.height=660+36*lines.length;pen.fillStyle='#fff';
    pen.fillRect(0,0,1000,copy.height);pen.drawImage(canvas,0,0);
    pen.fillStyle='#39274d';pen.font='27px Arial';
    lines.forEach((l,i)=>pen.fillText(l,40,650+36*i));
    const a=document.createElement('a');a.download='ruang-ekspresi.png';a.href=copy.toDataURL();a.click();
  };
}
