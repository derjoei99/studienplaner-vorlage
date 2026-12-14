// Aussehen: Hell/Dunkel-Schalter, Farbe (Rot/Gruen/Blau), Hintergrund-Toenung und Kontrast per Regler.
// Rueckgaengig machen: die Zeile mit theme.js in index.html entfernen.
(function(){
var K='sp2-theme',D={d:0,r:33,g:115,b:70,i:0,k:0},DN=[110,190,140],R=document.documentElement;
var md=function(x){return x.d>=50?'n':'h'};
function load(){var t=Object.assign({},D),s;try{s=JSON.parse(localStorage.getItem(K)||'{}')}catch(e){s={}}['d','r','g','b','i','k'].forEach(function(k){if(typeof s[k]==='number')t[k]=s[k]});
  var m=md(t),ok=s.c&&s.c.h&&s.c.n;
  t.c=ok?s.c:{h:[D.r,D.g,D.b],n:DN.slice()};
  if(!ok)t.c[m]=[t.r,t.g,t.b];
  t.r=t.c[m][0];t.g=t.c[m][1];t.b=t.c[m][2];
  return t}
function save(t){try{localStorage.setItem(K,JSON.stringify(t))}catch(e){}}
function rgb(h,s,l){s/=100;l/=100;var a=s*Math.min(l,1-l);function f(n){var k=(n+h/30)%12;return l-a*Math.max(-1,Math.min(k-3,9-k,1))}return[f(0),f(8),f(4)]}
function hsl(r,g,b){r/=255;g/=255;b/=255;var mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2,d=mx-mn,h=0,s=0;if(d>0){s=d/(1-Math.abs(2*l-1));h=mx===r?((g-b)/d+6)%6:mx===g?(b-r)/d+2:(r-g)/d+4;h*=60}return[h,s*100,l*100]}
function lum(c){var x=c.map(function(v){return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4)});return 0.2126*x[0]+0.7152*x[1]+0.0722*x[2]}
function cr(a,b){var p=lum(a),q=lum(b);return(Math.max(p,q)+0.05)/(Math.min(p,q)+0.05)}
function cl(v){return Math.max(0,Math.min(100,v))}
function css(h,s,l){return'hsl('+Math.round(h)+' '+Math.round(s)+'% '+Math.round(l)+'%)'}
function hex(c){return'#'+c.map(function(v){return('0'+Math.round(v*255).toString(16)).slice(-2)}).join('')}
function fit(h,s,l,dir,gegen,min){var c=rgb(h,s,l);while(l>0&&l<100&&gegen.some(function(g){return cr(c,g)<min})){l+=dir;c=rgb(h,s,l)}return l}
function apply(t){
  var q=hsl(t.r,t.g,t.b),h=q[0],as=q[1],sf=Math.min(1,as/20),ts=t.i*0.6*sf,bl=100-88*t.d/100,sg=bl>50?-1:1;
  var bg=rgb(h,ts,bl),m=4.5+t.k*0.075;
  var abl=cl(bl+sg*8),acs=ts+20*sf,acb=rgb(h,acs,abl),barl=cl(bl+sg*4),bar=rgb(h,ts,barl);
  var thl=cl(bl+sg*12),th=rgb(h,ts,thl),evl=cl(bl+sg*2),lnl=cl(bl+sg*14);
  var dir=lum(bg)>0.179?-1:1,is=Math.min(ts,25);
  var il=fit(h,is,dir<0?10:90,dir,[bg,acb,bar,th],m);
  var al=fit(h,as,q[2],dir,[bg,acb,bar,th],m);
  var bdl=fit(h,10*sf,bl+sg*30,sg,[bg],3);
  var ac=rgb(h,as,al),on=cr(ac,[1,1,1])>=cr(ac,[0,0,0])?'#fff':'#000';
  var set=function(k,v){R.style.setProperty(k,v)};
  set('--bg',css(h,ts,bl));set('--ink',css(h,is,il));set('--acc',css(h,as,al));set('--onacc',on);
  set('--accbg',css(h,acs,abl));set('--accbd',css(h,acs,cl(abl+sg*10)));set('--bar',css(h,ts,barl));
  set('--th',css(h,ts,thl));set('--even',css(h,ts,evl));set('--line',css(h,ts,lnl));set('--bd',css(h,10*sf,bdl));
  R.style.colorScheme=bl<50?'dark':'light';
  var mt=document.querySelector('meta[name=theme-color]');if(mt)mt.content=hex(bg);
  return cr(rgb(h,is,il),bg);
}
var T=load();apply(T);
var st=document.createElement('style');
st.textContent='html .bar{background:var(--line)}html .bar i{background:var(--acc)}html .donut{background:conic-gradient(var(--acc) calc(var(--p)*1%),var(--line) 0)}html .donut b{background:var(--bg)}';
document.head.appendChild(st);
function sl(id,lab,max,val,grad,al){return '<label for="'+id+'">'+lab+'</label><input type="range" id="'+id+'" min="0" max="'+max+'" value="'+val+'"'+(grad?' style="background:'+grad+'"':'')+' aria-label="'+al+'">'}
function ui(){return '<div id="th"><h2>Aussehen</h2>'
 +'<button id="t-w" type="button" role="switch" aria-checked="false" style="width:100%;text-align:left;margin-bottom:6px"></button>'
 +'<label for="t-d">Hell / Dunkel</label><div style="display:flex;align-items:center;gap:6px"><span aria-hidden="true">\uD83E\uDD14</span><input type="range" id="t-d" min="0" max="100" value="'+T.d+'" style="width:auto;flex:1;margin:0" aria-label="Hell oder dunkel. Links hell, rechts dunkel"><span aria-hidden="true">\uD83C\uDF19</span></div>'
 +sl('t-r','Rot',255,T.r,'linear-gradient(90deg,#000,#f00)','Rotanteil der Farbe von 0 bis 255')
 +sl('t-g','Gr\u00fcn',255,T.g,'linear-gradient(90deg,#000,#0f0)','Gr\u00fcnanteil der Farbe von 0 bis 255')
 +sl('t-b','Blau',255,T.b,'linear-gradient(90deg,#000,#00f)','Blauanteil der Farbe von 0 bis 255')
 +'<p id="t-m"></p><div id="t-s" aria-hidden="true" style="height:24px;border-radius:12px;border:1px solid var(--bd);margin:2px 0 8px"></div>'
 +sl('t-i','Hintergrund-T\u00f6nung',100,T.i,'','St\u00e4rke der Farbt\u00f6nung des Hintergrunds')
 +sl('t-k','Kontrast',100,T.k,'','Kontrast zwischen Text und Hintergrund')
 +'<p id="t-q" aria-live="polite"></p><button id="t-x">Zur\u00fccksetzen</button></div>'}
function sw(){var w=document.getElementById('t-w');if(!w)return;var dk=T.d>=50;w.setAttribute('aria-checked',String(dk));w.textContent=dk?'\uD83C\uDF19 Modus: Dunkel':'\uD83E\uDD14 Modus: Hell'}
function show(r){sw();var p=document.getElementById('t-q'),s=document.getElementById('t-s');if(p)p.textContent='Text/Hintergrund: '+r.toFixed(1)+':1'+(r>=7?' (sehr gut)':r>=4.5?' (gut)':' (zu niedrig)');if(s)s.style.background='rgb('+T.r+','+T.g+','+T.b+')';var mm=document.getElementById('t-m');if(mm)mm.textContent='Die Farbe gilt f\u00fcr den '+(T.d>=50?'Dunkelmodus':'Hellmodus')+'. Der andere Modus hat seine eigene Farbe.'}
var KS=['d','r','g','b','i','k'];
function bind(){
  var syn=function(){KS.forEach(function(k){document.getElementById('t-'+k).value=T[k]})};
  var f=function(){var c=T.c,pm=md(T);T={};KS.forEach(function(k){T[k]=+document.getElementById('t-'+k).value});T.c=c;var nm=md(T);if(nm!==pm){T.r=c[nm][0];T.g=c[nm][1];T.b=c[nm][2];syn()}else c[nm]=[T.r,T.g,T.b];save(T);show(apply(T))};
  KS.forEach(function(k){document.getElementById('t-'+k).addEventListener('input',f)});
  document.getElementById('t-x').addEventListener('click',function(){T=Object.assign({},D);T.c={h:[D.r,D.g,D.b],n:DN.slice()};save(T);KS.forEach(function(k){document.getElementById('t-'+k).value=T[k]});show(apply(T))});
  document.getElementById('t-w').addEventListener('click',function(){var pm=md(T);T.c[pm]=[T.r,T.g,T.b];T.d=T.d>=50?0:100;var nm=md(T);T.r=T.c[nm][0];T.g=T.c[nm][1];T.b=T.c[nm][2];syn();save(T);show(apply(T))});
  show(apply(T));
}
document.addEventListener('DOMContentLoaded',function(){
  var ov=document.getElementById('ov');if(!ov)return;
  new MutationObserver(function(){var t=ov.querySelector('.tiles');if(t&&!document.getElementById('th')){t.insertAdjacentHTML('afterend',ui());bind()}}).observe(ov,{childList:true});
});
})();
