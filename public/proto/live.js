/* RuangAman — integration layer over the prototype UI.
   Keeps the prototype DOM/CSS untouched; wires the real backend:
   account login/logout, live Safe Talk, 3D worlds (solo + invite),
   team letters and the owner page. */
(function () {
  if (window.__raLive) return;
  window.__raLive = true;

  function scanMessage(text) {
    const blocked = /(https?:\/\/|www\.|\b(?:wa\.me|t\.me|instagram\.com|tiktok\.com|discord\.gg)\b|@[\w._-]+|\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b|(?:\+?\d[\d\s().-]{6,}\d)|\b(?:nama (?:asli|lengkap)(?:ku| saya)?|namaku|nama saya|aku bernama|alamat(?:ku| saya)?|sekolahku|nomor (?:hp|telepon|wa)|akun (?:ig|instagram|tiktok)|kontakku|nim|nik)\b|\b(?:instagram|tiktok|whatsapp|telegram|snapchat|discord|media sosial)\b)/i;
    if (blocked.test(text)) {
      return { blocked: true, warning: 'Pesan ini mungkin berisi data pribadi, kontak, atau media sosial. Jangan membagikan identitas atau kontak. Ubah pesan sebelum mengirim.' };
    }
    const profanity = /\b(?:anjing|anjir|bangsat|bajingan|bodoh|goblok|tolol|kampret|brengsek|sialan|bego|kontol|memek|fuck|shit|bitch|asshole)\b/gi;
    const clean = text.replace(profanity, m => '*'.repeat(m.length));
    return { blocked: false, clean, warning: clean !== text ? 'Kata kasar disensor. Mari gunakan kata yang lebih menghargai teman.' : '' };
  }
  var $ = function (q) { return document.querySelector(q); };
  var $$ = function (q) { return Array.prototype.slice.call(document.querySelectorAll(q)); };
  var apiBase = '/api/';
  var KEY = 'ruangaman:demo-actor';

  function request(path, body) {
    var opts = body === undefined
      ? { cache: 'no-store' }
      : { method: 'POST', headers: { 'content-type': 'application/json', 'x-safe-talk': '1', 'origin': location.origin }, body: JSON.stringify(body), cache: 'no-store' };
    return fetch(apiBase + path, opts).then(function (r) {
      return r.json().catch(function () { return null; }).then(function (j) {
        if (!r.ok || !j) {
          var e = new Error((j && j.error) || 'Permintaan belum dapat diproses.');
          e.status = r.status;
          throw e;
        }
        return j;
      });
    });
  }

  function toast(text) {
    if (typeof window.toast === 'function') { window.toast(text); return; }
    var t = $('#toast'); if (!t) return;
    t.textContent = text; t.classList.add('show');
    clearTimeout(toast._t); toast._t = setTimeout(function () { t.classList.remove('show'); }, 3200);
  }

  var state = { setup: null, me: null, room: 'education', dmTab: false, data: null, stream: null };
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- account ---------- */
  function refreshMe() {
    return request('state?room=' + encodeURIComponent(state.room)).then(function (d) {
      state.me = d.me; state.data = d;
      paintIdentity();
      paintRooms();
      if (state.me.cohort === 'owner') { /* owner has no chat */ }
      return d;
    }).catch(function (e) {
      if (e.status === 401) { state.me = null; state.data = null; paintIdentity(); }
      throw e;
    });
  }

  function paintIdentity() {
    var btn = $('#account-btn');
    if (!btn) return;
    var signed = !!(state.me && state.me.cohort !== 'owner');
    btn.textContent = signed ? '♡' : '♡';
    btn.setAttribute('aria-label', state.me ? 'Akun ' + state.me.alias : 'Masuk');
    btn.title = state.me ? state.me.alias : 'Akun RuangAman';
    window.__raOwner = state.me?.cohort === 'owner';
    var ownerNav = $('#owner-nav');
    if (ownerNav) ownerNav.hidden = state.me?.cohort !== 'owner';
    var editLetters = $('#edit-letters'); if (editLetters) editLetters.hidden = state.me?.cohort !== 'owner';
    var enterBtn = $('#enter'), signinLink = $('#signin-link');
    if (enterBtn) enterBtn.hidden = !state.me;
    if (signinLink) signinLink.hidden = !!state.me;
  }
  function paintTalkChrome() {
    var pill = document.querySelector('#page-talk .preview-pill');
    if (pill && state.setup) {
      if (state.setup.demo) pill.textContent = 'Demo lokal';
      else if (state.me && state.stream) pill.textContent = 'Live';
      else pill.textContent = 'Uji terbatas';
    }
    var form = $('#chat-form');
    var input = $('#chat-input');
    if (!form || !input) return;
    var dmLocked = state.dmTab && state.me && state.me.cohort === 'teen';
    var needLogin = !state.me || state.me.cohort === 'owner';
    var needPick = state.dmTab && state.me && state.me.cohort === 'adult' && !String(state.room || '').startsWith('dm/');
    input.disabled = needLogin || dmLocked || needPick;
    form.querySelector('.send').disabled = input.disabled;
    if (needLogin) input.placeholder = 'Masuk untuk mengirim pesan…';
    else if (dmLocked) input.placeholder = 'Pesan pribadi tidak tersedia untuk remaja.';
    else if (needPick) input.placeholder = 'Pilih percakapan pribadi di sisi kiri…';
    else input.placeholder = 'Tulis pesan yang baik…';
  }



  function enter() {
    if (state.me) { if (window.enterSite) window.enterSite(); return; }
    if (!state.setup) return;
    if (!state.setup.authenticated) { openAccount(); return; }
    request('login', { agree: true, index: Number(localStorage.getItem(KEY) || 0) }).then(refreshMe).then(connectStream).catch(function (e) {
      toast(e.message);
      openAccount();
    });
  }

  function connectStream() {
    if (state.stream) { try { state.stream.close(); } catch (_) {} state.stream = null; }
    if (!state.me || state.me.cohort === 'owner') return;
    state.stream = new EventSource('/api/events');
    state.stream.addEventListener('update', function () { if (state.me) refreshMe().then(paintTalkChrome).catch(function () {}); });
    state.stream.addEventListener('expired', function () { state.me = null; state.data = null; paintIdentity(); paintRooms(); });
  }

  function openAccount() {
    var m = $('#modal'); var content = $('#modal-content');
    var html = '<h2>Akun RuangAman</h2>';
    if (state.me) {
      html += '<p class="account-alias">' + esc(state.me.alias) + '</p>';
      html += '<p class="account-status">' + esc(labelFor(state.me.cohort)) + ' · ' + (state.setup && state.setup.demo ? 'Demo lokal' : 'Uji terbatas Tazkia') + '</p>';
      html += '<p class="small muted">Nama samaran dibuat otomatis. Email asli tidak ditampilkan kepada pengguna lain.</p>';
      if (state.me.cohort === 'owner') html += '<button type="button" class="primary" data-go="owner">Dashboard owner</button>';
      html += '<button type="button" class="outline-btn" data-act="logout">Keluar akun</button>';
    } else if (state.setup && state.setup.demo) {
      html += '<p>Pilih akun uji untuk masuk.</p><label>Akun uji<select id="pick-actor">';
      var choices = (state.setup.choices || []);
      choices.forEach(function (c, i) {
        html += '<option value="' + i + '">' + esc(c.alias) + (c.cohort === 'owner' ? ' · Owner' : c.cohort === 'teen' ? ' · Remaja' : ' · Dewasa') + '</option>';
      });
      html += '</select></label><label class="agree"><input type="checkbox" id="pick-consent" checked> Saya menyetujui aturan ruang dan penggunaan data demo.</label>';
      html += '<button type="button" class="primary" data-act="login">Masuk</button>';
    } else if (state.setup && state.setup.google) {
      html += '<p>Masuk dengan akun Google. Jika ini login pertama, masukkan kode undangan dari pengelola.</p>';
      html += '<label>Kode undangan (opsional untuk login berikutnya)<input id="pick-code" autocomplete="off" maxlength="80" placeholder="Kosongkan jika sudah pernah masuk"></label>';
      html += '<label class="agree"><input type="checkbox" id="pick-consent" checked> Saya menyetujui aturan ruang dan penggunaan data.</label>';
      html += '<button type="button" class="primary" data-act="google">Masuk dengan Google</button>';
    } else {
      html += '<p>Kode undangan diperlukan untuk masuk.</p><label>Kode undangan<input id="pick-code" autocomplete="off" maxlength="80" placeholder="Kode dari pengelola"></label><label class="agree"><input type="checkbox" id="pick-consent"> Saya menyetujui aturan ruang dan penggunaan data.</label><button type="button" class="primary" data-act="login">Masuk</button>';
    }
    content.innerHTML = html;
    if (!m.open) m.showModal();
  }

  function labelFor(cohort) {
    return ({ adult: 'Dewasa', teen: 'Remaja', owner: 'Owner', psychiatrist: 'Psikiater' })[cohort] || 'Peserta';
  }

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }

  function doLogin() {
    var index = 0, code = '';
    if ($('#pick-actor')) index = Number($('#pick-actor').value);
    if ($('#pick-code')) code = $('#pick-code').value.trim();
    var agree = $('#pick-consent') ? $('#pick-consent').checked : true;
    if (!agree) { toast('Setujui aturan ruang terlebih dahulu.'); return; }
    localStorage.setItem(KEY, String(index));
    request('login', { agree: true, index: index, code: code }).then(function (r) {
      if (r && r.redirect) { location.assign(r.redirect); return; }
      $('#modal').close();
      return refreshMe().then(connectStream).then(function () {
        toast('Berhasil masuk sebagai ' + state.me.alias + '.');
        if (location.hash === '#talk') paintRooms();
        if (location.hash === '#owner' && state.me.cohort === 'owner') loadOwner();
        paintIdentity();
      });
    }).catch(function (e) { toast(e.message); });
  }

  function doLogout() {
    request('logout', {}).then(function () {
      state.me = null; state.data = null; if (state.stream) { state.stream.close(); state.stream = null; }
      $('#modal').close(); paintIdentity(); paintRooms(); loadLetters();
      toast('Kamu sudah keluar.');
    }).catch(function (e) { toast(e.message); });
  }

  /* ---------- letters ---------- */
  var LETTER_FALLBACK = '';
  function loadLetters() {
    request('letters').then(function (r) {
      var items = Array.isArray(r) ? r : (r && r.letters) || [];
      var grid = $('#letter-grid'); if (!grid) return;
      var bySlot = {};
      items.forEach(function (l) { bySlot[l.slot] = l.body; });
      grid.innerHTML = '';
      var names = ['Sahabat', 'Teman', 'Kakak', 'Pendamping', 'Moona', 'Tim RuangAman'];
      for (var i = 1; i <= 6; i++) {
        var body = bySlot[i] || '';
        var card = document.createElement('article'); card.className = 'letter';
        card.innerHTML = '<span class="letter-icon">✉</span><h3>' + (body ? 'Dari ' + names[i - 1] : 'Surat ' + i) + '</h3>' +
          '<p class="letter-text' + (body ? '' : ' letter-empty') + '">' + esc(body || 'Tempat untuk pesan dari salah satu anggota tim RuangAman.') + '</p>' +
          '<p class="letter-sign">' + (body ? 'Dengan hangat, ' + names[i - 1] : '— Nama penulis') + '</p>';
        grid.appendChild(card);
      }
    }).catch(function () {});
  }

  function editLetters() {
    if (!state.me || state.me.cohort !== 'owner') { toast('Hanya owner yang dapat mengubah surat tim.'); return; }
    request('letters').then(function (r) {
      var items = Array.isArray(r) ? r : (r && r.letters) || [];
      var bySlot = {}; items.forEach(function (l) { bySlot[l.slot] = l.body; });
      var html = '<h2>Enam surat untuk pengguna</h2><p class="small muted">Pesan ini terlihat oleh pengguna yang masuk. Gunakan nama samaran penulis, tanpa data pribadi.</p>';
      for (var i = 1; i <= 6; i++) html += '<div class="letter-editor"><h3>Surat ' + i + '</h3><label>Isi surat<textarea data-slot="' + i + '" maxlength="360" rows="4" placeholder="Tuliskan pesan hangat untuk pengguna...">' + esc(bySlot[i] || '') + '</textarea></label></div>';
      html += '<button type="button" class="primary" data-act="save-letters">Simpan dan terbitkan 6 surat</button>';
      $('#modal-content').innerHTML = html; if (!$('#modal').open) $('#modal').showModal();
    }).catch(function (e) { toast(e.message); });
  }

  function saveLetters() {
    var boxes = $$('#modal-content textarea[data-slot]');
    var chain = Promise.resolve();
    boxes.forEach(function (box) {
      chain = chain.then(function () { return request('care', { action: 'letter', num: Number(box.dataset.slot), text: box.value }); });
    });
    chain.then(function () { $('#modal').close(); toast('Enam surat berhasil disimpan.'); loadLetters(); })
      .catch(function (e) { toast(e.message); });
  }

  /* ---------- owner page ---------- */
  function openInvite() {
    if (!state.me || state.me.cohort !== 'owner') { toast('Hanya owner yang dapat mengundang peserta.'); return; }
    $('#modal-content').innerHTML = '<h2>Undang peserta</h2>' +
      '<p class="small muted">Konfirmasikan keanggotaan, usia, dan persetujuan peserta di luar aplikasi. Kode berlaku 24 jam dan hanya untuk satu kali masuk.</p>' +
      '<label>Kelompok peserta<select id="invite-cohort"><option value="adult">Dewasa 18+ · grup dan izin pribadi</option><option value="teen">Remaja · grup saja</option><option value="psychiatrist">Psikiater · perlu verifikasi</option></select></label>' +
      '<label class="agree"><input type="checkbox" id="invite-checked"> Saya sudah memeriksa keanggotaan dan persetujuan peserta.</label>' +
      (state.setup && state.setup.google ? '<p class="small muted">Peserta memasukkan kode ini pada login Google pertamanya.</p>' : '<p class="small muted">Peserta memasukkan kode ini di halaman masuk.</p>') +
      '<button type="button" class="primary" data-act="create-invite">Buat kode undangan</button>';
    if (!$('#modal').open) $('#modal').showModal();
  }
  function createInvite() {
    var cohort = $('#invite-cohort').value;
    var checked = $('#invite-checked').checked;
    if (!checked) { toast('Centang konfirmasi verifikasi peserta terlebih dahulu.'); return; }
    var body = { action: 'invite', cohort: cohort, checked: true };
    if (cohort === 'psychiatrist') body.verified = true;
    request('action', body).then(function (r) {
      $('#modal-content').innerHTML = '<h2>Undang ' + esc(r.alias || 'peserta') + '</h2>' +
        '<p>Bagikan kode ini secara pribadi. Kode hanya dapat digunakan sekali sebelum ' + new Date(r.until).toLocaleString('id-ID') + '.</p>' +
        '<input id="issued-code" readonly value="' + esc(r.code) + '">' +
        '<button type="button" class="primary" data-act="copy-code">Salin kode</button>';
      if (!$('#modal').open) $('#modal').showModal();
      loadOwner();
    }).catch(function (e) { toast(e.message); });
  }
  function loadOwner() {
    if (!state.me || state.me.cohort !== 'owner') return;
    request('state').then(function (d) {
      var people = d.people || [];
      $('#owner-total').textContent = people.length;
      $('#owner-pending').textContent = people.filter(function (p) { return p.cohort === 'adult' || p.cohort === 'teen'; }).length;
      var active = 0; $('#owner-rooms').textContent = active;
      var rows = $('#owner-rows'); rows.innerHTML = '';
      $('#owner-msg').textContent = people.length ? 'Menampilkan ' + people.length + ' peserta terbaru.' : 'Belum ada peserta.';
      people.forEach(function (p) {
        var tr = document.createElement('tr');
        var st = p.paused ? 'Dijeda' : p.quiet ? 'Jeda otomatis' : 'Aktif';
        tr.innerHTML = '<td>' + esc(p.alias) + '</td><td><span class="owner-badge">' + st + '</span></td><td>' + new Date(p.joined).toLocaleDateString('id-ID') + '</td>' +
          '<td><button type="button" class="outline-btn" data-owner="' + (p.paused ? 'resume' : 'pause') + '" data-id="' + p.id + '">' + (p.paused ? 'Pulihkan akses' : 'Jeda akses') + '</button></td>';
        tr.firstElementChild && (tr.firstElementChild.textContent = p.alias);
        rows.appendChild(tr);
      });
    }).catch(function (e) { $('#owner-msg').textContent = e.message; });
  }

  /* ---------- Safe Talk ---------- */
  function roomIsDm() { return String(state.room || '').startsWith('dm/'); }

  function openRules() {
    $('#modal-content').innerHTML = '<h2>Aturan dan privasi</h2><p>Gunakan nama samaran. Remaja hanya grup; dewasa bisa obrolan pribadi setelah saling setuju.</p><ul><li>Jangan bagikan identitas, kontak, atau media sosial.</li><li>Filter otomatis bisa keliru — laporkan pesan yang mengganggu.</li><li>Tiga pelanggaran beruntun memicu jeda singkat.</li></ul><p>Pesan grup terlihat anggota grup. Pesan pribadi hanya untuk dua peserta dewasa yang setuju. Bukan enkripsi ujung ke ujung.</p><button type="button" class="primary" data-act="close-modal">Mengerti</button>';
    if (!$('#modal').open) $('#modal').showModal();
  }

  function openMsgMenu(peer, num, alias, body) {
    if (!state.me || state.me.cohort !== 'adult') return;
    var links = (state.data && state.data.links) || [];
    var canRequest = !roomIsDm() && !links.some(function (l) { return l.id === peer; });
    var html = '<h2>Pilihan pesan</h2><p class="small muted">' + esc(alias) + '</p><p>' + esc(body) + '</p>';
    if (canRequest) html += '<button type="button" class="primary" data-dm-act="request" data-peer="' + esc(peer) + '">Ajukan obrolan pribadi</button>';
    html += '<button type="button" class="outline-btn" data-dm-act="report" data-num="' + num + '">Laporkan pesan</button>';
    html += '<button type="button" class="outline-btn" data-dm-act="block" data-peer="' + esc(peer) + '">Blokir pengguna</button>';
  if (roomIsDm()) html += '<button type="button" class="outline-btn" data-dm-act="end" data-peer="' + esc(peer) + '">Akhiri percakapan</button>';
    html += '<button type="button" class="link-button" data-act="close-modal">Tutup</button>';
    $('#modal-content').innerHTML = html;
    if (!$('#modal').open) $('#modal').showModal();
  }

  function handleDmAction(action, peer, num) {
    var payload = { action: action };
    if (peer) payload.peer = peer;
    if (num) payload.num = Number(num);
    if (action === 'report') payload.reason = 'Lainnya';
    return request('action', payload).then(function () {
      if (action === 'accept') { state.dmTab = true; state.room = 'dm/' + peer; }
      if ((action === 'end' || action === 'block') && state.room === 'dm/' + peer) { state.room = 'education'; state.dmTab = false; }
      if (action === 'request') state.dmTab = true;
      $('#modal').close();
      return refreshMe();
    }).then(function () {
      var msg = { request: 'Permintaan obrolan dikirim.', accept: 'Permintaan diterima.', end: 'Percakapan diakhiri.', block: 'Pengguna diblokir.', report: 'Laporan diterima pengelola.' }[action];
      if (msg) toast(msg);
    });
  }

  function paintRooms() {
    var list = $('#room-list'); if (!list) return;
    var isDm = state.dmTab;
    var data = state.data || { messages: [], links: [], me: state.me || {} };
    if (state.me && state.me.cohort === 'owner') data = { messages: [], links: [], me: state.me };
    list.innerHTML = '';
    var tabs = $$('[data-chattab]');
    tabs.forEach(function (b) { b.classList.toggle('active', (b.dataset.chattab === 'dm') === isDm); });

    if (isDm) {
      if (!state.me || state.me.cohort === 'owner') {
        var note0 = document.createElement('p'); note0.className = 'dm-lock';
        note0.textContent = 'Masuk dengan akun peserta untuk melihat pesan pribadi.';
        list.appendChild(note0);
        paintHeader('Pesan pribadi', 'Butuh akun peserta');
        paintMessages('');
        paintTalkChrome();
        return;
      }
      if (state.me.cohort === 'teen') {
        var noteT = document.createElement('p'); noteT.className = 'dm-lock';
        noteT.textContent = 'Pesan pribadi ditutup untuk peserta remaja. Kamu tetap bisa berdiskusi di grup.';
        list.appendChild(noteT);
        paintHeader('Pesan pribadi', 'Hanya grup untuk remaja');
        paintMessages('');
        paintTalkChrome();
        return;
      }
      var links = data.links || [];
      links.forEach(function (p) {
        if (p.accepted) {
          var rid = 'dm/' + p.id;
          var b = document.createElement('button'); b.type = 'button'; b.className = 'room-row' + (state.room === rid ? ' active' : '');
          b.innerHTML = '<span class="room-icon">♡</span><span><strong>' + esc(p.alias) + '</strong><small>Percakapan pribadi</small></span>';
          b.addEventListener('click', function () {
            if (state.room === rid) return;
            state.room = rid;
            refreshMe().catch(function (e) { toast(e.message); });
          });
          list.appendChild(b);
        } else {
          var box = document.createElement('div'); box.className = 'dm-pending';
          var mine = p.sender === state.me.id;
          box.innerHTML = '<strong>' + esc(p.alias) + '</strong><small>' + (mine ? 'Menunggu jawaban' : 'Ingin mengobrol') + '</small>';
          var actions = document.createElement('div'); actions.className = 'dm-pending-actions';
          if (mine) {
            actions.innerHTML = '<button type="button" class="outline-btn" data-dm-act="end" data-peer="' + esc(p.id) + '">Batalkan</button>';
          } else {
            actions.innerHTML = '<button type="button" class="primary" data-dm-act="accept" data-peer="' + esc(p.id) + '">Terima</button>' +
              '<button type="button" class="outline-btn" data-dm-act="end" data-peer="' + esc(p.id) + '">Tolak</button>' +
              '<button type="button" class="outline-btn" data-dm-act="block" data-peer="' + esc(p.id) + '">Blokir</button>';
          }
          box.appendChild(actions);
          list.appendChild(box);
        }
      });
      if (!links.length) {
        var empty = document.createElement('p'); empty.className = 'dm-lock';
        empty.textContent = 'Belum ada obrolan pribadi. Ajukan dari menu pada pesan di ruang grup (hanya dewasa).';
        list.appendChild(empty);
      } else {
        var hint = document.createElement('p'); hint.className = 'dm-lock';
        hint.textContent = 'Obrolan dimulai setelah kalian berdua setuju. Jangan bertukar kontak di luar ruang.';
        list.appendChild(hint);
      }
      if (roomIsDm()) {
        var peer = links.filter(function (l) { return l.accepted && ('dm/' + l.id) === state.room; })[0];
        if (peer) { paintHeader(peer.alias, 'Percakapan pribadi'); var icon = $('#room-icon'); if (icon) icon.textContent = '♡'; }
        else { state.room = 'education'; paintHeader('Pesan pribadi', 'Pilih percakapan'); }
      } else {
        paintHeader('Pesan pribadi', 'Pilih percakapan atau terima permintaan');
        var icon2 = $('#room-icon'); if (icon2) icon2.textContent = '♡';
      }
      paintMessages('');
      paintTalkChrome();
      return;
    }

    if (roomIsDm()) state.room = 'education';
    var rooms = [
      ['education', '📚', 'Education', 'Belajar & diskusi'],
      ['motivation', '✦', 'Motivation', 'Semangat & harapan'],
      ['friendship', '♡', 'Pertemanan', 'Kenali arti teman'],
      ['hobby', '✿', 'Hobi & kreativitas', 'Eksplorasi hal seru'],
      ['reflection', '☁', 'Ruang refleksi', 'Dengar tanpa menghakimi']
    ];
    rooms.forEach(function (r) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'room-row' + (state.room === r[0] ? ' active' : '');
      b.dataset.roomId = r[0];
      b.innerHTML = '<span class="room-icon">' + r[1] + '</span><span><strong>' + r[2] + '</strong><small>' + r[3] + '</small></span>';
      b.addEventListener('click', function () {
        if (state.room === r[0]) return;
        state.room = r[0];
        paintRooms();
        refreshMe().catch(function () {});
      });
      list.appendChild(b);
    });
    var cur = rooms.filter(function (r) { return r[0] === state.room; })[0] || rooms[0];
    paintHeader(cur[2], cur[3]);
    var ric = $('#room-icon'); if (ric) ric.textContent = cur[1];
    paintMessages('');
    paintTalkChrome();
  }

  function paintHeader(title, desc) {
    var t = $('#room-title'); var d = $('#room-desc');
    if (t) t.textContent = title;
    if (d) d.textContent = desc;
  }

  function paintMessages(starter) {
    var box = $('#messages'); if (!box) return;
    var data = state.data;
    box.innerHTML = '';
    if (!data) {
      box.innerHTML = '<div class="msg"><span class="msg-avatar">✿</span><div><div class="msg-author">Salah satu ruangan</div><div class="msg-bubble">Masuk untuk ikut bercerita di ruang ini.</div></div></div>';
      return;
    }
    var me = state.me || {};
    (data.messages || []).slice().forEach(function (m) {
      var mine = m.author === me.id;
      var row = document.createElement('div'); row.className = 'msg' + (mine ? ' mine' : '');
      var who = mine ? 'Kamu' : m.alias;
      row.innerHTML = '<span class="msg-avatar">' + (mine ? '✿' : '♡') + '</span><div class="msg-main"><div class="msg-author">' + esc(who) + '</div><div class="msg-bubble">' + esc(m.body) + '</div></div>';
      if (!mine && me.cohort === 'adult' && me.id) {
        var menu = document.createElement('button'); menu.type = 'button'; menu.className = 'msg-menu'; menu.setAttribute('aria-label', 'Pilihan pesan'); menu.textContent = '⋯';
        menu.dataset.msgPeer = m.author; menu.dataset.msgNum = String(m.num); menu.dataset.msgAlias = m.alias; menu.dataset.msgBody = m.body;
        row.appendChild(menu);
      }
      box.appendChild(row);
    });
    if (!(data.messages || []).length) {
      var r = starter || '';
      box.innerHTML = '<div class="msg"><span class="msg-avatar">♡</span><div><div class="msg-author">Moona · pesan pembuka</div><div class="msg-bubble">' + esc(r || 'Ruang ini masih sepi. Mulai dengan kalimatmu sendiri.') + '</div></div></div>';
    }
    box.scrollTop = box.scrollHeight;
  }

  function sendMessage(ev) {
    ev.preventDefault();
    if (!state.me) { openAccount(); return; }
    if (state.me.cohort === 'owner') { toast('Owner tidak mengirim pesan di ruang publik.'); return; }
    if (state.dmTab && state.me.cohort === 'teen') { toast('Pesan pribadi tidak tersedia untuk remaja.'); return; }
    if (state.dmTab && state.me.cohort === 'adult' && !roomIsDm()) { toast('Pilih percakapan pribadi di daftar kiri.'); return; }
    var input = $('#chat-input'), text = input.value.trim();
    if (!text) return;
    var scan = scanMessage(text);
    var warn = $('#chat-warning');
    if (scan.warning) { warn.hidden = false; warn.textContent = scan.warning; } else { warn.hidden = true; }
    if (scan.blocked) { return; }
    request('action', { action: 'send', room: state.room, body: scan.clean, client: crypto.randomUUID() }).then(function () {
      input.value = '';
      return refreshMe();
    }).then(function () { paintRooms(); }).catch(function (e) { toast(e.message); });
  }

  /* ---------- 3D worlds ---------- */
  var activeWorld = { key: null, inst: null };

  function stopWorld() {
    if (activeWorld.inst) { try { activeWorld.inst.stop(); } catch (_) {} }
    activeWorld = { key: null, inst: null };
    var host = $('#world-play'); if (host) host.hidden = true;
  }

  function openWorld(key) {
    if (!state.me) { openAccount(); return; }
    if (state.me.cohort === 'owner') { toast('Owner tidak bermain di ruang publik.'); return; }
    stopWorld();
    var host = $('#world-play'); host.hidden = false;
    host.innerHTML = '<section class="game-play"><div class="section-line"><div><p class="overline">RUANG BERMAIN 3D</p><h2>' + esc(labelWorld(key)) + '</h2></div><button class="outline-btn" data-world-close>Kembali</button></div>' +
      '<div class="rooms-mini"><button type="button" data-world-mode="solo" class="active">Solo</button><button type="button" data-world-mode="multi">Buat ruang mabar</button><button type="button" data-world-mode="join">Gabung dengan kode</button></div>' +
      '<div data-world-stage></div></section>';
    activeWorld.key = key;
    host.querySelector('[data-world-close]').addEventListener('click', stopWorld);
    var stage = host.querySelector('[data-world-stage]');
    var mini = host.querySelectorAll('[data-world-mode]');
    mini.forEach(function (b) {
      b.addEventListener('click', function () {
        mini.forEach(function (x) { x.classList.remove('active'); });
        b.classList.add('active');
        var m = b.dataset.worldMode;
        if (m === 'solo') startWorld(key, 'solo', stage);
        else if (m === 'multi') startWorld(key, 'multi', stage);
        else startWorld(key, 'join', stage);
      });
    });
    startWorld(key, 'solo', stage);
    host.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function labelWorld(key) {
    return ({ garden: 'Moona Garden', puzzle: 'Puzzle Together', draw: 'Draw Together', friendship: 'Friendship Room', world: 'Moona World' })[key] || key;
  }

  function startWorld(key, mode, stage, code) {
    stopWorldOnly();
    var host = $('#world-play'); host.hidden = false;
    var mini = host.querySelectorAll('[data-world-mode]');
    mini.forEach(function (x) { x.classList.toggle('active', x.dataset.worldMode === mode); });
    stage.innerHTML = '<div class="game-play"><p>Memuat dunia 3D…</p></div>';
    import('/worlds.js').then(function (W) {
      var w = W.worlds[key];
      var html = '<div class="gamebar" style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:14px 0">' +
        '<strong style="font-family:Georgia,serif;font-size:22px">' + esc(w.title) + '</strong>' +
        '<span class="players-line" id="worldState" style="margin-left:auto"></span>' +
        '<div class="game-hint" id="worldHint" role="status" style="margin:0"></div>' +
        '</div>' +
        '<div id="world"><div id="players"></div></div>' +
        '<div class="game-choices" id="worldChoices"></div>' +
        '<div class="game-targets" id="worldTargets">' + w.points.map(function (_, i) { return '<button type="button">' + (i + 1) + '</button>'; }).join('') + '</div>' +
        '<div style="margin-top:12px"><button type="button" class="primary" id="worldDo" data-world-do>' + esc(w.verb) + '</button></div>';
      stage.innerHTML = html;
      if (mode === 'join') {
        stage.innerHTML = '<div class="game-play"><label>Kode ruang mabar<input id="worldCode" maxlength="10" autocomplete="off" placeholder="Masukkan 10 karakter kode ruang"></label><button type="button" class="primary" id="worldGo">Gabung</button> <button type="button" class="outline-btn" id="worldCancel">Batal</button></div>';
        $('#worldGo').onclick = function () {
          var c = $('#worldCode').value.trim().toUpperCase();
          if (!/^[0-9A-F]{10}$/.test(c)) { toast('Kode ruang tidak valid.'); return; }
          startWorld(key, 'multi', stage, c);
        };
        $('#worldCancel').onclick = function () { stage.innerHTML = ''; };
        return;
      }
      var multi = mode === 'multi';
      var data = null, stopped = false, finished = false, frameId = 0, posted = 0, inFlight = false, goal = null, action = null, ink = 0;
      var held = new Set();
      var pos = { x: 0, z: 5 };
      var scene = null;
      var $id = function (x) { return document.getElementById(x); };
      var bindings = { arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1], arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0] };
      var colors = ['Ungu', 'Merah muda', 'Kuning', 'Hijau', 'Biru'];
      var dist = function (p) { return Math.hypot(pos.x - p[0], pos.z - p[1]); };
      function hint(msg) { var h = $id('worldHint'); if (h) h.textContent = msg || ''; }

      function leave() { if (data) request('play', { cmd: 'leave', ticket: data.ticket }).catch(function () {}); }
      function stop() {
        if (stopped) return;
        stopped = true; cancelAnimationFrame(frameId);
        window.removeEventListener('keydown', onDown); window.removeEventListener('keyup', onUp); window.removeEventListener('blur', onBlur);
        if (scene && scene.dispose) try { scene.dispose(); } catch (_) {}
        leave();
      }
      function target(x, z, at) { if (!finished) goal = { x: x, z: z, at: at }; }
      function interact(at) {
        if (finished || action) return;
        if (at === undefined) at = w.points.findIndex(function (p) { return dist(p) <= Math.min(1.5, Math.min.apply(null, w.points.map(dist))); });
        if (at < 0 || dist(w.points[at]) > 1.51) { hint('Dekati salah satu objek atau pilih nomornya.'); return; }
        if (key === 'friendship' && !data.cells[at]) {
          var pair = (window.__raWorlds && window.__raWorlds.stories || [])[at];
          if (!pair) return;
          hint(pair[0]);
          var box = $id('worldChoices'); box.innerHTML = pair[1].map(function (c) { return '<button type="button">' + esc(c) + '</button>'; }).join('');
          Array.prototype.forEach.call(box.children, function (b, choice) { b.onclick = function () { action = { at: at, choice: choice }; box.innerHTML = ''; }; });
        } else action = { at: at, choice: ink };
      }
      function onDown(ev) {
        if ($('#modal') && $('#modal').open) return;
        var t = ev.target;
        if (t && t.closest && t.closest('input,textarea,button,select,a,summary') && ev.key === ' ') return;
        var k = ev.key.toLowerCase();
        if (Object.prototype.hasOwnProperty.call(bindings, k)) { ev.preventDefault(); held.add(k); goal = null; }
        if (k === ' ' && !ev.repeat) { ev.preventDefault(); interact(); }
      }
      function onUp(ev) { held.delete(ev.key.toLowerCase()); }
      function onBlur() { held.clear(); }
      function walk(dt) {
        if (finished) return;
        var dx = 0, dz = 0;
        held.forEach(function (k) { dx += bindings[k][0]; dz += bindings[k][1]; });
        if (goal) {
          dx = goal.x - pos.x; dz = goal.z - pos.z;
          if (Math.hypot(dx, dz) < (goal.at === undefined ? 0.08 : key === 'draw' ? 0.55 : 1.02)) {
            var at = goal.at; goal = null; if (at !== undefined) interact(at); return;
          }
        }
        var d = Math.hypot(dx, dz); if (d === 0) return;
        var pad = goal && goal.at !== undefined && key !== 'draw' ? 1 : 0;
        var step = Math.min(dt * 5.3, d - pad) / d;
        pos.x += step * dx; pos.z += step * dz;
        var scale = Math.max(1, Math.hypot(pos.x, pos.z) / 6.7);
        pos.x /= scale; pos.z /= scale;
      }
      function drawState(prev) {
        var prog = (window.__raWorlds && window.__raWorlds.progress) ? window.__raWorlds.progress(key, data.cells) : 0;
        var members = (data.players || []).map(function (p) { return p.me ? 'Kamu' : p.alias; }).join(' · ');
        var st = $id('worldState'); if (st) st.textContent = members + ' · ' + prog + ' / ' + w.goal + (data.code ? ' · kode ' + data.code : '');
        if (data.hint) hint(data.hint);
        var changed = prev ? data.cells.findIndex(function (x, i) { return prev[i] !== x; }) : -1;
        if (!prev || changed !== -1) {
          if (scene && scene.update) scene.update(data.cells);
          Array.prototype.forEach.call(($id('worldTargets') || { children: [] }).children, function (b, i) {
            var v = data.cells[i];
            b.textContent = (i + 1) + (v === 0 ? '' : key === 'garden' && v === 1 ? ' •' : ' ✓');
            if (v) b.classList.add('done'); else b.classList.remove('done');
          });
          if (prog === w.goal) { finished = true; hint('Berhasil! Semua tantangan selesai. Pilih dunia lain untuk melanjutkan.'); var doIt = $id('worldDo'); if (doIt) doIt.hidden = true; }
          else if (prev) hint(key === 'garden' ? (data.cells[changed] === 1 ? 'Pilih tunas sekali lagi agar mekar.' : 'Bunga mekar! Rawat pot berikutnya.') : 'Bagus, lanjutkan!');
        }
      }
      function transmit() {
        inFlight = true;
        var cmd = action ? 'use' : 'tick'; var prev = data.cells;
        var sent = { ...pos };
        request('play', { cmd: cmd, ticket: data.ticket, ...sent, ...(action || {}) }).then(function (fresh) {
          action = null; if (stopped) return;
          data = fresh;
          var me = (data.players || []).find(function (p) { return p.me; });
          if (me && Math.hypot(me.x - sent.x, me.z - sent.z) > 0.03) { pos.x = me.x; pos.z = me.z; }
          drawState(prev);
        }).catch(function (err) {
          if (!stopped) { hint(err.status ? err.message : 'Koneksi terganggu. Menyambungkan kembali…'); if (err.status) stop(); }
        }).finally(function () { inFlight = false; });
      }
      function frame(t) {
        if (stopped) return;
        var dt = Math.min(0.18, (t - (frame.last || t)) / 1000); frame.last = t;
        walk(dt);
        if (!inFlight && t - posted >= (action ? 135 : multi ? 220 : 400)) { posted = t; transmit(); }
        if (scene && scene.draw) scene.draw(t, pos, data ? data.players || [] : [], dt);
        frameId = requestAnimationFrame(frame);
      }
      function begin() {
        request('play', { cmd: 'enter', game: key, multi: multi, code: code || '' }).then(function (d) {
          if (stopped) { leave(); return; }
          data = d;
          var me = (data.players || []).find(function (p) { return p.me; });
          if (me) { pos.x = me.x; pos.z = me.z; }
          if (data.code) { hint('Kode ruang mabar: ' + data.code + ' — bagikan ke temanmu.'); }
          if (key === 'draw') {
            var box = $id('worldChoices');
            box.innerHTML = colors.map(function (_, i) { return '<button type="button" aria-pressed="' + (i === ink) + '">' + colors[i] + '</button>'; }).join('');
            Array.prototype.forEach.call(box.children, function (b, i) {
              b.onclick = function () { box.children[ink].setAttribute('aria-pressed', 'false'); ink = i; b.setAttribute('aria-pressed', 'true'); };
            });
          }
          import('/scene.js').then(function (m) {
            if (stopped) return;
            try { scene = m.createScene($id('world'), key, target, reduced); } catch (e) { /* fallback below */ }
            if (!scene) { $id('world').classList.add('simple'); $id('world').innerHTML = '3D tidak tersedia di perangkat ini. Gunakan daftar objek untuk bermain.'; }
          }).catch(function () { $id('world').classList.add('simple'); $id('world').innerHTML = '3D tidak tersedia di perangkat ini. Gunakan daftar objek untuk bermain.'; });
          drawState();
          window.addEventListener('keydown', onDown); window.addEventListener('keyup', onUp); window.addEventListener('blur', onBlur);
          var doIt = $id('worldDo'); if (doIt) doIt.onclick = function () { interact(); };
          Array.prototype.forEach.call($id('worldTargets').children, function (b, i) { b.onclick = function () { target(w.points[i][0], w.points[i][1], i); }; });
          frameId = requestAnimationFrame(frame);
        }).catch(function (e) {
          if (stopped) return;
          stage.innerHTML = '<div class="game-play"><p role="alert">' + esc(e.status ? e.message : 'Gagal memuat dunia.') + '</p><button type="button" class="outline-btn" id="worldRetry">Kembali</button></div>';
          $id('worldRetry').onclick = function () { stage.innerHTML = ''; };
        });
      }
      begin();
      activeWorld.inst = { stop: stop };
    }).catch(function (e) { stage.innerHTML = '<div class="game-play"><p>' + esc(e.message) + '</p></div>'; });
  }

  function stopWorldOnly() { if (activeWorld.inst) { try { activeWorld.inst.stop(); } catch (_) {} activeWorld.inst = null; } }

  /* ---------- wiring ---------- */
  function wire() {
    var open = $('#opening');
    var enterBtn = $('#enter');
    if (enterBtn) enterBtn.addEventListener('click', function (e) {
      if (open && !state.me) { e.preventDefault(); enter(); }
    });
    var signin = $('#signin-link');
    if (signin) signin.addEventListener('click', function (e) { e.preventDefault(); openAccount(); });

    var accountBtn = $('#account-btn');
    if (accountBtn) accountBtn.addEventListener('click', function (e) { e.stopImmediatePropagation(); openAccount(); }, true);

    var loginBtn = $('#login-btn');
    if (loginBtn) loginBtn.addEventListener('click', function (e) { e.stopImmediatePropagation(); openAccount(); });

    var chatForm = $('#chat-form');
    if (chatForm) chatForm.addEventListener('submit', sendMessage);

    $$('[data-chattab]').forEach(function (b) {
      b.addEventListener('click', function () {
        state.dmTab = b.dataset.chattab === 'dm';
        if (!state.dmTab && roomIsDm()) state.room = 'education';
        if (state.dmTab && state.me && state.me.cohort === 'adult') {
          var links = (state.data && state.data.links) || [];
          var acc = links.filter(function (l) { return l.accepted; })[0];
          if (acc && !roomIsDm()) state.room = 'dm/' + acc.id;
        }
        refreshMe().catch(function () { paintRooms(); });
      });
    });

    var rulesBtn = $('#rules-btn');
    if (rulesBtn) rulesBtn.addEventListener('click', function (e) { e.preventDefault(); openRules(); });

    $$('[data-world]').forEach(function (b) {
      b.addEventListener('click', function (e) { e.preventDefault(); openWorld(b.dataset.world); });
    });

    var edit = $('#edit-letters');
    if (edit) edit.addEventListener('click', function (e) { e.stopImmediatePropagation(); editLetters(); });
    var edit2 = $('#owner-letters');
    if (edit2) edit2.addEventListener('click', function (e) { e.stopImmediatePropagation(); editLetters(); });
    var refresh = $('#refresh-owner');
    if (refresh) refresh.addEventListener('click', loadOwner);
    var invite = $('#invite-player');
    if (invite) invite.addEventListener('click', openInvite);

    document.addEventListener('click', function (e) {
      var t = e.target.closest ? e.target.closest('[data-act],[data-go],[data-owner],[data-world-do],[data-dm-act],[data-msg-peer]') : null;
      if (!t) return;
      if (t.dataset.msgPeer) {
        openMsgMenu(t.dataset.msgPeer, t.dataset.msgNum, t.dataset.msgAlias, t.dataset.msgBody);
        return;
      }
      if (t.classList && t.classList.contains('msg-menu')) {
        openMsgMenu(t.dataset.msgPeer, t.dataset.msgNum, t.dataset.msgAlias, t.dataset.msgBody);
        return;
      }
      if (t.dataset.dmAct) {
        handleDmAction(t.dataset.dmAct, t.dataset.peer, t.dataset.num).catch(function (err) { toast(err.message); });
        return;
      }
            var act = t.dataset.act;
      if (act === 'login') { doLogin(); }
      else if (act === 'logout') { doLogout(); }
      else if (act === 'google') {
        var gcode = $('#pick-code') ? $('#pick-code').value.trim() : '';
        var gagree = $('#pick-consent') ? $('#pick-consent').checked : true;
        if (!gagree) { toast('Setujui aturan ruang terlebih dahulu.'); return; }
        request('login', { agree: true, code: gcode }).then(function (r) { if (r.redirect) location.assign(r.redirect); else toast('Login belum berhasil. Coba lagi.'); }).catch(function (e) { toast(e.message); });
      }
      else if (act === 'save-letters') { saveLetters(); }
      else if (act === 'create-invite') { createInvite(); }
      else if (act === 'copy-code') {
        var field = $('#issued-code'); if (!field) return;
        field.select();
        try { navigator.clipboard.writeText(field.value); toast('Kode disalin.'); } catch (_) { toast('Salin kode yang dipilih secara manual.'); }
      }
      else if (t.dataset.go === 'owner') { $('#modal').close(); if (window.showPage) window.showPage('owner'); loadOwner(); }
      else if (t.dataset.owner) {
        request('action', { action: t.dataset.owner, peer: t.dataset.id }).then(function () { toast('Akses diperbarui.'); loadOwner(); }).catch(function (e) { toast(e.message); });
      }
    });
  }

  /* ---------- boot ---------- */
  function wrapShowPage() {
    var base = window.showPage;
    if (typeof base !== 'function' || base.__raWrapped) return;
    var wrapped = function (page, change) {
      base(page, change);
      if (page === 'owner') loadOwner();
    };
    wrapped.__raWrapped = true;
    window.showPage = wrapped;
  }
  function boot() {
    wire();
    wrapShowPage();
    window.addEventListener('hashchange', function () { if (location.hash === '#owner') loadOwner(); });
    import('/worlds.js').then(function (W) { window.__raWorlds = W; }).catch(function () {});
    request('setup').then(function (s) {
      state.setup = s;
      var note = $('#opening-auth');
      if (note) note.textContent = s.authenticated ? 'Akunmu sudah masuk. Kamu dapat melanjutkan.' : s.demo ? 'Pilih akun uji di halaman Safe Talk untuk masuk.' : 'Pilih akunmu untuk melanjutkan.';
      if (s.authenticated) {
        return refreshMe().then(connectStream).then(function () {
          var enter = $('#enter'); if (enter) { enter.hidden = false; var signin = $('#signin-link'); if (signin) signin.hidden = true; }
          if (note) note.textContent = 'Halo, ' + state.me.alias + '. Siap bertumbuh bersama Moona?';
        }).catch(function () { return null; });
      }
    }).catch(function () {}).then(function () {
      loadLetters();
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  window.__raAccount = openAccount;
  window.__raEnter = enter;
})();
