import { useState } from "react";
import {
  Activity, ArrowUpRight, Search, ShieldCheck, Radar,
  ScanSearch, Workflow, Network, Menu, X, LockKeyhole
} from "lucide-react";

const modules = [
  {
    id: "unyi",
    name: "UNYI",
    full: "Universal Intelligence Engine",
    description: "Public kaynaklardan gelen bulguları tek bir araştırma akışında birleştirmek için ana motor.",
    icon: Radar,
    status: "Planlandı",
  },
  {
    id: "blindspot",
    name: "Blindspot Finder",
    full: "Investigation Gap Analysis",
    description: "Araştırmadaki eksik alanları, doğrulanmamış noktaları ve kaynak boşluklarını görünür kılmak.",
    icon: ScanSearch,
    status: "Planlandı",
  },
  {
    id: "auto",
    name: "Auto Investigation",
    full: "Automated Research Workflow",
    description: "Yetkili ve herkese açık kaynaklarla araştırma planı ve rapor taslağı oluşturmak.",
    icon: Workflow,
    status: "Planlandı",
  },
  {
    id: "username",
    name: "Username Search",
    full: "Public Profile Discovery",
    description: "Girilen kullanıcı adının desteklenen platformlardaki herkese açık eşleşmelerini aramak.",
    icon: Search,
    status: "Planlandı",
  },
  {
    id: "core",
    name: "FRENZ Core",
    full: "Automation · Search · Analytics",
    description: "Otomasyon, indekslenmiş arama ve analiz altyapısını tek merkezde toplamak.",
    icon: Network,
    status: "Planlandı",
  },
];

function App() {
  const [active, setActive] = useState("overview");
  const [menuOpen, setMenuOpen] = useState(false);
  const selected = modules.find((item) => item.id === active);

  const navigate = (id) => {
    setActive(id);
    setMenuOpen(false);
  };

  return (
    <div className="app-shell">
      <aside className={`sidebar ${menuOpen ? "open" : ""}`}>
        <div className="brand">
          <div className="brand-mark">FG</div>
          <div><strong>FRENZ GRAND</strong><span>OSINT WORKSPACE</span></div>
          <button className="icon-button close-menu" onClick={() => setMenuOpen(false)} aria-label="Menüyü kapat"><X size={19} /></button>
        </div>
        <div className="side-label">ÇALIŞMA ALANI</div>
        <button className={`nav-item ${active === "overview" ? "active" : ""}`} onClick={() => navigate("overview")}>
          <Activity size={18} /> Genel Bakış
        </button>
        <div className="side-label module-label">MODÜLLER</div>
        {modules.map((item) => {
          const Icon = item.icon;
          return (
            <button key={item.id} className={`nav-item ${active === item.id ? "active" : ""}`} onClick={() => navigate(item.id)}>
              <Icon size={18} /> <span>{item.name}</span>
            </button>
          );
        })}
        <div className="sidebar-bottom">
          <div className="safe-note"><ShieldCheck size={17} /><span>Public-source research<br />Yetkili kullanım</span></div>
          <span className="version">FOUNDATION BUILD · 0.1.0</span>
        </div>
      </aside>

      {menuOpen && <button className="scrim" onClick={() => setMenuOpen(false)} aria-label="Menüyü kapat" />}

      <main className="main-area">
        <header className="topbar">
          <button className="icon-button mobile-menu" onClick={() => setMenuOpen(true)} aria-label="Menüyü aç"><Menu size={21} /></button>
          <div className="breadcrumb">FRENZ GRAND OSINT <span>/</span> {selected ? selected.name : "OVERVIEW"}</div>
          <div className="top-status"><span className="status-dot" /> SYSTEM FOUNDATION</div>
        </header>

        {selected ? (
          <section className="content">
            <button className="back-link" onClick={() => navigate("overview")}>← Genel bakış</button>
            <div className="module-hero">
              <div className="module-icon"><selected.icon size={27} /></div>
              <div>
                <div className="eyebrow">FRENZ MODULE</div>
                <h1>{selected.name}</h1>
                <p className="module-full">{selected.full}</p>
              </div>
              <span className="planned-pill">{selected.status}</span>
            </div>
            <div className="panel module-panel">
              <h2>Modül alanı</h2>
              <p>{selected.description}</p>
              <div className="notice"><LockKeyhole size={18} /><span>Bu ekran başlangıç arayüzüdür. Gerçek veri kaynakları ve backend bağlantıları henüz kurulmadı; sonuç üretiliyormuş gibi gösterilmez.</span></div>
            </div>
          </section>
        ) : (
          <section className="content">
            <div className="hero">
              <div className="eyebrow"><span className="eyebrow-line" /> INTELLIGENCE RESEARCH PLATFORM</div>
              <h1>Research deeper.<br /><em>See the bigger picture.</em></h1>
              <p>Herkese açık kaynaklarla araştırma, ilişkilendirme ve analiz için bağımsız çalışma alanı.</p>
              <div className="hero-tags"><span><ShieldCheck size={14} /> Yetkili kullanım</span><span><Activity size={14} /> Modüler mimari</span><span><LockKeyhole size={14} /> Kontrollü veri</span></div>
            </div>

            <div className="section-heading">
              <div><div className="eyebrow">YOUR TOOLKIT</div><h2>Çalışma modülleri</h2></div>
              <span className="module-count">05 MODULES</span>
            </div>

            <div className="module-grid">
              {modules.map((item, index) => {
                const Icon = item.icon;
                return (
                  <button className="module-card" key={item.id} onClick={() => navigate(item.id)}>
                    <div className="card-top"><div className="card-icon"><Icon size={20} /></div><ArrowUpRight size={17} className="card-arrow" /></div>
                    <div className="card-index">0{index + 1} / MODULE</div>
                    <h3>{item.name}</h3>
                    <div className="card-full">{item.full}</div>
                    <p>{item.description}</p>
                    <div className="card-footer"><span className="planned-dot" /> {item.status}</div>
                  </button>
                );
              })}
            </div>
            <div className="bottom-note"><ShieldCheck size={17} /><span>FRENZ GRAND OSINT, kamuya açık ve kullanımına izin verilen kaynaklarla çalışacak şekilde tasarlanmaktadır.</span></div>
          </section>
        )}
      </main>
    </div>
  );
}

export default App;
