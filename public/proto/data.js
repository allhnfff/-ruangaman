export const colors = {
  ink: '#39274d',
  muted: '#746980',
  purple: '#7650b2',
  lavender: '#d7b2fa',
  paper: '#f9f5fc',
  border: '#e9def1',
  card: '#fffdfb',
  cardSoft: '#fbf7ff',
  accent: '#9d6ed0',
  accentDeep: '#614575',
  mint: '#bfe6d8',
  peach: '#f6d3c4',
};

export const stats = {
  indonesia: 24,
  oecd: 20,
  source: 'OECD, PISA 2025 Country Note Indonesia (2026), hlm. 9',
  url: 'https://www.oecd.org/content/dam/oecd/en/publications/reports/2026/09/pisa-2025-results-volume-i-country-notes_88d1164e/indonesia_20c83120/9c880f8a-en.pdf#page=9',
};

export const values = [
  ['✦', 'Peka', 'Sadari perubahan perasaan dan perilaku orang di sekitarmu.'],
  ['✺', 'Tolak', 'Berani menolak tindakan yang menyakiti atau merendahkan.'],
  ['♡', 'Dengar', 'Dengarkan cerita teman tanpa menyalahkan atau menghakimi.'],
  ['◌', 'Suara', 'Sampaikan pendapat dan dukungan dengan cara yang aman.'],
  ['✳', 'Lindungi', 'Hormati batasan, keamanan dan privasi setiap orang.'],
  ['⌁', 'Lapor', 'Mintalah pertolongan dari orang tepercaya ketika diperlukan.'],
  ['☁', 'Pulih', 'Beri waktu dan ruang untuk tumbuh, pulih, dan berharap.'],
];

export const faqs = [
  ['Apa itu RuangAman?', 'Ruang belajar, berekspresi dan bermain untuk membangun budaya anti-bullying dan saling mendukung.'],
  ['Apakah Safe Talk sudah berfungsi untuk semua user?', 'Versi ini adalah prototipe. Obrolan dengan pengguna lain akan dibuka setelah sistem keamanan, akun dan moderasi terhubung serta diuji.'],
  ['Apakah aku harus menggunakan nama asli?', 'Tidak di ruang publik. Safe Talk dirancang menggunakan nama samaran, tanpa kontak pribadi atau akun media sosial.'],
  ['Apakah Moona menggantikan tenaga profesional?', 'Tidak. Moona adalah maskot dan teman belajar; jika kamu membutuhkan bantuan, hubungi orang tepercaya atau tenaga profesional.'],
];

export const rooms = [
  ['education', '📚', 'Education', 'Belajar & diskusi', 'Ruang ini dirancang untuk belajar bersama. Apa hal baik yang kamu pelajari hari ini?'],
  ['motivation', '✦', 'Motivation', 'Semangat & harapan', 'Selamat datang! Ceritakan pencapaian kecil yang membuatmu bangga hari ini.'],
  ['friendship', '♡', 'Pertemanan', 'Kenali arti teman', 'Mari berbagi cara menjadi teman yang baik tanpa menyebutkan identitas orang lain.'],
  ['hobby', '✿', 'Hobi & kreativitas', 'Eksplorasi hal seru', 'Apa hobi yang sedang kamu nikmati? Bagikan ide tanpa tautan, kontak atau foto.'],
  ['reflection', '☁', 'Ruang refleksi', 'Dengar tanpa menghakimi', 'Luangkan waktu sejenak untuk memahami perasaanmu. Jangan bagikan informasi pribadi.'],
];

export const seconds = [
  ['memory', 'Moona Memory', 'solo', 'Solo', '✿ ♡', 'Temukan pasangan kartu dan latih konsentrasimu dengan ritme yang santai.', 'linear-gradient(135deg,#d9b1f9,#f7d1e6)'],
  ['kindness', 'Choose Kindness', 'solo', 'Solo', '♡ ✦', 'Pilih respons yang penuh empati untuk situasi pertemanan sehari-hari.', 'linear-gradient(135deg,#f8e0b8,#eec1e7)'],
  ['garden', 'Moona Garden Mini', 'solo', 'Solo', '🌷', 'Tanam taman kecil dengan bunga warna-warni. Tidak ada timer atau kalah.', 'linear-gradient(135deg,#bfe2c3,#e5bcf8)'],
  ['together', 'Puzzle Mini', 'group', 'Bersama • Lokal', '🧩', 'Bergantian menyelesaikan pola dengan teman di satu perangkat.', 'linear-gradient(135deg,#c3d9fa,#d8b9f5)'],
  ['discussion', 'Circle of Kindness', 'group', 'Bersama • Lokal', '☁ ♡', 'Ambil giliran menjawab pertanyaan ringan, berdiskusi, dan mendengarkan.', 'linear-gradient(135deg,#f7c8d8,#f4e2af)'],
];

export const situations = [
  ['Kamu melihat teman diejek karena penampilannya. Apa yang bisa kamu lakukan?', ['Ikut tertawa supaya tidak dianggap berbeda.', 'Dekati teman itu dengan aman, beri dukungan, lalu laporkan jika perlu.', 'Rekam kejadian dan sebarkan.'], 1, 'Dukungan yang aman dan meminta bantuan orang dewasa dapat membantu. Hindari ikut mengejek atau menyebar rekaman.'],
  ['Temanmu terlihat sedih, tetapi belum ingin bercerita.', ['Paksa dia menjelaskan semuanya.', 'Abaikan saja.', 'Tawarkan untuk mendengarkan, lalu hargai pilihannya.'], 2, 'Setiap orang berhak menentukan kapan dan kepada siapa dia ingin bercerita.'],
  ['Seseorang mengirim pesan menyakitkan di ruang obrolan.', ['Jangan membalas dengan hinaan; simpan bukti secara aman dan laporkan.', 'Balas lebih kasar.', 'Bagikan pesan itu ke semua orang.'], 0, 'Jaga dirimu, jangan memperbesar konflik, dan minta bantuan melalui jalur yang aman.'],
  ['Teman mengajakmu membagikan nomor pribadi pengguna lain tanpa izin.', ['Berikan karena teman memintanya.', 'Tolak dengan sopan dan hormati privasi.', 'Bagikan hanya kepada satu orang.'], 1, 'Kontak adalah informasi pribadi. Jangan sebarkan tanpa izin dan jangan bertukar kontak di Safe Talk.'],
];

export const puzzleSets = [
  { pattern: '♡  ✿  ♡  ✿  ?', answer: '♡', choices: ['☁', '♡', '✦'], ex: 'Pola bergantian hati dan bunga.' },
  { pattern: '✦  ✦  ☁  ✦  ✦  ?', answer: '☁', choices: ['✦', '✿', '☁'], ex: 'Dua bintang diikuti satu awan.' },
  { pattern: '☾  ✿  ♡  ☾  ✿  ?', answer: '♡', choices: ['♡', '☾', '✿'], ex: 'Bulan, bunga, hati, lalu berulang.' },
  { pattern: '✿  ☁  ☁  ✿  ☁  ?', answer: '☁', choices: ['♡', '☁', '✿'], ex: 'Satu bunga diikuti dua awan.' },
];

export const prompts = [
  'Sebutkan satu hal kecil yang membuatmu senang hari ini.',
  'Bagaimana kamu bisa membantu teman yang merasa tersisih?',
  'Sebutkan satu kualitas baik yang kamu hargai dari seorang teman.',
  'Jika ada seseorang yang tidak nyaman bercerita, bagaimana kamu menghargai batasannya?',
  'Sebutkan satu kegiatan menyenangkan yang bisa dilakukan bersama tanpa menyakiti orang lain.',
  'Apa bentuk dukungan sederhana yang bisa kamu berikan minggu ini?',
];

export const rulesText = [
  'Gunakan nama samaran, tanpa nama asli atau lokasi pribadi.',
  'Tidak boleh mengirim kata kasar, ancaman, pelecehan atau perundungan.',
  'Jangan bagikan kontak, tautan, media sosial, foto, atau video.',
  'Hormati batasan orang lain; jangan memaksa teman bercerita.',
  'Untuk masalah berbahaya, cari bantuan orang tepercaya.',
  'Pada layanan asli, pelaporan, pembatasan akun, moderasi manusia, dan pemisahan kelompok usia wajib diaktifkan.',
];

export function scanMessage(text) {
  const blocked = /(https?:\/\/|www\.|\b(?:wa\.me|t\.me|instagram\.com|tiktok\.com|discord\.gg)\b|@[\w._-]+|\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b|(?:\+?\d[\d\s().-]{6,}\d)|\b(?:nama (?:asli|lengkap)(?:ku| saya)?|namaku|nama saya|aku bernama|alamat(?:ku| saya)?|sekolahku|nomor (?:hp|telepon|wa)|akun (?:ig|instagram|tiktok)|kontakku|nim|nik)\b|\b(?:instagram|tiktok|whatsapp|telegram|snapchat|discord|media sosial)\b)/i;
  if (blocked.test(text)) {
    return { blocked: true, warning: 'Pesan ini mungkin berisi data pribadi, kontak, atau media sosial. Jangan membagikan identitas atau kontak. Ubah pesan sebelum mengirim.' };
  }
  const profanity = /\b(?:anjing|anjir|bangsat|bajingan|bodoh|goblok|tolol|kampret|brengsek|sialan|bego|kontol|memek|fuck|shit|bitch|asshole)\b/gi;
  const clean = text.replace(profanity, m => '*'.repeat(m.length));
  return { blocked: false, clean, warning: clean !== text ? 'Kata kasar disensor. Mari gunakan kata yang lebih menghargai teman.' : '' };
}

export const time = ts => new Date(ts).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' });
