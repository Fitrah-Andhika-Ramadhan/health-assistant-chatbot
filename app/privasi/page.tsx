import Link from "next/link";

export const metadata = { title: "Privasi & penggunaan — Health Assistant" };

export default function PrivacyPage() {
  return <main className="policy-page">
    <Link className="policy-brand" href="/"><span className="brand-mark"><CrossIcon /></span>health<span className="brand-light">assistant</span></Link>
    <div className="policy-eyebrow">INFORMASI LAYANAN</div>
    <h1>Privasi &amp; penggunaan</h1>
    <p className="policy-lead">Health Assistant membantu menjelaskan informasi kesehatan umum. Layanan ini bukan untuk diagnosis atau keputusan pengobatan.</p>
    <section><h2>Informasi yang kamu kirim</h2><p>Pertanyaan yang dikirim melalui chat diteruskan ke backend layanan ini dan, jika terhubung, ke aplikasi AI Dify yang dikonfigurasi oleh pengelola. Dify dapat meneruskannya ke penyedia model sesuai pengaturan aplikasi. Cara pemrosesan dan retensi di layanan tersebut mengikuti konfigurasi akun dan kebijakan masing-masing penyedia.</p><p>Aplikasi web ini menggunakan ID sesi acak di penyimpanan sesi browser untuk memisahkan percakapan. ID ini dihapus oleh browser saat sesi berakhir. Backend Health Assistant tidak menambahkan penyimpanan profil kesehatan atau basis data percakapan pada MVP ini.</p></section>
    <section><h2>Jaga informasi pribadimu</h2><p>Jangan masukkan nama lengkap, alamat, nomor identitas, informasi kontak, rekam medis, foto, atau informasi sensitif lain. Jika memerlukan bantuan berdasarkan kondisi pribadi, hubungi tenaga kesehatan secara langsung.</p></section>
    <section><h2>Batas penggunaan</h2><p>Jawaban bersifat edukatif dan mungkin tidak lengkap. Health Assistant tidak mendiagnosis, meresepkan obat, menentukan dosis, atau menggantikan konsultasi tenaga kesehatan. Untuk gejala gawat darurat, segera hubungi layanan darurat setempat atau pergi ke IGD terdekat.</p></section>
    <section><h2>Sumber jawaban</h2><p>Kartu referensi hanya ditampilkan ketika layanan AI mengembalikan metadata sumber dari basis pengetahuan. Ketiadaan kartu sumber berarti jawaban tidak dilengkapi referensi yang dapat ditampilkan.</p></section>
    <Link className="policy-back" href="/">← Kembali ke Health Assistant</Link>
    <div className="policy-updated">Versi MVP · 8 Desember 2026</div>
  </main>;
}

function CrossIcon() { return <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6V3Z" fill="currentColor" /></svg>; }
