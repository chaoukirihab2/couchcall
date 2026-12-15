const fs=require('fs'),vm=require('vm');
function make(){
 const els={},ctx=new Proxy({},{get:(t,k)=>k==='measureText'?()=>({width:0}):k==='getImageData'?()=>({data:new Uint8ClampedArray(4)}):()=>{},set:()=>true});
 const el=id=>els[id]||(els[id]={id,value:'',style:{},textContent:'',children:[],innerHTML:'',width:760,height:460,getContext:()=>ctx,appendChild(c){this.children.push(c)},classList:{toggle(){}},toDataURL:()=>'data:image/png;base64,AA',click(){}});
 const sb={document:{getElementById:el,createElement:()=>el('n'+Math.random())},setTimeout,clearTimeout,setInterval:()=>0,clearInterval(){},navigator:{},console,Math,prompt:()=>'x',URL:{createObjectURL:()=>'blob:x'},Blob:function(){}};
 sb.window=sb;sb.api=async()=>({meetings:[],datasets:[]});sb.esc=s=>s;vm.createContext(sb);
 vm.runInContext(fs.readFileSync(require('path').join(__dirname,'../public/charts.js'),'utf8'),sb);return {sb,els,run:c=>vm.runInContext(c,sb)}}
let bad=0;const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)bad++};
(async()=>{
 // 1. a participant who only RECEIVES a shared chart can still change its type and colour
 const a=make();a.run("gotDash({t:'bar',c:'#4f7cac',l:['A','B','C'],x:[1,2,3],v:[5,9,3],w:[2,3,4],la:[],lo:[]})");
 a.els.ty.value='pie';a.els.co.value='#d1604a';a.els.ty.onchange();
 const d=a.run('dash');ok(d.t==='pie'&&d.v.length===3,'received chart can be switched to pie without having the file');
 a.els.ty.value='scatter';a.els.ty.onchange();ok(a.run('dash').t==='scatter','...and to scatter, still showing the same data');
 // 2. real-time chart streams real values (the data column here; the microphone when allowed), not random numbers
 const b=make();b.sb.document.getElementById('ta').value='Name,Value\nA,10\nB,20\nC,30';b.run("parseText(document.getElementById('ta').value)");
 b.els.ty.value='live';b.run('load()');await new Promise(r=>setTimeout(r,50));
 const l=b.run('dash');ok(l&&l.t==='live'&&l.src==='data','live chart falls back to streaming your real data when there is no microphone');
 // 3. empty page and no data: live refuses instead of inventing numbers
 const c=make();c.els.ty.value='live';c.run('load()');await new Promise(r=>setTimeout(r,50));
 ok(!c.run('dash')||c.run('dash').t!=='live','live chart with no data and no microphone shows nothing (no fake numbers)');
 // 4. report + CSV exports run
 const e=make();e.sb.document.getElementById('ta').value='City,Users\nAlgiers,320\nOran,210';e.run("parseText(document.getElementById('ta').value)");
 try{e.els.dcs.onclick();e.els.drp.onclick();ok(true,'CSV and report export run without errors')}catch(x){ok(false,'export '+x.message)}
 process.exit(bad?1:0)})();
