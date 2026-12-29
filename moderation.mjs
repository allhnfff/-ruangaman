// Treat the original spelling as private until it passes all checks.
const badWords = /(?:^|[^a-z])(?:anjing|anjir|bangsat|bajingan|babi|bodoh|tolol|goblok|bego|idiot|kampret|kontol|memek|brengsek|pecundang|dungu|tai|asu|fuck|bitch)(?:[^a-z]|$)/i;
const phoneWord = /\b(?:nol|kosong|satu|dua|tiga|empat|lima|enam|tujuh|delapan|sembilan|zero|one|two|three|four|five|six|seven|eight|nine)\b/g;
const identity = /\b(?:nama\s*(?:lengkap|asli|saya|aku|ku|gue|gw|dia|kamu|nya|anda)|(?:sebut|kasih|kirim|tulis)(?:in|kan)?\s+nama|(?:aku|saya|gue|gw)\s+(?:bernama|namanya|adalah)|panggil\s*(?:aku|saya|gue)|alamat|rumahku|nik|nim|nisn|ktp|tanggal\s*lahir|lokasi\s*(?:ku|saya|rumah)|jalan\s+(?:raya|[a-z]+)|jl\.)/i;
const contact = /\b(?:wa|w[.]?a[.]?|whats?app|tele(?:gram)?|line\s*id|ig|insta(?:gram)?|tiktok|discord|snapchat|fb|facebook|twitter|sosmed|medsos|email|gmail|nomor|nomer|no\s*(?:hp|telp|wa)|username|usernam[e3]ku|hubungi\s*(?:aku|saya)|dm\s*(?:aku|saya)|add\s*(?:aku|me)|follow\s*(?:aku|me)|youtube)\b/i;
const policy = {
  length: 'Gunakan 1–250 karakter untuk satu pesan.',
  media: 'Kirim teks saja. Tautan, foto, video, dan berkas tidak diperbolehkan.',
  identity: 'Simpan nama asli, alamat, dan identitas pribadi untuk dirimu. Gunakan nama samaran.',
  contact: 'Jangan bagikan kontak, akun media sosial, atau deretan nomor.',
  abuse: 'Gunakan kata yang tidak menyakiti orang lain. Coba tulis ulang pesanmu.',
};

export function checkMessage(input) {
  if (typeof input !== 'string') return {error:policy.media};
  const text=input.normalize('NFKC').replace(/[\p{Cf}\uFE00-\uFE0F]/gu,'')
    .replace(/\s+/g,' ').trim();
  if (!text || Array.from(text).length>250 || /[\p{Cc}\p{Cs}]/u.test(text))
    return {error:policy.length};
  const lower=text.toLowerCase().normalize('NFKD').replace(/\p{M}/gu,'');
  const tight=lower.replace(/[^a-z0-9]/g,'');
  const spelled=lower.replace(/[0-9@$!]/g, c=>({'0':'o','1':'i','3':'e','4':'a','5':'s','7':'t','@':'a','$':'s','!':'i'})[c]||c)
    .replace(/([a-z])\1+/g,'$1');
  let reason;
  if (/(?:https?|www|data:|file:|blob:|<\s*(?:img|video|audio|iframe)|base64|(?:[a-z0-9]\s*(?:\.|\bdot\b|\btitik\b)\s*(?:id|com|net|me|io|co|org|gg|ly|app|xyz|tv|link|dev|edu|jpg|jpeg|png|webp|gif|mp4|mov|zip|pdf|site|info)\b))/i.test(lower)) reason='media';
  else if (identity.test(lower)||/(?:namaku|namasaya|namaasli|namalengkap|panggilaku|alamatrumah|namague|namagw|akutinggaldi|rumahsayadi)/.test(tight)
      || /\b(?:[Aa]ku|[Ss]aya|[Gg]ue|[Kk]enalin)\s+\p{Lu}\p{Ll}{2,}\b/u.test(text)) reason='identity';
  else if (contact.test(lower)||/@|(?:\[\s*at\s*\])/.test(lower)||/\b(?:i\s+g|w\s+a|e\s+mail|telp|ponsel|handphone|whatsap)\b/.test(lower)||/(?:whatsapp|telegram|instagram|tiktok|discord|nomorhp|nowa|nohp|wame\d|igku|waku|sosmed)/.test(tight)
      ||(lower.match(/\p{N}/gu)||[]).length+(lower.match(phoneWord)||[]).length>=5) reason='contact';
  else if (badWords.test(lower)||badWords.test(spelled)||/(anjing|goblok|bangsat|tolol|kontol|memek|bunuhdirimu|matiaja|matilu|kubunuh|kamujelek|kamuiblis)/.test(spelled.replace(/[^a-z]/g,''))) reason='abuse';
  return reason?{reason,error:policy[reason]}:{text};
}
