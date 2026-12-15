/* Page themes: sand, lotus, night windows, red arch, wildflowers (saved in this browser) */
(function(){
 var T=[['sand','Sand',''],['lotus','Lotus','/themes/lotus.jpg'],['night','Night windows','/themes/night.jpg'],['arch','Red arch','/themes/arch.jpg'],['wild','Wildflowers','/themes/wild.jpg']];
 function get(){try{var v=localStorage.getItem('cc-theme');return T.some(function(t){return t[0]===v})?v:'sand'}catch(e){return 'sand'}}
 function set(k){document.documentElement.setAttribute('data-theme',k);try{localStorage.setItem('cc-theme',k)}catch(e){}
  document.querySelectorAll('.thtile').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.k===k?'true':'false')})}
 document.documentElement.setAttribute('data-theme',get());
 addEventListener('DOMContentLoaded',function(){
  var btn=document.createElement('button');btn.className='btn sm thbtn';btn.type='button';btn.textContent='Theme';btn.setAttribute('aria-haspopup','true');
  var p=document.createElement('div');p.className='thpanel';p.setAttribute('role','group');p.setAttribute('aria-label','Choose a theme');
  var h=document.createElement('h3');h.textContent='Choose a theme';p.appendChild(h);
  T.forEach(function(t){var b=document.createElement('button');b.type='button';b.className='thtile';b.dataset.k=t[0];
   var i=document.createElement('i');if(t[2])i.style.backgroundImage='url('+t[2]+')';b.appendChild(i);b.appendChild(document.createTextNode(t[1]));
   b.onclick=function(){set(t[0])};p.appendChild(b)});
  btn.onclick=function(e){e.stopPropagation();p.classList.toggle('open');btn.setAttribute('aria-expanded',p.classList.contains('open'))};
  document.addEventListener('click',function(e){if(!p.contains(e.target)&&e.target!==btn)p.classList.remove('open')});
  document.addEventListener('keydown',function(e){if(e.key==='Escape')p.classList.remove('open')});
  document.body.appendChild(p);document.body.appendChild(btn);set(get())})
})();
