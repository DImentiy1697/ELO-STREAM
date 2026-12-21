import { useEffect, useMemo, useState } from "react";
import {
  Activity, ArrowDownRight, ArrowUpRight, BarChart3, ChevronDown, ChevronRight,
  CircleHelp, Crown, Gamepad2, LayoutDashboard, LogOut, Menu, Plus, Search,
  Settings2, ShieldCheck, Swords, Trophy, Users, X, Zap
} from "lucide-react";
import { configured, dateLabel, Guild, initials, Match, Player, supabase } from "./lib";

type Tab = "overview" | "players" | "guilds" | "matches" | "overlay";
type Toast = { text: string; kind?: "error" | "success" } | null;

export default function App() {
  const [tab, setTab] = useState<Tab>("overview");
  const [players, setPlayers] = useState<Player[]>([]);
  const [guilds, setGuilds] = useState<Guild[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [session, setSession] = useState<any>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "signup">("login");
  const [modal, setModal] = useState<"player" | "guild" | "match" | null>(null);
  const [toast, setToast] = useState<Toast>(null);
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState("");
  const [mobileNav, setMobileNav] = useState(false);
  const [overlay, setOverlay] = useState({ left: "", right: "", ls: 0, rs: 0, scale: 100, theme: "violet" });
  const [form, setForm] = useState<Record<string, string>>({});

  const notify = (text: string, kind: "error" | "success" = "success") => {
    setToast({ text, kind }); window.setTimeout(() => setToast(null), 3600);
  };

  async function loadData() {
    if (!supabase) return;
    const [p, g, m] = await Promise.all([
      supabase.from("players").select("*, guilds(name)").order("elo", { ascending: false }),
      supabase.from("guilds").select("*").order("elo", { ascending: false }),
      supabase.from("matches").select("*").order("created_at", { ascending: false }).limit(100)
    ]);
    if (p.error) throw p.error;
    if (g.error) throw g.error;
    if (m.error) throw m.error;
    const playerRows = (p.data ?? []) as Player[];
    setPlayers(playerRows);
    setGuilds((g.data ?? []) as Guild[]);
    const byId = new Map(playerRows.map(row => [row.id, row]));
    setMatches(((m.data ?? []) as Match[]).map(row => ({
      ...row,
      p1: byId.get(row.player1_id) ? { nickname: byId.get(row.player1_id)!.nickname } : null,
      p2: byId.get(row.player2_id) ? { nickname: byId.get(row.player2_id)!.nickname } : null,
      winner: byId.get(row.winner_id) ? { nickname: byId.get(row.winner_id)!.nickname } : null
    })));
  }

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!supabase) return;
    loadData().catch(e => notify(e.message || "Не удалось загрузить данные", "error"));
    const channel = supabase.channel("avalone-live-v2")
      .on("postgres_changes", { event: "*", schema: "public", table: "players" }, () => loadData().catch(() => {}))
      .on("postgres_changes", { event: "*", schema: "public", table: "guilds" }, () => loadData().catch(() => {}))
      .on("postgres_changes", { event: "*", schema: "public", table: "matches" }, () => loadData().catch(() => {}))
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  const filteredPlayers = useMemo(() => players.filter(p =>
    p.nickname.toLowerCase().includes(query.toLowerCase()) ||
    (p.guild?.name ?? "").toLowerCase().includes(query.toLowerCase())
  ), [players, query]);

  async function signIn(e: React.FormEvent) {
    e.preventDefault(); if (!supabase) return;
    setBusy(true);
    const email = form.email || "", password = form.password || "";
    const result = authMode === "login"
      ? await supabase.auth.signInWithPassword({ email, password })
      : await supabase.auth.signUp({ email, password });
    setBusy(false);
    if (result.error) return notify(result.error.message, "error");
    setAuthOpen(false); setForm({});
    notify(authMode === "signup" ? "Аккаунт создан. Если включено подтверждение email — проверь почту." : "Вход выполнен.");
  }

  async function signOut() {
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    if (error) notify(error.message, "error"); else notify("Вы вышли из аккаунта.");
  }

  function openModal(type: "player" | "guild" | "match") {
    if (!session) { setAuthOpen(true); notify("Войдите, чтобы вносить изменения.", "error"); return; }
    setForm({ elo: "1000", score1: "1", score2: "0" }); setModal(type);
  }

  async function addPlayer(e: React.FormEvent) {
    e.preventDefault(); if (!supabase) return;
    setBusy(true);
    const { error } = await supabase.from("players").insert({
      nickname: form.nickname?.trim(), game_id: form.game_id?.trim() || null,
      guild_id: form.guild_id || null, elo: Number(form.elo || 1000)
    });
    setBusy(false);
    if (error) return notify(error.message, "error");
    setModal(null); await loadData(); notify("Игрок добавлен.");
  }

  async function addGuild(e: React.FormEvent) {
    e.preventDefault(); if (!supabase) return;
    setBusy(true);
    const { error } = await supabase.from("guilds").insert({
      name: form.name?.trim(), tag: form.tag?.trim() || null, elo: Number(form.elo || 1000)
    });
    setBusy(false);
    if (error) return notify(error.message, "error");
    setModal(null); await loadData(); notify("Гильдия добавлена.");
  }

  async function addMatch(e: React.FormEvent) {
    e.preventDefault(); if (!supabase) return;
    setBusy(true);
    const { data, error } = await supabase.rpc("submit_match", {
      p_player1: form.player1, p_player2: form.player2, p_winner: form.winner,
      p_score1: Number(form.score1), p_score2: Number(form.score2)
    });
    setBusy(false);
    if (error) return notify(error.message, "error");
    setModal(null); await loadData();
    const change = typeof data === "number" ? data : Number((data as any)?.elo_change ?? 0);
    notify(`Результат сохранён. Рейтинг пересчитан${change ? `: ${change} Elo` : ""}.`);
  }

  function saveOverlay() {
    const payload = { ...overlay, leftName: players.find(p => p.id === overlay.left)?.nickname || "УЧАСТНИК 1", rightName: players.find(p => p.id === overlay.right)?.nickname || "УЧАСТНИК 2" };
    localStorage.setItem("avalone_overlay_v2", JSON.stringify(payload));
    notify("Настройки оверлея сохранены в этом браузере.");
  }

  const nav = [
    { id: "overview" as Tab, label: "Обзор", icon: LayoutDashboard },
    { id: "players" as Tab, label: "Игроки", icon: Users },
    { id: "guilds" as Tab, label: "Гильдии", icon: ShieldCheck },
    { id: "matches" as Tab, label: "Матчи", icon: Swords },
    { id: "overlay" as Tab, label: "Оверлей", icon: Settings2 }
  ];
  const totalWins = players.reduce((a, p) => a + p.wins, 0);
  const totalLosses = players.reduce((a, p) => a + p.losses, 0);

  return <div className="app-shell">
    <aside className={`sidebar ${mobileNav ? "open" : ""}`}>
      <div className="brand"><div className="brand-mark">A</div><div><b>AVALONE</b><span>ELO PLATFORM</span></div><button className="icon-btn close-nav" onClick={() => setMobileNav(false)}><X size={18}/></button></div>
      <div className="workspace"><span className="workspace-dot"/><div><b>Global ranking</b><small>Free Fire ecosystem</small></div><ChevronDown size={15}/></div>
      <div className="nav-label">ПЛАТФОРМА</div>
      <nav>{nav.map(n => <button key={n.id} className={`nav-item ${tab === n.id ? "active" : ""}`} onClick={() => { setTab(n.id); setMobileNav(false); }}><n.icon size={18}/><span>{n.label}</span>{tab === n.id && <span className="nav-active-dot"/>}</button>)}</nav>
      <div className="sidebar-bottom"><div className="season-card"><div className="season-icon"><Zap size={16}/></div><b>Рейтинг в реальном времени</b><p>Единая таблица для всех стримеров.</p></div><div className="user-row"><div className="avatar">{session?.user?.email ? initials(session.user.email) : "G"}</div><div className="user-meta"><b>{session?.user?.email ? session.user.email.split("@")[0] : "Гость"}</b><small>{session ? "Аккаунт стримера" : "Только просмотр"}</small></div>{session ? <button className="icon-btn" onClick={signOut} title="Выйти"><LogOut size={17}/></button> : <button className="icon-btn" onClick={() => setAuthOpen(true)} title="Войти"><ChevronRight size={18}/></button>}</div></div>
    </aside>
    {mobileNav && <div className="scrim" onClick={() => setMobileNav(false)}/>}
    <main className="main">
      <header className="topbar"><div className="top-left"><button className="icon-btn menu-btn" onClick={() => setMobileNav(true)}><Menu size={20}/></button><div className="crumb">Платформа <ChevronRight size={14}/> <b>{nav.find(n => n.id === tab)?.label}</b></div></div><div className="top-actions"><div className="status"><i/>СИСТЕМА АКТИВНА</div>{session ? <button className="profile-pill" onClick={signOut}><span className="avatar small">{initials(session.user.email || "A")}</span><span>{session.user.email}</span><LogOut size={15}/></button> : <button className="button button-outline" onClick={() => setAuthOpen(true)}>Войти в аккаунт</button>}</div></header>
      <div className="page">
        {tab === "overview" && <><div className="welcome-row"><div><div className="eyebrow"><span/> FREE FIRE COMPETITIVE NETWORK</div><h1>Рейтинг, который<br/><em>говорит за тебя.</em></h1><p className="subhead">Глобальная система рейтинга игроков и гильдий.</p></div><div className="welcome-actions"><button className="button button-primary" onClick={() => openModal("match")}><Plus size={17}/> Добавить результат</button><button className="button button-outline" onClick={() => openModal("player")}><Users size={17}/> Новый игрок</button></div></div>
          <div className="hero-strip"><div className="hero-emblem"><Crown size={25}/></div><div><b>AVALONE GLOBAL RANKING</b><p>Одна база данных. Общий рейтинг. Единые правила.</p></div><span className="hero-tag">SEASON 01</span></div>
          <div className="stat-grid">
            <Stat icon={<Users/>} label="ВСЕГО ИГРОКОВ" value={players.length} hint="В глобальной базе" />
            <Stat icon={<ShieldCheck/>} label="ГИЛЬДИИ" value={guilds.length} hint="Зарегистрировано" />
            <Stat icon={<Swords/>} label="СЫГРАНО МАТЧЕЙ" value={matches.length} hint="Последние 100" />
            <Stat icon={<Activity/>} label="ПОБЕДЫ" value={totalWins} hint={`${totalLosses} поражений`} />
          </div>
          <div className="content-grid"><section className="panel"><div className="panel-head"><div><div className="eyebrow">GLOBAL LEADERBOARD</div><h2>Топ игроков</h2></div><button className="text-button" onClick={() => setTab("players")}>Все игроки <ChevronRight size={15}/></button></div><PlayerRows players={players.slice(0,5)}/></section>
            <section className="panel"><div className="panel-head"><div><div className="eyebrow">GUILD POWER</div><h2>Топ гильдий</h2></div><button className="text-button" onClick={() => setTab("guilds")}>Все гильдии <ChevronRight size={15}/></button></div><GuildRows guilds={guilds.slice(0,5)}/></section></div>
          <section className="panel"><div className="panel-head"><div><div className="eyebrow">LATEST ACTIVITY</div><h2>Последние матчи</h2></div><button className="text-button" onClick={() => setTab("matches")}>История <ChevronRight size={15}/></button></div><MatchRows matches={matches.slice(0,5)}/></section>
        </>}
        {tab === "players" && <><PageHeading eyebrow="INDIVIDUAL RANKING" title="Игроки" desc="Глобальный рейтинг участников платформы." action={<button className="button button-primary" onClick={() => openModal("player")}><Plus size={17}/> Добавить игрока</button>}/><div className="toolbar"><div className="search"><Search size={17}/><input placeholder="Поиск игрока или гильдии..." value={query} onChange={e => setQuery(e.target.value)}/></div><span className="result-count">{filteredPlayers.length} игроков</span></div><section className="panel table-panel"><div className="table-wrap"><table><thead><tr><th>МЕСТО</th><th>ИГРОК</th><th>ГИЛЬДИЯ</th><th>МАТЧИ</th><th>В / П</th><th>WIN RATE</th><th>ELO</th></tr></thead><tbody>{filteredPlayers.map((p,i)=><tr key={p.id}><td><Rank n={i+1}/></td><td><div className="identity"><div className="avatar">{initials(p.nickname)}</div><b>{p.nickname}</b></div></td><td>{p.guild?.name || "—"}</td><td>{p.wins+p.losses}</td><td><span className="win-text">{p.wins}</span> / <span className="loss-text">{p.losses}</span></td><td>{p.wins+p.losses ? Math.round(p.wins/(p.wins+p.losses)*100) : 0}%</td><td><b className="elo">{p.elo.toLocaleString("ru-RU")}</b></td></tr>)}</tbody></table>{filteredPlayers.length===0 && <Empty text="Игроки пока не добавлены."/>}</div></section></>}
        {tab === "guilds" && <><PageHeading eyebrow="GUILD RANKING" title="Гильдии" desc="Сила и положение гильдий в общем рейтинге." action={<button className="button button-primary" onClick={() => openModal("guild")}><Plus size={17}/> Добавить гильдию</button>}/><div className="guild-grid">{guilds.map((g,i)=><div className="guild-card" key={g.id}><div className="guild-top"><Rank n={i+1}/><div className="guild-symbol"><ShieldCheck size={22}/></div><span className="guild-tag">{g.tag || "GUILD"}</span></div><h3>{g.name}</h3><div className="guild-score"><span>ELO РЕЙТИНГ</span><b>{g.elo.toLocaleString("ru-RU")}</b></div><div className="guild-foot"><span>В глобальном рейтинге</span><ChevronRight size={16}/></div></div>)}</div>{guilds.length===0 && <section className="panel"><Empty text="Гильдии пока не добавлены."/></section>}</>}
        {tab === "matches" && <><PageHeading eyebrow="MATCH CENTER" title="История матчей" desc="Каждый результат сохраняется в общей базе и влияет на Elo." action={<button className="button button-primary" onClick={() => openModal("match")}><Plus size={17}/> Добавить результат</button>}/><section className="panel"><MatchRows matches={matches}/>{matches.length===0 && <Empty text="Матчей пока нет. Добавь первый результат."/>}</section></>}
        {tab === "overlay" && <><PageHeading eyebrow="BROADCAST TOOLS" title="Stream overlay" desc="Настрой табло для OBS Studio и PRISM Live."/><div className="overlay-layout"><section className="panel overlay-settings"><h2>Настройки табло</h2><label>Левый игрок<select value={overlay.left} onChange={e=>setOverlay({...overlay,left:e.target.value})}><option value="">Выбрать игрока</option>{players.map(p=><option value={p.id} key={p.id}>{p.nickname}</option>)}</select></label><label>Правый игрок<select value={overlay.right} onChange={e=>setOverlay({...overlay,right:e.target.value})}><option value="">Выбрать игрока</option>{players.map(p=><option value={p.id} key={p.id}>{p.nickname}</option>)}</select></label><div className="two-inputs"><label>Счёт слева<input type="number" min="0" value={overlay.ls} onChange={e=>setOverlay({...overlay,ls:Number(e.target.value)})}/></label><label>Счёт справа<input type="number" min="0" value={overlay.rs} onChange={e=>setOverlay({...overlay,rs:Number(e.target.value)})}/></label></div><label>Масштаб <b>{overlay.scale}%</b><input type="range" min="70" max="140" value={overlay.scale} onChange={e=>setOverlay({...overlay,scale:Number(e.target.value)})}/></label><button className="button button-primary full" onClick={saveOverlay}>Сохранить настройки</button><a className="button button-outline full" href="./overlay.html" target="_blank">Открыть страницу оверлея <ChevronRight size={16}/></a><p className="muted-note">На этом этапе настройки хранятся в браузере, где их сохранили. Синхронизацию между устройствами добавим отдельным этапом.</p></section><section className="panel preview-panel"><div className="eyebrow">LIVE PREVIEW</div><h2>Предпросмотр табло</h2><div className="scoreboard" style={{transform:`scale(${overlay.scale/100})`}}><div>{players.find(p=>p.id===overlay.left)?.nickname || "TEAM ONE"}</div><strong>{overlay.ls} <i>:</i> {overlay.rs}</strong><div>{players.find(p=>p.id===overlay.right)?.nickname || "TEAM TWO"}</div></div><p className="muted-note">Скопируй URL опубликованного файла overlay.html в Browser Source OBS или PRISM.</p></section></div></>}
      </div>
      <footer><span>◈ AVALONE ELO</span><span>GLOBAL FREE FIRE RANKING PLATFORM</span><span>v2.0</span></footer>
    </main>
    {modal && <div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setModal(null)}}><form className="modal" onSubmit={modal==="player"?addPlayer:modal==="guild"?addGuild:addMatch}><button type="button" className="modal-close icon-btn" onClick={()=>setModal(null)}><X size={19}/></button><div className="eyebrow">AVALONE DATABASE</div><h2>{modal==="player"?"Новый игрок":modal==="guild"?"Новая гильдия":"Добавить результат"}</h2>
      {modal==="player" && <><Field label="Игровой ник"><input required maxLength={32} value={form.nickname||""} onChange={e=>setForm({...form,nickname:e.target.value})} placeholder="Например, AVALONEx"/></Field><Field label="Игровой ID"><input value={form.game_id||""} onChange={e=>setForm({...form,game_id:e.target.value})} placeholder="Необязательно"/></Field><Field label="Гильдия"><select value={form.guild_id||""} onChange={e=>setForm({...form,guild_id:e.target.value})}><option value="">Без гильдии</option>{guilds.map(g=><option value={g.id} key={g.id}>{g.name}</option>)}</select></Field><Field label="Стартовый Elo"><input type="number" min="0" value={form.elo||"1000"} onChange={e=>setForm({...form,elo:e.target.value})}/></Field></>}
      {modal==="guild" && <><Field label="Название гильдии"><input required maxLength={40} value={form.name||""} onChange={e=>setForm({...form,name:e.target.value})}/></Field><Field label="Тег"><input maxLength={10} value={form.tag||""} onChange={e=>setForm({...form,tag:e.target.value})} placeholder="AVLN"/></Field><Field label="Стартовый Elo"><input type="number" min="0" value={form.elo||"1000"} onChange={e=>setForm({...form,elo:e.target.value})}/></Field></>}
      {modal==="match" && <><Field label="Игрок 1"><select required value={form.player1||""} onChange={e=>setForm({...form,player1:e.target.value})}><option value="">Выбрать</option>{players.map(p=><option key={p.id} value={p.id}>{p.nickname} · {p.elo} Elo</option>)}</select></Field><Field label="Игрок 2"><select required value={form.player2||""} onChange={e=>setForm({...form,player2:e.target.value})}><option value="">Выбрать</option>{players.map(p=><option key={p.id} value={p.id}>{p.nickname} · {p.elo} Elo</option>)}</select></Field><Field label="Победитель"><select required value={form.winner||""} onChange={e=>setForm({...form,winner:e.target.value})}><option value="">Выбрать победителя</option>{[form.player1,form.player2].filter(Boolean).map(id=>{const p=players.find(x=>x.id===id);return p?<option key={id} value={id}>{p.nickname}</option>:null})}</select></Field><div className="two-inputs"><Field label="Счёт игрока 1"><input type="number" min="0" value={form.score1||"1"} onChange={e=>setForm({...form,score1:e.target.value})}/></Field><Field label="Счёт игрока 2"><input type="number" min="0" value={form.score2||"0"} onChange={e=>setForm({...form,score2:e.target.value})}/></Field></div><p className="modal-note">Рейтинг пересчитывается серверной функцией в одной транзакции. Подтверждение соперника не требуется.</p></>}
      <button className="button button-primary full" disabled={busy}>{busy?"Сохранение...":"Сохранить"}</button></form></div>}
    {authOpen && <div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setAuthOpen(false)}}><form className="modal" onSubmit={signIn}><button type="button" className="modal-close icon-btn" onClick={()=>setAuthOpen(false)}><X size={19}/></button><div className="eyebrow">STREAMER ACCOUNT</div><h2>{authMode==="login"?"Вход в аккаунт":"Регистрация"}</h2><Field label="Email"><input required type="email" value={form.email||""} onChange={e=>setForm({...form,email:e.target.value})}/></Field><Field label="Пароль"><input required minLength={6} type="password" value={form.password||""} onChange={e=>setForm({...form,password:e.target.value})}/></Field><button className="button button-primary full" disabled={busy}>{busy?"Подождите...":authMode==="login"?"Войти":"Создать аккаунт"}</button><button type="button" className="text-button centered" onClick={()=>setAuthMode(authMode==="login"?"signup":"login")}>{authMode==="login"?"Нет аккаунта? Зарегистрироваться":"Уже есть аккаунт? Войти"}</button></form></div>}
    {toast && <div className={`toast ${toast.kind==="error"?"error":""}`}>{toast.kind==="error"?<CircleHelp size={18}/>:<ShieldCheck size={18}/>} {toast.text}</div>}
    {!configured && <div className="config-warning">Не настроено подключение к Supabase. Добавь переменные VITE_SUPABASE_URL и VITE_SUPABASE_ANON_KEY.</div>}
  </div>;
}

function Stat({icon,label,value,hint}:{icon:React.ReactNode;label:string;value:number;hint:string}) {
  return <div className="stat-card"><div className="stat-top"><span>{label}</span><i>{icon}</i></div><b>{value.toLocaleString("ru-RU")}</b><small>{hint}</small></div>;
}
function PageHeading({eyebrow,title,desc,action}:{eyebrow:string;title:string;desc:string;action?:React.ReactNode}) {
  return <div className="page-heading"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{desc}</p></div>{action}</div>;
}
function Rank({n}:{n:number}) { return <span className={`rank rank-${n<=3?n:"other"}`}>{String(n).padStart(2,"0")}</span>; }
function Empty({text}:{text:string}) { return <div className="empty-state"><div className="empty-icon"><Gamepad2 size={22}/></div><b>{text}</b><span>Здесь появятся реальные данные общей базы.</span></div>; }
function PlayerRows({players}:{players:Player[]}) {
  return <div className="compact-list">{players.map((p,i)=><div className="compact-row" key={p.id}><Rank n={i+1}/><div className="avatar">{initials(p.nickname)}</div><div className="row-main"><b>{p.nickname}</b><small>{p.guild?.name || "Без гильдии"}</small></div><div className="row-score"><b>{p.elo.toLocaleString("ru-RU")}</b><small>ELO</small></div></div>)}{players.length===0&&<Empty text="Пока нет игроков"/>}</div>;
}
function GuildRows({guilds}:{guilds:Guild[]}) {
  return <div className="compact-list">{guilds.map((g,i)=><div className="compact-row" key={g.id}><Rank n={i+1}/><div className="guild-mini"><ShieldCheck size={17}/></div><div className="row-main"><b>{g.name}</b><small>{g.tag||"GUILD"}</small></div><div className="row-score"><b>{g.elo.toLocaleString("ru-RU")}</b><small>ELO</small></div></div>)}{guilds.length===0&&<Empty text="Пока нет гильдий"/>}</div>;
}
function MatchRows({matches}:{matches:Match[]}) {
  return <div className="match-list">{matches.map(m=>{const winner=m.winner?.nickname||"Победитель";const loser=m.winner_id===m.player1_id?m.p2?.nickname||"Игрок":m.p1?.nickname||"Игрок";return <div className="match-row" key={m.id}><div className="match-icon"><Swords size={17}/></div><div className="match-names"><b>{winner} <span>победил</span> {loser}</b><small>{dateLabel(m.created_at)}</small></div><div className="match-score">{m.score1} : {m.score2}</div><div className="match-elo"><ArrowUpRight size={15}/> +{m.elo_change ?? "—"}</div></div>;})}{matches.length===0&&<Empty text="История матчей пока пуста"/>}</div>;
}
function Field({label,children}:{label:string;children:React.ReactNode}) { return <label className="field"><span>{label}</span>{children}</label>; }
