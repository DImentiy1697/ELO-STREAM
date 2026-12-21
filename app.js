
/* AVALONE diagnostic: visible runtime and resource error reporting */
(function () {
  let panel;
  function showDiagnostic(message, detail) {
    try {
      if (!panel) {
        panel = document.createElement('div');
        panel.id = 'avalone-diagnostic';
        panel.style.cssText = [
          'position:fixed','left:10px','right:10px','bottom:10px','z-index:2147483647',
          'max-height:38vh','overflow:auto','padding:12px 14px',
          'background:#2b1018','color:#fff','border:1px solid #ff7185',
          'border-radius:8px','font:12px/1.45 Arial,sans-serif',
          'white-space:pre-wrap','overflow-wrap:anywhere',
          'box-shadow:0 4px 24px #0009'
        ].join(';');
        const close = document.createElement('button');
        close.type = 'button';
        close.textContent = 'Закрыть';
        close.style.cssText = 'float:right;margin-left:12px;padding:5px 9px';
        close.addEventListener('click', () => panel.remove());
        panel.appendChild(close);
        const heading = document.createElement('b');
        heading.textContent = 'AVALONE ELO — обнаружена ошибка';
        panel.appendChild(heading);
        const body = document.createElement('div');
        body.id = 'avalone-diagnostic-message';
        body.style.marginTop = '7px';
        panel.appendChild(body);
        document.body.appendChild(panel);
      }
      const body = panel.querySelector('#avalone-diagnostic-message');
      const line = document.createElement('div');
      line.textContent = message + (detail ? '\n' + detail : '');
      line.style.cssText = 'border-top:1px solid #74404a;padding-top:6px;margin-top:6px';
      body.appendChild(line);
    } catch (_) {}
  }

  window.addEventListener('error', function (event) {
    const target = event.target;
    if (target && target !== window) {
      const failedUrl = target.src || target.href || 'неизвестный ресурс';
      showDiagnostic('Не удалось загрузить ресурс:', failedUrl);
      return;
    }
    showDiagnostic(
      event.message || 'JavaScript error',
      (event.filename || '') + (event.lineno ? ':' + event.lineno : '') +
      (event.colno ? ':' + event.colno : '')
    );
  }, true);

  window.addEventListener('unhandledrejection', function (event) {
    const reason = event.reason;
    showDiagnostic(
      'Необработанная ошибка операции:',
      reason && (reason.stack || reason.message) ? (reason.stack || reason.message) : String(reason)
    );
  });

  window.AVALONE_DIAGNOSTIC_OK = true;
})();

const supabaseLib = window.supabase;
const supabase = supabaseLib?.createClient ? supabaseLib.createClient(window.AVALONE_SUPABASE_URL, window.AVALONE_SUPABASE_KEY) : null;
const $=id=>document.getElementById(id);
let db={players:[],guilds:[],matches:[]}, session=null;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>crypto.randomUUID();
function notice(m){alert(m)}
function openDialog(id){const d=$(id); if(!d)return; if(typeof d.showModal==='function'){try{d.showModal();return;}catch(e){}} d.setAttribute('open',''); d.classList.add('dialog-fallback-open');}
function closeDialog(d){if(!d)return; if(typeof d.close==='function' && d.open){try{d.close();return;}catch(e){}} d.removeAttribute('open'); d.classList.remove('dialog-fallback-open');}
function fillSelect(el,items,placeholder){el.innerHTML=items.length?items.map(x=>`<option value="${esc(x.id)}">${esc(x.name)}</option>`).join(''):`<option value="">${placeholder}</option>`}
async function refresh(){
 const [p,g,m]=await Promise.all([
  supabase.from('players').select('*').order('elo',{ascending:false}),
  supabase.from('guilds').select('*').order('elo',{ascending:false}),
  supabase.from('matches').select('*').order('created_at',{ascending:false}).limit(100)
 ]);
 for(const r of [p,g,m]) if(r.error) throw r.error;
 db.players=(p.data||[]).map(x=>({...x,name:x.nickname,w:x.wins,l:x.losses,guild:x.guild_id}));
 db.guilds=(g.data||[]).map(x=>({...x,name:x.name}));
 const map=new Map(db.players.map(x=>[x.id,x.name]));
 db.matches=(m.data||[]).map(x=>({winnerName:map.get(x.winner_id)||'Игрок',loserName:map.get(x.winner_id===x.player1_id?x.player2_id:x.player1_id)||'Игрок',ws:x.score1,ls:x.score2,change:'обновлён',date:x.created_at}));
 render();
}
function render(){
 $('playersCount').textContent=db.players.length;$('guildsCount').textContent=db.guilds.length;$('matchesCount').textContent=db.matches.length;
 $('playersTable').innerHTML=db.players.length?db.players.map((p,i)=>{const g=db.guilds.find(x=>x.id===p.guild);return `<tr><td>${i+1}</td><td><b>${esc(p.name)}</b></td><td>${g?esc(g.name):'—'}</td><td>${p.w+p.l}</td><td>${p.w}</td><td>${p.l}</td><td><b>${p.elo}</b></td></tr>`}).join(''):`<tr><td colspan="7" class="empty">Пока нет игроков. Добавь первого игрока.</td></tr>`;
 $('guildList').innerHTML=db.guilds.length?db.guilds.map((g,i)=>`<article class="guild"><small>#${i+1} • GUILD</small><h3>${esc(g.name)}</h3><b>${g.elo} ELO</b><p>${db.players.filter(p=>p.guild===g.id).length} игроков</p></article>`).join(''):`<p class="empty">Пока нет гильдий. Добавь первую гильдию.</p>`;
 $('matchList').innerHTML=db.matches.length?db.matches.map(m=>`<article class="match"><div><b>${esc(m.winnerName)} победил ${esc(m.loserName)}</b><small>${new Date(m.date).toLocaleString('ru-RU')}</small></div><strong>${m.ws} : ${m.ls}</strong><small>Изменение Elo: ${m.change}</small></article>`).join(''):`<p class="empty">История матчей пока пуста.</p>`;
 fillSelect($('playerGuild'),db.guilds,'Без гильдии');fillSelect($('winnerSelect'),db.players,'Сначала добавь игроков');fillSelect($('loserSelect'),db.players,'Сначала добавь игроков');
 const opts=[...db.players,...db.guilds];fillSelect($('ovLeft'),opts,'Нет участников');fillSelect($('ovRight'),opts,'Нет участников');updatePreview();
}
function updatePreview(){ $('pLeft').textContent=$('ovLeft').selectedOptions[0]?.textContent||'УЧАСТНИК 1';$('pRight').textContent=$('ovRight').selectedOptions[0]?.textContent||'УЧАСТНИК 2';$('pScore').textContent=`${$('ovLS').value||0} : ${$('ovRS').value||0}`;$('preview').style.setProperty('--scale',Number($('ovScale').value)/100);$('preview').className='preview theme-'+$('ovTheme').value; }
function requireAuth(){if(!session){notice('Сначала войди в аккаунт стримера.');openDialog('authDialog');return false}return true}
$('authButton').onclick=()=>{if(session){supabase.auth.signOut().then(()=>{session=null;authUI()});}else{openDialog('authDialog');}};
$('authForm').onsubmit=async e=>{e.preventDefault();if(!supabase)return notice('Не загрузилась библиотека авторизации. Обнови страницу или проверь интернет.');const f=new FormData(e.target);const {data,error}=await supabase.auth.signInWithPassword({email:f.get('email'),password:f.get('password')});if(error)return notice(error.message);session=data.session;closeDialog($('authDialog'));authUI();notice('Вход выполнен.');};
$('signUpButton').onclick=async()=>{if(!supabase)return notice('Не загрузилась библиотека авторизации. Обнови страницу или проверь интернет.');const f=new FormData($('authForm')); const {data,error}=await supabase.auth.signUp({email:f.get('email'),password:f.get('password')});if(error)return notice(error.message);notice(data.session?'Аккаунт создан.':'Проверь почту и подтверди регистрацию.');};
async function authUI(){ $('authStatus').textContent=session?'Вход выполнен':'Не выполнен вход';$('authButton').textContent=session?'Выйти':'Войти / Регистрация';}
if(supabase){supabase.auth.onAuthStateChange((_event,s)=>{session=s;authUI()});} else { $('authStatus').textContent='Нет подключения к системе'; }
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>closeDialog(b.closest('dialog')));
$('openPlayer').onclick=()=>requireAuth()&&openDialog('playerDialog');
$('openGuild').onclick=()=>requireAuth()&&openDialog('guildDialog');
$('openMatch').onclick=()=>{if(!requireAuth())return;if(db.players.length<2)return notice('Для матча добавь минимум двух игроков.');openDialog('matchDialog')};
$('guildForm').onsubmit=async e=>{e.preventDefault();if(!requireAuth())return;const f=new FormData(e.target),name=String(f.get('name')).trim();const {error}=await supabase.from('guilds').insert({name,elo:Number(f.get('elo'))});if(error)return notice(error.message);e.target.reset();closeDialog($('guildDialog'));await refresh()};
$('playerForm').onsubmit=async e=>{e.preventDefault();if(!requireAuth())return;const f=new FormData(e.target);const {error}=await supabase.from('players').insert({nickname:String(f.get('name')).trim(),guild_id:f.get('guild')||null,elo:Number(f.get('elo'))});if(error)return notice(error.message);e.target.reset();closeDialog($('playerDialog'));await refresh()};
$('matchForm').onsubmit=async e=>{e.preventDefault();if(!requireAuth())return;const f=new FormData(e.target),w=db.players.find(p=>p.id===f.get('winner')),l=db.players.find(p=>p.id===f.get('loser'));if(!w||!l||w.id===l.id)return notice('Выбери двух разных игроков.');
 const expected=1/(1+Math.pow(10,(l.elo-w.elo)/400)),change=Math.max(1,Math.round(32*(1-expected))),newW=w.elo+change,newL=Math.max(0,l.elo-change);
 const {data:match,error:me}=await supabase.from('matches').insert({player1_id:w.id,player2_id:l.id,winner_id:w.id,score1:Number(f.get('winnerScore')),score2:Number(f.get('loserScore')),created_by:session.user.id}).select().single();
 if(me)return notice(me.message);
 const updates=await Promise.all([
  supabase.from('players').update({elo:newW,wins:w.w+1}).eq('id',w.id),
  supabase.from('players').update({elo:newL,losses:l.l+1}).eq('id',l.id),
  supabase.from('rating_history').insert([{player_id:w.id,match_id:match.id,old_elo:w.elo,new_elo:newW},{player_id:l.id,match_id:match.id,old_elo:l.elo,new_elo:newL}])
 ]);
 const failed=updates.find(x=>x.error);if(failed)return notice('Матч записан, но обновление рейтинга требует исправления: '+failed.error.message);
 e.target.reset();closeDialog($('matchDialog'));await refresh();notice(`Рейтинг обновлён: ${w.name} +${change}, ${l.name} −${change}`);
};
['ovLeft','ovRight','ovLS','ovRS','ovScale','ovTheme'].forEach(k=>$(k).addEventListener('input',updatePreview));
$('saveOverlay').onclick=()=>{localStorage.setItem('avalone_overlay_v4',JSON.stringify({left:$('ovLeft').value,right:$('ovRight').value,leftName:$('ovLeft').selectedOptions[0]?.textContent||'УЧАСТНИК 1',rightName:$('ovRight').selectedOptions[0]?.textContent||'УЧАСТНИК 2',ls:$('ovLS').value,rs:$('ovRS').value,scale:$('ovScale').value,theme:$('ovTheme').value}));notice('Настройки оверлея сохранены в этом браузере.')};
(async()=>{if(!supabase){notice('Не удалось загрузить Supabase. Проверь интернет и обнови страницу.');await authUI();return;}try{await refresh()}catch(e){notice('Ошибка загрузки Supabase: '+e.message)}await authUI();})();
if(supabase){supabase.channel('avalone-live').on('postgres_changes',{event:'*',schema:'public',table:'players'},()=>refresh()).on('postgres_changes',{event:'*',schema:'public',table:'guilds'},()=>refresh()).on('postgres_changes',{event:'*',schema:'public',table:'matches'},()=>refresh()).subscribe();}
