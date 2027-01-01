import AdminPanel from "./AdminPanel.jsx";
import { useEffect, useMemo, useState } from "react";
import {
  Activity, ArrowUpRight, Search, ShieldCheck, Radar, ScanSearch,
  Workflow, Network, Menu, X, LockKeyhole, Plus, Trash2, ExternalLink,
  FileText, CircleHelp, Database, Copy, Download, CheckCircle2, Clock3,
  Filter, Link2, ClipboardList
} from "lucide-react";

const modules = [
  { id:"unyi", name:"UNYI", full:"Universal Intelligence Engine", description:"İzinli açık kaynak bulgularını tek yerde kaydet, sınıflandır ve değerlendir.", icon:Radar, status:"Aktif · Rehberli" },
  { id:"blindspot", name:"Blindspot Finder", full:"Investigation Gap Analysis", description:"Kanıt boşluklarını, doğrulama ihtiyaçlarını ve araştırma risklerini takip et.", icon:ScanSearch, status:"Aktif · Rehberli" },
  { id:"auto", name:"Auto Investigation", full:"Guided Research Workflow", description:"Açık kaynaklarda otomatik ara, bulguları doğrulama için kaydet ve araştırma planını izle.", icon:Workflow, status:"Aktif · Rehberli" },
  { id:"username", name:"Username Search", full:"Authorized Public Profile Discovery", description:"Kendi veya yetkili olduğun kurum hesapları için herkese açık profil adreslerini kontrol et.", icon:Search, status:"Aktif · Rehberli" },
  { id:"core", name:"FRENZ Core", full:"Workspace · Analytics · Export", description:"Beş modülün kayıtlarını birleştir, filtrele ve dışa aktar.", icon:Network, status:"Aktif · Rehberli" },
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

function readStored(key, fallback) {
  try { const value = localStorage.getItem(key); return value ? JSON.parse(value) : fallback; }
  catch { return fallback; }
}
function useStoredState(key, initial) {
  const [value, setValue] = useState(() => readStored(key, initial));
  useEffect(() => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage may be unavailable */ } }, [key, value]);
  return [value, setValue];
}
function App() {
  const [active, setActive] = useState("overview");
  const [menuOpen, setMenuOpen] = useState(false);
  const [records, setRecords] = useStoredState("frenz-grand-workspace-v2", []);
  const [serverSession, setServerSession] = useState(false);
  const selected = modules.find((item) => item.id === active);
  const navigate = (id) => { setActive(id); setMenuOpen(false); };
  useEffect(() => {
    let alive = true;
    const syncServerRecords = async () => {
      try {
        const session = await fetch("/api/session", { credentials: "include" });
        if (!session.ok) { if (alive) setServerSession(false); return; }
        const response = await fetch("/api/records", { credentials: "include" });
        if (!response.ok) throw new Error("Server records unavailable");
        const data = await response.json();
        const remote = Array.isArray(data.records) ? [...data.records] : [];
        const local = readStored("frenz-grand-workspace-v2", []);
        const notMigrated = [];
        for (const item of local.slice(0, 500)) {
          const exists = remote.some(saved =>
            saved.module === item.module && saved.kind === item.kind &&
            saved.title === item.title && (saved.url || "") === (item.url || "") &&
            (saved.note || "") === (item.note || "")
          );
          if (exists) continue;
          try {
            const created = await fetch("/api/records", {
              method: "POST", credentials: "include",
              headers: { "content-type": "application/json" },
              body: JSON.stringify(item)
            });
            if (created.ok) remote.unshift((await created.json()).record);
            else notMigrated.push(item);
          } catch { notMigrated.push(item); }
        }
        if (alive) { setRecords([...remote, ...notMigrated]); setServerSession(true); }
      } catch { if (alive) setServerSession(false); }
    };
    syncServerRecords();
    window.addEventListener("frenz-admin-session", syncServerRecords);
    return () => { alive = false; window.removeEventListener("frenz-admin-session", syncServerRecords); };
  }, [setRecords]);
  const addRecord = async (record) => {
    if (serverSession) {
      try {
        const response = await fetch("/api/records", { method: "POST", credentials: "include", headers: { "content-type": "application/json" }, body: JSON.stringify(record) });
        if (!response.ok) throw new Error("Sunucu kaydı başarısız");
        const data = await response.json();
        setRecords(old => [data.record, ...old]);
        return true;
      } catch { window.alert("Sunucuya kaydedilemedi. Oturumunu ve bağlantını kontrol et; kayıt yerel olarak eklenmedi."); return false; }
    }
    setRecords(old => [{ ...record, id: crypto.randomUUID(), createdAt: new Date().toISOString() }, ...old]);
    return true;
  };
  const removeRecord = async (id) => {
    if (serverSession) {
      try {
        const response = await fetch(`/api/records/${id}`, { method: "DELETE", credentials: "include" });
        if (!response.ok) throw new Error("Sunucu kaydı silinemedi");
      } catch { window.alert("Sunucu kaydı silinemedi. Oturumunu ve bağlantını kontrol et."); return; }
    }
    setRecords(old => old.filter(item => item.id !== id));
  };

  return (
    <div className="app-shell">
      <aside className={`sidebar ${menuOpen ? "open" : ""}`}>
        <div className="brand"><div className="brand-mark">FG</div><div><strong>FRENZ GRAND</strong><span>OSINT WORKSPACE</span></div><button className="icon-button close-menu" onClick={() => setMenuOpen(false)} aria-label="Menüyü kapat"><X size={19}/></button></div>
        <div className="side-label">ÇALIŞMA ALANI</div>
        <button className={`nav-item ${active === "overview" ? "active" : ""}`} onClick={() => navigate("overview")}><Activity size={18}/> Genel Bakış</button>
        <button className={`nav-item ${active === "admin" ? "active" : ""}`} onClick={() => navigate("admin")}><LockKeyhole size={18}/> Yönetici paneli</button>
        <button className={`nav-item ${active === "search" ? "active" : ""}`} onClick={() => navigate("search")}><Search size={18}/> Ara</button>
        <div className="side-label module-label">MODÜLLER</div>
        {modules.map(item => { const Icon=item.icon; return <button key={item.id} className={`nav-item ${active===item.id?"active":""}`} onClick={()=>navigate(item.id)}><Icon size={18}/><span>{item.name}</span></button>; })}
        <div className="sidebar-bottom"><div className="safe-note"><ShieldCheck size={17}/><span>Public-source research<br/>Yetkili kullanım</span></div><span className="version">FOUNDATION BUILD · 0.3.0</span></div>
      </aside>
      {menuOpen && <button className="scrim" onClick={()=>setMenuOpen(false)} aria-label="Menüyü kapat"/>}
      <main className="main-area">
        <header className="topbar"><button className="icon-button mobile-menu" onClick={()=>setMenuOpen(true)} aria-label="Menüyü aç"><Menu size={21}/></button><div className="breadcrumb">FRENZ GRAND OSINT <span>/</span> {active==="search"?"ARA":selected?selected.name:"OVERVIEW"}</div><div className="top-status"><span className="status-dot"/> {serverSession ? "SECURE D1 SESSION" : "LOCAL WORKSPACE"}</div></header>
        {active === "search" ? <section className="content"><button className="back-link" onClick={()=>navigate("overview")}>← Genel bakış</button><div className="module-hero"><div className="module-icon"><Search size={27}/></div><div><div className="eyebrow">PUBLIC SOURCE SEARCH</div><h1>Ara</h1><p className="module-full">7 açık kaynak sağlayıcısında konu ve doküman ara.</p></div><span className="planned-pill ready-pill">Aktif</span></div><PublicSearch addRecord={addRecord}/><Notice>Yalnızca kurum, proje, teknoloji ve kamuya açık doküman konularını ara. Özel kişileri araştırmak için kullanma.</Notice></section> : active === "admin" ? <section className="content"><AdminPanel /></section> : selected ? <section className="content">
          <button className="back-link" onClick={()=>navigate("overview")}>← Genel bakış</button>
          <div className="module-hero"><div className="module-icon"><selected.icon size={27}/></div><div><div className="eyebrow">FRENZ MODULE</div><h1>{selected.name}</h1><p className="module-full">{selected.full}</p></div><span className="planned-pill ready-pill">{selected.status}</span></div>
          {active==="unyi" && <UNYI records={records} addRecord={addRecord} removeRecord={removeRecord}/>}
          {active==="blindspot" && <Blindspot addRecord={addRecord}/>}
          {active==="auto" && <AutoInvestigation addRecord={addRecord}/>}
          {active==="username" && <UsernameSearch addRecord={addRecord}/>}
          {active==="core" && <FrenzCore records={records} removeRecord={removeRecord}/>}
        </section> : <section className="content">
          <div className="hero"><div className="eyebrow"><span className="eyebrow-line"/> INTELLIGENCE RESEARCH PLATFORM</div><h1>Research deeper.<br/><em>See the bigger picture.</em></h1><p>İzinli açık kaynak araştırması, bulgu takibi ve analiz için birleşik çalışma alanı.</p><div className="hero-tags"><span><ShieldCheck size={14}/> Yetkili kullanım</span><span><Activity size={14}/> 5 bağlantılı modül</span><span><Database size={14}/> Ortak kayıt alanı</span></div></div>
          <div className="section-heading"><div><div className="eyebrow">YOUR TOOLKIT</div><h2>Çalışma modülleri</h2></div><span className="module-count">05 MODULES</span></div>
          <div className="module-grid">{modules.map((item,index)=>{const Icon=item.icon;return <button className="module-card" key={item.id} onClick={()=>navigate(item.id)}><div className="card-top"><div className="card-icon"><Icon size={20}/></div><ArrowUpRight size={17} className="card-arrow"/></div><div className="card-index">0{index+1} / MODULE</div><h3>{item.name}</h3><div className="card-full">{item.full}</div><p>{item.description}</p><div className="card-footer"><span className="planned-dot ready-dot"/> {item.status}</div></button>;})}</div>
          <div className="workspace-strip"><div><strong>{records.length}</strong><span>Ortak çalışma kaydı</span></div><div><strong>5/5</strong><span>Modül bağlantısı</span></div><button className="secondary-button" onClick={()=>navigate("core")}>Çalışma alanını aç <ArrowUpRight size={14}/></button></div>
          <div className="bottom-note"><ShieldCheck size={17}/><span>Otomatik açık kaynak araması 7 sağlayıcıyı birleştirir. Sonuçlar UNYI ve FRENZ Core çalışma alanına kaydedilebilir; her bulgu ayrıca doğrulanmalıdır.</span></div>
        </section>}
      </main>
    </div>
  );
}
function Panel({title,icon:Icon=FileText,children}){return <div className="panel tool-panel"><div className="tool-title"><Icon size={18}/><h2>{title}</h2></div>{children}</div>;}
function Field({label,value,onChange,placeholder,multiline=false}){return <label className="field"><span>{label}</span>{multiline?<textarea value={value} onChange={e=>onChange(e.target.value)} placeholder={placeholder} rows={4}/>:<input value={value} onChange={e=>onChange(e.target.value)} placeholder={placeholder}/>}</label>;}
function Notice({children,warning=false}){return <div className={`notice ${warning?"notice-warning":""}`}><LockKeyhole size={17}/><span>{children}</span></div>;}
function Empty({text}){return <div className="empty-state"><CircleHelp size={20}/><span>{text}</span></div>;}

function PublicSearch({addRecord}){
  const [query,setQuery]=useState("");
  const [results,setResults]=useState([]);
  const [loading,setLoading]=useState(false);
  const [error,setError]=useState("");
  const [searched,setSearched]=useState(false);
  const [saved,setSaved]=useState({});
  const runSearch=async()=>{
    const term=query.trim();
    if(term.length<3){setError("En az 3 karakter gir.");return;}
    setLoading(true);setError("");setResults([]);setSearched(false);
    try{
      const response=await fetch("/api/search?q="+encodeURIComponent(term));
      const data=await response.json();
      if(!response.ok)throw new Error(data.error||"Arama tamamlanamadı.");
      setResults(Array.isArray(data.results)?data.results:[]);
      setSearched(true);
    }catch(err){setError(err.message||"Arama servisine ulaşılamadı.");}
    finally{setLoading(false);}
  };
  const saveResult=(item)=>{
    addRecord({module:"UNYI",kind:"public-search-result",title:item.title,url:item.url,host:(()=>{try{return new URL(item.url).hostname}catch{return ""}})(),note:[item.source,item.published?"Yayın: "+item.published:"",item.snippet].filter(Boolean).join(" · "),sourceType:item.source,confidence:"Orta",status:"İncelenecek"});
    setSaved(old=>({...old,[item.url]:true}));
  };
  return <Panel title="Otomatik açık kaynak araması" icon={Search}>
    <p className="tool-intro">Kurum, proje, teknoloji ve kamuya açık doküman konularını 7 farklı açık kaynak sağlayıcısında ara. Özel kişileri araştırmak için kullanma.</p>
    <Field label="Aranacak konu" value={query} onChange={setQuery} placeholder="Örn. Cloudflare Workers, açık veri, siber güvenlik"/>
    <button className="primary-button" onClick={runSearch} disabled={loading||query.trim().length<3}>{loading?"Aranıyor...":"Açık kaynaklarda ara"}</button>
    {error&&<p className="form-error">{error}</p>}
    {searched&&<p className="success-note">{results.length} sonuç bulundu · 7 açık kaynak sağlayıcısı sorgulandı</p>}
    {searched&&results.length===0&&<Empty text="Bu konuda sonuç bulunamadı. Daha genel bir terim deneyebilirsin."/>}
    {results.length>0&&<div className="record-list">{results.map((item,index)=><div className="record" key={item.url+index}><div className="record-main"><strong>{item.title}</strong><small>{item.source}{item.published?" · "+item.published:""}</small><p>{item.snippet||"Açıklama mevcut değil."}</p><a href={item.url} target="_blank" rel="noreferrer">{item.url} <ExternalLink size={12}/></a></div><button className="secondary-button" disabled={!!saved[item.url]} onClick={()=>saveResult(item)}>{saved[item.url]?"Kaydedildi":"UNYI'ye kaydet"}</button></div>)}</div>}
    <Notice>Wikipedia, Crossref, OpenAlex, Hacker News, Stack Exchange, GDELT News ve arXiv sorgulanır. Yanıt vermeyen kaynaklar sonuç döndürmeyebilir; bu, tüm internetin eksiksiz taraması değildir.</Notice>
  </Panel>;
}

function UNYI({records,addRecord,removeRecord}){
  const [url,setUrl]=useState("");const [note,setNote]=useState("");const [sourceType,setSourceType]=useState("Resmî web kaynağı");const [confidence,setConfidence]=useState("Orta");const [error,setError]=useState("");
  const submit=()=>{let parsed;try{parsed=new URL(url);}catch{setError("Geçerli ve tam bir URL gir. Örnek: https://example.org");return;}if(!["http:","https:"].includes(parsed.protocol)){setError("Yalnızca HTTP veya HTTPS kaynakları eklenebilir.");return;}if(records.some(r=>r.url===parsed.href)){setError("Bu kaynak çalışma alanında zaten kayıtlı.");return;}addRecord({module:"UNYI",kind:"source",title:parsed.hostname,url:parsed.href,host:parsed.hostname,note:note.trim(),sourceType,confidence,status:"İncelenecek"});setUrl("");setNote("");setError("");};
  const own=records.filter(r=>r.module==="UNYI");
  return <><Panel title="Kaynak ve bulgu kaydı" icon={Radar}><p className="tool-intro">İncelemeye yetkili olduğun herkese açık kaynağı kaydet. Her kayıt ortak FRENZ çalışma alanında diğer modüller tarafından da görülebilir.</p><Field label="Kaynak URL'si" value={url} onChange={setUrl} placeholder="https://example.org/report"/><label className="field"><span>Kaynak türü</span><select value={sourceType} onChange={e=>setSourceType(e.target.value)}><option>Resmî web kaynağı</option><option>Resmî belge</option><option>Teknik dokümantasyon</option><option>Haber / rapor</option><option>Diğer</option></select></label><label className="field"><span>Güven düzeyi (senin değerlendirmen)</span><select value={confidence} onChange={e=>setConfidence(e.target.value)}><option>Düşük</option><option>Orta</option><option>Yüksek</option><option>Henüz değerlendirilmedi</option></select></label><Field label="Bulgu / not" value={note} onChange={setNote} placeholder="Kaynağın hangi bilgiyi desteklediğini, sınırlarını ve bağlamını yaz..." multiline/>{error&&<p className="form-error">{error}</p>}<button className="primary-button" onClick={submit}><Plus size={16}/> Kaynağı kaydet</button></Panel>
  <Panel title={`UNYI kaynakları · ${own.length}`} icon={Database}>{own.length===0?<Empty text="Henüz kaynak eklenmedi. İlk kaydını yukarıdan oluştur."/>:<div className="record-list">{own.map(r=><Record key={r.id} item={r} onRemove={removeRecord}/>)}</div>}</Panel><Notice>Güven düzeyi kullanıcı değerlendirmesidir; sistem kaynağın doğruluğunu otomatik teyit etmez. Yönetici oturumu açıksa kayıtlar D1 sunucusuna, değilse bu cihazın tarayıcısına kaydedilir.</Notice></>;
}
function Record({item,onRemove}){return <div className="record"><div className="record-main"><strong>{item.title||item.module}</strong>{item.url&&<a href={item.url} target="_blank" rel="noreferrer">{item.url} <ExternalLink size={12}/></a>}<p>{item.note||item.detail||"Açıklama eklenmedi."}</p><small>{[item.module,item.sourceType,item.confidence,item.status].filter(Boolean).join(" · ")}</small></div><button className="icon-button danger-icon" onClick={()=>onRemove(item.id)} aria-label="Kaydı sil"><Trash2 size={16}/></button></div>;}
function Blindspot({addRecord}){
  const [summary,setSummary]=useStoredState("frenz-blindspot-summary","");const [checks,setChecks]=useStoredState("frenz-blindspot-checks",{sources:false,dates:false,corroboration:false,counter:false,scope:false,confidence:false});
  const items=[["sources","Her önemli iddia için kaynak bağlantısı eklendi"],["dates","Kaynakların yayın / erişim tarihleri kontrol edildi"],["corroboration","Önemli bulgular bağımsız kaynaklarla karşılaştırıldı"],["counter","Çelişen veya alternatif açıklamalar arandı"],["scope","Araştırmanın kapsamı ve sınırları açıklandı"],["confidence","Kesin bilgi ile varsayım birbirinden ayrıldı"]];
  const missing=items.filter(([id])=>!checks[id]);const risk=missing.length>=4?"Yüksek":missing.length>=2?"Orta":missing.length===1?"Düşük":"Kontrol listesi tamamlandı";const save=()=>{if(!summary.trim())return;addRecord({module:"Blindspot Finder",kind:"gap-analysis",title:"Araştırma boşluğu değerlendirmesi",detail:summary.trim(),note:missing.length?missing.map(x=>x[1]).join("; "):"Kontrol listesi tamamlandı",status:missing.length?risk+" öncelik · "+missing.length+" açık kontrol":"Kontrol listesi tamamlandı"});};
  return <><Panel title="Araştırma boşluğu analizi" icon={ScanSearch}><p className="tool-intro">Özetini ve doğrulama durumunu takip et. Eksik adımlar rapor olarak ortak çalışma alanına eklenebilir.</p><Field label="Araştırma özeti" value={summary} onChange={setSummary} placeholder="Araştırmanın amacı, bulgular ve ulaşılan sonuçlar..." multiline/><div className="check-list">{items.map(([id,label])=><label className="check-row" key={id}><input type="checkbox" checked={!!checks[id]} onChange={e=>setChecks(old=>({...old,[id]:e.target.checked}))}/><span>{label}</span></label>)}</div><div className="analysis-result"><div><strong>{missing.length}</strong><span>kontrol adımı eksik</span></div><div><strong>{items.length-missing.length}/{items.length}</strong><span>kontrol tamamlandı</span></div><div><strong>{risk}</strong><span>öncelik seviyesi</span></div></div><button className="primary-button" disabled={!summary.trim()} onClick={save}><Plus size={16}/> Boşluk raporunu kaydet</button>{summary.trim()&&<div className="result-box"><strong>Önerilen sonraki adımlar</strong>{missing.length?<ul>{missing.map(([id,label])=><li key={id}>{label}</li>)}</ul>:<p>Tüm kontrol adımları işaretlendi. Bu, araştırmanın kesin veya eksiksiz olduğunu kanıtlamaz.</p>}</div>}</Panel><Notice>Kontrol listesi kullanıcı girdisine dayanır; dış kaynakları otomatik taramaz. Kaydedilen boşluk raporları FRENZ Core'da görünür.</Notice></>;
}
function AutoInvestigation({addRecord}){
  const [subject,setSubject]=useState("");
  const [kind,setKind]=useState("Kurum / kuruluş");
  const [goal,setGoal]=useState("Genel açık kaynak araştırması");
  const [plan,setPlan]=useStoredState("frenz-auto-plan",null);
  const [done,setDone]=useStoredState("frenz-auto-done",{});
  const [authorized,setAuthorized]=useState(false);
  const [searching,setSearching]=useState(false);
  const [searchError,setSearchError]=useState("");
  const [searchResults,setSearchResults]=useState([]);
  const [searchInfo,setSearchInfo]=useState(null);
  const steps=["Araştırma kapsamını ve yetki sınırını yazılı olarak belirle","Kurumun / projenin resmî web sitesi ve yayınlarını incele","Kamuya açık teknik ve dokümantasyon kaynaklarını topla","Bulguları kaynak URL'si ve tarih bilgisiyle UNYI'ye kaydet","Önemli iddiaları bağımsız kaynaklarla çapraz kontrol et","Blindspot Finder ile eksik kanıtları ve belirsizlikleri değerlendir","Kaynakları, yöntemleri ve sınırlamaları içeren raporu hazırla"];
  const create=async()=>{
    const term=subject.trim();
    if(!term||searching)return;if(!authorized){setSearchError("Otomatik aramayı başlatmak için yetki onay kutusunu işaretle.");return;}
    const nextPlan={subject:term,kind,goal,steps};
    setPlan(nextPlan);setDone({});setSearchError("");setSearchResults([]);setSearchInfo(null);setSearching(true);
    try{
      const response=await fetch("/api/search?q="+encodeURIComponent(term));
      const data=await response.json();
      if(!response.ok)throw new Error(data.error||"Otomatik arama tamamlanamadı.");
      const results=Array.isArray(data.results)?data.results:[];
      setSearchResults(results);
      let savedCount=0;
      for(const item of results){
        const saved=await addRecord({module:"Auto Investigation",kind:"auto-search-result",title:item.title,url:item.url,host:(()=>{try{return new URL(item.url).hostname}catch{return ""}})(),note:[item.source,item.published?"Yayın: "+item.published:"",item.snippet].filter(Boolean).join(" · "),sourceType:item.source,confidence:"Orta",status:"Otomatik bulundu · Doğrulama bekliyor"});
        if(saved)savedCount+=1;
      }
      setSearchInfo({providers:data.providers||[],responding:data.respondingProviders||[],searchedAt:data.searchedAt,saved:savedCount});
    }catch(error){setSearchError(error.message||"Arama servisine ulaşılamadı.");}
    finally{setSearching(false);}
  };
  const completed=plan?steps.filter((_,i)=>done[i]).length:0;
  const progress=plan?Math.round(completed/steps.length*100):0;
  const save=()=>{if(!plan)return;addRecord({module:"Auto Investigation",kind:"research-plan",title:plan.subject,detail:plan.goal,note:steps.map((s,i)=>`${done[i]?"[x]":"[ ]"} ${s}`).join("\\n"),status:`${completed}/${steps.length} adım tamamlandı`});};
  return <><Panel title="Otomatik araştırma başlat" icon={Workflow}>
    <p className="tool-intro">Kurum, proje, kendi dijital varlığın veya resmî kamu verisi için konuyu gir. Plan oluşturulduğunda 7 açık kaynak sağlayıcısı otomatik sorgulanır ve bulunan bağlantılar FRENZ Core'a kaydedilir.</p>
    <Field label="Araştırma konusu" value={subject} onChange={setSubject} placeholder="Örn. FRENZ SOFTWARE, Cloudflare Workers"/>
    <label className="field"><span>Konu türü</span><select value={kind} onChange={e=>setKind(e.target.value)}><option>Kurum / kuruluş</option><option>Proje / ürün</option><option>Kendi dijital varlığım</option><option>Resmî kamu verisi</option></select></label>
    <label className="field"><span>Araştırma hedefi</span><select value={goal} onChange={e=>setGoal(e.target.value)}><option>Genel açık kaynak araştırması</option><option>Dijital ayak izi ve resmî varlık envanteri</option><option>Güvenlik duruşu (izinli varlıklar)</option><option>Kaynak ve doküman incelemesi</option></select></label>
    <label className="check-row consent-row"><input type="checkbox" checked={authorized} onChange={e=>setAuthorized(e.target.checked)}/><span>Bu kurum, proje veya dijital varlık için araştırma yapmaya yetkim var. Özel kişileri araştırmıyorum.</span></label>
    <button className="primary-button" onClick={create} disabled={!subject.trim()||searching}><Workflow size={16}/>{searching?"7 kaynakta otomatik aranıyor…":"Plan oluştur ve otomatik ara"}</button>
    {searchError&&<p className="form-error">{searchError}</p>}
  </Panel>
  {plan&&<Panel title="Otomatik arama sonuçları" icon={Search}>
    {searching?<p className="tool-intro">Sağlayıcılar sorgulanıyor; sonuçlar geldikçe ortak çalışma alanına kaydediliyor.</p>:<p className="success-note"><CheckCircle2 size={15}/>{searchResults.length} sonuç bulundu · {searchInfo?.saved??0} kayıt ortak alana eklendi.</p>}
    {searchInfo&&<p className="tool-intro">Yanıt veren: {searchInfo.responding.length?searchInfo.responding.join(", "):"Henüz sonuç döndüren kaynak yok"} · Sorgulanan: {searchInfo.providers.length} sağlayıcı</p>}
    {searchResults.length>0&&<div className="record-list">{searchResults.map((item,index)=><div className="record" key={item.url+index}><div className="record-main"><strong>{item.title}</strong><small>{item.source}{item.published?" · "+item.published:""}</small><p>{item.snippet||"Açıklama mevcut değil."}</p><a href={item.url} target="_blank" rel="noreferrer">{item.url} <ExternalLink size={12}/></a></div></div>)}</div>}
    {!searching&&!searchResults.length&&!searchError&&<Empty text="Bu sorguda sonuç bulunamadı. Konuyu daha açık veya genel ifadeyle dene."/>}
    <Notice>Sonuçlar yalnızca herkese açık kaynaklardan gelir. Otomatik eşleşme doğrulanmış bulgu değildir; her bağlantıyı açıp kontrol et.</Notice>
  </Panel>}
  {plan&&<Panel title="Araştırma ilerlemesi" icon={ClipboardList}><div className="plan-meta"><strong>{plan.subject}</strong><span>{plan.kind} · {plan.goal}</span></div><div className="progress-track"><span style={{width:`${completed/steps.length*100}%`}}/></div><p className="progress-label">{completed}/{steps.length} adım tamamlandı · %{progress}</p><div className="check-list">{plan.steps.map((s,i)=><label className="check-row" key={i}><input type="checkbox" checked={!!done[i]} onChange={e=>setDone(old=>({...old,[i]:e.target.checked}))}/><span>{s}</span></label>)}</div><button className="primary-button" onClick={save}><Plus size={16}/> Plan durumunu ortak alana kaydet</button></Panel>}
  <Notice>Otomatik arama Wikipedia, Crossref, OpenAlex, Hacker News, Stack Exchange, GDELT News ve arXiv kaynaklarını sorgular. Sonuçlar tam internet taraması değildir ve ayrıca doğrulanmalıdır.</Notice></>;
}
function UsernameSearch({addRecord}){
  const [handle,setHandle]=useState("");const [confirmed,setConfirmed]=useState(false);const [saved,setSaved]=useState(false);const [checking,setChecking]=useState(false);const [checkResult,setCheckResult]=useState(null);const [checkError,setCheckError]=useState("");
  const clean=handle.trim().replace(/^@/,"");const valid=/^[a-zA-Z0-9._-]{1,30}$/.test(clean);
  const links=useMemo(()=>platforms.map(p=>({...p,href:p.url+encodeURIComponent(clean)})),[clean]);
  const verifyTikTok=async()=>{if(!valid||!confirmed)return;setChecking(true);setCheckError("");setCheckResult(null);try{const response=await fetch("/api/profile-check/tiktok?username="+encodeURIComponent(clean));const data=await response.json();if(!response.ok)throw new Error(data.error||"Profil kontrol edilemedi.");setCheckResult(data);}catch(error){setCheckError(error.message||"Profil kontrol servisine ulaşılamadı.");}finally{setChecking(false);}};
  const save=async()=>{if(!valid||!confirmed)return;const status=checkResult?.status==="found"?"Herkese açık profil bulundu":checkResult?.status==="not_found"?"Profil bulunamadı":"Manuel kontrol bekliyor";const detail=checkResult?("TikTok kontrolü: "+checkResult.message):"Yetkili hesap için herkese açık profil adresi adayları";const ok=await addRecord({module:"Username Search",kind:"authorized-profile-check",title:clean,detail,note:"Yalnızca herkese açık sayfa yanıtına dayanır; kesin kimlik doğrulaması değildir.",url:"https://www.tiktok.com/@"+encodeURIComponent(clean),status});if(ok!==false)setSaved(true);};
  return <><Panel title="Herkese açık profil bağlantıları" icon={Search}><p className="tool-intro">Yalnızca kendi kullanıcı adın veya yönetme / inceleme iznin bulunan marka ve kurum hesapları için kullan.</p><Field label="Kullanıcı adı" value={handle} onChange={v=>{setHandle(v);setConfirmed(false);setSaved(false);setCheckResult(null);setCheckError("");}} placeholder="ornek_kullanici"/><label className="check-row consent-row"><input type="checkbox" checked={confirmed} onChange={e=>{setConfirmed(e.target.checked);setCheckResult(null);}}/><span>Bu hesabı incelemek için yetkim var veya hesap bana / temsil ettiğim kuruma ait.</span></label>{!valid&&handle.trim()&&<p className="form-error">Kullanıcı adı 1–30 karakter olmalı; harf, rakam, nokta, alt çizgi veya tire kullan.</p>}<div className="profile-links">{links.map(p=><a className={`profile-link ${!valid||!confirmed?"disabled":""}`} key={p.id} href={valid&&confirmed?p.href:undefined} target="_blank" rel="noreferrer" onClick={e=>{if(!valid||!confirmed)e.preventDefault();}}><span>{p.label}</span><ExternalLink size={14}/></a>)}</div><button className="primary-button" disabled={!valid||!confirmed||checking} onClick={verifyTikTok}><Search size={16}/>{checking?"TikTok profili kontrol ediliyor...":"TikTok profilini doğrula"}</button>{checkError&&<p className="form-error">{checkError}</p>}{checkResult&&<div className={`notice ${checkResult.status==="found"?"":"notice-warning"}`}><ShieldCheck size={17}/><span><strong>{checkResult.status==="found"?"Herkese açık profil bulundu":checkResult.status==="not_found"?"Profil bulunamadı":"Sonuç kesinleştirilemedi"}</strong><br/>{checkResult.message}</span></div>}<a className={`primary-button ${!valid||!confirmed?"disabled":""}`} href={valid&&confirmed?"https://www.google.com/search?q="+encodeURIComponent('"'+clean+'" site:tiktok.com/@'+clean):undefined} target="_blank" rel="noreferrer" onClick={e=>{if(!valid||!confirmed)e.preventDefault();}}><Search size={16}/> TikTok'ta herkese açık ara</a><p className="tool-intro">Diğer platform bağlantıları manuel açılır. Aynı kullanıcı adının farklı platformlarda bulunması hesapların aynı kişiye ait olduğunu kanıtlamaz.</p><button className="primary-button" disabled={!valid||!confirmed||saved} onClick={save}><Plus size={16}/> Kontrol kaydını ortak alana ekle</button>{saved&&<p className="success-note"><CheckCircle2 size={15}/> Kontrol kaydı FRENZ Core'a eklendi.</p>}</Panel><Notice warning>Kontrol yalnızca herkese açık TikTok profil sayfasının yanıtını değerlendirir. Bot koruması veya geçici erişim sorunu varsa sonuç “kesinleştirilemedi” olur; bu, hesabın olmadığı anlamına gelmez.</Notice></>;
}
function FrenzCore({records,removeRecord}){
  const [filter,setFilter]=useState("Tümü");const [query,setQuery]=useState("");
  const modulesInRecords=[...new Set(records.map(r=>r.module))];const visible=records.filter(r=>(filter==="Tümü"||r.module===filter)&&(`${r.title} ${r.detail||""} ${r.note||""}`.toLowerCase().includes(query.toLowerCase())));
  const counts=modules.map(m=>({name:m.name,count:records.filter(r=>r.module===m.name).length}));
  const exportCsv=()=>{const columns=["createdAt","module","kind","title","url","status","confidence","sourceType","note"];const quote=value=>'"'+String(value??"").replaceAll('"','""')+'"';const csv=[columns.join(","),...visible.map(row=>columns.map(key=>quote(row[key])).join(","))].join("\r\n");const blob=new Blob(["\uFEFF",csv],{type:"text/csv;charset=utf-8"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="frenz-grand-workspace.csv";a.click();URL.revokeObjectURL(url);};
  const exportData=()=>{const payload={product:"FRENZ GRAND OSINT",exportedAt:new Date().toISOString(),records:visible};const blob=new Blob([JSON.stringify(payload,null,2)],{type:"application/json"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="frenz-grand-workspace.json";a.click();URL.revokeObjectURL(url);};
  const exportReport=()=>{const domains=[...new Set(visible.map(r=>{try{return r.url?new URL(r.url).hostname:""}catch{return ""}}).filter(Boolean))].sort();const pending=visible.filter(r=>/açık|bekliyor|incelenecek|yüksek|orta/i.test(r.status||""));const low=visible.filter(r=>/düşük|henüz değerlendirilmedi/i.test(r.confidence||""));const lines=["# FRENZ GRAND OSINT — Araştırma Raporu","","Oluşturulma: "+new Date().toLocaleString("tr-TR"),"Kayıt sayısı: "+visible.length,"Benzersiz kaynak alan adı: "+domains.length,"Takip gerektiren kayıt: "+pending.length,"Düşük / belirsiz güven: "+low.length,"","## Modül dağılımı",...counts.map(c=>"- "+c.name+": "+visible.filter(r=>r.module===c.name).length),"","## Kaynak alan adları",...(domains.length?domains.map(d=>"- "+d):["- URL kaydı bulunamadı."]),"","## Takip notları",...(pending.length?pending.map(r=>"- "+r.module+" — "+r.title+": "+r.status):["- Açık takip durumu bulunamadı."]),...(low.length?low.map(r=>"- Güven düzeyini yeniden değerlendir: "+r.title):[]),"","## Kayıt özeti",...visible.flatMap(r=>["### "+(r.title||r.module),"- Modül: "+r.module,"- Tür: "+(r.kind||"Belirtilmedi"),"- Durum: "+(r.status||"Belirtilmedi"),...(r.url?["- Kaynak: "+r.url]:[]),...(r.note?["- Not: "+r.note]:[]),""])];const blob=new Blob([lines.join("\n")],{type:"text/markdown;charset=utf-8"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="frenz-grand-research-report.md";a.click();URL.revokeObjectURL(url);};
  return <><Panel title="Birleşik çalışma alanı" icon={Network}><p className="tool-intro">Beş modülün kayıtlarını birleştir, kalite göstergelerini incele ve filtrelenmiş verilerden Markdown, CSV veya JSON raporu üret.</p><div className="core-stats"><div><strong>{records.length}</strong><span>Toplam kayıt</span></div><div><strong>{modulesInRecords.length}/5</strong><span>Veri üreten modül</span></div><div><strong>{records.filter(r=>/açık|bekliyor|incelenecek/i.test(r.status||"")).length}</strong><span>Takip gereken</span></div></div><div className="analysis-result"><div><strong>{new Set(records.map(r=>{try{return r.url?new URL(r.url).hostname:""}catch{return ""}}).filter(Boolean)).size}</strong><span>Farklı kaynak alan adı</span></div><div><strong>{records.filter(r=>/düşük|henüz değerlendirilmedi/i.test(r.confidence||"")).length}</strong><span>Düşük / belirsiz güven</span></div><div><strong>{records.filter(r=>r.module==="UNYI"&&!r.url).length}</strong><span>URL eksik</span></div></div><div className="module-count-list">{counts.map(c=><div key={c.name}><span>{c.name}</span><b>{c.count}</b></div>)}</div><div className="core-controls"><label className="field"><span>Modüle göre filtrele</span><select value={filter} onChange={e=>setFilter(e.target.value)}><option>Tümü</option>{modules.map(m=><option key={m.id}>{m.name}</option>)}<option>Blindspot Finder</option><option>Auto Investigation</option><option>Username Search</option></select></label><Field label="Kayıtlarda ara" value={query} onChange={setQuery} placeholder="Başlık, not veya detay..."/></div><div className="core-actions"><div className="core-export-buttons"><button className="secondary-button" aria-label="JSON dışa aktar" onClick={exportData} disabled={!visible.length}><Download size={15}/> JSON</button><button className="secondary-button" onClick={exportCsv} disabled={!visible.length}><Download size={15}/> CSV</button><button className="secondary-button" onClick={exportReport} disabled={!visible.length}><FileText size={15}/> Rapor</button></div><span>{visible.length} kayıt gösteriliyor</span></div></Panel><Panel title="Ortak kayıtlar" icon={Database}>{visible.length===0?<Empty text="Bu filtrede kayıt yok. UNYI, Blindspot Finder veya diğer modüllerden kayıt ekleyebilirsin."/>:<div className="record-list">{visible.map(r=><Record key={r.id} item={r} onRemove={removeRecord}/>)}</div>}</Panel><Notice>FRENZ Core ortak kayıtları filtreler ve JSON olarak dışa aktarır. Yönetici oturumu açıkken kayıtlar Cloudflare D1 üzerinde saklanır; oturum kapalıyken tarayıcı depolaması kullanılır. n8n, Elasticsearch ve Kibana entegrasyonları henüz yoktur.</Notice></>;
}
export default App;
