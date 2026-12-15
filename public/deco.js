/* decorative botanical illustrations (inline SVG) */
(function(){
 const petals=[0,72,144,216,288].map(a=>'<ellipse rx="34" ry="54" cy="-42" transform="rotate('+a+')" fill="url(#pg)" stroke="#e58f93" stroke-width="1.2"/>').join('');
 const HIB='<svg viewBox="0 0 200 200" aria-hidden="true"><defs><radialGradient id="pg" cx="50%" cy="80%" r="80%"><stop offset="0" stop-color="#e98c93"/><stop offset="1" stop-color="#f9d3cb"/></radialGradient></defs><g transform="translate(100 100)">'+petals+'<circle r="11" fill="#d9626b"/><path d="M0 0L9 -48" stroke="#b5463f" stroke-width="3"/><circle cx="9" cy="-50" r="5" fill="#f2b84b"/></g></svg>';
 const lf=(x,y,r,s,c)=>'<g transform="translate('+x+' '+y+') rotate('+r+') scale('+s+')"><path d="M0 0C50 -50 50 -150 0 -230C-50 -150 -50 -50 0 0Z" fill="'+c+'" stroke="#7d9a78" stroke-width="2"/><path d="M0 -4V-215" stroke="#7d9a78" stroke-width="2"/></g>';
 const LEAF='<svg viewBox="0 0 300 300" aria-hidden="true">'+lf(150,290,-35,1,'#a9c0a0')+lf(170,290,10,.9,'#b9cdb0')+lf(190,290,45,.8,'#97b08e')+lf(130,290,-70,.7,'#c3d4ba')+'</svg>';
 document.querySelectorAll('.d-hib,.d-hib2').forEach(e=>e.innerHTML=HIB);
 document.querySelectorAll('.d-leaf,.d-leaf2').forEach(e=>e.innerHTML=LEAF);
})();
