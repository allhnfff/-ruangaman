'use strict';
const $ = q => document.querySelector(q), $$ = q => [...document.querySelectorAll(q)];
const el=(tag,cls,text)=>{const e=document.createElement(tag); if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e};
const read=(k,d)=>{try{return JSON.parse(localStorage.getItem('ruangaman:'+k))??d}catch{return d}};
const write=(k,v)=>{try{localStorage.setItem('ruangaman:'+k,JSON.stringify(v));return true}catch{return false}};
let toastTimer;
function toast(s){$('#toast').textContent=s;$('#toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),3500)}
function modal(title,body){const m=$('#modal-content');m.replaceChildren(el('h2','',title));if(typeof body==='function')body(m);else m.append(el('p','',body));$('#modal').showModal()}
function button(text,cls,handler){const b=el('button',cls,text);b.type='button';b.addEventListener('click',handler);return b}
function textp(parent,text,cls){parent.append(el('p',cls||'',text))}
const validPages=['home','learn','talk','games','help','owner'];let currentPage='home';let account=null;let entered=false;
function showPage(page,changeHash=true){if(!validPages.includes(page)||(page==='owner'&&account?.role!=='owner'))page='home';currentPage=page;$$('.page').forEach(x=>x.classList.toggle('active',x.id==='page-'+page));$$('.nav-links [data-page]').forEach(x=>{x.classList.toggle('current',x.dataset.page===page);if(x.dataset.page===page)x.setAttribute('aria-current','page');else x.removeAttribute('aria-current')});$('#nav-links').classList.remove('open');$('#menu-toggle').setAttribute('aria-expanded','false');if(changeHash&&location.hash.slice(1)!==page)history.pushState(null,'','#'+page);window.scrollTo({top:0,behavior:'instant'});if(page==='learn')renderLearn();if(page==='games')renderGames();if(page==='owner')loadOwner();requestAnimationFrame(prepareMotion)}
document.addEventListener('click',e=>{const b=e.target.closest('[data-page]');if(b){e.preventDefault();showPage(b.dataset.page)}});
window.addEventListener('popstate',()=>showPage(location.hash.slice(1)||'home',false));
$('#menu-toggle').addEventListener('click',()=>{const open=$('#nav-links').classList.toggle('open');$('#menu-toggle').setAttribute('aria-expanded',String(open))});
let audio=new Audio('/assets/moona-theme.mp3');audio.loop=true;audio.volume=.4;let audioURL=null;let musicOn=read('music-on',true),musicMode=['youtube','spotify'].includes(read('music-mode','theme'))?'youtube':'theme';
async function playMusic(){if(!musicOn||musicMode!=='theme')return;try{await audio.play();$('#theme-toggle').textContent='Jeda musik';$('#music-btn').setAttribute('aria-label','Musik sedang diputar; buka pengaturan musik')}catch{toast('Musik dapat diputar melalui tombol musik.')}}
function clearYouTubePlayer(){const host=$('#youtube-embed');if(host.childElementCount){host.replaceChildren();$('#youtube-message').textContent='Pemutar ditutup. Klik Muat untuk membukanya lagi.'}}
function switchMusic(mode){musicMode=mode;write('music-mode',mode);$$('[data-musicmode]').forEach(b=>b.classList.toggle('active',b.dataset.musicmode===mode));$('#music-theme-pane').hidden=mode!=='theme';$('#music-youtube-pane').hidden=mode!=='youtube';if(mode==='youtube'){audio.pause();$('#theme-toggle').textContent='Putar musik'}else{clearYouTubePlayer()}}
$$('[data-musicmode]').forEach(b=>b.addEventListener('click',()=>switchMusic(b.dataset.musicmode)));switchMusic(musicMode);
// Keep the very same visible iframe mounted while folding the settings into a mini-player.
function setMusicDock(state){const dock=$('#music-dock'),mini=state==='mini',full=state==='full';dock.hidden=state==='closed';dock.classList.toggle('is-mini',mini);$('#music-btn').setAttribute('aria-expanded',String(full));const toggle=$('#music-minimize');toggle.textContent=mini?'+':'−';toggle.setAttribute('aria-expanded',String(full));toggle.setAttribute('aria-label',mini?'Perbesar pemutar':'Perkecil pemutar');toggle.title=mini?'Perbesar pemutar':'Perkecil pemutar';}
function minimizeMusicDock(){const player=$('#youtube-embed').querySelector('iframe');if(musicMode==='youtube'&&player){setMusicDock('mini');$('#music-minimize').focus()}else{setMusicDock('closed');$('#music-btn').focus()}}
function toggleMusicDock(){const dock=$('#music-dock');if(dock.hidden||dock.classList.contains('is-mini')){setMusicDock('full');$('#music-minimize').focus()}else minimizeMusicDock()}
function closeMusicDock(){clearYouTubePlayer();if(musicMode==='theme'){audio.pause();musicOn=false;write('music-on',false);$('#theme-toggle').textContent='Putar musik'}setMusicDock('closed');$('#music-btn').focus()}
$('#music-btn').addEventListener('click',toggleMusicDock);
$('#music-minimize').addEventListener('click',toggleMusicDock);
$('#music-close').addEventListener('click',closeMusicDock);
$('#theme-toggle').addEventListener('click',async()=>{if(audio.paused){musicOn=true;await playMusic()}else{audio.pause();musicOn=false;$('#theme-toggle').textContent='Putar musik'}write('music-on',musicOn)});
$('#theme-volume').addEventListener('input',e=>audio.volume=Number(e.target.value));
$('#music-file').addEventListener('change',e=>{const file=e.target.files[0];if(!file)return;audio.pause();if(audioURL)URL.revokeObjectURL(audioURL);audioURL=URL.createObjectURL(file);audio.src=audioURL;musicOn=true;playMusic()});
function youtubeLink(raw){try{
 const u=new URL(raw);if(u.protocol!=='https:'||u.port||u.username||u.password||!['music.youtube.com','www.youtube.com','youtube.com','m.youtube.com','youtu.be'].includes(u.hostname))return null;
 const id=u.hostname==='youtu.be'?u.pathname.split('/')[1]:u.pathname==='/watch'?u.searchParams.get('v'):null;
 const list=['/watch','/playlist'].includes(u.pathname)?u.searchParams.get('list'):null;
 if(id&&/^[A-Za-z0-9_-]{11}$/.test(id)){const link='https://music.youtube.com/watch?v='+id;return {link,embed:'https://www.youtube-nocookie.com/embed/'+id}}
 if(list&&/^[A-Za-z0-9_-]{10,120}$/.test(list)){const link='https://music.youtube.com/playlist?list='+list;return {link,embed:'https://www.youtube-nocookie.com/embed?listType=playlist&list='+list}}
 if(u.hostname==='music.youtube.com'&&/^\/browse\/(?:MPRE|MPR|VL)[A-Za-z0-9_-]{4,120}$/.test(u.pathname))return {link:'https://music.youtube.com'+u.pathname,embed:null};
 return null
}catch{return null}}
const savedYT=youtubeLink(read('youtube-link',''));if(savedYT){$('#youtube-url').value=savedYT.link;$('#youtube-open').href=savedYT.link}
$('#youtube-search-form').addEventListener('submit',e=>{e.preventDefault();const q=$('#youtube-search').value.trim();window.open(q?'https://music.youtube.com/search?q='+encodeURIComponent(q):'https://music.youtube.com/','_blank','noopener,noreferrer');$('#youtube-message').textContent='Salin tautan dari menu Bagikan di YouTube Music, lalu tempel di sini.'});
$('#youtube-link-form').addEventListener('submit',e=>{e.preventDefault();const yt=youtubeLink($('#youtube-url').value.trim());if(!yt){$('#youtube-message').textContent='Gunakan tautan lagu, playlist, atau album dari YouTube Music atau YouTube yang valid.';return}switchMusic('youtube');write('youtube-link',yt.link);$('#youtube-url').value=yt.link;$('#youtube-open').href=yt.link;$('#youtube-embed').replaceChildren();if(!yt.embed){$('#youtube-message').textContent='Album ini dapat dibuka langsung di YouTube Music.';return}const iframe=el('iframe');iframe.title='Pemutar resmi YouTube';iframe.src=yt.embed;iframe.width='100%';iframe.height='210';iframe.loading='lazy';iframe.setAttribute('allow','encrypted-media; fullscreen; picture-in-picture');iframe.setAttribute('allowfullscreen','');iframe.setAttribute('referrerpolicy','strict-origin-when-cross-origin');$('#youtube-embed').append(iframe);$('#youtube-message').textContent='Tekan play di pemutar. Jika video tidak dapat diputar di sini, pilih Buka di YouTube Music.'});
async function accountRequest(path,body){const controller=new AbortController();const timeout=setTimeout(()=>controller.abort(),10000);try{const r=await fetch(path,{method:body===undefined?'GET':'POST',headers:body===undefined?{}:{'content-type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)}),cache:'no-store',signal:controller.signal});const j=await r.json().catch(()=>null);if(!r.ok||!j)throw new Error(j?.error||'Layanan akun belum tersedia.');return j}catch(e){if(e.name==='AbortError')throw new Error('Waktu pemeriksaan akun habis. Coba lagi.');throw e}finally{clearTimeout(timeout)}}
function loginPath(){return '/signin-with-chatgpt?return_to='+encodeURIComponent('/'+(location.hash||'#home'))}
function goLogin(){const a=el('a');a.href=loginPath();a.target='_top';a.click()}
function refreshIdentity(){const owner=account?.role==='owner';$('#owner-nav').hidden=!owner;$('#edit-letters').hidden=!owner;$('#account-btn').textContent=owner?'Akun':'♡';$('#account-btn').setAttribute('aria-label',account?.signedIn?'Akun '+account.alias:'Masuk');$('#login-btn').textContent=account?.signedIn?'Status akun dan akses':'Masuk dengan akun'}
const serverSignedIn=document.body.dataset.auth==='signed-in';let authSequence=0;
function updateOpeningIdentity(){const signedIn=serverSignedIn||account?.signedIn;$('#enter').hidden=!signedIn;$('#signin-link').hidden=!!signedIn;$('#signin-link').href=loginPath();$('#opening-auth').textContent=account?.signedIn?'Halo, '+account.alias+'. Siap bertumbuh bersama Moona?':signedIn?'Akunmu sudah masuk. Kamu dapat melanjutkan.':'Gunakan akun ChatGPT. Kamu dapat memilih Google pada halaman masuk.';refreshIdentity()}
async function initializeAuth(register=false){const seq=++authSequence;try{const next=await accountRequest('/api/session',register?{}:undefined);if(typeof next.signedIn!=='boolean')throw new Error('Respons akun tidak valid.');if(seq!==authSequence)return;account=next;updateOpeningIdentity();if(entered&&account.signedIn){loadLetters();if(location.hash==='#owner'&&account.role==='owner')showPage('owner',false)}if(register&&!account.signedIn)toast('Sesi akun berakhir. Buka menu akun untuk masuk kembali.')}catch(e){if(seq!==authSequence)return;updateOpeningIdentity();if(entered)toast('Fitur akun belum tersedia. Coba buka menu akun lagi.');else if(serverSignedIn)$('#opening-auth').textContent='Akun sudah masuk. Kamu tetap dapat melanjutkan.';else $('#opening-auth').textContent='Buka halaman masuk untuk melanjutkan.'}}
function enterSite(){if(entered)return;entered=true;$('#opening').classList.add('exiting');$('#opening').setAttribute('aria-hidden','true');$('#site').removeAttribute('inert');playMusic();setTimeout(()=>$('#opening').hidden=true,600);showPage(location.hash.slice(1)||'home',false);$('#site .brand').focus({preventScroll:true});initializeAuth(true)}
$('#enter').addEventListener('click',e=>{if(!serverSignedIn&&!account?.signedIn)return;e.preventDefault();enterSite()});
function statusLabel(status){return status==='approved'?'Disetujui untuk uji mabar':status==='restricted'?'Akses mabar dibatasi':'Menunggu persetujuan mabar'}
function accountModal(){if(!account?.signedIn){if(serverSignedIn){modal('Periksa akun',m=>{textp(m,'Akun sudah masuk, tetapi layanan akun belum berhasil memuat data.');m.append(button('Coba lagi','primary',async()=>{await initializeAuth(true);$('#modal').close();if(account?.signedIn)accountModal()}));const l=el('a','sign-in-anchor','Buka ulang di tab baru');l.href='/';l.target='_blank';l.rel='noopener';m.append(l)});return}goLogin();return}modal('Akun RuangAman',m=>{textp(m,account.alias,'account-alias');textp(m,account.role==='owner'?'Owner · pengelola website':'User · akun masuk resmi');textp(m,statusLabel(account.status),'account-status');textp(m,'Nama samaran dibuat otomatis. Email asli tidak ditampilkan kepada pengguna lain. Persetujuan mabar bukan verifikasi usia. Safe Talk masih demo lokal.','small muted');m.append(button('Perbarui status','outline-btn',async()=>{try{account=await accountRequest('/api/session');refreshIdentity();$('#modal').close();accountModal()}catch(e){toast(e.message)}}));if(account.role==='owner')m.append(button('Dashboard owner','primary',()=>{$('#modal').close();showPage('owner')}));const out=el('a','signout-link','Keluar akun');out.href='/signout-with-chatgpt?return_to=%2F';out.target='_top';m.append(out)})}
$('#account-btn').addEventListener('click',accountModal);
let motionObserver=null;
function prepareMotion(){if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;const els=$$('.page.active .hero-copy,.page.active .canvas-card,.page.active .value-card,.page.active .feature,.page.active .moona-band,.page.active .stats-panel,.page.active .letter,.page.active .faq-list,.page.active .page-hero>div,.page.active .learn-card,.page.active .world-card,.page.active .chat-shell,.page.active .help-card,.page.active .owner-section,.page.active .owner-metrics');if(!('IntersectionObserver' in window))return;if(!motionObserver)motionObserver=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){entry.target.classList.add('motion-visible');motionObserver.unobserve(entry.target)}},{threshold:.12,rootMargin:'0px 0px 22px 0px'});els.forEach((node,i)=>{if(node.classList.contains('motion-visible'))return;node.classList.add('motion-item');node.style.setProperty('--stagger',Math.min(i%4,3)*75+'ms');motionObserver.observe(node)})}
let scrollQueued=false;addEventListener('scroll',()=>{if(scrollQueued)return;scrollQueued=true;requestAnimationFrame(()=>{scrollQueued=false;const h=document.documentElement.scrollHeight-innerHeight;document.documentElement.style.setProperty('--scroll-progress',h>0?Math.min(1,scrollY/h):0);const hero=$('.page.active .hero');if(hero)hero.style.setProperty('--parallax',Math.min(scrollY*.12,42)+'px')})},{passive:true});
const VALUES=[['✦','Peka','Sadari perubahan perasaan dan perilaku orang di sekitarmu.'],['✺','Tolak','Berani menolak tindakan yang menyakiti atau merendahkan.'],['♡','Dengar','Dengarkan cerita teman tanpa menyalahkan atau menghakimi.'],['◌','Suara','Sampaikan pendapat dan dukungan dengan cara yang aman.'],['✳','Lindungi','Hormati batasan, keamanan dan privasi setiap orang.'],['⌁','Lapor','Mintalah pertolongan dari orang tepercaya ketika diperlukan.'],['☁','Pulih','Beri waktu dan ruang untuk tumbuh, pulih, dan berharap.']];
VALUES.forEach((v,i)=>{const card=el('article','value-card');card.style.setProperty('--tilt',((i-3)*-5)+'deg');card.append(el('span','value-symbol',v[0]),el('h3','',v[1]),el('p','',v[2]));$('#values').append(card)});

// Drawing canvas: native 2D raster, local-only.
const canvas=$('#canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true});let tool='pen',drawing=false,last=null,undoStack=[];
function capture(){if(undoStack.length>=15)undoStack.shift();undoStack.push(ctx.getImageData(0,0,canvas.width,canvas.height))}
function hideCanvasHint(){$('#canvas-placeholder').hidden=true}
function pos(e){const r=canvas.getBoundingClientRect();return [(e.clientX-r.left)*canvas.width/r.width,(e.clientY-r.top)*canvas.height/r.height]}
function stroke(a,b){ctx.save();ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle=$('#ink-color').value;ctx.lineWidth=Number($('#ink-width').value)*(tool==='marker'?3:tool==='eraser'?6:1);if(tool==='marker')ctx.globalAlpha=.35;if(tool==='eraser')ctx.globalCompositeOperation='destination-out';ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0]+.01,b[1]+.01);ctx.stroke();ctx.restore()}
$$('[data-tool]').forEach(b=>b.addEventListener('click',()=>{tool=b.dataset.tool;$$('[data-tool]').forEach(x=>x.classList.toggle('active',x===b));if(tool==='text')toast('Ketuk area kanvas untuk menulis teks.')}))
canvas.addEventListener('pointerdown',e=>{if(e.button!==0&&e.pointerType==='mouse')return;const p=pos(e);if(tool==='text'){modal('Tulis di kanvas',m=>{textp(m,'Kalimatmu hanya berada di kanvas pada perangkat ini.');const input=el('textarea');input.maxLength=300;input.placeholder='Tulis apa yang kamu rasakan...';m.append(input);m.append(button('Tambahkan tulisan','primary',()=>{const t=input.value.trim();if(!t)return;capture();hideCanvasHint();ctx.save();ctx.fillStyle=$('#ink-color').value;ctx.font='26px Georgia';ctx.textBaseline='top';let y=Math.min(p[1],canvas.height-30);let x=Math.min(p[0],canvas.width-100);for(const line of t.split('\n')){const words=line.split(' ');let row='';for(const word of words){const test=row?row+' '+word:word;if(ctx.measureText(test).width>canvas.width-x-10&&row){ctx.fillText(row,x,y);y+=32;row=word}else row=test}if(row){ctx.fillText(row,x,y);y+=32}}ctx.restore();$('#modal').close()}));setTimeout(()=>input.focus(),0)});return}capture();hideCanvasHint();drawing=true;last=p;canvas.setPointerCapture(e.pointerId);stroke(p,p)});
canvas.addEventListener('pointermove',e=>{if(!drawing)return;const p=pos(e);stroke(last,p);last=p});
['pointerup','pointercancel','lostpointercapture'].forEach(n=>canvas.addEventListener(n,()=>{drawing=false;last=null}));
$('#undo').addEventListener('click',()=>{if(!undoStack.length){toast('Belum ada tindakan yang perlu diurungkan.');return}ctx.putImageData(undoStack.pop(),0,0);if(!undoStack.length)$('#canvas-placeholder').hidden=false});
$('#clear').addEventListener('click',()=>modal('Bersihkan kanvas?',m=>{textp(m,'Kanvas akan dikosongkan. Kamu masih bisa mengurungkan tindakan ini.');m.append(button('Bersihkan kanvas','primary',()=>{capture();ctx.clearRect(0,0,canvas.width,canvas.height);$('#canvas-placeholder').hidden=false;$('#modal').close()}))}));
$('#save-art').addEventListener('click',()=>{const out=document.createElement('canvas');out.width=canvas.width;out.height=canvas.height;const c=out.getContext('2d');c.fillStyle='#fff';c.fillRect(0,0,out.width,out.height);c.drawImage(canvas,0,0);out.toBlob(blob=>{if(!blob)return;const a=el('a');const url=URL.createObjectURL(blob);a.href=url;a.download='RuangAman-Kanvasku.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('Gambarmu siap diunduh.')},'image/png')});

// Six owner-edited letters stored in the site database.
let letters=Array.from({length:6},()=>({name:'',text:''}));
function renderLetters(){const grid=$('#letter-grid');grid.replaceChildren();letters.forEach((v,i)=>{const card=el('article','letter');card.append(el('span','letter-icon','✉'),el('h3','',v.name?'Dari '+v.name:'Surat '+(i+1)),el('p','letter-text'+(!v.text?' letter-empty':''),v.text||'Tempat untuk pesan dari salah satu anggota tim RuangAman.'),el('p','letter-sign',v.name?'Dengan hangat, '+v.name:'— Nama penulis'));grid.append(card)});if(entered)requestAnimationFrame(prepareMotion)}renderLetters();
async function loadLetters(){try{const r=await accountRequest('/api/letters');if(Array.isArray(r.letters)&&r.letters.length===6){letters=r.letters;renderLetters()}}catch(err){toast('Surat tim belum dapat dimuat.')}}
function editLetters(){if(account?.role!=='owner')return;modal('Enam surat untuk pengguna',m=>{textp(m,'Pesan ini akan terlihat oleh pengguna yang masuk. Gunakan nama samaran penulis dan jangan masukkan data pribadi.');const fields=[];const old=read('letters',null);if(Array.isArray(old)&&old.length===6)m.append(button('Salin draf lama dari perangkat ini','outline-btn',()=>{fields.forEach(([n,t],i)=>{n.value=old[i]?.name||'';t.value=old[i]?.text||''})}));letters.forEach((v,i)=>{const group=el('div','letter-editor');group.append(el('h3','','Surat '+(i+1)));const n=el('input');n.placeholder='Nama samaran penulis';n.maxLength=50;n.value=v.name;const t=el('textarea');t.placeholder='Tuliskan pesan hangat untuk pengguna...';t.maxLength=1200;t.value=v.text;const l=el('label','','Nama penulis');l.append(n);const l2=el('label','','Isi surat');l2.append(t);group.append(l,l2);m.append(group);fields.push([n,t])});const save=button('Simpan dan terbitkan 6 surat','primary',async()=>{save.disabled=true;try{const next=fields.map(([n,t])=>({name:n.value.trim(),text:t.value.trim()}));await accountRequest('/api/letters',{letters:next});letters=next;renderLetters();$('#modal').close();toast('Enam surat berhasil disimpan.')}catch(e){toast(e.message);save.disabled=false}});m.append(save)})}
$('#edit-letters').addEventListener('click',editLetters);$('#owner-letters').addEventListener('click',editLetters);
async function loadOwner(){if(!entered||account?.role!=='owner')return;$('#owner-msg').textContent='Memuat data…';try{const r=await accountRequest('/api/owner/accounts');$('#owner-total').textContent=r.accounts.length;$('#owner-pending').textContent=r.accounts.filter(x=>x.status==='pending').length;$('#owner-rooms').textContent=r.activeRooms;const list=$('#owner-rows');list.replaceChildren();$('#owner-msg').textContent=r.accounts.length?'Menampilkan hingga 250 akun terbaru.':'Belum ada akun terdaftar.';for(const row of r.accounts){const tr=el('tr');tr.append(el('td','',row.alias+(row.self?' · Kamu':'')));const status=el('td');const badge=el('span','owner-badge '+row.status,statusLabel(row.status));status.append(badge);tr.append(status,el('td','',new Date(row.created).toLocaleDateString('id-ID')));const controls=el('td');if(row.self)controls.textContent='Owner';else {const select=el('select');select.setAttribute('aria-label','Ubah akses '+row.alias);for(const [value,label] of [['pending','Menunggu'],['approved','Setujui uji mabar'],['restricted','Batasi mabar']]){const opt=el('option','',label);opt.value=value;opt.selected=row.status===value;select.append(opt)}const save=button('Simpan','outline-btn',async()=>{save.disabled=true;try{await accountRequest('/api/owner/account-status',{id:row.id,status:select.value});toast('Akses '+row.alias+' diperbarui.');loadOwner()}catch(e){toast(e.message);save.disabled=false}});controls.append(select,save)}tr.append(controls);list.append(tr)}}catch(e){$('#owner-msg').textContent=e.message}}
$('#refresh-owner').addEventListener('click',loadOwner);
// Education resource directory. Link out to original resources rather than copy content.
const resources=[
  {
    "id": "video-riri",
    "type": "video",
    "title": "Riri Cerita Anak Interaktif: Perundungan",
    "desc": "Ikuti kisah Okto untuk mengenal bentuk perundungan dan belajar menjaga perasaan teman.",
    "source": "Cerdas Berkarakter Kemdikbud RI · YouTube",
    "url": "https://www.youtube.com/watch?v=rRFKxtMd--E",
    "symbol": "▶",
    "art": "linear-gradient(125deg,#b8c9f5,#e5b9f1)"
  },
  {
    "id": "video-stop",
    "type": "video",
    "title": "STOP PERUNDUNGAN!",
    "desc": "Kenali pentingnya lingkungan sekolah yang bebas dari perundungan dan kekerasan.",
    "source": "Kemendikbud RI · YouTube",
    "url": "https://www.youtube.com/watch?v=K3mAWQti0gU",
    "symbol": "▶",
    "art": "linear-gradient(125deg,#f3c2c8,#e4bcf8)"
  },
  {
    "id": "video-sayang",
    "type": "video",
    "title": "Kita Semua Sayang Teman #LawanPerundungan",
    "desc": "Belajar menumbuhkan kepedulian dan menghargai teman sejak dini.",
    "source": "Cerdas Berkarakter Kemdikbud RI · YouTube",
    "url": "https://www.youtube.com/watch?v=rzRQ7HfRzG8",
    "symbol": "▶",
    "art": "linear-gradient(125deg,#ffdcb8,#f2c3e7)"
  },
  {
    "id": "video-teman",
    "type": "video",
    "title": "Pertemanan Positif",
    "desc": "Temukan cara membangun pertemanan yang sehat tanpa merendahkan orang lain.",
    "source": "Cerdas Berkarakter Kemdikbud RI · YouTube",
    "url": "https://www.youtube.com/watch?v=si6h2x9YGSQ",
    "symbol": "▶",
    "art": "linear-gradient(125deg,#c6e7d5,#cdbcf4)"
  },
  {
    "id": "video-rumah-pohon",
    "type": "video",
    "title": "#StopPerundungan Bersama Klub Rumah Pohon",
    "desc": "Pelajari bentuk perundungan dan bagaimana bersikap ketika teman melakukan perundungan.",
    "source": "Cerdas Berkarakter Kemdikbud RI · YouTube",
    "url": "https://www.youtube.com/watch?v=tc5L8AhrR1w",
    "symbol": "▶",
    "art": "linear-gradient(125deg,#b7d6f4,#d5c0f4)"
  },
  {
    "id": "video-daring",
    "type": "video",
    "title": "Tips dan Trik Menghindari Perundungan Daring",
    "desc": "Bersama UNICEF Indonesia, kenali perundungan daring dan pentingnya menjaga sikap di internet.",
    "source": "UNICEF Indonesia · YouTube",
    "url": "https://www.youtube.com/watch?v=26Gk6dJfUTQ",
    "symbol": "▶",
    "art": "linear-gradient(125deg,#c7c4f4,#f1bdcf)"
  },
  {
    "id": "unicef-cyber",
    "type": "artikel",
    "title": "Apa itu cyberbullying dan bagaimana menghentikannya?",
    "desc": "Kenali bentuk perundungan daring dan langkah aman untuk melindungi diri serta mencari dukungan.",
    "source": "UNICEF Indonesia",
    "url": "https://www.unicef.org/indonesia/id/child-protection/apa-itu-cyberbullying",
    "symbol": "♡",
    "art": "linear-gradient(125deg,#cfb1f9,#f5c6dd)"
  },
  {
    "id": "unicef-safe",
    "type": "artikel",
    "title": "Tips aman berinternet",
    "desc": "Pelajari cara menjaga privasi, menghormati batasan, dan menggunakan internet dengan bertanggung jawab.",
    "source": "UNICEF Indonesia",
    "url": "https://www.unicef.org/indonesia/id/child-protection/tips-aman-berinternet",
    "symbol": "✦",
    "art": "linear-gradient(125deg,#f3c3b5,#f9d8ed)"
  },
  {
    "id": "kemkes-stop",
    "type": "artikel",
    "title": "Stop Bullying Sekarang Juga",
    "desc": "Mengenali perundungan verbal, fisik, relasional dan siber, serta pentingnya pencegahan.",
    "source": "Kementerian Kesehatan RI",
    "url": "https://keslan.kemkes.go.id/view_artikel/2820/stop-bullying-sekarang-juga",
    "symbol": "✿",
    "art": "linear-gradient(125deg,#b9d9e9,#d9c4f5)"
  },
  {
    "id": "kemdik-sekolah",
    "type": "artikel",
    "title": "Sekolah Bebas Perundungan, Belajar Jadi Lebih Seru",
    "desc": "Langkah sederhana bagi siswa dan lingkungan sekolah dalam mencegah perundungan.",
    "source": "Kemendikdasmen RI",
    "url": "https://ditsmp.kemendikdasmen.go.id/berita/sekolah-bebas-perundungan-belajar-jadi-lebih-seru",
    "symbol": "♡",
    "art": "linear-gradient(125deg,#c2e2d1,#fee2c1)"
  },
  {
    "id": "poster-kenali",
    "type": "poster",
    "title": "Kenali Perundungan",
    "desc": "Empat bentuk perundungan dan langkah aman jika kamu mengalaminya.",
    "source": "RuangAman · Rujukan Kementerian Kesehatan RI",
    "url": "/learn/posters/kenali-perundungan.html",
    "cover": "Kenali.\nJangan abaikan.",
    "symbol": "✿",
    "art": "linear-gradient(135deg,#f0ddff,#fff8f4)",
    "accent": "#392752"
  },
  {
    "id": "poster-digital",
    "type": "poster",
    "title": "Aman di Dunia Digital",
    "desc": "Panduan singkat menghadapi cyberbullying dan menjaga privasi.",
    "source": "RuangAman · Rujukan UNICEF Indonesia",
    "url": "/learn/posters/aman-di-dunia-digital.html",
    "cover": "Saring sebelum\nsharing.",
    "symbol": "✿",
    "art": "linear-gradient(135deg,#dceefb,#fff8f4)",
    "accent": "#253d60"
  },
  {
    "id": "poster-teman",
    "type": "poster",
    "title": "Jadi Teman yang Peduli",
    "desc": "Cara menjadi saksi yang mendukung, bukan ikut merundung.",
    "source": "RuangAman · Rujukan Kemendikdasmen RI",
    "url": "/learn/posters/jadi-teman-yang-peduli.html",
    "cover": "Temani.\nJangan diam.",
    "symbol": "✿",
    "art": "linear-gradient(135deg,#fce7da,#fff8f4)",
    "accent": "#563047"
  },
  {
    "id": "journal-1",
    "type": "jurnal",
    "title": "Cyberbullying di Lingkungan Sekolah: Upaya Pencegahan dan Penanganan",
    "desc": "Kajian tentang perilaku perundungan siber di sekolah dan upaya pencegahannya.",
    "source": "Pustaka: Jurnal Ilmu-Ilmu Budaya · 2025",
    "url": "https://ojs.unud.ac.id/index.php/pustaka/article/view/124111",
    "symbol": "▤",
    "art": "linear-gradient(125deg,#c2dacf,#d8bff5)"
  },
  {
    "id": "journal-2",
    "type": "jurnal",
    "title": "Korelasi Pelepasan Moral dan Cyberbullying pada Remaja di Madrasah Aliyah Negeri di Sleman",
    "desc": "Penelitian tentang hubungan pelepasan moral dengan perilaku cyberbullying pada remaja.",
    "source": "Jurnal Moral Kemasyarakatan · 2022",
    "url": "https://ejournal.unikama.ac.id/index.php/JMK/article/view/7430",
    "symbol": "▤",
    "art": "linear-gradient(125deg,#c2dacf,#d8bff5)"
  }
];
const typeLabels={video:'Video',artikel:'Artikel',jurnal:'Jurnal',poster:'Poster'};let learnFilter='all',favorites=read('favorites',[]);if(!Array.isArray(favorites))favorites=[];
function renderLearn(){const search=$('#learn-search').value.toLowerCase().trim();const grid=$('#learn-grid');grid.replaceChildren();const shown=resources.filter(r=>(learnFilter==='all'||(learnFilter==='favorit'?favorites.includes(r.id):r.type===learnFilter))&&[r.title,r.desc,r.source,r.type].join(' ').toLowerCase().includes(search));$('#learn-count').textContent=shown.length+' dari '+resources.length+' materi';if(!shown.length){grid.append(el('p','empty','Tidak ada materi yang cocok. Coba kata kunci atau kategori lain.'));return}for(const r of shown){const card=el('article','learn-card'),art=el('div','learn-art');art.style.setProperty('--art',r.art);if(r.type==='poster'){art.classList.add('poster-preview');art.style.setProperty('--poster-ink',r.accent);const poster=el('span','poster-cover-title',r.cover);const mascot=el('img','poster-cover-moona');mascot.src='/assets/moona-happy.webp';mascot.alt='';mascot.loading='lazy';art.append(poster,mascot)}else art.append(el('span','art-symbol',r.symbol));art.append(el('span','resource-type',typeLabels[r.type]));let saved=favorites.includes(r.id);const fav=button(saved?'♥':'♡','fav'+(saved?' saved':''),()=>{favorites=saved?favorites.filter(x=>x!==r.id):[...favorites,r.id];write('favorites',favorites);renderLearn();toast(saved?'Materi dihapus dari daftar simpan.':'Materi disimpan di perangkat ini.')});fav.setAttribute('aria-label',(saved?'Hapus materi tersimpan: ':'Simpan materi: ')+r.title);fav.setAttribute('aria-pressed',String(saved));art.append(fav);const body=el('div','learn-body');body.append(el('h3','',r.title),el('p','',r.desc));const meta=el('div','learn-meta');meta.append(el('span','',r.source));const a=el('a','',r.type==='video'?'Tonton di YouTube':r.type==='poster'?'Lihat poster':r.type==='jurnal'?'Baca jurnal':'Baca artikel');a.href=r.url;a.target='_blank';a.rel='noopener noreferrer';meta.append(a);body.append(meta);card.append(art,body);grid.append(card)}}renderLearn();
$$('[data-filter]').forEach(b=>b.addEventListener('click',()=>{learnFilter=b.dataset.filter;$$('[data-filter]').forEach(x=>x.classList.toggle('active',x===b));renderLearn()}));$('#learn-search').addEventListener('input',renderLearn);

// Safe Talk interface. No real identities, network messaging or data collection.
const rooms=[{id:'education',icon:'📚',name:'Education',desc:'Belajar & diskusi',message:'Ruang ini dirancang untuk belajar bersama. Apa hal baik yang kamu pelajari hari ini?'},{id:'motivation',icon:'✦',name:'Motivation',desc:'Semangat & harapan',message:'Selamat datang! Ceritakan pencapaian kecil yang membuatmu bangga hari ini.'},{id:'friendship',icon:'♡',name:'Pertemanan',desc:'Kenali arti teman',message:'Mari berbagi cara menjadi teman yang baik tanpa menyebutkan identitas orang lain.'},{id:'hobby',icon:'✿',name:'Hobi & kreativitas',desc:'Eksplorasi hal seru',message:'Apa hobi yang sedang kamu nikmati? Bagikan ide tanpa tautan, kontak atau foto.'},{id:'wellbeing',icon:'☁',name:'Ruang refleksi',desc:'Dengar tanpa menghakimi',message:'Luangkan waktu sejenak untuk memahami perasaanmu. Jangan bagikan informasi pribadi.'}];
let activeRoom=rooms[0].id,chatTab='group';const demoMessages=new Map(rooms.map(r=>[r.id,[]]));
function makeMsg(author,text,mine=false){const wrap=el('div','msg'+(mine?' mine':''));const icon=el('span','msg-avatar',mine?'✿':'♡');const inner=el('div');inner.append(el('div','msg-author',author),el('div','msg-bubble',text));wrap.append(icon,inner);return wrap}
function renderRooms(){const list=$('#room-list');list.replaceChildren();if(chatTab==='dm'){list.append(el('p','dm-lock','Pesan pribadi baru dapat digunakan setelah verifikasi akun dan pengamanan sesuai kelompok usia.'));$('#room-icon').textContent='♡';$('#room-title').textContent='Pesan pribadi';$('#room-desc').textContent='Akses terverifikasi diperlukan';$('#messages').replaceChildren(makeMsg('RuangAman','Mode pesan pribadi belum aktif. Demi keamanan, versi ini tidak mempertemukan pengguna asli.'));$('#chat-input').disabled=true;$('#chat-form .send').disabled=true;return}
for(const r of rooms){const b=button('','room-row'+(r.id===activeRoom?' active':''),()=>{activeRoom=r.id;$('#chat-warning').hidden=true;renderRooms()});const d=el('span');d.append(el('strong','',r.name),el('small','',r.desc));b.append(el('span','room-icon',r.icon),d);list.append(b)}const r=rooms.find(x=>x.id===activeRoom);$('#room-icon').textContent=r.icon;$('#room-title').textContent=r.name;$('#room-desc').textContent=r.desc;$('#messages').replaceChildren(makeMsg('Moona · pesan pembuka demo',r.message));for(const msg of demoMessages.get(r.id))$('#messages').append(makeMsg('Bintang Kecil · kamu',msg,true));$('#messages').scrollTop=$('#messages').scrollHeight;$('#chat-input').disabled=false;$('#chat-form .send').disabled=false}
$$('[data-chattab]').forEach(b=>b.addEventListener('click',()=>{chatTab=b.dataset.chattab;$$('[data-chattab]').forEach(x=>x.classList.toggle('active',x===b));$('#chat-warning').hidden=true;renderRooms()}));renderRooms();
function moderation(text){const blocked=/(https?:\/\/|www\.|\b(?:wa\.me|t\.me|instagram\.com|tiktok\.com|discord\.gg)\b|@[\w._-]+|\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b|(?:\+?\d[\d\s().-]{6,}\d)|\b(?:nama (?:asli|lengkap)(?:ku| saya)?|namaku|nama saya|aku bernama|alamat(?:ku| saya)?|sekolahku|nomor (?:hp|telepon|wa)|akun (?:ig|instagram|tiktok)|kontakku|nim|nik)\b|\b(?:instagram|tiktok|whatsapp|telegram|snapchat|discord|media sosial)\b)/i;if(blocked.test(text))return {blocked:true,warning:'Pesan ini mungkin berisi data pribadi, kontak, atau media sosial. Jangan membagikan identitas atau kontak. Ubah pesan sebelum mengirim.'};
const profanity=/\b(?:anjing|anjir|bangsat|bajingan|bodoh|goblok|tolol|kampret|brengsek|sialan|bego|kontol|memek|fuck|shit|bitch|asshole)\b/gi;const clean=text.replace(profanity,m=>'*'.repeat(m.length));return {blocked:false,clean,warning:clean!==text?'Kata kasar disensor. Mari gunakan kata yang lebih menghargai teman.':''}}
$('#chat-form').addEventListener('submit',e=>{e.preventDefault();if(chatTab!=='group')return;const t=$('#chat-input').value.trim();if(!t)return;const result=moderation(t);$('#chat-warning').hidden=!result.warning;$('#chat-warning').textContent=result.warning||'';if(result.blocked)return;demoMessages.get(activeRoom).push(result.clean);$('#chat-input').value='';renderRooms()});
$('#login-btn').addEventListener('click',accountModal);
$('#rules-btn').addEventListener('click',()=>modal('Aturan komunitas',m=>{const ul=el('ul');['Gunakan nama samaran, tanpa nama asli atau lokasi pribadi.','Tidak boleh mengirim kata kasar, ancaman, pelecehan atau perundungan.','Jangan bagikan kontak, tautan, media sosial, foto, atau video.','Hormati batasan orang lain; jangan memaksa teman bercerita.','Untuk masalah berbahaya, cari bantuan orang tepercaya.','Pada layanan asli, pelaporan, pembatasan akun, moderasi manusia, dan pemisahan kelompok usia wajib diaktifkan.'].forEach(t=>ul.append(el('li','',t)));m.append(ul);textp(m,'Filter demo berbasis pola teks dapat melewatkan atau keliru menandai pesan. Ini belum moderasi produksi.','small')}));

// Original lightweight minigames. No online multiplayer or scores shared.
const gameDefs=[
{id:'memory',name:'Moona Memory',mode:'solo',label:'Solo',symbol:'✿ ♡',desc:'Temukan pasangan kartu dan latih konsentrasimu dengan ritme yang santai.',art:'linear-gradient(135deg,#d9b1f9,#f7d1e6)'},
{id:'kindness',name:'Choose Kindness',mode:'solo',label:'Solo',symbol:'♡ ✦',desc:'Pilih respons yang penuh empati untuk situasi pertemanan sehari-hari.',art:'linear-gradient(135deg,#f8e0b8,#eec1e7)'},
{id:'garden',name:'Moona Garden Mini',mode:'solo',label:'Solo',symbol:'🌷',desc:'Tanam taman kecil dengan bunga warna-warni. Tidak ada timer atau kalah.',art:'linear-gradient(135deg,#bfe2c3,#e5bcf8)'},
{id:'together',name:'Puzzle Mini',mode:'group',label:'Bersama • Lokal',symbol:'🧩',desc:'Bergantian menyelesaikan pola dengan teman di satu perangkat.',art:'linear-gradient(135deg,#c3d9fa,#d8b9f5)'},
{id:'discussion',name:'Circle of Kindness',mode:'group',label:'Bersama • Lokal',symbol:'☁ ♡',desc:'Ambil giliran menjawab pertanyaan ringan, berdiskusi, dan mendengarkan.',art:'linear-gradient(135deg,#f7c8d8,#f4e2af)'}
];
let gameFilter='all',gameGeneration=0;
function renderGames(){const grid=$('#game-grid');grid.replaceChildren();for(const g of gameDefs.filter(x=>gameFilter==='all'||x.mode===gameFilter)){const card=el('article','game-card'),art=el('div','game-art');art.style.setProperty('--art',g.art);art.append(el('span','',g.symbol),el('div','game-label',g.label));const body=el('div','game-body-card');body.append(el('h3','',g.name),el('p','',g.desc),button('Mulai bermain','primary',()=>startGame(g.id)));card.append(art,body);grid.append(card)}if(entered)requestAnimationFrame(prepareMotion)}renderGames();
$$('[data-game-filter]').forEach(b=>b.addEventListener('click',()=>{gameFilter=b.dataset.gameFilter;$$('[data-game-filter]').forEach(x=>x.classList.toggle('active',x===b));renderGames()}));
const gameBody=$('#game-body');
function startGame(id){gameGeneration++;const g=gameDefs.find(x=>x.id===id);$('#game-title').textContent=g.name;$('#game-play').hidden=false;gameBody.replaceChildren();if(id==='memory')memory();else if(id==='kindness')kindness();else if(id==='garden')garden();else if(id==='together')puzzle();else discussion();$('#game-play').scrollIntoView({behavior:'smooth',block:'start'});$('#game-play').focus({preventScroll:true})}
$('#close-game').addEventListener('click',()=>{gameGeneration++;$('#game-play').hidden=true;$('#game-grid').scrollIntoView({behavior:'smooth'})});
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function finish(title,desc,id){gameBody.replaceChildren();const end=el('div','game-end');end.append(el('h3','',title),el('p','',desc),button('Main lagi','primary',()=>startGame(id)));gameBody.append(end)}
function memory(){const gen=gameGeneration;const symbols=['✿','♡','☁','✦','☾','🍀'];const cards=shuffle([...symbols,...symbols]);let first=null,locked=false,moves=0,pairs=0;const stats=el('div','game-stat'),s1=el('span','','Pasangan: 0 / 6'),s2=el('span','','Percobaan: 0');stats.append(s1,s2);gameBody.append(el('p','game-instruction','Balik dua kartu untuk mencari gambar yang sama. Tenang, tidak ada batas waktu.'),stats);const board=el('div','game-board');const buttons=cards.map((s,i)=>{const b=button('✧','memory-card',()=>{if(locked||b.classList.contains('matched')||b.classList.contains('flipped'))return;b.classList.add('flipped');b.textContent=s;b.setAttribute('aria-label','Kartu '+(i+1)+': '+s);if(first===null){first=i;return}moves++;s2.textContent='Percobaan: '+moves;let f=first;first=null;if(cards[f]===s){pairs++;s1.textContent='Pasangan: '+pairs+' / 6';[buttons[f],b].forEach(x=>{x.classList.add('matched');x.disabled=true});if(pairs===6)setTimeout(()=>{if(gameGeneration===gen)finish('Semua pasangan ditemukan!','Moona bangga kamu menyelesaikannya dengan '+moves+' percobaan. Menikmati proses lebih penting daripada cepat.', 'memory')},500)}else{locked=true;setTimeout(()=>{if(gameGeneration!==gen)return;for(const [idx,x] of [[f,buttons[f]],[i,b]]){x.textContent='✧';x.classList.remove('flipped');x.setAttribute('aria-label','Kartu '+(idx+1)+' tertutup')}locked=false},650)}});b.setAttribute('aria-label','Kartu '+(i+1)+' tertutup');board.append(b);return b});gameBody.append(board,button('Acak ulang','outline-btn',()=>startGame('memory')))}
const situations=[
{q:'Kamu melihat teman diejek karena penampilannya. Apa yang bisa kamu lakukan?',a:['Ikut tertawa supaya tidak dianggap berbeda.','Dekati teman itu dengan aman, beri dukungan, lalu laporkan jika perlu.','Rekam kejadian dan sebarkan.'],good:1,ex:'Dukungan yang aman dan meminta bantuan orang dewasa dapat membantu. Hindari ikut mengejek atau menyebar rekaman.'},
{q:'Temanmu terlihat sedih, tetapi belum ingin bercerita.',a:['Paksa dia menjelaskan semuanya.','Abaikan saja.','Tawarkan untuk mendengarkan, lalu hargai pilihannya.'],good:2,ex:'Setiap orang berhak menentukan kapan dan kepada siapa dia ingin bercerita.'},
{q:'Seseorang mengirim pesan menyakitkan di ruang obrolan.',a:['Jangan membalas dengan hinaan; simpan bukti secara aman dan laporkan.','Balas lebih kasar.','Bagikan pesan itu ke semua orang.'],good:0,ex:'Jaga dirimu, jangan memperbesar konflik, dan minta bantuan melalui jalur yang aman.'},
{q:'Teman mengajakmu membagikan nomor pribadi pengguna lain tanpa izin.',a:['Berikan karena teman memintanya.','Tolak dengan sopan dan hormati privasi.','Bagikan hanya kepada satu orang.'],good:1,ex:'Kontak adalah informasi pribadi. Jangan sebarkan tanpa izin dan jangan bertukar kontak di Safe Talk.'}
];
function kindness(){let index=0;const render=()=>{if(index===situations.length){finish('Kebaikan dimulai dari pilihan kecil.','Terima kasih sudah belajar bersama Moona. Empati berarti mendengarkan, menghormati, dan menjaga orang lain.','kindness');return}gameBody.replaceChildren();const q=situations[index];const wrap=el('div','choice-area');wrap.append(el('p','overline','Situasi '+(index+1)+' dari '+situations.length),el('h3','',q.q));const opt=el('div','choice-options');q.a.forEach((a,i)=>{opt.append(button(a,'',()=>{[...opt.children].forEach(b=>b.disabled=true);const feedback=el('div','choice-feedback');feedback.append(el('strong','',i===q.good?'Pilihan yang penuh empati!':'Yuk, pertimbangkan pilihan yang lebih aman.'),el('p','',q.ex),button('Lanjut','primary',()=>{index++;render()}));wrap.append(feedback)}))});wrap.append(opt);gameBody.append(wrap)};render()}
function garden(){let plot=Array(15).fill(''),selected='🌷';const seeds=['🌷','🌼','🌻','🍀','🌱'];const box=el('div','garden');const info=el('p','game-instruction','Pilih tanaman, lalu ketuk petak taman. Kamu bisa menanam sesuai suasana hatimu.');const grid=el('div','garden-plot'),tools=el('div','garden-tools');const render=()=>{grid.replaceChildren();plot.forEach((s,i)=>{const b=button(s||'☁','',()=>{plot[i]=selected;render()});b.setAttribute('aria-label','Petak '+(i+1)+(s?' '+s:' kosong'));grid.append(b)})};seeds.forEach(s=>{const b=button(s,'pill'+(s===selected?' active':''),()=>{selected=s;[...tools.children].forEach(x=>x.classList.toggle('active',x===b))});b.setAttribute('aria-label','Pilih tanaman '+s);tools.append(b)});box.append(info,tools,grid,button('Bersihkan taman','outline-btn',()=>{plot.fill('');render()}));gameBody.append(box);render()}
const puzzleSets=[{pattern:'♡  ✿  ♡  ✿  ?',answer:'♡',choices:['☁','♡','✦'],ex:'Pola bergantian hati dan bunga.'},{pattern:'✦  ✦  ☁  ✦  ✦  ?',answer:'☁',choices:['✦','✿','☁'],ex:'Dua bintang diikuti satu awan.'},{pattern:'☾  ✿  ♡  ☾  ✿  ?',answer:'♡',choices:['♡','☾','✿'],ex:'Bulan, bunga, hati, lalu berulang.'},{pattern:'✿  ☁  ☁  ✿  ☁  ?',answer:'☁',choices:['♡','☁','✿'],ex:'Satu bunga diikuti dua awan.'}];
function puzzle(){let i=0,player=1;const render=()=>{if(i===puzzleSets.length){finish('Kerjasama yang hebat!','Kalian berhasil menyelesaikan pola bersama. Beri apresiasi satu sama lain!','together');return}gameBody.replaceChildren();const q=puzzleSets[i];const area=el('div','choice-area');area.append(el('p','overline','Giliran pemain '+player+' • Pola '+(i+1)+' dari '+puzzleSets.length),el('p','game-instruction','Diskusikan pola, lalu pilih gambar yang melengkapinya.'),el('h3','center',q.pattern));const opt=el('div','choice-options');q.choices.forEach(s=>opt.append(button(s,'',()=>{[...opt.children].forEach(b=>b.disabled=true);const feed=el('div','choice-feedback');feed.append(el('strong','',s===q.answer?'Tepat!':'Coba pahami polanya.'),el('p','',q.ex+' Jawabannya '+q.answer),button('Giliran berikutnya','primary',()=>{i++;player=3-player;render()}));area.append(feed)})));area.append(opt);gameBody.append(area)};render()}
const prompts=['Sebutkan satu hal kecil yang membuatmu senang hari ini.','Bagaimana kamu bisa membantu teman yang merasa tersisih?','Sebutkan satu kualitas baik yang kamu hargai dari seorang teman.','Jika ada seseorang yang tidak nyaman bercerita, bagaimana kamu menghargai batasannya?','Sebutkan satu kegiatan menyenangkan yang bisa dilakukan bersama tanpa menyakiti orang lain.','Apa bentuk dukungan sederhana yang bisa kamu berikan minggu ini?'];
function discussion(){let i=0,p=1;const render=()=>{if(i===prompts.length){finish('Terima kasih sudah saling mendengarkan.','Kalian tidak perlu menyetujui semua hal, yang penting tetap saling menghormati.','discussion');return}gameBody.replaceChildren();const wrap=el('div','game-end');wrap.append(el('p','overline','Giliran pemain '+p+' • Kartu '+(i+1)+' dari '+prompts.length),el('h3','',prompts[i]),el('p','','Jawab secara lisan atau lewati. Jangan memaksa teman berbagi hal pribadi.'),button('Lanjut ke giliran teman','primary',()=>{i++;p=3-p;render()}));gameBody.append(wrap)};render()}
showPage(location.hash.slice(1)||'home',false);
if(document.body.dataset.entered==='true'&&serverSignedIn){entered=true;initializeAuth(true)}else{updateOpeningIdentity();initializeAuth()}

const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)');
function updateMoona(){for(const img of $$('[data-moona="happy"]'))img.src=reduceMotion.matches?'/assets/moona-happy.webp':'/assets/moona-happy.gif'}
updateMoona();reduceMotion.addEventListener?.('change',updateMoona);
$('#expression-btn').addEventListener('click',()=>{const b=$('#expression-btn'),img=$('#mascot-expression'),calm=b.getAttribute('aria-pressed')!=='true';b.setAttribute('aria-pressed',String(calm));if(calm){img.removeAttribute('data-moona');img.classList.remove('moona-happy');img.src='/assets/moona.webp';img.alt='Moona memeluk lentera harapan dengan ekspresi sedih';b.textContent='Sapa Moona lagi'}else{img.dataset.moona='happy';img.classList.add('moona-happy');img.alt='Moona tersenyum dan melambai';b.textContent='Lihat ekspresi tenang Moona';updateMoona()}});
