/* Ask Ruhi — RuhiFlow AI assistant widget (preview sample mode).
   Backend not connected in this preview: answers come from the honest
   on-page facts below, never invented store data, never guarantees. */
(function(){
"use strict";
if(window.__askRuhiLoaded)return;window.__askRuhiLoaded=true;
var script=document.currentScript;
var base=script&&script.src?script.src.replace(/ask-ruhi\.js.*$/,''):'assets/';
var AVATAR=base+'ask-ruhi-avatar.svg';

/* Dashboard legacy panel: replace with this widget, rewire its buttons. */
var legacy=document.getElementById('askPanel');
if(legacy&&legacy.parentNode)legacy.parentNode.removeChild(legacy);

var css=[
'#rfAskBtn{position:fixed;right:16px;bottom:calc(16px + env(safe-area-inset-bottom,0px));z-index:2147482000;width:60px;height:60px;border-radius:50%;border:3px solid #fff;padding:0;cursor:pointer;background:#0e6b3a;box-shadow:0 10px 28px rgba(10,40,22,.35);overflow:visible}',
'#rfAskBtn img{width:100%;height:100%;border-radius:50%;object-fit:cover;display:block}',
'#rfAskBtn .rf-dot{position:absolute;right:1px;bottom:3px;width:14px;height:14px;border-radius:50%;background:#22c55e;border:2.5px solid #fff}',
'#rfAskBtn:focus-visible{outline:3px solid #0e6b3a;outline-offset:3px}',
'#rfAskPanel{position:fixed;right:16px;bottom:calc(88px + env(safe-area-inset-bottom,0px));z-index:2147482000;width:min(380px,calc(100vw - 24px));max-height:min(560px,calc(100dvh - 112px));display:none;flex-direction:column;background:#fff;color:#14201a;border-radius:20px;box-shadow:0 24px 60px rgba(10,40,22,.35);overflow:hidden;font-family:Manrope,system-ui,-apple-system,sans-serif;border:1px solid rgba(14,107,58,.18)}',
'#rfAskPanel.rf-open{display:flex}',
'#rfAskPanel .rf-head{display:flex;align-items:center;gap:10px;padding:12px 14px;background:linear-gradient(135deg,#0e6b3a,#0a4d29);color:#fff}',
'#rfAskPanel .rf-hava{position:relative;flex:0 0 auto}',
'#rfAskPanel .rf-hava img{width:44px;height:44px;border-radius:50%;object-fit:cover;display:block;border:2px solid rgba(255,255,255,.7)}',
'#rfAskPanel .rf-hava .rf-dot{position:absolute;right:0;bottom:1px;width:12px;height:12px;border-radius:50%;background:#22c55e;border:2px solid #0a4d29}',
'#rfAskPanel .rf-name{font-weight:800;font-size:16px;line-height:1.15}',
'#rfAskPanel .rf-sub{font-size:12.5px;opacity:.92;line-height:1.25}',
'#rfAskPanel .rf-sample{margin-left:auto;flex:0 0 auto;font-size:10.5px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;background:rgba(255,255,255,.18);border:1px solid rgba(255,255,255,.45);padding:4px 8px;border-radius:999px;text-align:center}',
'#rfAskClose{flex:0 0 auto;width:36px;height:36px;min-height:36px;border-radius:50%;border:0;background:rgba(255,255,255,.16);color:#fff;font-size:18px;cursor:pointer;line-height:1}',
'#rfAskMsgs{overflow-y:auto;padding:14px;display:flex;flex-direction:column;gap:10px;background:#f4f8f4;min-height:180px}',
'#rfAskMsgs .rf-row{display:flex;gap:8px;align-items:flex-end}',
'#rfAskMsgs .rf-row.me{justify-content:flex-end}',
'#rfAskMsgs .rf-ava{width:28px;height:28px;border-radius:50%;object-fit:cover;flex:0 0 auto}',
'#rfAskPanel,#rfAskPanel *{opacity:1!important;text-shadow:none!important}',
'#rfAskMsgs .rf-bub{color:#14201a!important;max-width:82%;padding:10px 12px;border-radius:16px;font-size:14px;line-height:1.5;white-space:pre-line;word-wrap:break-word}',
'#rfAskMsgs .rf-row.ruhi .rf-bub{background:#fff;border:1px solid rgba(14,107,58,.16);border-bottom-left-radius:4px}',
'#rfAskMsgs .rf-row.me .rf-bub{background:#0e6b3a;color:#fff!important;border-bottom-right-radius:4px}',
'#rfAskMsgs .rf-typing{display:inline-flex;gap:4px;padding:12px 14px}',
'#rfAskMsgs .rf-typing i{width:7px;height:7px;border-radius:50%;background:#0e6b3a;opacity:.35;animation:rfBlink 1s infinite}',
'#rfAskMsgs .rf-typing i:nth-child(2){animation-delay:.18s}#rfAskMsgs .rf-typing i:nth-child(3){animation-delay:.36s}',
'@keyframes rfBlink{0%,100%{opacity:.3;transform:translateY(0)}50%{opacity:1;transform:translateY(-3px)}}',
'#rfAskChips{display:flex;flex-wrap:wrap;gap:8px;padding:0 14px 12px;background:#f4f8f4}',
'#rfAskChips button{border:1.5px solid #0e6b3a;color:#0a4d29;background:#fff;border-radius:999px;padding:8px 12px;font-size:13px;font-weight:700;cursor:pointer;min-height:38px;font-family:inherit}',
'#rfAskChips button:hover{background:#e3f2e7}',
'#rfAskForm{display:flex;gap:8px;padding:12px;border-top:1px solid rgba(14,107,58,.14);background:#fff}',
'#rfAskInput{flex:1;min-width:0;border:1.5px solid rgba(20,32,26,.22);border-radius:999px;padding:11px 14px;font-size:14px;font-family:inherit;color:#14201a;background:#fff}',
'#rfAskInput:focus{outline:2px solid #0e6b3a;outline-offset:1px}',
'#rfAskSend{flex:0 0 auto;border:0;border-radius:999px;background:#0e6b3a;color:#fff;font-weight:800;font-size:14px;padding:11px 18px;cursor:pointer;min-height:44px;font-family:inherit}',
'#rfAskNote{padding:0 14px 10px;font-size:11px;color:#5a6b60;background:#fff;text-align:center;line-height:1.4}',
'@media(max-width:480px){#rfAskBtn{right:12px;width:56px;height:56px}#rfAskPanel{right:12px;bottom:calc(80px + env(safe-area-inset-bottom,0px));max-height:min(520px,calc(100dvh - 96px))}}',
'@media(prefers-reduced-motion:reduce){#rfAskMsgs .rf-typing i{animation:none}}'
].join('\n');
var style=document.createElement('style');style.id='rf-ask-ruhi-css';style.textContent=css;document.head.appendChild(style);

var btn=document.createElement('button');
btn.id='rfAskBtn';btn.type='button';btn.setAttribute('aria-label','Ask Ruhi, AI assistant');
btn.setAttribute('aria-expanded','false');
btn.innerHTML='<img src="'+AVATAR+'" alt=""><span class="rf-dot" aria-hidden="true"></span>';

var panel=document.createElement('section');
panel.id='rfAskPanel';panel.setAttribute('role','dialog');panel.setAttribute('aria-label','Ask Ruhi, AI assistant');
panel.innerHTML=
'<div class="rf-head"><span class="rf-hava"><img src="'+AVATAR+'" alt="Ruhi"><span class="rf-dot" aria-hidden="true"></span></span>'+
'<span><span class="rf-name">Ruhi</span><br><span class="rf-sub">AI assistant</span></span>'+
'<span class="rf-sample">Preview<br>sample</span>'+
'<button id="rfAskClose" type="button" aria-label="Close Ask Ruhi">&times;</button></div>'+
'<div id="rfAskMsgs" aria-live="polite"></div>'+
'<div id="rfAskChips"></div>'+
'<form id="rfAskForm"><input id="rfAskInput" type="text" placeholder="Ask about plans, tools, trial…" autocomplete="off" aria-label="Your question for Ruhi"><button id="rfAskSend" type="submit">Send</button></form>'+
'<div id="rfAskNote">Preview sample — the live backend is not connected yet, so I answer from published RuhiFlow facts only. No sales or profit guarantees.</div>';

document.body.appendChild(btn);
document.body.appendChild(panel);

var msgs=panel.querySelector('#rfAskMsgs');
var chipsBox=panel.querySelector('#rfAskChips');
var form=panel.querySelector('#rfAskForm');
var input=panel.querySelector('#rfAskInput');
var started=false,busy=false;

function esc(s){return s.replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function addRuhi(text){
  var row=document.createElement('div');row.className='rf-row ruhi';
  row.innerHTML='<img class="rf-ava" src="'+AVATAR+'" alt="Ruhi"><div class="rf-bub">'+esc(text)+'</div>';
  msgs.appendChild(row);msgs.scrollTop=msgs.scrollHeight;return row;
}
function addMe(text){
  var row=document.createElement('div');row.className='rf-row me';
  row.innerHTML='<div class="rf-bub">'+esc(text)+'</div>';
  msgs.appendChild(row);msgs.scrollTop=msgs.scrollHeight;
}

addRuhi('Hi, I am Ruhi, the RuhiFlow AI assistant.\n\nThis is a preview sample — the live backend is not connected yet, so I answer honestly from the published plans and tools on this site. Ask me about pricing, the free tools, or the trial.');

var CHIPS=['What are the plans and prices?','How many free tools are there?','Is there a free trial?','Do you guarantee more sales?'];
CHIPS.forEach(function(c){
  var b=document.createElement('button');b.type='button';b.textContent=c;
  b.addEventListener('click',function(){ask(c);});
  chipsBox.appendChild(b);
});

/* ---- Honest answer brain: published facts only, no guarantees ---- */
function answerPart(q){
  q=' '+q.toLowerCase()+' ';
  var has=function(){for(var i=0;i<arguments.length;i++)if(q.indexOf(arguments[i])>-1)return true;return false;};
  if(has('guarantee','guaranteed','promise','will i make','more sales','increase sales','double my','profit guarantee'))
    return 'No — I will not promise that. RuhiFlow gives you tools that find and seal profit leaks (margin guard, true-profit analytics, recovery flows), but no tool can guarantee sales or profit. Anyone who guarantees that is not being honest with you.';
  if(has('price','pricing','cost','plan','basic','standard','premium','per month','monthly','annual','discount'))
    return 'Three plans, monthly billing:\n• Basic — $29/mo, 7 deep tools, 300 orders/mo, 1 team seat, email support.\n• Standard — $49/mo, 14 deep tools, 1,000 orders/mo, 3 seats, chat + onboarding.\n• Premium — $99/mo, all 28 deep tools, 3,000 orders/mo, unlimited seats, priority support + account manager.\nAnnual billing saves 20% (Basic $278.40/yr, Standard $470.40/yr, Premium $950.40/yr). Every plan starts with a 14-day free trial, no card needed. Full detail is on the Pricing page.';
  if(has('trial','free trial','card'))
    return 'Yes — every plan has a 14-day free trial and no card is needed to start. You can cancel anytime.';
  if(has('free tool','free tools','how many tool','tools are','tool count','111','54'))
    return 'There are 111 free tools on the website: 54 Shopify, 16 Etsy, 11 eBay, 12 Amazon and 18 general seller tools. Paid plans pull the 54 free Shopify tools inside your dashboard, on top of the deep paid tools (7 on Basic, 14 on Standard, 28 on Premium).';
  if(has('paid tool','deep tool','core tool','28 tool','what tools','which tools'))
    return 'The paid set is 28 deep Shopify tools in one dashboard. Basic (7) covers profit analytics with margin guard, SEO + speed bulk optimizer, review collection, shipping & tracking, popups + push, invoice suite and chargeback/fraud score. Standard (14) adds email flow audit, upsell/bundle/discount, COD risk + RTO, product hunting, ads analytics, inventory forecasting and cart drawer. Premium (28) adds subscriptions, affiliate, multichannel sync, returns, helpdesk + loyalty, POD, dropshipping, automation, wholesale, backup, checkout, booking and POS.';
  if(has('connect','password','install','app store','shopify account','access'))
    return 'You do not install anything from the Shopify App Store and we never ask for your password. RuhiFlow runs on our website; you connect your store from your own Shopify account. In this preview the dashboard shows sample data until a store is connected.';
  if(has('cancel','refund'))
    return 'You can cancel anytime. For the exact refund terms, please check the Refund page on this site — I do not want to quote terms from memory and get them wrong.';
  if(has('order limit','orders/mo','overage','extra orders','team seat','seats','whatsapp'))
    return 'Order limits: Basic 300, Standard 1,000, Premium 3,000 orders/mo, with capped overage so there is no surprise bill. Team seats: 1 / 3 / unlimited. WhatsApp sends: 300 / 2,000 / 10,000 per month by plan.';
  if(has('email marketing','email flow','newsletter'))
    return 'Honest answer: email marketing sending is on the roadmap, not included yet. What Standard includes today is an email flow audit + templates — no sending service is bundled.';
  if(has('language','deutsch','français','español','italiano','currency','usd','gbp','eur'))
    return 'Prices are in USD now. Language and country preferences are saved on the site, with full translation and local-currency display at launch.';
  if(has('support','contact','email','help','human'))
    return 'Email support is on every plan; Standard adds chat + onboarding, and Premium adds priority support with an account manager. You can also reach the team at hello@ruhiflow.com.';
  if(has('sample','preview','demo','real data','connected','backend','live'))
    return 'This chat is a preview sample — the live backend is not connected yet. Dashboard numbers you see in the preview are sample data, not your store. When connected, the dashboard works on your own store data.';
  if(has('etsy','ebay','amazon'))
    return 'The deep paid tools are for Shopify. Etsy, eBay, Amazon and general sellers get free tools on this website (16 Etsy, 11 eBay, 12 Amazon, 18 general) — those stay free here.';
  if(has('hello','hi ','hey','salam'))
    return 'Hello! Ask me about plans and prices, the 111 free tools, the 28 deep Shopify tools, or the 14-day trial.';
  return 'I can answer honestly about RuhiFlow plans and prices ($29 / $49 / $99), the 111 free tools, the 28 deep Shopify tools, the 14-day no-card trial, connecting your store, and support. For anything else, email hello@ruhiflow.com and the team will help. I will not guess or invent an answer.';
}
function answer(q){
  var parts=q.split(/\?+/).map(function(s){return s.trim();}).filter(Boolean);
  if(parts.length<2){
    parts=q.split(/\s+(?:and also|also|and)\s+/i).map(function(s){return s.trim();}).filter(function(s){return s.length>8;});
  }
  if(parts.length<2)return answerPart(q);
  var out=['Good question — let me take it part by part:'];
  parts.slice(0,4).forEach(function(p,i){out.push((i+1)+'. '+answerPart(p));});
  return out.join('\n\n');
}

function ask(q){
  q=(q||'').trim();if(!q||busy)return;
  if(!started){started=true;chipsBox.style.display='none';chipsBox.innerHTML='';}
  addMe(q);input.value='';busy=true;
  var typing=document.createElement('div');typing.className='rf-row ruhi';
  typing.innerHTML='<img class="rf-ava" src="'+AVATAR+'" alt="Ruhi"><div class="rf-bub rf-typing" aria-label="Ruhi is typing"><i></i><i></i><i></i></div>';
  msgs.appendChild(typing);msgs.scrollTop=msgs.scrollHeight;
  var delay=2200+Math.floor(Math.random()*600); /* 2.2–2.8s human reply delay */
  setTimeout(function(){
    if(typing.parentNode)typing.parentNode.removeChild(typing);
    addRuhi(answer(q));busy=false;
  },delay);
}
form.addEventListener('submit',function(e){e.preventDefault();ask(input.value);});

function openPanel(){panel.classList.add('rf-open');btn.setAttribute('aria-expanded','true');setTimeout(function(){input.focus();},60);}
function closePanel(){panel.classList.remove('rf-open');btn.setAttribute('aria-expanded','false');btn.focus();}
btn.addEventListener('click',function(){
  if(panel.classList.contains('rf-open'))closePanel();else openPanel();
});
panel.querySelector('#rfAskClose').addEventListener('click',closePanel);
document.addEventListener('keydown',function(e){
  if(e.key==='Escape'&&panel.classList.contains('rf-open'))closePanel();
});
/* Dashboard legacy Ask Ruhi buttons open this widget instead of the old panel. */
['askBtn','askBtn2'].forEach(function(id){
  var el=document.getElementById(id);
  if(el)el.addEventListener('click',function(e){e.preventDefault();openPanel();},true);
});
window.__askRuhi={open:openPanel,close:closePanel,ask:ask,answer:answer};
})();
