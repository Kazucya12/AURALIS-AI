/* Tampilan: Beranda, menu samping, Jelajah, Proyek, Chat */
document.head.insertAdjacentHTML('beforeend',`<style>
body,#app{background:#080a1c}#app{background:radial-gradient(90% 35% at 90% 0,#2b2380aa,transparent),#080a1c}
button{background:#141736;border:1px solid #ffffff14}.blue{background:linear-gradient(100deg,#5b3df5,#3d8bff)}
#nav{position:absolute;inset:0;display:none;background:#0009;z-index:20}#nav.buka{display:block}
#nav div{height:100%;width:min(270px,78%);background:#0b0d22;padding:calc(18px + env(safe-area-inset-top)) 12px 18px;display:flex;flex-direction:column;gap:4px;animation:geser .2s}
@keyframes geser{from{transform:translateX(-100%)}}
#nav b{padding:0 12px 14px;font-size:16px}#nav button{background:none;border:0;display:flex;gap:12px;align-items:center;text-align:left;font-size:15px;padding:13px 12px}
#nav i{font-style:normal;width:22px;text-align:center}#nav .aktif{background:#5b3df533;color:#b3a8ff}
.mn{background:none;border:0}
.sapa{flex:1;min-height:0;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:12px;text-align:center}
.tanya{display:flex;align-items:center;gap:4px;background:#141736;border:1px solid #ffffff1f;border-radius:30px;padding:5px}
.tanya input{background:none;flex:1;padding:10px 6px}.tanya .rd{border:0}
#plus{font-size:26px;background:#ffffff12}#pm{display:flex;flex-direction:column;align-self:flex-start;background:#141736;border:1px solid #ffffff1f;border-radius:20px;padding:6px;min-width:180px}
#pm[hidden]{display:none}#pm button{background:none;border:0;text-align:left;padding:12px}
.br{display:flex;align-items:center;gap:12px;text-align:left;padding:14px}.br span{flex:1;min-width:0}.br small{display:block}
</style>`);
const baris=(ikon,judul,ket,attr)=>`<button class="br" ${attr}>${ikon}<span>${judul}<small>${ket}</small></span>›</button>`;
const tombolMenu='<button class="rd mn" onclick="bukaMenu()" aria-label="Menu">☰</button>';
$('#home').innerHTML=`<header>${tombolMenu}<h1>▲ AURALIS AI</h1><button onclick="go('plans')">👑 <span id="pt">Pro</span></button><span id="ps" hidden></span></header>
<div class="sapa"><button class="rd" id="av" onclick="nama()" aria-label="Ubah nama">A</button><h1 id="hi" style="font-size:24px">Halo</h1><p class="mu">Ada yang bisa aku bantu hari ini?</p></div>
<div id="pm" hidden><button data-p="gambar">🖼️ Gambar</button><button data-p="video">🎬 Video</button><button data-p="dok">📁 Dokumen</button></div>
<div class="tanya"><button class="rd" id="plus" aria-label="Tambah" aria-expanded="false">+</button><input id="tanya" placeholder="Tanyakan apa saja…" enterkeyhint="send"><button class="rd blue" id="tk" aria-label="Kirim">➤</button></div>`;
const ALAT=[['🎨','AI Art Studio','Buat dan edit gambar','Kreatif',()=>media('image')],['▶️','Video Studio','Buat video dengan AI','Kreatif',()=>media('video')],['📄','Document Intelligence','Ringkas dan terjemahkan teks','Produktivitas',()=>dok()],['💻','Code Studio','Bantu coding lebih cepat','Developer',()=>chat('','Kamu ahli pemrograman. Tulis kode bersih dan lengkap.')],['✨','Prompt Library','Rapikan ide jadi prompt','Produktivitas',()=>chat('Buatkan prompt untuk: ','Kamu ahli prompt.')],['🧩','Semua fitur','Cari web, akun, bagikan','Produktivitas',()=>menu()]];
$('#app').insertAdjacentHTML('beforeend',`<section id="jelajah"><header>${tombolMenu}<h1>Jelajah</h1><span style="width:44px"></span></header><input id="cf2" placeholder="Cari fitur AI…"><div class="row" id="kat">${['Semua','Produktivitas','Kreatif','Developer'].map((k,i)=>`<button class="${i?'':'blue'}">${k}</button>`).join('')}</div><div class="sc" id="alat"></div></section>
<section id="proyek"><header>${tombolMenu}<h1>Proyek</h1><span style="width:44px"></span></header><button class="blue" id="pb">＋ Proyek Baru</button><div class="sc" id="pl2"></div></section>
<nav id="nav" aria-label="Menu"><div><b>▲ AURALIS AI</b>${[['home','⌂','Beranda'],['+','✦','Chat AI baru'],['proyek','📁','Proyek'],['hist','🕘','Riwayat'],['jelajah','🧭','Jelajah']].map(([id,i,t])=>`<button data-g="${id}"><i>${i}</i>${t}</button>`).join('')}</div></nav>`);
const media=k=>{f_media();$('#kn').value=k};
const dok=()=>chat('Ringkas teks ini:\n','Kamu membantu meringkas, menerjemahkan, dan mengolah dokumen.');
let kat='Semua';
function alat(){const q=$('#cf2').value.toLowerCase();$('#alat').innerHTML=ALAT.map((a,i)=>(kat=='Semua'||a[3]==kat)&&a[1].toLowerCase().includes(q)?baris(a[0],a[1],a[2],`data-a="${i}"`):'').join('')}
$('#cf2').oninput=alat;$('#alat').onclick=e=>{const b=e.target.closest('[data-a]');if(b)ALAT[b.dataset.a][4]()};
$('#kat').onclick=e=>{if(e.target.tagName!='BUTTON')return;kat=e.target.textContent;[...$('#kat').children].forEach(b=>b.className=b==e.target?'blue':'');alat()};
const buka=c=>{ctl?.abort();cur=c;render();go('chat')};
const tanyaKirim=()=>{const t=$('#tanya').value.trim();if(!t)return;$('#tanya').value='';chat(t);kirim()};
$('#tk').onclick=tanyaKirim;$('#tanya').onkeydown=e=>{if(e.key=='Enter'&&!e.isComposing)tanyaKirim()};
const tutupPlus=(t=true)=>{$('#pm').hidden=t;$('#plus').setAttribute('aria-expanded',!t)};
$('#plus').onclick=()=>tutupPlus(!$('#pm').hidden);
$('#pm').onclick=e=>{const p=e.target.dataset.p;if(!p)return;tutupPlus();p=='dok'?dok():media(p=='video'?'video':'image')};
$('#home').addEventListener('click',e=>{if(!e.target.closest('#pm,#plus'))tutupPlus()});
const bukaMenu=()=>$('#nav').classList.add('buka');
let proj=ambil('au_proj',[]);
function proyek(){simpan('au_proj',proj);$('#pl2').innerHTML=proj.map((p,i)=>`<div class="card" style="min-height:0"><b>📁 ${esc(p.n)}</b><small>${p.msgs.length} pesan</small><div class="row" data-i="${i}"><button data-x="buka">Buka</button><button data-x="isi">Simpan obrolan</button><button data-x="fav" aria-label="Favorit">${p.fav?'★':'☆'}</button><button data-x="del" aria-label="Hapus">🗑</button></div></div>`).join('')||'<p class="mu">Belum ada proyek.</p>'}
$('#pb').onclick=()=>{const n=prompt('Nama proyek');if(n?.trim()){proj.unshift({n:n.trim(),msgs:[]});proyek()}};
$('#pl2').onclick=e=>{const x=e.target.dataset.x;if(!x)return;const i=+e.target.parentNode.dataset.i,p=proj[i];
 if(x=='buka')return buka({sys:'',msgs:p.msgs.map(m=>({...m}))});
 if(x=='isi'){if(!cur?.msgs.length)return alert('Buka obrolan yang mau disimpan dulu.');if(p.msgs.length&&!confirm('Timpa isi proyek?'))return;p.msgs=cur.msgs.map(m=>({role:m.role,content:m.content}))}
 if(x=='fav'){p.fav=!p.fav;proj.sort((a,b)=>!!b.fav-!!a.fav)}
 if(x=='del'){if(!confirm('Hapus proyek ini?'))return;proj.splice(i,1)}proyek()};
/* Chat */
$('#chat header h1').textContent='Chat AI';
$('#log').insertAdjacentHTML('beforebegin',`<button class="br" onclick="go('models')">🌀<span id="mdl"></span>⌄</button>`);
$('#chat .row').insertAdjacentHTML('beforebegin','<label class="row" style="justify-content:space-between;font-size:13px">🌐 Sumber Web<input type="checkbox" id="web" style="width:20px;height:20px"></label>');
$('#chat').insertAdjacentHTML('beforeend',`<div class="g4"><button onclick="$('#file').click()">🖼️ Lampiran</button><button onclick="go('voice')">🎙️ Suara</button><button id="kr" aria-pressed="false">✨ Kreatif</button><button onclick="menu()">🧩 Tools</button></div>`);
$('#kr').onclick=e=>{const b=e.currentTarget,on=b.classList.toggle('blue');b.setAttribute('aria-pressed',on);window.kreatif=on};
const renderLama=render;
render=()=>{renderLama();if(!cur?.msgs.length)$('#log').innerHTML='<p class="card" style="align-items:center;text-align:center;margin:auto 0">✦<br>Halo! Aku AURALIS AI. Apa yang ingin kamu tanyakan atau buat hari ini?</p>'+['Jelaskan AI secara sederhana','Buat gambar anime keren','Ringkas artikel ini'].map(t=>`<button data-s="${t}">${t}</button>`).join('')};
$('#log').addEventListener('click',e=>{const s=e.target.dataset.s;if(!s)return;if(s.startsWith('Buat gambar')){media('image');$('#pr').value=s}else{$('#in').value=s;$('#in').focus()}});
const goLama=go;
go=id=>{goLama(id);$('#nav').classList.remove('buka');tutupPlus();document.querySelectorAll('#nav button').forEach(b=>b.classList.toggle('aktif',b.dataset.g==id));if(id=='jelajah')alat();if(id=='proyek')proyek()};
$('#nav').onclick=e=>{const b=e.target.closest('[data-g]');if(b)b.dataset.g=='+'?chat():go(b.dataset.g);else if(e.target.id=='nav')$('#nav').classList.remove('buka')};
sapa();go('home');
