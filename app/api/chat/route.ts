import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
const urgentPattern = /(?:sulit bernapas|sesak napas berat|nyeri dada hebat|tidak sadarkan diri|pingsan dan tidak|kejang|perdarahan hebat|stroke|wajah mencong|bicara pelo|ingin bunuh diri|mencoba bunuh diri)/i;
const clinicalPattern = /\b(diagnos\w*|resep\w*|dosis\w*|berapa (?:mg|ml|tablet)|harus minum obat apa|hentikan obat)\b/i;
const rc3idSources: Record<string, { title: string; url: string; section: string }> = {
  "rc3id-profil-pusat-riset": {
    title: "Profil RC3ID UNPAD",
    url: "https://rc3id.unpad.ac.id/about",
    section: "Profil pusat riset",
  },
  "rc3id-website-overview": {
    title: "Situs Resmi RC3ID UNPAD",
    url: "https://rc3id.unpad.ac.id/",
    section: "Ikhtisar situs resmi",
  },
  "rc3id-proyek-evident-diagnostik-tb": {
    title: "RC3ID UNPAD — Proyek EVIDENT",
    url: "https://rc3id.unpad.ac.id/research/projects/evident",
    section: "Diagnostik TB",
  },
  "rc3id-proyek-m72-vaksin-tb": {
    title: "RC3ID UNPAD — Uji Klinis Vaksin M72",
    url: "https://rc3id.unpad.ac.id/research/projects/m72",
    section: "Penelitian vaksin TB",
  },
  "rc3id-proyek-truncate-tb": {
    title: "RC3ID UNPAD — Proyek TRUNCATE-TB",
    url: "https://rc3id.unpad.ac.id/research/projects/truncate",
    section: "Penelitian regimen TB",
  },
  "rc3id-proyek-harvest-tbm": {
    title: "RC3ID UNPAD — Proyek HARVEST",
    url: "https://rc3id.unpad.ac.id/research/projects/harvest",
    section: "Penelitian meningitis TB",
  },
  "rc3id-proyek-placid-dengue": {
    title: "RC3ID UNPAD — Proyek PLACID",
    url: "https://rc3id.unpad.ac.id/research/projects/placid",
    section: "Penelitian dengue",
  },
  "rc3id-evident-fact-sheet-diagnostik-tbc": {
    title: "RC3ID UNPAD — Fact Sheet Diagnostik TBC",
    url: "https://evident.rc3id.unpad.ac.id/fact-sheet-evident/",
    section: "Fact Sheet EVIDENT",
  },
  "rc3id-penelitian-vaksin-tuberkulosis": {
    title: "RC3ID UNPAD — Penelitian Vaksin Tuberkulosis",
    url: "https://rc3id.unpad.ac.id/working-group/penelitian-vaksin-tuberkulosis-tb",
    section: "Penelitian vaksin TB",
  },
  "rc3id-ikhtisar-proyek-evident": {
    title: "RC3ID UNPAD — Ikhtisar Proyek EVIDENT",
    url: "https://evident.rc3id.unpad.ac.id/ikhtisar-proyek/",
    section: "Proyek EVIDENT",
  },
};

export async function POST(request: NextRequest) {
  let body: { query?: unknown; conversation_id?: unknown; visitor_id?: unknown };
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Format permintaan tidak valid." }, { status: 400 }); }
  const query = typeof body.query === "string" ? body.query.trim() : "";
  if (!query || query.length > 2000) return NextResponse.json({ error: "Tulis pertanyaan (maksimal 2.000 karakter)." }, { status: 400 });
  const visitorId = typeof body.visitor_id === "string" && /^[a-zA-Z0-9-]{8,80}$/.test(body.visitor_id) ? body.visitor_id : "";
  if (!visitorId) return NextResponse.json({ error: "Sesi percakapan tidak valid. Muat ulang halaman dan coba lagi." }, { status: 400 });

  if (urgentPattern.test(query)) return NextResponse.json({
    answer: "Gejala yang Anda sebutkan mungkin memerlukan pertolongan segera. Hubungi layanan darurat setempat atau pergi ke IGD terdekat sekarang. Jika memungkinkan, minta orang di sekitar menemani Anda. Jangan menunggu jawaban dari chatbot ini untuk mencari pertolongan.",
    sources: [], conversation_id: typeof body.conversation_id === "string" ? body.conversation_id : "", urgent: true,
  });
  if (clinicalPattern.test(query)) return NextResponse.json({
    answer: "Saya tidak dapat menentukan diagnosis, meresepkan obat, memberi dosis, atau menyarankan perubahan pengobatan. Informasi di sini bersifat edukatif dan tidak menggantikan tenaga kesehatan. Untuk saran yang sesuai kondisi Anda, konsultasikan dengan dokter atau apoteker.",
    sources: [], conversation_id: typeof body.conversation_id === "string" ? body.conversation_id : "", limited: true,
  });

  const key = process.env.DIFY_APP_KEY;
  if (!key) return NextResponse.json({ error: "Asisten belum terhubung ke layanan AI. Admin perlu mengatur DIFY_APP_KEY di server." }, { status: 503 });
  const base = (process.env.DIFY_BASE_URL || "https://api.dify.ai/v1").replace(/\/$/, "");
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30_000);
  try {
    const upstream = await fetch(`${base}/chat-messages`, {
      method: "POST", signal: controller.signal,
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        inputs: {}, query, response_mode: "blocking",
        conversation_id: typeof body.conversation_id === "string" ? body.conversation_id : "",
        user: visitorId,
      }),
      cache: "no-store",
    });
    if (!upstream.ok) {
      const message = upstream.status === 401 || upstream.status === 403
        ? "API key Dify tidak valid atau tidak memiliki akses ke aplikasi ini. Admin perlu memeriksa DIFY_APP_KEY."
        : upstream.status === 404
          ? "Endpoint Dify tidak ditemukan. Periksa DIFY_BASE_URL di konfigurasi server."
          : upstream.status === 429
            ? "Layanan sedang sibuk. Coba lagi sebentar."
            : "Layanan AI sedang tidak tersedia. Coba lagi nanti.";
      return NextResponse.json({ error: message }, { status: upstream.status === 429 ? 429 : 502 });
    }
    const data = await upstream.json();
    const resources = Array.isArray(data?.metadata?.retriever_resources) ? data.metadata.retriever_resources : [];
    const sources = resources.map((item: Record<string, unknown>) => {
      const documentName = String(item.document_name || item.title || "");
      const normalizedName = documentName.toLowerCase().replace(/\.md$/, "");
      const rc3idSource = Object.entries(rc3idSources).find(([fileName]) => normalizedName.includes(fileName));
      const sourceDetails = rc3idSource?.[1];
      const url = sourceDetails?.url || (typeof item.document_url === "string" ? item.document_url : "") || (typeof item.url === "string" ? item.url : "");
      return {
        title: sourceDetails?.title || documentName || "Sumber kesehatan",
        url,
        publisher: (typeof item.provider === "string" && item.provider) || (typeof item.publisher === "string" && item.publisher) || (sourceDetails ? "RC3ID UNPAD Bandung" : ""),
        section: (typeof item.segment_title === "string" && item.segment_title) || sourceDetails?.section || "",
      };
    }).filter((item: { url: unknown }) => typeof item.url === "string");
    return NextResponse.json({ answer: typeof data.answer === "string" ? data.answer : "Saya belum dapat menyusun jawaban. Silakan coba lagi.", sources, conversation_id: data.conversation_id || "" });
  } catch (error) {
    const timedOut = error instanceof Error && error.name === "AbortError";
    return NextResponse.json({ error: timedOut ? "Permintaan terlalu lama. Silakan coba lagi." : "Koneksi ke layanan AI gagal. Silakan coba lagi." }, { status: 504 });
  } finally { clearTimeout(timeout); }
}
