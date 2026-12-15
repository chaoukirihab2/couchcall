const fs=require('fs'),vm=require('vm');
const els={};
const ctx=new Proxy({},{get:(t,k)=>k==='measureText'?()=>({width:0}):k==='getImageData'?()=>({data:new Uint8ClampedArray(4)}):()=>{},set:()=>true});
const el=id=>els[id]||(els[id]={id,value:'',style:{},textContent:'',children:[],innerHTML:'',width:760,height:460,
  getContext:()=>ctx,appendChild(c){this.children.push(c)},classList:{toggle(){}}});
const sandbox={document:{getElementById:el,createElement:()=>el('n'+Math.random())},setTimeout,clearTimeout,setInterval:()=>0,clearInterval(){},navigator:{},console,Math,prompt:()=>'x'};
sandbox.window=sandbox;
sandbox.api=async p=>p==='meetings'?{meetings:[{title:'Class A',startedAt:Date.now()-36e5,duration:3000000,people:4,isHost:true,status:'ended',joined:true,created:Date.now()},{title:'Sync',scheduledAt:Date.now(),duration:0,people:0,isHost:false,status:'upcoming',joined:false,created:Date.now()}]}:{datasets:[]};
sandbox.esc=s=>s;
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(require('path').join(__dirname,'../public/charts.js'),'utf8'),sandbox);
const run=c=>vm.runInContext(c,sandbox);
let bad=0;const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)bad++};
ok(run('typeof dash')==='undefined'||run('dash')===null,'page starts empty (no made-up data)');
(async()=>{
 await els.mm._k?.();
 sandbox.document.getElementById('mm').onclick&&await sandbox.document.getElementById('mm').onclick();
 const d=run('dash');ok(d&&d.v.length===2&&d.v[0]===50&&d.l[0]==='Class A','"My meeting data" builds a chart from real meetings (50 min, Class A)');
 ok(/Class A/.test(els.ta.value),'preview shows the real rows');
 sandbox.document.getElementById('ex').onclick();
 ['bar','line','pie','donut','scatter','heat','stats','cmp','map'].forEach(t=>{els.ty.value=t;try{run('load()');ok(true,t+' draws')}catch(e){ok(false,t+' '+e.message)}});
 process.exit(bad?1:0)})();
