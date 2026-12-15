const main=()=>q('#main');
const row=(m,act)=>'<div class="item"><div><b>'+esc(m.title)+(m.status==='live'?'<span class="badge live">Live</span>':'')+(isMissed(m)?'<span class="badge miss">Missed</span>':'')+'</b><small>'+esc(fmt(m.startedAt||m.scheduledAt||m.created))+' · host '+esc(m.host)+' · code '+esc(m.code)+'</small></div><div class="row" style="margin:0">'+(act||'')+'</div></div>';
const empty=t=>'<div class="empty">'+t+'</div>';
const openBtn=m=>'<a class="btn sm" href="/room.html?code='+encodeURIComponent(m.code)+'">'+(m.status==='ended'?'Reopen':'Join')+'</a>';
async function pDash(u){
 const {meetings}=await api('meetings'),qt=QUOTES[Math.floor(Math.random()*QUOTES.length)];
 const next=meetings.filter(m=>m.status!=='ended'&&!isMissed(m));
 main().innerHTML='<p class="eyebrow" style="margin-top:22px">Welcome back</p><h1 class="ph" style="margin-top:6px">Hello, '+esc(u.name.split(' ')[0])+'</h1><p class="qd">“'+esc(qt[0])+'” — '+esc(qt[1])+'</p>'
 +'<div class="stats"><div class="stat"><b>'+meetings.filter(m=>m.isHost).length+'</b><span>Meetings hosted</span></div><div class="stat"><b>'+meetings.filter(m=>m.joined).length+'</b><span>Meetings attended</span></div><div class="stat"><b>'+meetings.filter(isMissed).length+'</b><span>Missed meetings</span></div></div>'
 +'<div class="two"><div class="card"><h3>Start or join</h3><button class="btn" id="inst">Start instant meeting</button><div class="row"><input id="jc" maxlength="12" placeholder="Meeting code" aria-label="Meeting code"><button class="btn ghost" id="jb">Join</button></div><p class="err" id="er"></p></div>'
 +'<div class="card"><h3>Coming up</h3><div class="list">'+(next.length?next.slice(0,5).map(m=>row(m,openBtn(m))).join(''):empty('Nothing planned yet.'))+'</div></div></div>';
 q('#inst').onclick=async()=>{try{const r=await api('meetings',{title:'Instant meeting'});location.href='/room.html?code='+r.meeting.code}catch(e){q('#er').textContent=e.message}};
 q('#jb').onclick=()=>{const c=q('#jc').value.trim().toUpperCase();if(c)location.href='/room.html?code='+encodeURIComponent(c)};
}
async function pNew(u){
 main().innerHTML='<h1 class="ph">New meeting</h1><div class="card"><label>Title<input id="t" maxlength="80" placeholder="Algorithms class, project sync..."></label><label>Date and time <small>(leave empty to start right now)</small><input id="d" type="datetime-local"></label><label>Invite by email <small>(separate with commas; people with a Couchcall account will see it on their dashboard)</small><textarea id="e" rows="3" placeholder="sara@example.com, amine@example.com"></textarea></label><div class="row"><button class="btn" id="go">Create and start</button><button class="btn ghost" id="sch">Schedule only</button></div><p class="err" id="er"></p></div><div id="res"></div>';
 const make=async start=>{q('#er').textContent='';
  try{const r=await api('meetings',{title:q('#t').value,scheduledAt:q('#d').value||null,invited:q('#e').value}),m=r.meeting,link=location.origin+'/room.html?code='+m.code;
   if(start){location.href='/room.html?code='+m.code;return}
   const mail='mailto:'+encodeURIComponent((m.invitedEmails||[]).join(','))+'?subject='+encodeURIComponent('Invitation: '+m.title)+'&body='+encodeURIComponent('You are invited to "'+m.title+'"'+(m.scheduledAt?' on '+fmt(m.scheduledAt):'')+'.\nJoin here: '+link+'\nMeeting code: '+m.code);
   q('#res').innerHTML='<div class="card"><h3>Meeting scheduled</h3><p>Code <b>'+esc(m.code)+'</b> · '+esc(fmt(m.scheduledAt))+'</p><p class="sub">'+esc(link)+'</p><div class="row">'+(r.mailed?'<span class="badge live">Invitations emailed</span>':'<a class="btn sm" href="'+esc(mail)+'">Email the invitations</a>')+'<button class="btn sm ghost" id="cp">Copy link</button><a class="btn sm ghost" href="/room.html?code='+esc(m.code)+'">Open the room</a></div></div>';
   q('#cp').onclick=()=>navigator.clipboard&&navigator.clipboard.writeText(link).then(()=>q('#cp').textContent='Copied')}
  catch(e){q('#er').textContent=e.message}};
 q('#go').onclick=()=>make(true);q('#sch').onclick=()=>make(false);
}
async function pPrev(u){
 const {meetings}=await api('meetings'),list=meetings.filter(m=>m.status==='ended'&&(m.joined||m.isHost));
 main().innerHTML='<h1 class="ph">Previous meetings</h1><div class="list" id="l">'+(list.length?list.map(m=>row(m,'<small>'+esc(dur(m.duration))+' · '+m.people+' people</small>'+(m.isHost?'<button class="btn sm ghost" data-c="'+esc(m.code)+'">Run again</button>':''))).join(''):empty('Your finished meetings will appear here.'))+'</div><p class="err" id="er"></p>';
 q('#l').onclick=async e=>{const c=e.target.dataset&&e.target.dataset.c;if(!c)return;const m=meetings.find(x=>x.code===c);
  try{const r=await api('meetings',{title:m.title,invited:m.invitedEmails||[]});location.href='/room.html?code='+r.meeting.code}catch(er){q('#er').textContent=er.message}};
}
async function pMissed(u){
 const {meetings}=await api('meetings'),list=meetings.filter(isMissed);
 main().innerHTML='<h1 class="ph">Missed meetings</h1><p class="sub" style="margin-bottom:18px">Meetings you were invited to that started without you.</p><div class="list">'+(list.length?list.map(m=>row(m,m.status==='live'?openBtn(m).replace('Join','Join now'):'<a class="btn sm ghost" href="mailto:'+esc(m.hostEmail||'')+'?subject='+encodeURIComponent('Missed: '+m.title)+'">Message the host</a>')).join(''):empty('You have not missed anything. Nice!'))+'</div>';
}
(async()=>{const k=document.body.dataset.p,u=await boot(k);if(!u)return;
 try{await ({dash:pDash,new:pNew,prev:pPrev,missed:pMissed}[k])(u)}catch(e){main().innerHTML='<div class="empty">'+esc(e.message)+'</div>'}})();
