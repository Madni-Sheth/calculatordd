const state = { unit: 'in', ply: 3, detailed: true };
const fluteFactors = { A: 1.55, B: 1.35, C: 1.43, E: 1.27, F: 1.22, BC: 1.78, EB: 1.62 };
const presets = {
  3: [{name:'Liner outer',grade:'ATL',gsm:120,rate:165,type:'liner'}, {name:'Medium',grade:'CMP',gsm:100,rate:150,type:'medium'}, {name:'Liner inner',grade:'ATL',gsm:120,rate:165,type:'liner'}],
  5: [{name:'Liner outer',grade:'ATL',gsm:150,rate:165,type:'liner'}, {name:'Medium 1',grade:'CMP',gsm:100,rate:150,type:'medium'}, {name:'Liner centre',grade:'Kraft Liner',gsm:120,rate:160,type:'liner'}, {name:'Medium 2',grade:'CMP',gsm:100,rate:150,type:'medium'}, {name:'Liner inner',grade:'ATL',gsm:150,rate:165,type:'liner'}],
  7: [{name:'Liner outer',grade:'ATL',gsm:150,rate:165,type:'liner'}, {name:'Medium 1',grade:'CMP',gsm:100,rate:150,type:'medium'}, {name:'Liner 2',grade:'Kraft Liner',gsm:120,rate:160,type:'liner'}, {name:'Medium 2',grade:'CMP',gsm:100,rate:150,type:'medium'}, {name:'Liner 3',grade:'Kraft Liner',gsm:120,rate:160,type:'liner'}, {name:'Medium 3',grade:'CMP',gsm:100,rate:150,type:'medium'}, {name:'Liner inner',grade:'ATL',gsm:150,rate:165,type:'liner'}]
};
let papers = structuredClone(presets[3]);
const $ = id => document.getElementById(id);
const number = id => Math.max(0, parseFloat($(id).value) || 0);
const fmt = n => new Intl.NumberFormat('en-PK',{maximumFractionDigits:0}).format(Math.round(n));
const money = n => `${$('currency').value}\u00a0${new Intl.NumberFormat('en-PK',{minimumFractionDigits:2,maximumFractionDigits:2}).format(n)}`;
function toInches(v){ return state.unit==='in'?v:state.unit==='cm'?v/2.54:v/25.4; }
function unitLabel(){ return state.unit==='in'?'in':state.unit; }
function renderPapers(){
  $('paperFields').innerHTML = papers.map((p,i)=>`<div class="paper-row"><div class="sheet-label">Sheet ${i+1} — ${p.name}</div><label>Grade<input data-paper="${i}" data-key="grade" value="${p.grade}"></label><label>GSM<input data-paper="${i}" data-key="gsm" type="number" min="0" value="${p.gsm}"></label><label>Rate/kg<input data-paper="${i}" data-key="rate" type="number" min="0" value="${p.rate}"></label></div>`).join('');
  document.querySelectorAll('[data-paper]').forEach(el=>el.addEventListener('input',e=>{ const {paper,key}=e.target.dataset; papers[paper][key]=key==='grade'?e.target.value:parseFloat(e.target.value)||0; calculate(); }));
}
function calculate(){
  const L=toInches(number('length')), W=toInches(number('width')), H=toInches(number('height'));
  // Standard RSC allowance: one inch glue flap, and one inch flap allowance.
  const cutL=2*(L+W)+1, cutW=H+W+1, areaM2=(cutL*cutW)*0.00064516;
  const factor=fluteFactors[$('flute').value], qty=Math.max(1,number('quantity'));
  let boardG=0, paperCost=0;
  const rows=papers.map((p)=>{ const grams=areaM2*p.gsm*(p.type==='medium'?factor:1); const kg=grams/1000; const cost=kg*p.rate; boardG+=grams; paperCost+=cost; return {...p,grams,kg,cost}; });
  const conversion=number('conversion')*(boardG/1000), subtotal=paperCost+conversion, final=subtotal*(1+number('margin')/100);
  $('costPerBox').textContent=money(final); $('boardWeight').textContent=`${Math.round(boardG)} g`; $('orderValue').textContent=`${$('currency').value}\u00a0${fmt(final*qty)}`; $('quantityLabel').textContent=`${fmt(qty)} boxes`;
  $('specLine').textContent=`${number('length')} × ${number('width')} × ${number('height')} ${unitLabel()} · ${state.ply}-Ply · ${$('flute').value}-Flute`;
  $('cutSize').textContent=`${cutL.toFixed(1)} × ${cutW.toFixed(1)} in`; $('deckle').textContent=`${cutW.toFixed(1)} in`; $('takeup').textContent=`×${factor.toFixed(2)}`;
  $('breakdownBody').innerHTML=rows.map(r=>`<tr><td>${r.grade}</td><td>${r.gsm}</td><td>${Math.round(r.grams)}</td><td>${(r.kg*qty).toFixed(1)}</td><td>${$('currency').value}\u00a0${fmt(r.cost*qty)}</td></tr>`).join('');
  $('breakdownFoot').innerHTML=`<tr><td>Total</td><td></td><td>${Math.round(boardG)}</td><td>${(boardG/1000*qty).toFixed(1)}</td><td>${$('currency').value}\u00a0${fmt(final*qty)}</td></tr>`;
}
function setActive(group, value, key){ document.querySelectorAll(`#${group} button`).forEach(b=>b.classList.toggle('active',b.dataset[key]===String(value))); }
document.querySelectorAll('#units button').forEach(b=>b.addEventListener('click',()=>{ state.unit=b.dataset.unit; setActive('units',state.unit,'unit'); calculate(); }));
document.querySelectorAll('#plies button').forEach(b=>b.addEventListener('click',()=>{ state.ply=+b.dataset.ply; papers=structuredClone(presets[state.ply]); setActive('plies',state.ply,'ply'); $('plyDescription').textContent=`${Math.ceil(state.ply/2)} liners + ${Math.floor(state.ply/2)} mediums = ${state.ply} sheets`; renderPapers(); calculate(); }));
['length','width','height','flute','quantity','conversion','margin','currency'].forEach(id=>$(id).addEventListener('input',calculate));
$('simpleView').addEventListener('click',()=>{ state.detailed=!state.detailed; document.querySelectorAll('.paper-row').forEach((row,i)=>{ if(i>0) row.style.display=state.detailed?'grid':'none'; }); $('simpleView').textContent=state.detailed?'Simple view':'Detailed view'; });
$('copyWhatsApp').addEventListener('click',async()=>{ const message=`Box cost estimate\n${$('specLine').textContent}\nCost per box: ${$('costPerBox').textContent}\nBoard weight: ${$('boardWeight').textContent}\nOrder value (${fmt(number('quantity'))} boxes): ${$('orderValue').textContent}`; try{await navigator.clipboard.writeText(message);$('copyWhatsApp').textContent='Copied!';setTimeout(()=>$('copyWhatsApp').textContent='Copy for WhatsApp',1400)}catch{prompt('Copy this estimate:',message)} });
$('plyDescription').textContent='2 liners + 1 medium = 3 sheets'; renderPapers(); calculate();
