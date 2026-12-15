const $=id=>document.getElementById(id);let rm=null,dash=null;
const PAL=['#d1604a','#4f7cac','#5a9a73','#e0a33d','#8b62b3','#3f4f66','#c77b55','#9bbb59'];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function say(t){const m=$('msg');m.textContent=t;m.style.opacity=1;clearTimeout(window.__t);window.__t=setTimeout(()=>m.style.opacity=0,1800)}
/* ===== Data module v2: CSV / Excel / JSON, filters, charts, sharing ===== */
var tb,liveT;
function isN(v){return v!==''&&v!==null&&v!==undefined&&isFinite(Number(v))}
function fillSel(){['xc','yc','y2','lat','lon'].forEach((id,k)=>{const s=$(id);s.innerHTML='';tb.cols.forEach((c,i)=>{const o=document.createElement('option');o.value=i;o.textContent=c;s.appendChild(o)});s.value=Math.min(k,tb.cols.length-1)})}
function preview(){const e=$('pvw');if(!e)return;e.innerHTML='';const t=document.createElement('table');t.className='pv';const h=document.createElement('tr');
 tb.cols.forEach(x=>{const th=document.createElement('th');th.textContent=x;h.appendChild(th)});t.appendChild(h);
 tb.rows.slice(0,8).forEach(r=>{const tr=document.createElement('tr');r.forEach(x=>{const td=document.createElement('td');td.textContent=x;tr.appendChild(td)});t.appendChild(tr)});e.appendChild(t)}
function setTable(cols,rows){tb={cols,rows};fillSel();preview();load()}
function parseText(t){if(!String(t).trim())return;const rows=t.trim().split(/\r?\n/).map(r=>r.split(/[,;\t]/).map(c=>c.trim()));if(!rows.length||!rows[0].length)return;
 const hdr=rows[0].some(c=>c!==''&&!isN(c));setTable(rows[0].map((c,i)=>hdr&&c?c:'Col'+(i+1)),hdr?rows.slice(1):rows)}
function stopLive(){if(liveT){clearInterval(liveT);liveT=null}}
async function liveInit(){if(window.liveAn||liveInit.tried)return;liveInit.tried=true;
 try{const s=await navigator.mediaDevices.getUserMedia({audio:true}),ac=new AudioContext(),an=ac.createAnalyser();an.fftSize=256;ac.createMediaStreamSource(s).connect(an);window.liveAn=an;window.liveBuf=new Uint8Array(an.frequencyBinCount)}catch(e){}}
async function startLive(){stopLive();await liveInit();let row=0;
 if(!window.liveAn&&!(tb&&tb.cols.length)){say('Allow the microphone, or load data first to stream it');return}
 dash={t:'live',v:[],l:[],c:$('co').value,src:window.liveAn?'mic':'data'};
 liveT=setInterval(()=>{let a;
  if(window.liveAn){window.liveAn.getByteFrequencyData(window.liveBuf);a=Math.min(100,window.liveBuf.reduce((s,c)=>s+c,0)/window.liveBuf.length/255*300)}
  else{const yi=+$('yc').value;a=Number(tb.rows[row++%tb.rows.length][yi])||0}
  const v=dash.v;v.push(Math.round(a*10)/10);if(v.length>40)v.shift();draw();if(rm)rm.emit('dash',{t:'live',v,c:dash.c,src:dash.src}).catch(()=>{})},1000)}
function load(){if(!tb||!tb.cols.length){parseText($('ta').value);return}
 const xi=+$('xc').value,yi=+$('yc').value,t=$('ty').value,mv=$('mv').value,lo=parseFloat($('fmin').value),col=$('co').value;
 if(t==='live'){startLive();draw();return}stopLive();
 const yv=tb.rows.map(r=>r[yi]).filter(isN).map(Number),mean=yv.length?yv.reduce((a,c)=>a+c,0)/yv.length:0;
 let rows=tb.rows.filter(r=>isN(r[yi])||mv!=='drop').map(r=>{r=r.slice();if(!isN(r[yi]))r[yi]=mv==='mean'?mean:0;return r});
 if(isFinite(lo))rows=rows.filter(r=>Number(r[yi])>=lo);
 const so=$('so').value;if(so!=='none')rows.sort((a,b)=>so==='asc'?a[yi]-b[yi]:b[yi]-a[yi]);
 rows=rows.slice(0,40);
 if(t==='heat'){const nc=tb.cols.map((c,i)=>i).filter(i=>tb.rows.some(r=>isN(r[i]))).slice(0,8),r8=rows.slice(0,8);
  dash={t,c:col,l:r8.map(r=>String(r[xi]).slice(0,8)),cn:nc.map(i=>tb.cols[i].slice(0,7)),g:r8.map(r=>nc.map(i=>Number(r[i])||0)),x:[],v:[]}}
 else dash={t,c:col,l:rows.map(r=>String(r[xi]).slice(0,12)),x:rows.map(r=>Number(r[xi])||0),v:rows.map(r=>Number(r[yi])||0),w:rows.map(r=>Number(r[+$('y2').value])||0),la:rows.map(r=>Number(r[+$('lat').value])||0),lo:rows.map(r=>Number(r[+$('lon').value])||0)};
 draw()}
function gotDash(d){if(!d||typeof d!=='object')return;
 const t=['bar','line','pie','donut','scatter','heat','stats','live','cmp','map'].includes(d.t)?d.t:'bar',arr=(a,m)=>Array.isArray(a)?a.slice(0,40).map(m):[];
 dash={t,recv:true,src:d.src==='mic'?'mic':'data',c:/^#[0-9a-f]{6}$/i.test(d.c)?d.c:'#d1604a',l:arr(d.l,s=>String(s).slice(0,12)),x:arr(d.x,n=>Number(n)||0),v:arr(d.v,n=>Number(n)||0),w:arr(d.w,n=>Number(n)||0),la:arr(d.la,n=>Number(n)||0),lo:arr(d.lo,n=>Number(n)||0),cn:arr(d.cn,s=>String(s).slice(0,7)),
  g:Array.isArray(d.g)?d.g.slice(0,8).map(r=>Array.isArray(r)?r.slice(0,8).map(n=>Number(n)||0):[]):null};
 if(t!=='live')stopLive();$('ty').value=t;draw()}
const LAND=[[[-168,66],[-140,70],[-95,72],[-80,63],[-62,58],[-55,50],[-67,44],[-76,35],[-81,25],[-97,26],[-105,22],[-95,16],[-85,10],[-79,8],[-92,15],[-105,20],[-117,32],[-125,42],[-124,49],[-135,58],[-152,59],[-165,60]],[[-55,60],[-20,70],[-20,82],[-60,82],[-70,76]],[[-79,8],[-62,11],[-50,0],[-35,-6],[-40,-22],[-48,-28],[-58,-38],[-65,-42],[-68,-52],[-74,-50],[-73,-37],[-71,-18],[-81,-5]],[[-10,36],[-9,43],[-2,48],[2,51],[8,54],[10,58],[5,62],[15,69],[28,71],[45,68],[60,70],[80,73],[105,77],[140,72],[170,70],[180,66],[160,60],[142,53],[135,43],[127,38],[122,30],[110,20],[106,10],[100,2],[98,15],[92,22],[80,10],[73,18],[66,25],[57,26],[50,30],[56,24],[52,16],[43,13],[35,30],[28,36],[36,36],[26,38],[22,37],[12,38],[8,44],[3,43],[-2,37]],[[-17,21],[-10,35],[10,37],[22,33],[32,31],[34,27],[43,12],[51,11],[40,-4],[40,-15],[33,-26],[20,-35],[12,-17],[9,-1],[9,5],[-8,5],[-17,14]],[[114,-22],[130,-12],[142,-11],[153,-26],[150,-37],[138,-35],[116,-35]]];
function draw(){const cv=$('cv'),x=cv.getContext('2d'),W=cv.width,H=cv.height;x.fillStyle='#fff3e0';x.fillRect(0,0,W,H);if(!dash){x.fillStyle='#6f6a5c';x.font='14px sans-serif';x.fillText('Upload a file, paste your data, or use your meeting data',16,28);return}
 const {t,l,v,c}=dash,col=c||'#d1604a',ink='#3b2a20';x.font='11px sans-serif';x.fillStyle=ink;
 if(t==='map'){const la=dash.la||[],lo=dash.lo||[],m2=Math.max(...v,1),S=Math.min(W/360,H/140),ox=(W-360*S)/2,oy=(H-140*S)/2,X=g=>ox+(g+180)*S,Y=g=>oy+(80-g)*S;
  x.fillStyle='#cfe3ea';x.fillRect(0,0,W,H);
  LAND.forEach(po=>{x.beginPath();po.forEach((p,i)=>i?x.lineTo(X(p[0]),Y(p[1])):x.moveTo(X(p[0]),Y(p[1])));x.closePath();x.fillStyle='#ead9b3';x.fill();x.strokeStyle='#b98a5e';x.lineWidth=1;x.stroke()});
  v.forEach((a,i)=>{const px=X(lo[i]||0),py=Y(la[i]||0);x.beginPath();x.arc(px,py,3+Math.sqrt(Math.max(a,0)/m2)*12,0,7);x.fillStyle=col;x.globalAlpha=.65;x.fill();x.globalAlpha=1;x.strokeStyle='#fff';x.stroke();if(i<8){x.fillStyle=ink;x.fillText((l[i]||'').slice(0,10),px+6,py-6)}});return}
 if(t==='heat'){const g=dash.g;if(!g||!g.length||!g[0].length)return;const nr=g.length,nc=g[0].length,all=g.flat(),lo=Math.min(...all),hi=Math.max(...all),cw=(W-60)/nc,rh=(H-34)/nr;
  g.forEach((r,i)=>{r.forEach((c2,j)=>{const k=(c2-lo)/((hi-lo)||1);x.fillStyle='rgb('+(255-k*80|0)+','+(240-k*150|0)+','+(210-k*160|0)+')';x.fillRect(54+j*cw,10+i*rh,cw-1,rh-1)});x.fillStyle=ink;x.fillText(l[i]||'',2,10+i*rh+rh/2+4)});
  (dash.cn||[]).forEach((nm,j)=>x.fillText(nm,54+j*cw,H-6));return}
 if(!v||!v.length)return;
 const n=v.length,mx=Math.max(...v,1);
 if(t==='stats'){const s=[...v].sort((a,b)=>a-b),m=v.reduce((a,b)=>a+b,0)/n,sd=Math.sqrt(v.reduce((a,b)=>a+(b-m)*(b-m),0)/n);
  [['Count',n],['Mean',m.toFixed(2)],['Median',s[n>>1]],['Min',s[0]],['Max',s[n-1]],['Std dev',sd.toFixed(2)]].forEach((r,i)=>{x.fillStyle=ink;x.fillText(r[0]+': '+r[1],10+(i%2)*150,20+(i>>1)*16)});
  const bins=8,lo=s[0],w=((s[n-1]-lo)||1)/bins,h=Array(bins).fill(0);v.forEach(a=>h[Math.min(bins-1,(a-lo)/w|0)]++);const hm=Math.max(...h);
  h.forEach((a,i)=>{x.fillStyle=col;x.fillRect(10+i*(W-20)/8,H-10-a/hm*(H-90),(W-20)/8-4,a/hm*(H-90))});return}
 if(t==='scatter'){const xs=dash.x,xm=Math.min(...xs),xM=Math.max(...xs),ym=Math.min(...v),yM=Math.max(...v);x.strokeStyle='#b98a5e';x.strokeRect(30,8,W-40,H-30);
  v.forEach((a,i)=>{x.beginPath();x.arc(30+(xs[i]-xm)/((xM-xm)||1)*(W-44)+2,H-22-(a-ym)/((yM-ym)||1)*(H-34),4,0,7);x.fillStyle=col;x.globalAlpha=.75;x.fill();x.globalAlpha=1});
  x.fillStyle=ink;x.fillText(String(yM),2,14);x.fillText(String(ym),2,H-22);x.fillText(xm+' to '+xM,34,H-6);return}
 if(t==='pie'||t==='donut'){const s=v.reduce((a,c2)=>a+Math.max(c2,0),0)||1,cx=W/2-50,cy2=H/2,r=H/2-12;let a0=-Math.PI/2;
  v.forEach((c2,i)=>{const a1=a0+Math.max(c2,0)/s*Math.PI*2;x.beginPath();x.moveTo(cx,cy2);x.arc(cx,cy2,r,a0,a1);x.fillStyle=PAL[i%8];x.fill();a0=a1;x.fillStyle=ink;if(i<12)x.fillText((l[i]||'').slice(0,9)+' '+Math.round(c2/s*100)+'%',W-98,16+i*14)});
  if(t==='donut'){x.beginPath();x.arc(cx,cy2,r*.55,0,7);x.fillStyle='#fff3e0';x.fill()}return}
 if(t==='cmp'){const w2=dash.w||[],m2=Math.max(...v,...w2,1),bq=(W-40)/n;
  v.forEach((a,i)=>{x.fillStyle=col;x.fillRect(30+i*bq+2,H-22-a/m2*(H-40),bq/2-3,a/m2*(H-40));x.fillStyle='#4f7cac';x.fillRect(30+i*bq+bq/2,H-22-(w2[i]||0)/m2*(H-40),bq/2-3,(w2[i]||0)/m2*(H-40));x.fillStyle=ink;if(n<13)x.fillText((l[i]||'').slice(0,5),30+i*bq,H-8)});
  x.fillStyle=ink;x.fillText(String(Math.round(m2)),2,14);return}
 const bw=(W-40)/n,cust=col!=='#d1604a';
 if(t==='bar')v.forEach((c2,i)=>{const h=Math.max(c2,0)/mx*(H-40);x.fillStyle=cust?col:PAL[i%8];x.fillRect(30+i*bw+2,H-22-h,bw-4,h);x.fillStyle=ink;if(n<13)x.fillText((l[i]||'').slice(0,5),30+i*bw,H-8)});
 else{x.beginPath();v.forEach((c2,i)=>{const px=30+i*bw+bw/2,py=H-22-c2/mx*(H-40);i?x.lineTo(px,py):x.moveTo(px,py)});x.strokeStyle=col;x.lineWidth=2;x.stroke();v.forEach((c2,i)=>{x.beginPath();x.arc(30+i*bw+bw/2,H-22-c2/mx*(H-40),3,0,7);x.fillStyle='#4f7cac';x.fill()})}
 x.fillStyle=ink;x.fillText(String(Math.round(mx)),2,14);if(t==='live')x.fillText(dash.src==='mic'?'Live microphone level':'Live stream of your data',60,14)}
const reshare=()=>{if(dash&&dash.recv&&(!tb||!tb.cols.length)){dash.t=$('ty').value;dash.c=$('co').value;if(dash.t==='live')stopLive();draw();if(rm)rm.emit('dash',dash).catch(()=>{});return}load();if(dash&&dash.t!=='live'&&rm)rm.emit('dash',dash).catch(()=>{})};
['ty','xc','yc','y2','lat','lon','mv','so','fmin','co'].forEach(id=>{$(id).onchange=reshare});
$('dr').onclick=()=>parseText($('ta').value);
$('dex').onclick=()=>{const a=document.createElement('a');a.download='couchcall-chart.png';a.href=$('cv').toDataURL('image/png');a.click()};
$('fl').onchange=async e=>{const f=e.target.files[0];if(!f)return;const nm=f.name.toLowerCase();
 try{if(/\.xlsx?$/.test(nm)&&window.XLSX){const wb=XLSX.read(await f.arrayBuffer()),a=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1,defval:''});
   $('ta').value=a.slice(0,8).map(r=>r.join(',')).join('\n');setTable(a[0].map(String),a.slice(1).map(r=>r.map(String)))}
  else if(nm.endsWith('.json')){const j=JSON.parse(await f.text()),a=Array.isArray(j)?j:[j],cols=Object.keys(a[0]||{});
   $('ta').value=cols.join(',')+'\n'+a.slice(0,7).map(o=>cols.map(c=>o[c]).join(',')).join('\n');setTable(cols,a.map(o=>cols.map(c=>String(o[c]==null?'':o[c]))))}
  else{const t=await f.text();$('ta').value=t;parseText(t)}}catch(err){say('Could not read that file')}};


const tsv=()=>[tb.cols,...tb.rows].map(r=>r.map(v=>String(v).replace(/[\t\r\n]+/g,' ')).join('\t')).join('\n');
function useRows(cols,rows){$('ta').value=[cols,...rows.slice(0,8)].map(r=>r.join('\t')).join('\n');setTable(cols,rows.map(r=>r.map(String)))}
$('mm').onclick=async()=>{try{const {meetings}=await api('meetings');
 if(!meetings.length){say('You have no meetings yet. Host or join one, then come back.');return}
 useRows(['Meeting','Date','Minutes','People','Role','Status','Attended'],meetings.map(m=>[m.title,new Date(m.startedAt||m.scheduledAt||m.created).toISOString().slice(0,10),Math.round(m.duration/60000),m.people,m.isHost?'Host':'Guest',m.status,m.joined?1:0]));
 $('ty').value='bar';$('xc').value=0;$('yc').value=2;load();say('Showing your real meetings')}catch(e){say(e.message)}};
$('ex').onclick=()=>{useRows(['City','Users','Sales','Lat','Lon'],[['Algiers',320,210,36.75,3.06],['Oran',210,150,35.7,-0.63],['Constantine',180,120,36.37,6.61],['Ghardaia',95,70,32.49,3.67],['Paris',140,110,48.86,2.35],['Montreal',90,60,45.5,-73.57],['Dubai',60,45,25.2,55.27]]);say('Example data (not real)')};
async function refreshSaved(){try{const r=await api('datasets');$('sd').innerHTML='<option value="">Choose a saved dataset</option>'+r.datasets.map(d=>'<option value="'+esc(d.id)+'">'+esc(d.name)+'</option>').join('')}catch(e){}}
$('sd').onchange=async()=>{if(!$('sd').value)return;try{const r=await api('datasets/'+$('sd').value);$('ta').value=r.csv.split('\n').slice(0,9).join('\n');parseText(r.csv)}catch(e){say(e.message)}};
$('sv').onclick=async()=>{if(!tb||!tb.cols.length){say('Load some data first');return}const name=prompt('Name this dataset');if(!name)return;
 try{await api('datasets',{name,csv:tsv()});say('Saved');refreshSaved()}catch(e){say(e.message)}};
refreshSaved();

const dl=(name,type,data)=>{const a=document.createElement('a');a.download=name;a.href=URL.createObjectURL(new Blob([data],{type}));a.click()};
$('dcs').onclick=()=>{if(!tb||!tb.cols.length){say('Load some data first');return}
 const q=v=>{v=String(v);return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};dl('couchcall-data.csv','text/csv',[tb.cols,...tb.rows].map(r=>r.map(q).join(',')).join('\n'))};
$('drp').onclick=()=>{if(!dash||!((dash.v&&dash.v.length)||dash.g)){say('Make a chart first');return}
 const v=dash.v||[],n=v.length,s=[...v].sort((a,b)=>a-b),m=n?v.reduce((a,b)=>a+b,0)/n:0,sd=n?Math.sqrt(v.reduce((a,b)=>a+(b-m)*(b-m),0)/n):0,rows=(tb&&tb.rows||[]).slice(0,30),cols=tb?tb.cols:[];
 const h='<!doctype html><meta charset="utf-8"><title>Couchcall report</title><style>body{font-family:sans-serif;max-width:820px;margin:30px auto;padding:0 16px}table{border-collapse:collapse;width:100%;font-size:13px;margin-bottom:18px}td,th{border:1px solid #bbb;padding:4px 8px;text-align:left}img{max-width:100%}</style><h1>Couchcall data report</h1><p>'+new Date().toLocaleString()+'</p><img alt="chart" src="'+$('cv').toDataURL('image/png')+'">'
 +(n?'<h2>Statistics</h2><table><tr><th>Count</th><th>Mean</th><th>Median</th><th>Min</th><th>Max</th><th>Std dev</th></tr><tr><td>'+n+'</td><td>'+m.toFixed(2)+'</td><td>'+s[n>>1]+'</td><td>'+s[0]+'</td><td>'+s[n-1]+'</td><td>'+sd.toFixed(2)+'</td></tr></table>':'')
 +(rows.length?'<h2>Data (first '+rows.length+' rows)</h2><table><tr>'+cols.map(x=>'<th>'+esc(x)+'</th>').join('')+'</tr>'+rows.map(r=>'<tr>'+r.map(x=>'<td>'+esc(x)+'</td>').join('')+'</tr>').join('')+'</table>':'');
 dl('couchcall-report.html','text/html',h)};
