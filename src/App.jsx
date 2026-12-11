import { useEffect, useMemo, useState } from "react";
import {
  Activity, ArrowUpRight, Search, ShieldCheck, Radar, ScanSearch,
  Workflow, Network, Menu, X, LockKeyhole, Plus, Trash2, ExternalLink,
  FileText, CircleHelp, CheckCircle2, AlertTriangle, Database, Copy
} from "lucide-react";

const modules = [
  { id:"unyi", name:"UNYI", full:"Universal Intelligence Engine", description:"Herkese açık ve izinli kaynaklardan gelen bulguları tek araştırma alanında düzenle.", icon:Radar, status:"İlk araçlar hazır" },
  { id:"blindspot", name:"Blindspot Finder", full:"Investigation Gap Analysis", description:"Araştırma notlarındaki eksik kanıtları, doğrulama ihtiyaçlarını ve açık soruları belirle.", icon:ScanSearch, status:"İlk araçlar hazır" },
  { id:"auto", name:"Auto Investigation", full:"Automated Research Workflow", description:"Bir kurum, proje veya dijital varlık için düzenli araştırma planı ve rapor taslağı oluştur.", icon:Workflow, status:"İlk araçlar hazır" },
  { id:"username", name:"Username Search", full:"Public Profile Discovery", description:"Kendi markana veya yetkili olduğun kuruma ait kullanıcı adlarının herkese açık profil bağlantılarını hazırla.", icon:Search, status:"İlk araçlar hazır" },
  { id:"core", name:"FRENZ Core", full:"Automation · Search · Analytics", description:"Araştırma kayıtlarını düzenle ve temel analiz özetleri oluştur.", icon:Network, status:"İlk araçlar hazır" },
];

const platforms = [
  { id:"github", label:"GitHub", url:"https://github.com/" },
  { id:"x", label:"X", url:"https://x.com/" },
  { id:"instagram", label:"Instagram", url:"https://www.instagram.com/" },
  { id:"tiktok", label:"TikTok", url:"https://www.tiktok.com/@" },
  { id:"youtube", label:"YouTube", url:"https://www.youtube.com/@" },
  { id:"reddit", label:"Reddit", url:"https://www.reddit.com/user/" },
  { id:"telegram", label:"Telegram", url:"https://t.me/" },
];

function App() {
  const [active, setActive] = useState("overview");
  const [menuOpen, setMenuOpen] = useState(false);
  const [records, setRecords] = useState(() => {
    try {
      const saved = localStorage.getItem("frenz-osint-records");
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem("frenz-osint-records", JSON.stringify(records));
    } catch {
      // Storage may be unavailable or full; the current session still works.
    }
  }, [records]);
  const selected = modules.find((item) => item.id === active);
  const navigate = (id) => { setActive(id); setMenuOpen(false); };

  const addRecord = (record) => setRecords((old) => [{ ...record, id: crypto.randomUUID(), addedAt: new Date().toISOString() }, ...old]);
  const removeRecord = (id) => setRecords((old) => old.filter((item) => item.id !== id));

  return (
    <div className="app-shell">
      <aside className={`sidebar ${menuOpen ? "open" : ""}`}>
        <div className="brand">
          <div className="brand-mark">FG</div>
          <div><strong>FRENZ GRAND</strong><span>OSINT WORKSPACE</span></div>
          <button className="icon-button close-menu" onClick={() => setMenuOpen(false)} aria-label="Menüyü kapat"><X size={19} /></button>
        </div>
        <div className="side-label">ÇALIŞMA ALANI</div>
        <button className={`nav-item ${active === "overview" ? "active" : ""}`} onClick={() => navigate("overview")}><Activity size={18} /> Genel Bakış</button>
        <div className="side-label module-label">MODÜLLER</div>
        {modules.map((item) => { const Icon = item.icon; return <button key={item.id} className={`nav-item ${active === item.id ? "active" : ""}`} onClick={() => navigate(item.id)}><Icon size={18} /> <span>{item.name}</span></button>; })}
        <div className="sidebar-bottom">
          <div className="safe-note"><ShieldCheck size={17} /><span>Public-source research<br />Yetkili kullanım</span></div>
          <span className="version">FOUNDATION BUILD · 0.2.0</span>
        </div>
      </aside>
      {menuOpen && <button className="scrim" onClick={() => setMenuOpen(false)} aria-label="Menüyü kapat" />}
      <main className="main-area">
        <header className="topbar">
          <button className="icon-button mobile-menu" onClick={() => setMenuOpen(true)} aria-label="Menüyü aç"><Menu size={21} /></button>
          <div className="breadcrumb">FRENZ GRAND OSINT <span>/</span> {selected ? selected.name : "OVERVIEW"}</div>
          <div className="top-status"><span className="status-dot" /> FOUNDATION ONLINE</div>
        </header>
        {selected ? (
          <section className="content">
            <button className="back-link" onClick={() => navigate("overview")}>← Genel bakış</button>
            <div className="module-hero">
              <div className="module-icon"><selected.icon size={27} /></div>
              <div><div className="eyebrow">FRENZ MODULE</div><h1>{selected.name}</h1><p className="module-full">{selected.full}</p></div>
              <span className="planned-pill ready-pill">{selected.status}</span>
            </div>
            {active === "unyi" && <UNYI records={records} addRecord={addRecord} removeRecord={removeRecord} />}
            {active === "blindspot" && <Blindspot />}
            {active === "auto" && <AutoInvestigation />}
            {active === "username" && <UsernameSearch />}
            {active === "core" && <FrenzCore records={records} />}
          </section>
        ) : (
          <section className="content">
            <div className="hero">
              <div className="eyebrow"><span className="eyebrow-line" /> INTELLIGENCE RESEARCH PLATFORM</div>
              <h1>Research deeper.<br /><em>See the bigger picture.</em></h1>
              <p>Herkese açık kaynaklarla araştırma, ilişkilendirme ve analiz için bağımsız çalışma alanı.</p>
              <div className="hero-tags"><span><ShieldCheck size={14} /> Yetkili kullanım</span><span><Activity size={14} /> Modüler mimari</span><span><LockKeyhole size={14} /> Kontrollü veri</span></div>
            </div>
            <div className="section-heading"><div><div className="eyebrow">YOUR TOOLKIT</div><h2>Çalışma modülleri</h2></div><span className="module-count">05 MODULES</span></div>
            <div className="module-grid">
              {modules.map((item, index) => { const Icon = item.icon; return <button className="module-card" key={item.id} onClick={() => navigate(item.id)}>
                <div className="card-top"><div className="card-icon"><Icon size={20} /></div><ArrowUpRight size={17} className="card-arrow" /></div>
                <div className="card-index">0{index + 1} / MODULE</div><h3>{item.name}</h3><div className="card-full">{item.full}</div><p>{item.description}</p>
                <div className="card-footer"><span className="planned-dot ready-dot" /> {item.status}</div>
              </button>; })}
            </div>
            <div className="bottom-note"><ShieldCheck size={17} /><span>Bu sürümde araçların yerel iş akışları çalışır. Harici kaynak taraması, otomasyon sunucusu ve kalıcı veritabanı henüz bağlanmadı.</span></div>
          </section>
        )}
      </main>
    </div>
  );
}

function Panel({ title, icon: Icon = FileText, children }) {
  return <div className="panel tool-panel"><div className="tool-title"><Icon size={18} /><h2>{title}</h2></div>{children}</div>;
}
function Field({ label, value, onChange, placeholder, multiline = false }) {
  return <label className="field"><span>{label}</span>{multiline ? <textarea value={value} onChange={(e)=>onChange(e.target.value)} placeholder={placeholder} rows={4} /> : <input value={value} onChange={(e)=>onChange(e.target.value)} placeholder={placeholder} />}</label>;
}
function Notice({ children, warning = false }) {
  return <div className={`notice ${warning ? "notice-warning" : ""}`}><LockKeyhole size={17} /><span>{children}</span></div>;
}
function UNYI({ records, addRecord, removeRecord }) {
  const [url, setUrl] = useState("");
  const [note, setNote] = useState("");
  const [sourceType, setSourceType] = useState("Web sayfası");
  const [error, setError] = useState("");
  const submit = () => {
    let parsed;
    try { parsed = new URL(url); } catch { setError("Geçerli ve tam bir URL gir. Örnek: https://example.org"); return; }
    if (!["http:", "https:"].includes(parsed.protocol)) { setError("Yalnızca HTTP veya HTTPS kaynakları eklenebilir."); return; }
    addRecord({ url: parsed.href, host: parsed.hostname, note: note.trim(), sourceType, module: "UNYI" });
    setUrl(""); setNote(""); setError("");
  };
  return <>
    <Panel title="Kaynak ve bulgu kaydı" icon={Radar}>
      <p className="tool-intro">Araştırmanda kullanmaya yetkili olduğun herkese açık bir kaynağı ve bu kaynaktan çıkardığın notu kaydet.</p>
      <Field label="Kaynak URL'si" value={url} onChange={setUrl} placeholder="https://example.org/report" />
      <label className="field"><span>Kaynak türü</span><select value={sourceType} onChange={(e)=>setSourceType(e.target.value)}><option>Web sayfası</option><option>Resmî belge</option><option>Teknik dokümantasyon</option><option>Haber / rapor</option><option>Diğer</option></select></label>
      <Field label="Bulgu / not" value={note} onChange={setNote} placeholder="Kaynağın hangi bilgiyi desteklediğini yaz..." multiline />
      {error && <p className="form-error">{error}</p>}
      <button className="primary-button" onClick={submit}><Plus size={16}/> Kaynağı kaydet</button>
    </Panel>
    <Panel title={`Araştırma kayıtları · ${records.length}`} icon={Database}>
      {records.length === 0 ? <Empty text="Henüz kaynak eklenmedi. İlk kaydını yukarıdan oluştur." /> : <div className="record-list">{records.map((r)=> <div className="record" key={r.id}><div className="record-main"><strong>{r.host}</strong><a href={r.url} target="_blank" rel="noreferrer">{r.url} <ExternalLink size={12}/></a><p>{r.note || "Not eklenmedi."}</p><small>{r.sourceType}</small></div><button className="icon-button danger-icon" onClick={()=>removeRecord(r.id)} aria-label="Kaydı sil"><Trash2 size={16}/></button></div>)}</div>}
    </Panel>
    <Notice>Bu sürüm kaynakları senin girdiğin şekilde kaydeder; URL'nin doğruluğunu, içeriğini veya iddiaları bağımsız olarak doğrulamaz. Kayıtlar şu an yalnızca sayfa açıkken bellekte tutulur; sayfa yenilenince silinir.</Notice>
  </>;
}
function Empty({ text }) { return <div className="empty-state"><CircleHelp size={20}/><span>{text}</span></div>; }

function Blindspot() {
  const [summary, setSummary] = useState("");
  const [checks, setChecks] = useState({ sources:false, dates:false, corroboration:false, counter:false, scope:false, confidence:false });
  const items = [
    ["sources","Her önemli iddia için kaynak bağlantısı eklendi"],
    ["dates","Kaynakların yayın / erişim tarihleri kontrol edildi"],
    ["corroboration","Önemli bulgular bağımsız kaynaklarla karşılaştırıldı"],
    ["counter","Çelişen veya alternatif açıklamalar arandı"],
    ["scope","Araştırmanın kapsamı ve sınırları açıklandı"],
    ["confidence","Kesin bilgi ile varsayım birbirinden ayrıldı"],
  ];
  const missing = items.filter(([id])=>!checks[id]);
  return <>
    <Panel title="Araştırma boşluğu analizi" icon={ScanSearch}>
      <p className="tool-intro">Araştırma özetini gir ve kontrol listesini işaretle. Araç, eksik kalan doğrulama adımlarını belirler.</p>
      <Field label="Araştırma özeti" value={summary} onChange={setSummary} placeholder="Araştırmanın amacı, bulgular ve ulaşılan sonuçlar..." multiline />
      <div className="check-list">{items.map(([id,label])=><label className="check-row" key={id}><input type="checkbox" checked={checks[id]} onChange={(e)=>setChecks(old=>({...old,[id]:e.target.checked}))}/><span>{label}</span></label>)}</div>
      <div className="analysis-result"><div><strong>{missing.length}</strong><span>kontrol adımı eksik</span></div><div><strong>{items.length-missing.length}/{items.length}</strong><span>kontrol tamamlandı</span></div></div>
      {summary.trim() && <div className="result-box"><strong>Önerilen sonraki adımlar</strong>{missing.length ? <ul>{missing.map(([id,label])=><li key={id}>{label}</li>)}</ul> : <p>Kontrol listesindeki tüm adımlar işaretlendi. Bu, araştırmanın kesin veya eksiksiz olduğu anlamına gelmez; bulguları ayrıca değerlendir.</p>}</div>}
    </Panel>
    <Notice>Blindspot Finder bu sürümde verdiğin özete ve kontrol listesine göre çalışır; dış kaynakları otomatik taramaz ve araştırmanın doğruluğunu garanti etmez.</Notice>
  </>;
}
function AutoInvestigation() {
  const [subject,setSubject]=useState("");
  const [kind,setKind]=useState("Kurum / kuruluş");
  const [goal,setGoal]=useState("Genel açık kaynak araştırması");
  const [plan,setPlan]=useState(null);
  const steps = ["Araştırma kapsamını ve yetki sınırını yazılı olarak belirle","Kurumun / projenin resmî web sitesi ve yayınlarını incele","Kamuya açık teknik ve dokümantasyon kaynaklarını topla","Bulguları kaynak URL'si ve tarih bilgisiyle kaydet","Önemli iddiaları bağımsız kaynaklarla çapraz kontrol et","Belirsizlikleri, kapsam dışı alanları ve sonuçları raporla"];
  const create = () => { if (!subject.trim()) return; setPlan({subject:subject.trim(),kind,goal,steps}); };
  return <>
    <Panel title="Araştırma planlayıcı" icon={Workflow}>
      <p className="tool-intro">Kurum, proje veya sana ait / değerlendirme iznin bulunan dijital varlık için adım adım açık kaynak araştırma planı oluştur.</p>
      <Field label="Araştırma konusu" value={subject} onChange={setSubject} placeholder="Örn. FRENZ SOFTWARE" />
      <label className="field"><span>Konu türü</span><select value={kind} onChange={(e)=>setKind(e.target.value)}><option>Kurum / kuruluş</option><option>Proje / ürün</option><option>Kendi dijital varlığım</option><option>Resmî kamu verisi</option></select></label>
      <label className="field"><span>Araştırma hedefi</span><select value={goal} onChange={(e)=>setGoal(e.target.value)}><option>Genel açık kaynak araştırması</option><option>Dijital ayak izi ve resmî varlık envanteri</option><option>Güvenlik duruşu (izinli varlıklar)</option><option>Kaynak ve doküman incelemesi</option></select></label>
      <button className="primary-button" onClick={create} disabled={!subject.trim()}><Workflow size={16}/> Plan oluştur</button>
    </Panel>
    {plan && <Panel title="Oluşturulan araştırma planı" icon={FileText}><div className="plan-meta"><strong>{plan.subject}</strong><span>{plan.kind} · {plan.goal}</span></div><ol className="plan-list">{plan.steps.map((s,i)=><li key={i}>{s}</li>)}</ol><button className="secondary-button" onClick={()=>navigator.clipboard?.writeText(`FRENZ OSINT — Araştırma planı\nKonu: ${plan.subject}\nTür: ${plan.kind}\nHedef: ${plan.goal}\n\n${plan.steps.map((s,i)=>`${i+1}. ${s}`).join("\n")}`)}><Copy size={15}/> Planı kopyala</button></Panel>}
    <Notice>Bu araç şu an plan ve kontrol adımları üretir; web üzerinde otomatik gezinme veya veri toplama henüz etkin değil.</Notice>
  </>;
}
function UsernameSearch() {
  const [handle,setHandle]=useState("");
  const [confirmed,setConfirmed]=useState(false);
  const clean=handle.trim().replace(/^@/,"");
  const valid=/^[a-zA-Z0-9._-]{1,30}$/.test(clean);
  const links=useMemo(()=>platforms.map(p=>({...p,href:p.url+encodeURIComponent(clean)})),[clean]);
  return <>
    <Panel title="Herkese açık profil bağlantıları" icon={Search}>
      <p className="tool-intro">Yalnızca kendi kullanıcı adın veya yönetme / inceleme iznin bulunan marka ve kurum hesapları için kullan.</p>
      <Field label="Kullanıcı adı" value={handle} onChange={v=>{setHandle(v);setConfirmed(false);}} placeholder="ornek_kullanici" />
      <label className="check-row consent-row"><input type="checkbox" checked={confirmed} onChange={(e)=>setConfirmed(e.target.checked)}/><span>Bu hesabı aramak için yetkim var veya hesap bana / temsil ettiğim kuruma ait.</span></label>
      {!valid && handle.trim() && <p className="form-error">Kullanıcı adı 1–30 karakter olmalı; harf, rakam, nokta, alt çizgi veya tire kullan.</p>}
      <div className="profile-links">{links.map(p=><a className={`profile-link ${!valid||!confirmed?"disabled":""}`} key={p.id} href={valid&&confirmed?p.href:undefined} target="_blank" rel="noreferrer" onClick={e=>{if(!valid||!confirmed)e.preventDefault();}}><span>{p.label}</span><ExternalLink size={14}/></a>)}</div>
    </Panel>
    <Notice warning>Bu bağlantılar platformlarda arama yapmaz; yalnızca profil adresi adaylarını açar. Profilin varlığını doğrulamaz. Aynı kullanıcı adının farklı platformlarda bulunması aynı kişiye ait olduklarını kanıtlamaz. Özel kişileri takip etmek, kimlik tespiti veya kişisel bilgi toplamak için kullanma.</Notice>
  </>;
}
function FrenzCore({ records }) {
  const [text,setText]=useState("");
  const parsed=useMemo(()=>text.split("\n").map(s=>s.trim()).filter(Boolean).map(line=>{const [category="Belirtilmedi",status="İncelenecek",detail=""]=line.split("|").map(x=>x.trim());return {category,status,detail};}),[text]);
  const categories=useMemo(()=>Object.entries(parsed.reduce((a,r)=>(a[r.category]=(a[r.category]||0)+1,a),{})),[parsed]);
  const statuses=useMemo(()=>Object.entries(parsed.reduce((a,r)=>(a[r.status]=(a[r.status]||0)+1,a),{})),[parsed]);
  return <>
    <Panel title="Araştırma veri özeti" icon={Network}>
      <p className="tool-intro">Her satıra kategori | durum | kısa not biçiminde bir kayıt gir. FRENZ Core temel sayım ve dağılım özeti çıkarır.</p>
      <Field label="Kayıtlar" value={text} onChange={setText} placeholder={"Domain | İncelendi | Resmî site\nDoküman | Doğrulanacak | Güvenlik politikası\nRapor | Bekliyor | Yıllık rapor"} multiline />
      <div className="core-stats"><div><strong>{parsed.length}</strong><span>Toplam kayıt</span></div><div><strong>{categories.length}</strong><span>Kategori</span></div><div><strong>{records.length}</strong><span>UNYI kaynak kaydı</span></div></div>
      {parsed.length>0 && <div className="core-columns"><div><strong>Kategoriler</strong>{categories.map(([k,v])=><p key={k}>{k}<b>{v}</b></p>)}</div><div><strong>Durumlar</strong>{statuses.map(([k,v])=><p key={k}>{k}<b>{v}</b></p>)}</div></div>}
    </Panel>
    <Notice>Bu, tarayıcı içinde çalışan hafif bir analiz önizlemesidir. n8n, Elasticsearch ve Kibana sunucularına henüz bağlanmadı; veriler kalıcı olarak saklanmaz.</Notice>
  </>;
}

export default App;
