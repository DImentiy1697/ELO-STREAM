const KEY='avalone_elo_data_v3', OKEY='avalone_elo_overlay_v3';
const $=id=>document.getElementById(id);
let db=load();
function load(){try{return JSON.parse(localStorage.getItem(KEY))||{players:[],guilds:[],matches:[]}}catch{return {players:[],guilds:[],matches:[]}}}
function save(){localStorage.setItem(KEY,JSON.stringify(db));render()}
function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function id(){return crypto.randomUUID?crypto.randomUUID():String(Date.now())+Math.random()}
function open(d){d.showModal()}
function fillSelect(el,items,placeholder){el.innerHTML=items.length?items.map(x=>`<option value="${esc(x.id)}">${esc(x.name)}</option>`).join(''):`<option value="">${placeholder}</option>`}
function render(){
 $('playersCount').textContent=db.players.length;$('guildsCount').textContent=db.guilds.length;$('matchesCount').textContent=db.matches.length;
 const sorted=[...db.players].sort((a,b)=>b.elo-a.elo);
 $('playersTable').innerHTML=sorted.length?sorted.map((p,i)=>{const g=db.guilds.find(x=>x.id===p.guild);return `<tr><td>${i+1}</td><td><b>${esc(p.name)}</b>${p.gameId?`<small>ID: ${esc(p.gameId)}</small>`:''}</td><td>${g?esc(g.name):'—'}</td><td>${p.w+p.l}</td><td>${p.w}</td><td>${p.l}</td><td><b>${p.elo}</b></td></tr>`}).join(''):`<tr><td colspan="7" class="empty">Пока нет игроков. Добавь первого игрока.</td></tr>`;
 const gs=[...db.guilds].sort((a,b)=>b.elo-a.elo);
 $('guildList').innerHTML=gs.length?gs.map((g,i)=>`<article class="guild"><small>#${i+1} • GUILD</small><h3>${esc(g.name)}</h3><b>${g.elo} ELO</b><p>${g.tag?`Тег: ${esc(g.tag)} · `:''}${db.players.filter(p=>p.guild===g.id).length} игроков</p></article>`).join(''):`<p class="empty">Пока нет гильдий. Добавь первую гильдию.</p>`;
 $('matchList').innerHTML=db.matches.length?[...db.matches].reverse().map(m=>`<article class="match"><div><b>${esc(m.winnerName)} победил ${esc(m.loserName)}</b><small>${new Date(m.date).toLocaleString('ru-RU')}</small></div><strong>${m.ws} : ${m.ls}</strong><small>+${m.change} / −${m.change} Elo</small></article>`).join(''):`<p class="empty">История матчей пока пуста.</p>`;
 fillSelect($('playerGuild'),db.guilds,'Нет доступных гильдий');fillSelect($('winnerSelect'),db.players,'Сначала добавь игроков');fillSelect($('loserSelect'),db.players,'Сначала добавь игроков');
 const overlay=JSON.parse(localStorage.getItem(OKEY)||'{}');const opts=[...db.players,...db.guilds];fillSelect($('ovLeft'),opts,'Нет участников');fillSelect($('ovRight'),opts,'Нет участников');
 updatePreview();
}
function updatePreview(){const l=$('ovLeft').selectedOptions[0]?.textContent||'УЧАСТНИК 1',r=$('ovRight').selectedOptions[0]?.textContent||'УЧАСТНИК 2';$('pLeft').textContent=l;$('pRight').textContent=r;$('pScore').textContent=`${$('ovLS').value||0} : ${$('ovRS').value||0}`;$('preview').style.setProperty('--scale',Number($('ovScale').value)/100);$('preview').className='preview theme-'+$('ovTheme').value}
$('openPlayer').onclick=()=>$('playerDialog').showModal();$('openGuild').onclick=()=>$('guildDialog').showModal();$('openMatch').onclick=()=>{if(db.players.length<2){alert('Для матча добавь минимум двух игроков.');return}$('matchDialog').showModal()};
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close());
$('guildForm').onsubmit=e=>{e.preventDefault();const f=new FormData(e.target);const name=String(f.get('name')).trim();if(db.guilds.some(g=>g.name.toLowerCase()===name.toLowerCase())){alert('Такая гильдия уже есть.');return}db.guilds.push({id:id(),name,tag:String(f.get('tag')).trim(),elo:Number(f.get('elo'))});e.target.reset();$('guildDialog').close();save()};
$('playerForm').onsubmit=e=>{e.preventDefault();const f=new FormData(e.target);const name=String(f.get('name')).trim();if(db.players.some(p=>p.name.toLowerCase()===name.toLowerCase())){alert('Игрок с таким ником уже есть.');return}db.players.push({id:id(),name,gameId:String(f.get('gameId')).trim(),guild:String(f.get('guild')),elo:Number(f.get('elo')),w:0,l:0});e.target.reset();$('playerDialog').close();save()};
$('matchForm').onsubmit=e=>{e.preventDefault();const f=new FormData(e.target),w=db.players.find(p=>p.id===f.get('winner')),l=db.players.find(p=>p.id===f.get('loser'));if(!w||!l||w.id===l.id){alert('Выбери двух разных игроков.');return}const expected=1/(1+Math.pow(10,(l.elo-w.elo)/400)),k=32,change=Math.max(1,Math.round(k*(1-expected)));w.elo+=change;l.elo=Math.max(0,l.elo-change);w.w++;l.l++;const ws=Number(f.get('winnerScore')),ls=Number(f.get('loserScore'));db.matches.push({id:id(),winner:w.id,loser:l.id,winnerName:w.name,loserName:l.name,ws,ls,change,date:new Date().toISOString()});e.target.reset();$('matchDialog').close();save()};
['ovLeft','ovRight','ovLS','ovRS','ovScale','ovTheme'].forEach(k=>$(k).addEventListener('input',updatePreview));
$('saveOverlay').onclick=()=>{const s={left:$('ovLeft').value,right:$('ovRight').value,leftName:$('pLeft').textContent,rightName:$('pRight').textContent,ls:$('ovLS').value,rs:$('ovRS').value,scale:$('ovScale').value,theme:$('ovTheme').value};localStorage.setItem(OKEY,JSON.stringify(s));alert('Настройки сохранены в этом браузере.')};
render();
