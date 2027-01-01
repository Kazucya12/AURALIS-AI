/* Tampilan baru: Beranda, Jelajah, Proyek, Chat */
document.head.insertAdjacentHTML('beforeend',`<style>
body,#app{background:#080a1c}#app{background:radial-gradient(90% 35% at 90% 0,#2b2380aa,transparent),#080a1c}
button{background:#141736;border:1px solid #ffffff14}.blue{background:linear-gradient(100deg,#5b3df5,#3d8bff)}
#nav{position:absolute;left:0;right:0;bottom:0;display:none;justify-content:space-around;align-items:center;background:#0b0d22;padding:8px 4px calc(8px + env(safe-area-inset-bottom));z-index:5}
#nav button{background:none;border:0;font-size:11px;padding:4px;color:#9aa0c3}#nav i{display:block;font-style:normal;font-size:20px}#nav .aktif{color:#8b7bff}
#nav .mid2{width:52px;height:52px;border-radius:50%;background:#5b3df5;color:#fff;font-size:24px;box-shadow:0 0 18px #5b3df5}
#home,#jelajah,#proyek,#hist{padding-bottom:calc(88px + env(safe-area-inset-bottom))}
.g4{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}.g4 button{padding:14px 2px;font-size:12px}.g4 i{display:block;font-size:24px;font-style:normal}
.br{display:flex;align-items:center;gap:12px;text-align:left;padding:14px}.br span{flex:1;min-width:0}.br small{display:block}
</style>`);
const baris=(ikon,judul,ket,attr)=>`<button class="br" ${attr}>${ikon}<span>${judul}<small>${ket}</small></span>›</button>`;
$('#home').innerHTML=`<header><h1>▲ AURALIS AI</h1><button onclick="go('plans')">👑 <span id="pt">Pro</span></button><span id="ps" hidden></span></header>
<div class="sc"><div style="display:flex;gap:10px;align-items:center"><button class="rd" id="av" onclick="nama()" aria-label="Ubah nama">A</button><h1 id="hi" style="font-size:24px">Halo</h1></div><p class="mu">Ada yang bisa aku bantu hari ini?</p>
<div class="row"><input id="tanya" placeholder="Tanyakan apa saja…"><button class="rd blue" id="tk" aria-label="Kirim">➤</button></div>
<div class="g4"><button onclick="chat()"><i>💬</i>Chat</button><button onclick="media('image')"><i>🖼️</i>Gambar</button><button onclick="media('video')"><i>🎬</i>Video</button><button onclick="dok()"><i>📁</i>Dokumen</button></div>
<h2>Terbaru</h2><div id="baru" style="display:flex;flex-direction:column;gap:8px"></div></div>`;
const ALAT=[['🎨','AI Art Studio','Buat dan edit gambar','Kreatif',()=>media('image')],['▶️','Video Studio','Buat video dengan AI','Kreatif',()=>media('video')],['📄','Document Intelligence','Ringkas dan terjemahkan teks','Produktivitas',()=>dok()],['💻','Code Studio','Bantu coding lebih cepat','Developer',()=>chat('','Kamu ahli pemrograman. Tulis kode bersih dan lengkap.')],['✨','Prompt Library','Rapikan ide jadi prompt','Produktivitas',()=>chat('Buatkan prompt untuk: ','Kamu ahli prompt.')],['🧩','Semua fitur','Cari web, akun, bagikan','Produktivitas',()=>menu()]];
$('#app').insertAdjacentHTML('beforeend',`<section id="jelajah"><header><h1>Jelajah</h1></header><input id="cf2" placeholder="Cari fitur AI…"><div class="row" id="kat">${['Semua','Produktivitas','Kreatif','Developer'].map((k,i)=>`<button class="${i?'':'blue'}">${k}</button>`).join('')}</div><div class="sc" id="alat"></div></section>
<section id="proyek"><header><h1>Proyek</h1></header><button class="blue" id="pb">＋ Proyek Baru</button><div class="sc" id="pl2"></div></section>
<nav id="nav">${[['home','⌂','Beranda'],['jelajah','🧭','Jelajah'],['+','✦',''],['proyek','📁','Proyek'],['hist','🕘','Riwayat']].map(([id,i,t])=>id=='+'?`<button class="mid2" data-g="+" aria-label="Obrolan baru">${i}</button>`:`<button data-g="${id}"><i>${i}</i>${t}</button>`).join('')}</nav>`);
const media=k=>{f_media();$('#kn').value=k};
const dok=()=>chat('Ringkas teks ini:\n','Kamu membantu meringkas, menerjemahkan, dan mengolah dokumen.');
let kat='Semua';
function alat(){const q=$('#cf2').value.toLowerCase();$('#alat').innerHTML=ALAT.map((a,i)=>(kat=='Semua'||a[3]==kat)&&a[1].toLowerCase().includes(q)?baris(a[0],a[1],a[2],`data-a="${i}"`):'').join('')}
$('#cf2').oninput=alat;$('#alat').onclick=e=>{const b=e.target.closest('[data-a]');if(b)ALAT[b.dataset.a][4]()};
$('#kat').onclick=e=>{if(e.target.tagName!='BUTTON')return;kat=e.target.textContent;[...$('#kat').children].forEach(b=>b.className=b==e.target?'blue':'');alat()};
const buka=c=>{ctl?.abort();cur=c;render();go('chat')};
function baru(){$('#baru').innerHTML=hist.slice(0,4).map((h,i)=>baris('✦',esc((h.msgs[0]?.content||'Gambar').slice(0,40)),h.msgs.length+' pesan',`data-h="${i}"`)).join('')||'<p class="mu">Belum ada obrolan.</p>'}
$('#baru').onclick=e=>{const b=e.target.closest('[data-h]');if(b)buka(hist[b.dataset.h])};
$('#tk').onclick=()=>{const t=$('#tanya').value.trim();if(!t)return;$('#tanya').value='';chat(t);kirim()};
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
go=id=>{goLama(id);const n=['home','jelajah','proyek','hist'].includes(id);$('#nav').style.display=n?'flex':'none';document.querySelectorAll('#nav button').forEach(b=>b.classList.toggle('aktif',b.dataset.g==id));if(id=='home')baru();if(id=='jelajah')alat();if(id=='proyek')proyek()};
$('#nav').onclick=e=>{const b=e.target.closest('[data-g]');if(b)b.dataset.g=='+'?chat():go(b.dataset.g)};
sapa();go('home');
