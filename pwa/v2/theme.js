// Aussehen: Farbpaletten, Hell-/Dunkelmodus, dezente Hintergrundtönung und Kontrast.
// Bestehender Local-Storage-Schlüssel und bisherige Einstellungen bleiben kompatibel.
(function(){
var K='sp2-theme',PALETTEN=[
  {name:'Ozean',rgb:[58,111,143]},
  {name:'Salbei',rgb:[78,119,99]},
  {name:'Waldgrün',rgb:[33,115,70]},
  {name:'Lavendel',rgb:[117,96,143]},
  {name:'Terrakotta',rgb:[174,96,70]}
],D={d:0,r:58,g:111,b:143,i:0,k:0},DN=[58,111,143],R=document.documentElement;
var md=function(x){return x.d>=50?'n':'h'};
function load(){var t=Object.assign({},D),s;try{s=JSON.parse(localStorage.getItem(K)||'{}')}catch(e){s={}}['d','r','g','b','i','k'].forEach(function(k){if(typeof s[k]==='number')t[k]=s[k]});
  var m=md(t),ok=s.c&&Array.isArray(s.c.h)&&Array.isArray(s.c.n)&&s.c.h.length===3&&s.c.n.length===3;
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
function rgbHex(r,g,b){return'#'+[r,g,b].map(function(v){return('0'+Math.round(v).toString(16)).slice(-2)}).join('')}
function fit(h,s,l,dir,gegen,min){var c=rgb(h,s,l);while(l>0&&l<100&&gegen.some(function(g){return cr(c,g)<min})){l+=dir;c=rgb(h,s,l)}return l}
function apply(t){
  var q=hsl(t.r,t.g,t.b),h=q[0],as=q[1],sf=Math.min(1,as/20),ts=t.i*0.18*sf,bl=100-88*t.d/100,sg=bl>50?-1:1;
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
  return Math.min(cr(rgb(h,is,il),bg),cr(ac,bg),cr(ac,on==='#fff'?[1,1,1]:[0,0,0]));
}
var T=load();apply(T);
var st=document.createElement('style');
st.textContent='html .bar{background:var(--line)}html .bar i{background:var(--acc)}html .donut{background:conic-gradient(var(--acc) calc(var(--p)*1%),var(--line) 0)}html .donut b{background:var(--bg)}#th{margin:12px 0 16px}#th h2{margin:10px 0 8px}.th-row{margin:10px 0}.th-title{display:block;font-weight:700;margin-bottom:6px}.th-modes{display:grid;grid-template-columns:1fr 1fr;gap:6px}.th-modes button,.th-preset{min-height:40px;border-radius:10px}.th-modes button[aria-pressed="true"],.th-preset[aria-pressed="true"]{background:var(--accbg);border:2px solid var(--acc);color:var(--ink);font-weight:700}.th-presets{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}.th-preset{display:flex;align-items:center;gap:8px;text-align:left;padding:4px 8px}.th-dot{width:22px;height:22px;flex:none;border-radius:50%;background:var(--sw);border:1px solid rgba(0,0,0,.18)}.th-custom{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:8px}.th-custom input{width:56px!important;height:38px;min-height:38px;padding:3px;margin:0!important}.th-help{font-size:.82rem;line-height:1.4;opacity:.8;margin:5px 0}.th-preview{display:flex;align-items:center;gap:8px;padding:8px;border:1px solid var(--bd);border-radius:10px;margin:8px 0;background:var(--accbg)}.th-preview button{background:var(--acc);color:var(--onacc);border-color:var(--acc);min-height:34px}.th-chip{padding:3px 8px;border-radius:12px;background:var(--bg);color:var(--acc);font-size:.82rem;font-weight:700}.th-slider{margin:10px 0}.th-slider label{display:block;font-weight:600}.th-slider input{width:100%}#t-q{font-size:.82rem;margin:4px 0}#t-m{font-size:.8rem;opacity:.8;margin:4px 0}#t-x{margin-top:4px}';
document.head.appendChild(st);
function sl(id,lab,max,val,al){return '<div class="th-slider"><label for="'+id+'">'+lab+'</label><input type="range" id="'+id+'" min="0" max="'+max+'" value="'+val+'" aria-label="'+al+'"></div>'}
function ui(){return '<section id="th" aria-labelledby="th-heading"><h2 id="th-heading">Aussehen</h2>'
 +'<div class="th-row"><span class="th-title">Darstellung</span><div class="th-modes" role="group" aria-label="Darstellung wählen"><button id="t-light" type="button" aria-pressed="false">🤔 Hell</button><button id="t-dark" type="button" aria-pressed="false">🌙 Dunkel</button></div></div>'
 +'<div class="th-row"><span class="th-title">Akzentfarbe</span><div class="th-presets" role="group" aria-label="Farbschema wählen">'+PALETTEN.map(function(p){return '<button type="button" class="th-preset" data-palette="'+p.rgb.join(',')+'" aria-pressed="false"><span class="th-dot" style="--sw:'+rgbHex(p.rgb[0],p.rgb[1],p.rgb[2])+'"></span><span>'+p.name+'</span></button>'}).join('')+'</div>'
 +'<label class="th-custom" for="t-color"><span>Eigene Akzentfarbe</span><input type="color" id="t-color" value="#3a6f8f" aria-label="Eigene Akzentfarbe auswählen"></label></div>'
 +'<p id="t-m" class="th-help">Die Akzentfarbe bleibt in beiden Modi gleich; Hintergründe und Text werden automatisch angepasst.</p>'
 +'<div class="th-preview" aria-label="Vorschau"><button type="button">Beispiel</button><span class="th-chip">Ausgewählt</span></div>'
 +sl('t-i','Hintergrundtönung',100,T.i,'Stärke der dezenten Hintergrundtönung')
 +'<p class="th-help">Die Farben werden automatisch angepasst, damit Text gut lesbar bleibt.</p>'
 +sl('t-k','Kontrastreserve',100,T.k,'Zusätzliche Kontrastreserve für Text und Akzentfarbe')
 +'<p id="t-q" aria-live="polite"></p><button id="t-x" type="button">Zurücksetzen</button></section>'}
function colorValue(){return rgbHex(T.r,T.g,T.b)}
function paletteSync(){var c=colorValue().slice(1).toLowerCase();document.querySelectorAll('#th [data-palette]').forEach(function(b){var v=b.dataset.palette.split(',').map(function(x){return Number(x).toString(16).padStart(2,'0')}).join('');b.setAttribute('aria-pressed',String(v===c))});var i=document.getElementById('t-color');if(i)i.value=colorValue()}
function modeSync(){var d=T.d>=50;var l=document.getElementById('t-light'),n=document.getElementById('t-dark');if(l)l.setAttribute('aria-pressed',String(!d));if(n)n.setAttribute('aria-pressed',String(d))}
function show(r){modeSync();paletteSync();var p=document.getElementById('t-q');if(p)p.textContent='Lesekontrast: '+r.toFixed(1)+':1'+(r>=7?' (sehr gut)':r>=4.5?' (gut)':' (zu niedrig)')}
function setColor(c){T.r=c[0];T.g=c[1];T.b=c[2];T.c={h:c.slice(),n:c.slice()};save(T);show(apply(T))}
function bind(){
  function sliders(){T.i=+document.getElementById('t-i').value;T.k=+document.getElementById('t-k').value;save(T);show(apply(T))}
  ['t-i','t-k'].forEach(function(id){document.getElementById(id).addEventListener('input',sliders)});
  document.getElementById('t-light').addEventListener('click',function(){T.d=0;T.c={h:[T.r,T.g,T.b],n:[T.r,T.g,T.b]};save(T);show(apply(T))});
  document.getElementById('t-dark').addEventListener('click',function(){T.d=100;T.c={h:[T.r,T.g,T.b],n:[T.r,T.g,T.b]};save(T);show(apply(T))});
  document.querySelectorAll('#th [data-palette]').forEach(function(b){b.addEventListener('click',function(){setColor(b.dataset.palette.split(',').map(Number))})});
  document.getElementById('t-color').addEventListener('input',function(){var v=this.value;setColor([parseInt(v.slice(1,3),16),parseInt(v.slice(3,5),16),parseInt(v.slice(5,7),16)])});
  document.getElementById('t-x').addEventListener('click',function(){T=Object.assign({},D);T.c={h:[D.r,D.g,D.b],n:DN.slice()};document.getElementById('t-i').value=T.i;document.getElementById('t-k').value=T.k;save(T);show(apply(T))});
  show(apply(T));
}
var mounted=false;
function update(ov){if(ov.dataset.mode==='settings'&&!ov.querySelector('#th')){var d=ov.querySelector('#dm');if(d)d.insertAdjacentHTML('afterend',ui());else ov.insertAdjacentHTML('beforeend',ui());bind()}}
function mount(){var ov=document.getElementById('ov');if(!ov)return;if(!mounted){mounted=true;new MutationObserver(function(){var current=document.getElementById('ov');if(current)update(current)}).observe(document.documentElement,{childList:true,subtree:true})}update(ov)}
document.addEventListener('DOMContentLoaded',mount);
window.addEventListener('load',mount);
mount();
})();
