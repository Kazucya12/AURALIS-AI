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
