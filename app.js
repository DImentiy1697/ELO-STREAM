const players=[
{name:"DILLDOБЕК",guild:"AVALONE",matches:28,w:21,l:7,elo:1842},
{name:"ZAICHIK67",guild:"OXFORD",matches:24,w:18,l:6,elo:1790},
{name:"SHEHA",guild:"AVALONE",matches:31,w:22,l:9,elo:1725},
{name:"РИОКО",guild:"SKYLINE",matches:19,w:13,l:6,elo:1688},
{name:"ДАУР",guild:"OXFORD",matches:22,w:14,l:8,elo:1640},
{name:"TALĞATOV",guild:"ARIZONA",matches:17,w:10,l:7,elo:1582},
{name:"LIPPIK?",guild:"SKYLINE",matches:15,w:8,l:7,elo:1510},
{name:"PLAYER 08",guild:"ARIZONA",matches:12,w:6,l:6,elo:1435}
];
const guilds=[{name:"AVALONE",elo:1820,members:18,icon:"✦"},{name:"OXFORD",elo:1765,members:16,icon:"⬡"},{name:"SKYLINE",elo:1690,members:14,icon:"◈"},{name:"ARIZONA",elo:1580,members:12,icon:"✧"}];
const matches=[{a:"AVALONE",b:"OXFORD",score:"4 : 2",date:"Сьогодні • 20:35",delta:"+24 / -24"},{a:"SKYLINE",b:"ARIZONA",score:"3 : 1",date:"Вчора • 19:10",delta:"+18 / -18"},{a:"OXFORD",b:"AVALONE",score:"4 : 0",date:"20 грудня • 21:00",delta:"+27 / -26"}];
document.getElementById('playersBody').innerHTML=players.sort((a,b)=>b.elo-a.elo).map((p,i)=>`<tr><td>${String(i+1).padStart(2,'0')}</td><td><span class="player-name">${p.name}</span><span class="sub">Free Fire player</span></td><td>${p.guild}</td><td>${p.matches}</td><td>${p.w} / ${p.l}</td><td>${Math.round(p.w/p.matches*100)}%</td><td>${p.elo}</td></tr>`).join('');
document.getElementById('guildGrid').innerHTML=guilds.sort((a,b)=>b.elo-a.elo).map((g,i)=>`<article class="guild"><div class="crest">${g.icon}</div><small>#${i+1} GUILD RANK</small><h3>${g.name}</h3><strong>${g.elo} ELO</strong><small>${g.members} учасників</small></article>`).join('');
document.getElementById('matchList').innerHTML=matches.map(m=>`<article class="match"><div><b>${m.a} <span style="color:#a98bc8">VS</span> ${m.b}</b><small style="display:block;margin-top:5px">${m.date}</small></div><div class="result">${m.score}</div><small>${m.delta} ELO</small></article>`).join('');
document.getElementById('playerCount').textContent=players.length;document.getElementById('guildCount').textContent=guilds.length;document.getElementById('matchCount').textContent=matches.length;
const $=id=>document.getElementById(id);
function settings(){return {leftTeam:$('leftTeam').value,rightTeam:$('rightTeam').value,leftScore:+$('leftScore').value,rightScore:+$('rightScore').value,scale:+$('scale').value,position:$('position').value,theme:$('theme').value,showElo:$('showElo').checked,showScore:$('showScore').checked}}
function render(){const s=settings();$('scaleValue').textContent=s.scale+'%';$('preview').style.setProperty('--scale',s.scale/100);$('preview').className='overlay theme-'+s.theme;$('previewLeft').textContent=s.leftTeam;$('previewRight').textContent=s.rightTeam;$('preview').querySelector('.scoreText').textContent=s.leftScore+' : '+s.rightScore;$('preview').querySelectorAll('.elo').forEach(e=>e.style.display=s.showElo?'block':'none');$('preview').querySelector('.scoreText').style.display=s.showScore?'block':'none';}
['leftTeam','rightTeam','leftScore','rightScore','scale','position','theme','showElo','showScore'].forEach(id=>$(id).addEventListener('input',render));$('saveOverlay').addEventListener('click',()=>{localStorage.setItem('avaloneOverlay',JSON.stringify(settings()));alert('Налаштування збережено в цьому браузері. Відкрий overlay.html для перегляду.');});render();
