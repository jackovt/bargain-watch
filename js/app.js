'use strict';
const $=id=>document.getElementById(id);
const money=n=>Number.isFinite(n)?n.toLocaleString('en-US',{style:'currency',currency:'USD'}):'Unknown';
const savings=d=>Number.isFinite(d.prior)&&Number.isFinite(d.price)?d.prior-d.price:null;
const pct=d=>d.prior>0&&savings(d)!==null?100*savings(d)/d.prior:null;
function node(tag,text,cls){const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e;}
fetch('data/deals.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error(r.status);return r.json()}).then(data=>{
const labels=d=>[...new Set([...(d.cat||[]),...(d.status==='purchased'?['Purchased']:[])])];
const categories=[...new Set(data.flatMap(labels))].sort();
const checks=new Map();
const storageKey='bargain-watch.filters.v1';
let saved={};
try{const v=JSON.parse(localStorage.getItem(storageKey)||'{}');if(v&&typeof v==='object')saved=v;}catch(e){}
const panel=document.querySelector('details');
if(typeof saved.q==='string')$('q').value=saved.q;
if(['pct','dollars','price'].includes(saved.sort))$('sort').value=saved.sort;
$('direct').checked=saved.direct===true;
if(panel)panel.open=saved.open===true;
const selected=Array.isArray(saved.selected)?new Set(saved.selected):null;
const known=Array.isArray(saved.known)?new Set(saved.known):null;
const allPreviously=selected&&known&&known.size>0&&[...known].every(c=>selected.has(c));
function persist(){try{localStorage.setItem(storageKey,JSON.stringify({q:$('q').value,sort:$('sort').value,direct:$('direct').checked,open:!!panel?.open,selected:[...checks].filter(([,v])=>v.checked).map(([k])=>k),known:categories}));}catch(e){}}

for(const c of categories){const label=node('label');const input=node('input');input.type='checkbox';input.checked=!selected||selected.has(c)||(allPreviously&&!known.has(c));input.addEventListener('change',render);checks.set(c,input);label.append(input,node('span',c+' ('+data.filter(d=>labels(d).includes(c)).length+')'));$('cats').append(label);}
function selectAll(v){for(const input of checks.values())input.checked=v;render();}
$('all').onclick=()=>selectAll(true);$('none').onclick=()=>selectAll(false);
if(panel)panel.addEventListener('toggle',persist);
$('q').oninput=render;$('sort').onchange=render;$('direct').onchange=render;
function isDirect(d){return !!d.url&&/^https?:\/\//i.test(d.url)&&!/google\.|toolbuck\.com|artsnag\.com|wasitever\.com|hardtowait\.com/i.test(d.url)&&!/fallback|search/i.test(d.link_type||'');}
function render(){persist();const q=$('q').value.trim().toLowerCase();const sort=$('sort').value;
const rows=data.filter(d=>labels(d).some(c=>checks.get(c)?.checked)&&(!q||[d.name,d.store,...labels(d)].join(' ').toLowerCase().includes(q))&&(!$('direct').checked||isDirect(d)));
rows.sort((a,b)=>sort==='price'?(a.price??Infinity)-(b.price??Infinity):sort==='dollars'?(savings(b)??-Infinity)-(savings(a)??-Infinity):(pct(b)??-Infinity)-(pct(a)??-Infinity));
$('count').textContent=rows.length+' of '+data.length+' records';$('items').replaceChildren();
for(const d of rows){const a=node('article');a.append(node('h2',d.status==='purchased'?'🛒 '+d.name.replace(/\s*\(purchased\)\s*$/i,''):d.name),node('p',d.store,'muted'),node('div',money(d.price),'price'));
if(pct(d)!==null)a.append(node('p',pct(d).toFixed(1)+'% below reference · '+money(savings(d))+' difference','saving'));
a.append(node('p','Reference: '+money(d.prior)+' · Historical low: '+money(d.low),'muted'));
if(Number.isFinite(d.low)&&Number.isFinite(d.price)&&d.price<=d.low)a.append(node('p','At or below reported historical low','saving'));
if(d.target!=null)a.append(node('p','Target: '+money(d.target)));
for(const c of labels(d))a.append(node('span',c,'tag'));
for(const k of ['status','notes','snapshot','verification'])if(d[k])a.append(node('p',String(d[k]),'muted'));
const direct=isDirect(d);const link=node('a',direct?'Open reported listing':'Google Shopping search');link.href=direct?d.url:'https://www.google.com/search?tbm=shop&q='+encodeURIComponent(d.name+' '+(d.store||''));link.target='_blank';link.rel='noopener noreferrer';a.append(link);
if(typeof d.history==='string'&&/^https?:\/\//i.test(d.history)){const h=node('a','Price history');h.href=d.history;h.target='_blank';h.rel='noopener noreferrer';const p=node('p');p.append(h);a.append(p);}
$('items').append(a);}
}render();
}).catch(e=>{$('count').textContent='Unable to load deal data: '+e.message;});