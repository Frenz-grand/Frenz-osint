import { useEffect, useState } from "react";
import { LockKeyhole, ShieldCheck, Database, LogOut, RefreshCw, Trash2, AlertCircle, CheckCircle2 } from "lucide-react";

const panelStyle = { background:"#101a2b", border:"1px solid #263750", borderRadius:14, padding:20, marginTop:18, color:"#e8eef8" };
const fieldStyle = { display:"block", width:"100%", boxSizing:"border-box", marginTop:7, marginBottom:14, padding:"12px 13px", borderRadius:9, border:"1px solid #344761", background:"#0b1422", color:"#fff", fontSize:15 };
const buttonStyle = { border:0, borderRadius:9, padding:"11px 15px", background:"#77a9ff", color:"#07111f", fontWeight:700, cursor:"pointer" };

async function api(path, options = {}) {
  const response = await fetch(path, { credentials:"include", ...options, headers:{ "content-type":"application/json", ...(options.headers || {}) } });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || `İstek başarısız (${response.status}).`);
  return data;
}

export default function AdminPanel() {
  const [setupRequired,setSetupRequired] = useState(null);
  const [health,setHealth] = useState(null);
  const [authenticated,setAuthenticated] = useState(false);
  const [username,setUsername] = useState("admin");
  const [setupSecret,setSetupSecret] = useState("");
  const [password,setPassword] = useState("");
  const [records,setRecords] = useState([]);
  const [error,setError] = useState("");
  const [message,setMessage] = useState("");
  const [busy,setBusy] = useState(false);

  const loadRecords = async () => {
    const data = await api("/api/records");
    setRecords(data.records || []);
  };
  const refresh = async () => {
    setError("");
    try { const session = await api("/api/session"); setAuthenticated(true); setUsername(session.username || "admin"); await loadRecords(); }
    catch { setAuthenticated(false); }
  };
  useEffect(() => {
    let alive = true;
    api("/api/health").then(setHealth).catch(() => setHealth(null));
    Promise.all([api("/api/setup/status"),api("/api/session").catch(() => ({authenticated:false}))])
      .then(async ([setup,session]) => {
        if (!alive) return;
        setSetupRequired(!!setup.setupRequired);
        if (session.authenticated) { setAuthenticated(true); setUsername(session.username || "admin"); try { await loadRecords(); } catch (e) { if (alive) setError(e.message); } }
      }).catch(e => { if (alive) setError(e.message); });
    return () => { alive = false; };
  }, []);

  const submit = async (event) => {
    event.preventDefault(); setBusy(true); setError(""); setMessage("");
    try {
      if (setupRequired) {
        await api("/api/setup",{method:"POST",body:JSON.stringify({setupSecret,password})});
        setSetupRequired(false); setSetupSecret(""); setMessage("Yönetici hesabı oluşturuldu. Şimdi giriş yap.");
      } else {
        await api("/api/login",{method:"POST",body:JSON.stringify({username,password})});
        setAuthenticated(true); setPassword(""); await loadRecords(); window.dispatchEvent(new Event("frenz-admin-session")); setMessage("Güvenli yönetici oturumu açıldı.");
      }
    } catch(e) { setError(e.message); }
    finally { setBusy(false); }
  };
  const logout = async () => {
    try { await api("/api/logout",{method:"POST",body:"{}"}); } catch {}
    setAuthenticated(false); setRecords([]); window.dispatchEvent(new Event("frenz-admin-session")); setMessage("Oturum kapatıldı.");
  };
  const remove = async (id) => {
    if (!window.confirm("Bu kaydı kalıcı olarak silmek istiyor musun?")) return;
    try { await api(`/api/records/${id}`,{method:"DELETE"}); await loadRecords(); }
    catch(e) { setError(e.message); }
  };

  return <div>
    <div style={{display:"flex",alignItems:"center",gap:12,flexWrap:"wrap"}}>
      <div style={{width:44,height:44,borderRadius:12,background:"#172b45",display:"grid",placeItems:"center"}}><ShieldCheck size={23}/></div>
      <div><div style={{fontSize:12,letterSpacing:2,color:"#8ea8c9"}}>FRENZ GRAND · CONTROL</div><h1 style={{margin:"3px 0",fontSize:26}}>Yönetici paneli</h1></div>
      {authenticated && <button onClick={logout} style={{...buttonStyle,marginLeft:"auto",background:"#25364d",color:"#fff"}}><LogOut size={15} style={{verticalAlign:"middle",marginRight:6}}/>Çıkış</button>}
    </div>
    <div style={{...panelStyle,display:"flex",gap:14,alignItems:"center",flexWrap:"wrap"}}>
      <div style={{flex:1,minWidth:160}}><div style={{fontSize:12,color:"#9bb1cd"}}>API DURUMU</div><strong>{health?.ok ? "Çalışıyor" : "Kontrol edilemiyor"}</strong><div style={{fontSize:12,color:"#8ba4c2",marginTop:4}}>{health?.service || "FRENZ GRAND OSINT API"}</div></div>
      <div><div style={{fontSize:12,color:"#9bb1cd"}}>D1 VERİTABANI</div><strong>{health?.databaseReady ? "Bağlı" : health?.databaseConfigured ? "Hazır değil" : "Yapılandırılmadı"}</strong></div>
    </div>
    {error && <div role="alert" style={{...panelStyle,borderColor:"#8d4545",color:"#ffb7b7"}}><AlertCircle size={16}/> {error}</div>}
    {message && <div role="status" style={{...panelStyle,borderColor:"#326b59",color:"#9be3c4"}}><CheckCircle2 size={16}/> {message}</div>}
    {!authenticated ? <form onSubmit={submit} style={panelStyle}>
      <h2 style={{marginTop:0,fontSize:19}}><LockKeyhole size={18} style={{verticalAlign:"middle",marginRight:8}}/>{setupRequired ? "İlk yönetici kurulumu" : "Yönetici girişi"}</h2>
      {setupRequired ? <>
        <p style={{color:"#a9bad0",lineHeight:1.6}}>Tek kullanımlık kurulum anahtarını Cloudflare Worker gizli değişkeninden al. Bu anahtarı sohbet veya herkese açık bir yere yazma.</p>
        <label>Kurulum anahtarı<input required type="password" autoComplete="off" value={setupSecret} onChange={e=>setSetupSecret(e.target.value)} style={fieldStyle}/></label>
      </> : <label>Kullanıcı adı<input required value={username} onChange={e=>setUsername(e.target.value)} style={fieldStyle}/></label>}
      <label>{setupRequired ? "Yeni yönetici şifresi" : "Şifre"}<input required minLength={setupRequired?12:1} type="password" autoComplete={setupRequired?"new-password":"current-password"} value={password} onChange={e=>setPassword(e.target.value)} style={fieldStyle}/></label>
      {setupRequired && <p style={{fontSize:12,color:"#93a8c2"}}>Şifre en az 12 karakter olmalı. Şifreni kimseyle paylaşma.</p>}
      <button disabled={busy} type="submit" style={buttonStyle}>{busy?"İşleniyor…":setupRequired?"Yönetici hesabını oluştur":"Giriş yap"}</button>
    </form> : <>
      <div style={{...panelStyle,display:"flex",gap:14,alignItems:"center",flexWrap:"wrap"}}>
        <div style={{flex:1,minWidth:150}}><div style={{fontSize:12,color:"#9bb1cd"}}>OTURUM</div><strong>{username}</strong><div style={{fontSize:12,color:"#8ba4c2",marginTop:4}}>HttpOnly · Secure · SameSite session</div></div>
        <div style={{display:"flex",gap:8,alignItems:"center"}}><Database size={19}/><strong>{records.length}</strong><span style={{color:"#9bb1cd"}}>sunucu kaydı</span></div>
        <button onClick={()=>refresh()} style={{...buttonStyle,background:"#25364d",color:"#fff"}}><RefreshCw size={15}/></button>
      </div>
      <div style={panelStyle}><h2 style={{fontSize:18,marginTop:0}}>Merkezi kayıtlar</h2>{records.length===0?<p style={{color:"#9bb1cd"}}>D1 veritabanında henüz kayıt yok.</p>:records.map(record=><div key={record.id} style={{display:"flex",gap:12,justifyContent:"space-between",padding:"12px 0",borderTop:"1px solid #293b52"}}><div style={{minWidth:0}}><strong>{record.title}</strong><div style={{fontSize:12,color:"#9bb1cd",marginTop:4}}>{record.module} · {record.kind} · {record.createdAt}</div><p style={{fontSize:13,color:"#b8c7da",overflowWrap:"anywhere"}}>{record.note || record.detail || record.url || "Not yok"}</p></div><button aria-label="Kaydı sil" onClick={()=>remove(record.id)} style={{alignSelf:"start",background:"transparent",border:0,color:"#ff9a9a",cursor:"pointer"}}><Trash2 size={17}/></button></div>)}</div>
    </>}
    <div style={{...panelStyle,fontSize:13,color:"#a9bad0",lineHeight:1.6}}>Güvenlik: API anahtarı tarayıcıya gönderilmez. Yönetici oturumu sunucu tarafında doğrulanır. Yönetici paneli yalnızca sana ait veya yetkili olduğun araştırma kayıtlarının yönetimi içindir.</div>
  </div>;
}
