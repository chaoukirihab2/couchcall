const q=(s,r=document)=>r.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function api(p,b){const r=await fetch('/api/'+p,{method:b?'POST':'GET',headers:b?{'Content-Type':'application/json'}:{},body:b?JSON.stringify(b):undefined});
 const j=await r.json().catch(()=>({}));if(!r.ok){const e=new Error(j.error||'Something went wrong');e.status=r.status;throw e}return j}
const fmt=t=>t?new Date(t).toLocaleString([],{dateStyle:'medium',timeStyle:'short'}):'Not scheduled';
const dur=ms=>{const m=Math.round(ms/60000);return m<1?'under 1 min':m<60?m+' min':Math.floor(m/60)+' h '+(m%60)+' min'};
const isMissed=m=>m.invited&&!m.joined&&!m.isHost&&m.status!=='upcoming';
const QUOTES=[['Alone we can do so little; together we can do so much.','Helen Keller'],['Coming together is a beginning; keeping together is progress; working together is success.','Henry Ford'],['The best meetings feel like a conversation between friends.','Couchcall'],['Talent wins games, but teamwork wins championships.','Michael Jordan']];
async function boot(active){
 let u;try{u=(await api('me')).user}catch(e){location.href='/auth.html?mode=login&next='+encodeURIComponent(location.pathname+location.search);return null}
 let miss=0;try{miss=(await api('meetings')).meetings.filter(isMissed).length}catch(e){}
 const L=[['/app.html','Dashboard','dash'],['/new.html','New meeting','new'],['/previous.html','Previous meetings','prev'],['/missed.html','Missed'+(miss?' ('+miss+')':''),'missed'],['/data.html','Data & charts','data']];
 q('#nav').innerHTML=L.map(l=>'<a href="'+l[0]+'" class="'+(l[2]===active?'on':'')+'">'+l[1]+'</a>').join('')+'<span class="sp"></span><span class="who">'+esc(u.name)+'</span><a href="#" id="out">Log out</a>';
 q('#out').onclick=async e=>{e.preventDefault();await api('logout',{});location.href='/'};
 return u}
