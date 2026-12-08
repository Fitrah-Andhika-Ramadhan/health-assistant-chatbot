"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";

type Source = { title: string; url: string; publisher?: string; section?: string };
type Message = { role: "assistant" | "user"; content: string; sources?: Source[]; error?: boolean; urgent?: boolean };
type AnswerBlock =
  | { kind: "paragraph"; text: string }
  | { kind: "heading"; level: number; text: string }
  | { kind: "unordered-list" | "ordered-list"; items: string[] };
const suggestions = ["Bagaimana cara menjaga kualitas tidur?", "Apa manfaat aktivitas fisik rutin?", "Bagaimana mencegah demam berdarah di rumah?"];

function renderInlineMarkdown(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|__[^_]+__|\*[^*\n]+\*)/g).filter(Boolean).map((part, index) => {
    if (/^\*\*[\s\S]+\*\*$/.test(part)) return <strong key={index}>{part.slice(2, -2)}</strong>;
    if (/^__[\s\S]+__$/.test(part)) return <strong key={index}>{part.slice(2, -2)}</strong>;
    if (/^\*[^*\n]+\*$/.test(part)) return <em key={index}>{part.slice(1, -1)}</em>;
    return part;
  });
}

function FormattedAnswer({ content }: { content: string }) {
  const blocks: AnswerBlock[] = [];
  let paragraph: string[] = [];
  let listKind: "unordered-list" | "ordered-list" | null = null;
  let listItems: string[] = [];

  const flushParagraph = () => {
    if (paragraph.length) blocks.push({ kind: "paragraph", text: paragraph.join(" ") });
    paragraph = [];
  };
  const flushList = () => {
    if (listKind && listItems.length) blocks.push({ kind: listKind, items: listItems });
    listKind = null;
    listItems = [];
  };

  for (const rawLine of content.replace(/\r\n?/g, "\n").split("\n")) {
    const line = rawLine.trim();
    if (!line) {
      flushList();
      flushParagraph();
      continue;
    }

    const heading = line.match(/^(#{1,3})\s+(.+)$/);
    if (heading) {
      flushList();
      flushParagraph();
      blocks.push({ kind: "heading", level: heading[1].length, text: heading[2] });
      continue;
    }

    const unordered = line.match(/^[-*+]\s+(.+)$/);
    const ordered = line.match(/^\d+[.)]\s+(.+)$/);
    if (unordered || ordered) {
      flushParagraph();
      const nextKind = ordered ? "ordered-list" : "unordered-list";
      if (listKind && listKind !== nextKind) flushList();
      listKind = nextKind;
      listItems.push((ordered || unordered)![1]);
      continue;
    }

    flushList();
    paragraph.push(line);
  }
  flushList();
  flushParagraph();

  return <div className="formatted-answer">{blocks.map((block, index) => {
    if (block.kind === "paragraph") return <p key={index}>{renderInlineMarkdown(block.text)}</p>;
    if (block.kind === "heading") {
      const Heading = block.level === 1 ? "h3" : block.level === 2 ? "h4" : "h5";
      return <Heading key={index}>{renderInlineMarkdown(block.text)}</Heading>;
    }
    const List = block.kind === "unordered-list" ? "ul" : "ol";
    return <List key={index}>{block.items.map((item, itemIndex) => <li key={itemIndex}>{renderInlineMarkdown(item)}</li>)}</List>;
  })}</div>;
}

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [conversationId, setConversationId] = useState("");
  const [visitorId, setVisitorId] = useState("");
  const [copied, setCopied] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let id = window.sessionStorage.getItem("health-assistant-session");
    if (!id) { id = window.crypto.randomUUID(); window.sessionStorage.setItem("health-assistant-session", id); }
    setVisitorId(id);
  }, []);
  useEffect(() => { if (isChatOpen) bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, loading, isChatOpen]);

  async function send(text = input) {
    const query = text.trim();
    if (!query || loading) return;
    setIsChatOpen(true); setInput(""); setMessages((items) => [...items, { role: "user", content: query }]); setLoading(true);
    try {
      const response = await fetch("/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ query, conversation_id: conversationId, visitor_id: visitorId || window.crypto.randomUUID() }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Terjadi kendala. Coba lagi.");
      if (data.conversation_id) setConversationId(data.conversation_id);
      setMessages((items) => [...items, { role: "assistant", content: data.answer, sources: data.sources || [], urgent: data.urgent }]);
    } catch (error) { setMessages((items) => [...items, { role: "assistant", content: error instanceof Error ? error.message : "Koneksi bermasalah. Silakan coba lagi.", error: true }]); }
    finally { setLoading(false); }
  }
  function submit(event: FormEvent) { event.preventDefault(); void send(); }

  return <main className="landing-shell">
    <header className="landing-nav">
      <a className="landing-brand" href="#top"><span className="brand-mark"><CrossIcon /></span><span>health<span className="brand-light">assistant</span></span></a>
      <nav><a href="#tentang">Tentang</a><a href="#cara-kerja">Cara kerja</a><a href="#keamanan">Keamanan</a></nav>
      <button className="nav-cta" onClick={() => setIsChatOpen(true)}>Tanya asisten <ArrowIcon /></button>
    </header>

    <section className="landing-hero" id="top">
      <div className="hero-copy">
        <div className="hero-kicker"><span className="kicker-dot" /> TEMAN SEHAT DIGITALMU</div>
        <h1>Informasi sehat,<br /><em>lebih mudah</em><br />dipahami.</h1>
        <p>Temukan jawaban seputar kesehatan dengan bahasa yang jelas dan sumber yang bisa ditelusuri. Mulai dari pertanyaan sederhana, kapan saja.</p>
        <div className="hero-actions"><button className="primary-cta" onClick={() => setIsChatOpen(true)}>Mulai bertanya <ArrowIcon /></button><a className="text-cta" href="#cara-kerja">Kenali layanan <span>↓</span></a></div>
        <div className="hero-trust"><span className="trust-icon"><ShieldIcon /></span><span>Informasi edukatif dari sumber kesehatan tepercaya</span></div>
      </div>
      <div className="hero-art" aria-hidden="true">
        <div className="art-orbit orbit-one"/><div className="art-orbit orbit-two"/>
        <div className="art-sun"><span className="sun-cross">+</span></div>
        <div className="art-leaf leaf-left"><LeafIcon /></div><div className="art-leaf leaf-right"><LeafIcon /></div>
        <div className="art-note note-top"><span className="note-icon"><ShieldIcon /></span><span><b>Lebih terarah</b><small>Dengan referensi sumber</small></span></div>
        <div className="art-note note-bottom"><span className="note-dot"/><span><b>Bahasa yang mudah</b><small>Untuk semua orang</small></span></div>
        <div className="hero-caption">Ruang aman untuk mulai mencari tahu.</div>
      </div>
    </section>

    <div className="trust-strip"><span>DIRANCANG UNTUK INFORMASI KESEHATAN UMUM</span><i/><span>SUMBER DIKURASI</span><i/><span>BAHASA INDONESIA</span><i/><span>AKSES MUDAH</span></div>

    <section className="about-section" id="tentang">
      <div className="section-heading"><div className="section-kicker">MULAI DENGAN TENANG</div><h2>Tanya tanpa harus<br />tahu harus mulai dari mana.</h2></div>
      <div className="about-copy"><p>Informasi kesehatan sering terasa rumit. Health Assistant membantu mengubah pertanyaanmu menjadi penjelasan yang terstruktur dan lebih mudah dipahami.</p><button className="inline-link" onClick={() => setIsChatOpen(true)}>Coba tanyakan sesuatu <ArrowIcon /></button></div>
    </section>

    <section className="feature-section" id="cara-kerja">
      <div className="feature-intro"><div className="section-kicker">DIBUAT UNTUK MEMBANTU</div><h2>Jawaban yang terasa<br />lebih dekat.</h2><p>Gunakan percakapan alami untuk mengeksplorasi informasi kesehatan, satu pertanyaan dalam satu waktu.</p></div>
      <div className="feature-grid">
        <article className="feature-card"><span className="feature-number">01</span><div className="feature-icon mint"><ChatIcon /></div><h3>Tanya dengan bahasamu</h3><p>Tidak perlu istilah medis. Ajukan pertanyaan sehari-hari dan lanjutkan percakapan sesuai rasa ingin tahumu.</p></article>
        <article className="feature-card"><span className="feature-number">02</span><div className="feature-icon peach"><BookIcon /></div><h3>Telusuri sumbernya</h3><p>Referensi ditampilkan ketika tersedia, supaya kamu tahu dari mana informasi itu berasal.</p></article>
        <article className="feature-card"><span className="feature-number">03</span><div className="feature-icon blue"><ShieldIcon /></div><h3>Pahami batasannya</h3><p>Informasi bersifat edukatif. Untuk kondisi pribadi, tenaga kesehatan tetap menjadi tempat bertanya.</p></article>
      </div>
    </section>

    <section className="safety-section" id="keamanan"><div className="safety-mark"><ShieldIcon /></div><div><div className="section-kicker">KESEHATAN PERLU KEHATI-HATIAN</div><h2>Teman mencari tahu,<br />bukan pengganti tenaga kesehatan.</h2><p>Health Assistant tidak memberikan diagnosis, resep, dosis obat, atau keputusan klinis. Untuk kondisi darurat, segera hubungi layanan darurat atau kunjungi IGD terdekat.</p></div><button className="safety-cta" onClick={() => setIsChatOpen(true)}>Mulai percakapan <ArrowIcon /></button></section>

    <footer className="landing-footer"><a className="landing-brand" href="#top"><span className="brand-mark"><CrossIcon /></span><span>health<span className="brand-light">assistant</span></span></a><span>Informasi kesehatan yang lebih mudah dipahami.</span><a href="/privasi">Privasi &amp; penggunaan</a><small>© 2026 Health Assistant</small></footer>

    <div className={`chat-launcher-wrap ${isChatOpen ? "is-hidden" : ""}`}>
      <button className="chat-teaser" onClick={() => setIsChatOpen(true)} aria-label="Buka chat Health Assistant"><span className="teaser-avatar"><CrossIcon /></span><span className="teaser-copy"><b>Ada yang ingin ditanyakan?</b><small>Health Assistant siap membantu</small></span><span className="teaser-arrow">↗</span></button>
      <button className="chat-launcher" onClick={() => setIsChatOpen(true)} aria-label="Buka chat"><ChatIcon /><span className="launcher-online"/></button>
    </div>

    {isChatOpen && <section className="chat-panel" role="dialog" aria-label="Chat Health Assistant">
      <header className="chat-panel-header"><div className="chat-head-mark"><CrossIcon /></div><div className="chat-head-copy"><b>Health Assistant</b><span><i/> Siap membantu</span></div><button className="chat-new" onClick={() => { setMessages([]); setConversationId(""); setInput(""); }} aria-label="Percakapan baru">＋</button><button className="chat-close" onClick={() => setIsChatOpen(false)} aria-label="Tutup chat">×</button></header>
      <div className="chat-panel-body">
        {messages.length === 0 ? <div className="chat-welcome"><div className="chat-welcome-badge"><SparkleIcon /></div><h2>Halo! Ada yang ingin<br/>kamu ketahui?</h2><p>Tanyakan hal seputar kesehatan. Saya bantu jelaskan dengan sederhana.</p><div className="chat-suggestions-label">COBA TANYAKAN</div><div className="chat-suggestions">{suggestions.map((s) => <button key={s} onClick={() => void send(s)}>{s}<span>↗</span></button>)}</div></div> : <div className="conversation">{messages.map((message, i) => <article key={i} className={`message ${message.role}`}>
          {message.role === "assistant" && <div className="message-logo"><CrossIcon /></div>}
          <div className="message-body"><div className="message-name">{message.role === "assistant" ? "Health Assistant" : "Kamu"}</div><div className={`bubble ${message.error ? "error-bubble" : ""} ${message.urgent ? "urgent-bubble" : ""} ${message.role === "assistant" && !message.error ? "formatted-answer" : ""}`}>{message.role === "assistant" && !message.error ? <FormattedAnswer content={message.content} /> : message.content}</div>
            {message.sources && message.sources.length > 0 && <div className="sources"><div className="sources-title"><span><BookIcon /> SUMBER INFORMASI</span><span className="verified">● Dari basis pengetahuan</span></div><div className="source-list">{message.sources.map((source, n) => <a key={n} className="source-card" href={source.url || undefined} target={source.url ? "_blank" : undefined} rel="noreferrer"><span className="source-symbol"><BookIcon /></span><span className="source-info"><b>{String(source.title)}</b><small>{String(source.publisher || source.section || "Referensi kesehatan")}</small></span><span className="external">↗</span></a>)}</div></div>}
            {message.role === "assistant" && !message.error && <div className="message-actions"><button onClick={() => { void navigator.clipboard?.writeText(message.content).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500); }); }}><CopyIcon /> {copied ? "Tersalin" : "Salin"}</button><span>Informasi edukatif</span></div>}
          </div>
        </article>)}{loading && <div className="message assistant"><div className="message-logo"><CrossIcon /></div><div className="message-body"><div className="message-name">Health Assistant</div><div className="bubble typing"><i/><i/><i/><span>Mencari informasi…</span></div></div></div>}<div ref={bottomRef}/></div>}
      </div>
      <div className="chat-composer-wrap"><form className="composer" onSubmit={submit}><textarea value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void send(); } }} placeholder="Tulis pertanyaanmu…" rows={1} maxLength={2000} aria-label="Tulis pertanyaan kesehatan"/><div className="composer-foot"><span><span className="lock-small"><LockIcon/></span> Hindari data pribadi</span><button className="send-button" type="submit" disabled={!input.trim() || loading} aria-label="Kirim pertanyaan"><SendIcon/></button></div></form><p className="chat-disclaimer">Informasi umum, bukan diagnosis atau saran pengobatan.</p><a className="chat-privacy" href="/privasi">Privasi &amp; penggunaan</a></div>
    </section>}
  </main>;
}

function CrossIcon() { return <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6V3Z" fill="currentColor"/></svg>; }
function ChatIcon() { return <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M4 4.5h12a1.5 1.5 0 0 1 1.5 1.5v7a1.5 1.5 0 0 1-1.5 1.5h-6L6 17v-2.5H4A1.5 1.5 0 0 1 2.5 13V6A1.5 1.5 0 0 1 4 4.5Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"/></svg>; }
function ShieldIcon() { return <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M10 2.5 16 5v4.4c0 3.7-2.4 6.4-6 8.1-3.6-1.7-6-4.4-6-8.1V5l6-2.5Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"/><path d="m7.5 10 1.7 1.7 3.5-3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>; }
function LockIcon() { return <svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><rect x="3" y="7" width="10" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.3"/><path d="M5.5 7V4.8a2.5 2.5 0 0 1 5 0V7" stroke="currentColor" strokeWidth="1.3"/></svg>; }
function BookIcon() { return <svg viewBox="0 0 18 18" fill="none" aria-hidden="true"><path d="M3 3.5h7.5A2.5 2.5 0 0 1 13 6v8.5H5.5A2.5 2.5 0 0 0 3 17V3.5Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round"/><path d="M13 14.5h2V6a2.5 2.5 0 0 0-2-2.45" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round"/></svg>; }
function CopyIcon() { return <svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><rect x="5.5" y="2.5" width="8" height="10" rx="1.5" stroke="currentColor" strokeWidth="1.3"/><path d="M10.5 12.5v1H4A1.5 1.5 0 0 1 2.5 12V5.5h1" stroke="currentColor" strokeWidth="1.3"/></svg>; }
function SendIcon() { return <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="m3 9 13-6-5.8 14-2.1-5.9L3 9Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round"/><path d="m8.1 11.1 3.7-3.7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/></svg>; }
function ArrowIcon() { return <svg viewBox="0 0 18 18" fill="none" aria-hidden="true"><path d="M3.5 9h10m-4-4 4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>; }
function LeafIcon() { return <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M16.5 3.5c-7.5 0-12 3.3-12 8.2 0 2.5 1.7 4.3 4.2 4.3 5.5 0 7.8-6 7.8-12.5Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"/><path d="M4.5 16c2-3.2 4.5-5.3 8-7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg>; }
function SparkleIcon() { return <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M10 2.5 11.8 8l5.7 2-5.7 1.9L10 17.5 8 11.9 2.5 10l5.6-2L10 2.5Z" fill="currentColor"/><path d="m15.8 2 .7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7.7-2Z" fill="currentColor"/></svg>; }
