export const stories=[
  ['Seorang teman duduk sendirian setelah diejek.', ['Ajak duduk bersama','Tanya di depan kelas'],0],
  ['Ada foto memalukan di grup kelas.', ['Teruskan ke teman','Jangan sebar, laporkan'],1],
  ['Temanmu minta didengarkan.', ['Dengarkan tanpa menyela','Langsung beri nasihat'],0],
  ['Temanmu takut melapor sendiri.', ['Biarkan ia sendirian','Tawarkan untuk menemani'],1],
]
export const inks=['#b197ef','#ff94b3','#f6c051','#61bdb4','#769bd8'];
const cross=[[-4,-2],[0,-4],[4,-2],[-4,2],[4,2]];
export const worlds={
 garden:{title:'Moona Garden',desc:'Tanam benih, lalu sirami sampai kelima bunga mekar.',ground:'#98d9a4',sky:'#bce2fb',points:cross,goal:10,verb:'Rawat'},
 puzzle:{title:'Puzzle Together',desc:'Sentuh kristal dari angka terkecil sampai terbesar.',ground:'#b8a2e7',sky:'#c9b6fc',points:[cross[2],cross[3],cross[1],cross[4],cross[0]],goal:5,verb:'Aktifkan'},
 draw:{title:'Draw Together',desc:'Beri warna pada seluruh petak mosaik bersama teman.',ground:'#f5c994',sky:'#ffd5de',points:Array.from({length:25},(_,i)=>[(i%5-2)*1.55,(Math.floor(i/5)-2)*1.55]),goal:25,verb:'Warnai'},
 friendship:{title:'Friendship Room',desc:'Kunjungi empat lentera dan pilih respons yang peduli.',ground:'#f7b7cb',sky:'#fee1b9',points:[[-4,-2],[4,-2],[4,2],[-4,2]],goal:4,verb:'Dengarkan'},
 world:{title:'Moona World',desc:'Jelajahi pulau untuk mengumpulkan delapan bintang.',ground:'#80d1cb',sky:'#aecafa',points:[[-5,0],[-2,-4],[3,-3],[5,1],[1,4],[-4,3],[0,0],[4,4]],goal:8,verb:'Ambil'}
};
export function progress(key,cells){
 return key==='garden'?cells.reduce((s,n)=>s+n,0):cells.filter(Boolean).length;
}
export function actOn(key,cells,at,choice){
 if(cells[at]&&key!=='garden'&&key!=='draw')return 'Tantangan ini sudah selesai.';
 switch(key){
 case 'garden': cells[at]=Math.min(2,cells[at]+1);break;
 case 'puzzle': if(at!==progress(key,cells))return 'Ikuti urutan angka kristal.';cells[at]=1;break;
 case 'draw': if(!Number.isInteger(choice)||!inks[choice])return 'Pilih warna terlebih dahulu.';cells[at]=choice+1;break;
 case 'friendship': if(choice!==stories[at][2])return 'Coba lagi. Apa yang membuat temanmu merasa dihargai?';cells[at]=1;break;
 case 'world':cells[at]=1;break;
 }
 return '';
}
