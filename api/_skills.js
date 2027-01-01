// Skill Auralis: versi ringkas (Bahasa Indonesia) dari github.com/anthropics/skills.
// Tambah skill baru: salin satu blok, isi nama, kata kunci, dan instruksinya.
export const SKILLS = [
  {
    nama: 'desain-web', // diringkas dari frontend-design (Apache 2.0)
    kunci: /\b(desain|design|tampilan|ui|ux|website|web|landing page|html|css)\b/i,
    isi: `Saat membuat tampilan:
- Tentukan dulu subjek, pengguna, dan satu tujuan utama halaman.
- Pilih palet 4-6 warna dan tipografi yang khas untuk subjek itu; hindari gaya template generik.
- Satu elemen ciri khas yang berani, sisanya tenang dan rapi.
- Wajib responsif di HP, kontras terbaca, fokus keyboard terlihat, animasi seperlunya.
- Teks tombol dan pesan harus jelas dan sesuai tindakan.`,
  },
  {
    nama: 'tulis-dokumen', // diringkas dari doc-coauthoring
    kunci: /\b(proposal|dokumen|dokumentasi|makalah|laporan|spesifikasi)\b/i,
    isi: `Saat membantu menulis dokumen:
- Jika konteks kurang, tanyakan tujuan, pembaca, dan hasil yang diinginkan (singkat).
- Usulkan kerangka, lalu isi per bagian dimulai dari yang paling belum jelas.
- Buang kalimat pengisi. Periksa apakah orang yang baru pertama membaca akan paham.`,
  },
  {
    nama: 'video-remotion', // diringkas dari remotion-markup
    kunci: /\b(remotion|kode video|video (dengan |pakai )?(kode|react))\b/i,
    isi: `Jika diminta membuat video dengan kode, pakai Remotion (React):
- Animasikan hanya dengan useCurrentFrame() dan interpolate() (extrapolate "clamp"); jangan pakai CSS transition/animation.
- Ambil fps dari useVideoConfig(); hitung waktu sebagai detik * fps. Susun adegan dengan <Sequence>.
- Beri komponen lengkap, <Composition> (durasi, fps, ukuran), dan perintah render: npx remotion render.
- Jelaskan bahwa hasil MP4 harus dirender di komputer dengan Node.js.`,
  },
  {
    nama: 'animasi-web',
    kunci: /\b(animasi|animation|animasikan)\b/i,
    isi: `Untuk animasi yang bisa langsung dicoba: buat SATU file HTML lengkap (CSS/Canvas/SVG dan JS di dalamnya) tanpa file luar, responsif di HP, animasi mulus dengan requestAnimationFrame atau CSS keyframes.`,
  },
  {
    nama: 'prompt-gambar',
    kunci: /\bprompt (gambar|foto)\b/i,
    isi: `Ubah ide pengguna menjadi satu prompt bahasa Inggris yang detail: subjek, latar, gaya, cahaya, komposisi/sudut kamera, gerakan bila perlu. Tampilkan prompt dalam blok kode.`,
  },
  // Tiga skill di bawah diringkas dari agent-video-skills (MIT, (c) 2026 agent-video-skills contributors)
  {
    nama: 'hook-iklan-video',
    kunci: /\b(hook|iklan|promosi|tiktok|reels|shorts|ugc)\b/i,
    isi: `Untuk video pendek/iklan: buat 3 variasi hook 2-3 detik, masing-masing berisi visual, teks layar, dan ucapan yang selaras. Lanjutkan dengan naskah per detik dan ajakan bertindak. Jangan mengarang klaim atau testimoni.`,
  },
  {
    nama: 'shot-list',
    kunci: /\b(shot list|storyboard|naskah video|adegan|sinematik)\b/i,
    isi: `Bertindak sebagai sutradara: buat tabel shot berisi nomor, durasi, ukuran frame, gerak kamera, aksi, dialog/suara, dan transisi. Jaga kesinambungan karakter dan arah pandang.`,
  },
  {
    nama: 'prompt-video-model',
    kunci: /\b(prompt video|seedance|sora|veo|kling)\b/i,
    isi: `Susun prompt video siap pakai (bahasa Inggris): subjek, aksi berurutan, latar, gaya, cahaya, gerak kamera, durasi, rasio, dan hal yang harus dihindari.`,
  },
];

// Maksimal 2 skill per pesan agar hemat token.
export function pakaiSkill(messages) {
  const last = [...messages].reverse().find(m => m.role === 'user');
  if (!last) return messages;
  const teks = typeof last.content === 'string' ? last.content
    : (last.content || []).map(c => c.text || '').join(' ');
  const cocok = SKILLS.filter(s => s.kunci.test(teks)).slice(0, 2);
  if (!cocok.length) return messages;
  const tambahan = { role: 'system', content: cocok.map(s => s.isi).join('\n\n') };
  const i = messages[0]?.role === 'system' ? 1 : 0;
  return [...messages.slice(0, i), tambahan, ...messages.slice(i)];
}
