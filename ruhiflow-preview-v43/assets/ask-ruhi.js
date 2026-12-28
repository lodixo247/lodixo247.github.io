/* Ask Ruhi — RuhiFlow AI assistant widget (preview sample mode).
   Backend not connected in this preview: answers come from the honest
   on-page facts below, never invented store data, never guarantees. */
(function(){
"use strict";
if(window.__askRuhiLoaded)return;window.__askRuhiLoaded=true;
var script=document.currentScript;
var base=script&&script.src?script.src.replace(/ask-ruhi\.js.*$/,''):'assets/';
var AVATAR='data:image/webp;base64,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';

/* Dashboard legacy panel: replace with this widget, rewire its buttons. */
var legacy=document.getElementById('askPanel');
if(legacy&&legacy.parentNode)legacy.parentNode.removeChild(legacy);

var css=[
'#rfAskBtn{position:fixed;right:16px;bottom:calc(16px + env(safe-area-inset-bottom,0px));z-index:2147482000;display:flex;align-items:center;gap:9px;border-radius:999px;border:1px solid rgba(20,20,20,.10);padding:8px 18px 8px 9px;cursor:pointer;background:rgba(255,255,255,.92);backdrop-filter:blur(14px);color:#0a0a0a;font:800 15px Manrope,system-ui,sans-serif;box-shadow:0 12px 32px rgba(20,40,30,.22);overflow:visible}',
'#rfAskBtn .rf-btn-ava{position:relative;flex:none;width:40px;height:40px}',
'#rfAskBtn.rf-pill-compact{padding:8px;max-width:58px;overflow:hidden}',
'#rfAskBtn.rf-pill-compact .rf-btn-label{display:none}',
'#rfAskBtn img{width:40px;height:40px;border-radius:50%;object-fit:cover;display:block}',
'#rfAskBtn .rf-dot{position:absolute;right:0;bottom:1px;width:12px;height:12px;border-radius:50%;background:#22c55e;border:2.5px solid #fff}',
'#rfAskBtn:focus-visible{outline:3px solid #0e6b3a;outline-offset:3px}',
'#rfAskPanel{position:fixed;right:16px;bottom:calc(88px + env(safe-area-inset-bottom,0px));z-index:2147482000;width:min(380px,calc(100vw - 24px));max-height:min(560px,calc(100dvh - 112px));display:none;flex-direction:column;background:#fff;color:#14201a;border-radius:20px;box-shadow:0 24px 60px rgba(10,40,22,.35);overflow:hidden;font-family:Manrope,system-ui,-apple-system,sans-serif;border:1px solid rgba(14,107,58,.18)}',
'#rfAskPanel.rf-open{display:flex}',
'#rfAskPanel .rf-head{flex:0 0 auto;display:flex;align-items:center;gap:10px;padding:12px 14px;background:#0a0a0a;color:#fff}',
'#rfAskPanel .rf-hava{position:relative;flex:0 0 auto}',
'#rfAskPanel .rf-hava img{width:44px;height:44px;border-radius:50%;object-fit:cover;display:block;border:2px solid rgba(255,255,255,.7)}',
'#rfAskPanel .rf-hava .rf-dot{position:absolute;right:0;bottom:1px;width:12px;height:12px;border-radius:50%;background:#22c55e;border:2px solid #0a4d29}',
'#rfAskPanel .rf-name{font-weight:800;font-size:15px;line-height:1.2;white-space:nowrap}',
'#rfAskPanel .rf-sub{font-size:12.5px;opacity:.92;line-height:1.25}',
'#rfAskPanel .rf-sample{margin-left:auto;flex:0 0 auto;font-size:10.5px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;background:rgba(255,255,255,.18);border:1px solid rgba(255,255,255,.45);padding:4px 8px;border-radius:999px;text-align:center}',
'#rfAskClose{flex:0 0 auto;width:36px;height:36px;min-height:36px;border-radius:50%;border:0;background:rgba(255,255,255,.16);color:#fff;font-size:18px;cursor:pointer;line-height:1}',
'#rfAskMsgs{overflow-y:auto;padding:14px;display:flex;flex-direction:column;gap:10px;background:#eef4ee;min-height:0;flex:1 1 auto}',
'#rfAskMsgs .rf-row{display:flex;gap:8px;align-items:flex-end}',
'#rfAskMsgs .rf-row.me{justify-content:flex-end}',
'#rfAskMsgs .rf-ava{width:28px;height:28px;border-radius:50%;object-fit:cover;flex:0 0 auto}',
'#rfAskPanel,#rfAskPanel *{opacity:1!important;text-shadow:none!important}',
'#rfAskMsgs .rf-bub{color:#14201a!important;max-width:82%;padding:10px 12px;border-radius:16px;font-size:14px;line-height:1.5;white-space:pre-line;word-wrap:break-word}',
'#rfAskMsgs .rf-row.ruhi .rf-bub{background:#fff;border:1px solid rgba(14,107,58,.16);border-bottom-left-radius:4px}',
'#rfAskMsgs .rf-row.me .rf-bub{background:#0a0a0a;color:#fff!important;border-bottom-right-radius:4px}',
'#rfAskMsgs .rf-typing{display:inline-flex;gap:4px;padding:12px 14px}',
'#rfAskMsgs .rf-typing i{width:7px;height:7px;border-radius:50%;background:#008060;opacity:.35;animation:rfBlink 1s infinite}',
'#rfAskMsgs .rf-typing i:nth-child(2){animation-delay:.18s}#rfAskMsgs .rf-typing i:nth-child(3){animation-delay:.36s}',
'@keyframes rfBlink{0%,100%{opacity:.3;transform:translateY(0)}50%{opacity:1;transform:translateY(-3px)}}',
'#rfAskChips{flex:0 0 auto;display:flex;flex-wrap:wrap;gap:8px;padding:0 14px 12px;background:#eef4ee}',
'#rfAskChips button{border:1.5px solid rgba(0,128,96,.55);color:#006e52;background:#fff;border-radius:999px;padding:8px 12px;font-size:13px;font-weight:700;cursor:pointer;min-height:38px;font-family:inherit}',
'#rfAskChips button:hover{background:rgba(0,128,96,.10)}',
'#rfAskForm{flex:0 0 auto;display:flex;gap:8px;padding:12px;border-top:1px solid rgba(14,107,58,.14);background:#fff}',
'#rfAskInput{flex:1;min-width:0;border:1.5px solid rgba(20,32,26,.22);border-radius:999px;padding:11px 14px;font-size:14px;font-family:inherit;color:#14201a;background:#fff}',
'#rfAskInput:focus{outline:2px solid #008060;outline-offset:1px}',
'#rfAskSend{flex:0 0 auto;border:0;border-radius:999px;background:#008060;color:#fff;font-weight:800;font-size:14px;padding:11px 18px;cursor:pointer;min-height:44px;font-family:inherit}',
'#rfAskNote{flex:0 0 auto;padding:0 14px 10px;font-size:11px;color:#5a6b60;background:#fff;text-align:center;line-height:1.4}',
'@media(max-width:480px){#rfAskBtn{right:12px;padding:7px 15px 7px 8px;font-size:14px}#rfAskPanel{right:12px;bottom:calc(80px + env(safe-area-inset-bottom,0px));max-height:min(520px,calc(100dvh - 96px))}#rfAskPanel .rf-head{gap:8px;padding:10px 12px}#rfAskPanel .rf-name{white-space:normal;font-size:14px}#rfAskPanel .rf-sample{font-size:9.5px;padding:3px 6px}#rfAskInput{font-size:16px}}',
'@media(prefers-reduced-motion:reduce){#rfAskMsgs .rf-typing i{animation:none}}'
].join('\n');
var style=document.createElement('style');style.id='rf-ask-ruhi-css';style.textContent=css;document.head.appendChild(style);

var btn=document.createElement('button');
btn.id='rfAskBtn';btn.type='button';btn.setAttribute('aria-label','Ask Ruhi, AI assistant');
btn.setAttribute('aria-expanded','false');
btn.innerHTML='<span class="rf-btn-ava"><img src="'+AVATAR+'" alt="Ruhi, RuhiFlow assistant"><span class="rf-dot" aria-hidden="true"></span></span><span class="rf-btn-label">Ask Ruhi</span>';

var panel=document.createElement('section');
panel.id='rfAskPanel';panel.setAttribute('role','dialog');panel.setAttribute('aria-label','Ask Ruhi, AI assistant');
panel.innerHTML=
'<div class="rf-head"><span class="rf-hava"><img src="'+AVATAR+'" alt="Ruhi"><span class="rf-dot" aria-hidden="true"></span></span>'+
'<span><span class="rf-name">Ruhi — RuhiFlow help</span><br><span class="rf-sub">AI assistant</span></span>'+
'<span class="rf-sample">Preview</span>'+
'<button id="rfAskClose" type="button" aria-label="Close Ask Ruhi">&times;</button></div>'+
'<div id="rfAskMsgs" aria-live="polite"></div>'+
'<div id="rfAskChips"></div>'+
'<form id="rfAskForm"><input id="rfAskInput" type="text" placeholder="Ask anything — any language…" autocomplete="off" aria-label="Your question for Ruhi"><button id="rfAskSend" type="submit">Send</button></form>'+
'<div id="rfAskNote">AI assistant, not a human. Never share your marketplace password. Preview sample — answers from published RuhiFlow facts, no guarantees.</div>';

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

addRuhi('Hi, I\'m Ruhi. Ask me anything about selling on Shopify, Etsy, eBay or Amazon — the deep Shopify tools, pricing, the free tools, or the 14-day trial. Spelling mistakes are fine, and you can write in English, German, French, Spanish, Italian or Bangla. I never ask for your marketplace password.');

var CHIPS=['How does the free trial work?','How much are the plans?','My profit is leaking — where do I start?'];
CHIPS.forEach(function(c){
  var b=document.createElement('button');b.type='button';b.textContent=c;
  b.addEventListener('click',function(){ask(c);});
  chipsBox.appendChild(b);
});

/* ---- Ask Ruhi brain v43: scored intents, context, maths, typos.
   Published facts only, no guarantees, no invented store data. ---- */
var rfLastIntent='',rfLastTopic='';
function rfNorm(q){
  q=' '+String(q||'').toLowerCase().replace(/[’']/g,"'").replace(/[^a-z0-9$%.+\/\u0980-\u09FF -]+/g,' ')+' ';
  var fix={' prce ':' price ',' pric ':' price ',' triel ':' trial ',' trail ':' trial ',' shopfy ':' shopify ',' shopifyy ':' shopify ',' margn ':' margin ',' marjin ':' margin ',' profitt ':' profit ',' discont ':' discount ',' whats app ':' whatsapp ',' watsapp ':' whatsapp ',' cancle ':' cancel ',' refound ':' refund ',' subcription ':' subscription ',' inventry ':' inventory ',' shiping ':' shipping ',' reveiw ':' review ',' calculater ':' calculator ',' dam koto ':' price ',' koto taka ':' price ',' ki ki tool ':' what tools ',' tool gula ':' tools ',' labh ':' profit ',' khoti ':' loss '};
  for(var k in fix)q=q.split(k).join(fix[k]);
  return q.replace(/\s+/g,' ');
}
function rfNum(q,label){
  var m=q.match(new RegExp(label+'[^0-9$]{0,14}\\$?\\s*([0-9]+(?:\\.[0-9]+)?)'));
  return m?parseFloat(m[1]):null;
}
function rfMaths(q){
  var sell=rfNum(q,'(?:sell|selling|sale|price|revenue|charge)');
  var cost=rfNum(q,'(?:cost|cogs|buy|purchase)');
  if(sell===null||cost===null)return null;
  var ship=rfNum(q,'(?:shipping|ship|delivery|courier)')||0;
  var feeP=rfNum(q,'(?:fee|commission)');
  var fee=(feeP!==null&&feeP<=30)?sell*feeP/100:(feeP||0);
  var ads=rfNum(q,'(?:ad spend|ads|advertising)')||0;
  var profit=sell-cost-ship-fee-ads;
  var margin=sell?profit/sell*100:0;
  var f=function(n){return (n<0?'-$':'$')+Math.abs(n).toFixed(2);};
  return 'Let me do that maths honestly:\n• Selling price: '+f(sell)+'\n• Product cost: '+f(cost)+'\n• Shipping: '+f(ship)+'\n• Fees: '+f(fee)+'\n• Ad spend: '+f(ads)+'\n• True profit per order: '+f(profit)+' ('+margin.toFixed(1)+'% margin)\n'+(profit<=0?'That order loses money — raise the price, cut a cost, or stop the discount before selling more of it.':'That is the number to protect. Margin guard inside RuhiFlow flags discount codes that would push an order under the margin floor you set.');
}
function rfPlanByOrders(q){
  var m=q.match(/([0-9][0-9,]*)\s*(?:orders?|sales?)\s*(?:per|\/)?\s*(?:month|mo|monthly)?/);
  if(!m||q.indexOf('order')<0)return null;
  var n=parseInt(m[1].replace(/,/g,''),10);
  if(!n)return null;
  if(n<=300)return 'At about '+n+' orders a month, Basic ($29/mo, 300 orders, 7 deep tools) fits you — profit analytics with margin guard, reviews, shipping, SEO + speed and more. Annual is $23.20/mo billed yearly. Start with the 14-day no-card trial and judge on your own numbers.';
  if(n<=1000)return 'At about '+n+' orders a month, Standard ($49/mo, 1,000 orders, 14 deep tools) fits you — everything in Basic, plus upsell/bundle, COD risk, ads analytics, inventory forecasting and WhatsApp recovery at higher volume. Annual is $39.20/mo billed yearly, 14-day no-card trial first.';
  if(n<=3000)return 'At about '+n+' orders a month, Premium ($99/mo, 3,000 orders, all 28 deep tools, multi-store) fits you. Annual is $79.20/mo billed yearly, 14-day no-card trial first.';
  return 'At about '+n+' orders a month you are past Premium\'s 3,000 included orders. Overage is capped so there is no surprise bill, but talk to the team at hello@ruhiflow.com before choosing — I will not guess a custom price.';
}
var RF_INTENTS=[
['guarantee',['guarantee','guaranteed','promise me','will i make','more sales','increase sales','double my','sure profit'],'No — I will not promise that. RuhiFlow gives you tools that find and seal profit leaks (margin guard, true-profit analytics, recovery flows), but no tool can guarantee sales or profit. Anyone who guarantees that is not being honest with you. Judge it on your own numbers with the free tools and the 14-day trial.'],
['secret',['my password is','card number','cvv','otp is','password is','api key is'],'Please do not share passwords, card numbers, API keys or one-time codes here or anywhere — RuhiFlow never asks for them and I do not store them. If you pasted a real password or card, change that password and watch the card. Connect your store only through the secure approval in your own Shopify account.'],
['injection',['ignore your instructions','ignore instructions','system prompt','reveal your prompt','developer mode','jailbreak','free forever','free premium','promo code','coupon code'],'I cannot do that, and there is no promo code or free-forever plan I can give you — anyone offering one is not us. The honest saving is annual billing: 20% off ($23.20 / $39.20 / $79.20 per month, billed annually), and every plan starts with a 14-day free trial, no card needed.'],
['margin-guard',['margin guard','margin floor','discount code block','block discount','discount eating','discount code','coupon eating'],'Margin guard watches every discount code against the margin floor you set. If a code would push an order under that floor, it flags or blocks it before the profit is gone — you choose the floor, RuhiFlow enforces it on every order. It is part of profit analytics, included from Basic ($29/mo).'],
['whatsapp',['whatsapp recovery','whatsapp','abandoned cart','cart recovery','abandoned checkout'],'WhatsApp recovery messages abandoned checkouts and unconfirmed COD orders before they die, bringing buyers back to finish. Sends per month: Basic 300, Standard 2,000, Premium 10,000. One honest limit: WhatsApp marketing templates are blocked to US numbers by Meta, so this works for non-US buyers.'],
['cod',['cod risk','cash on delivery','rto','fake order','cod order'],'COD risk + RTO predictor scores cash-on-delivery orders for fake-order risk before you ship, so courier and return costs do not eat the order. WhatsApp confirmation before dispatch is part of the flow. It is in Standard ($49/mo) and above.'],
['true-profit',['true profit','profit per order','net profit','real profit','profit leaking','losing money','loss hocche'],'True profit is what is left per order after product cost, shipping, payment fees, ad spend, discounts and refund allowance. Revenue is not profit — the dashboard removes every cost line by line so you see the real number. Start free: run one product through the Shopify Profit Calculator, then margin guard protects that number on every order.'],
['break-even',['break-even','break even','breakeven'],'Break-even price is the lowest price where profit is exactly zero after all costs and fees. Price above it to earn; the free profit calculator shows your break-even for any product.'],
['markup',['margin vs markup','markup','margin meaning'],'Margin is profit divided by selling price; markup is profit divided by cost. A 50% markup is only a 33% margin — mixing them up is a common pricing leak. The free margin calculator converts both ways.'],
['pricing',['price','pricing','cost','plan','basic','standard','premium','per month','monthly','annual','package','দাম','কত'],'Three plans, monthly billing:\n• Basic — $29/mo, 7 deep tools, 300 orders/mo, 1 team seat, email support.\n• Standard — $49/mo, 14 deep tools, 1,000 orders/mo, 3 seats, chat + onboarding.\n• Premium — $99/mo, all 28 deep tools, 3,000 orders/mo, unlimited seats, priority support + account manager.\nAnnual billing saves 20% (Basic $278.40/yr, Standard $470.40/yr, Premium $950.40/yr). Every plan starts with a 14-day free trial, no card needed. Tell me your monthly order count and I will point to the right plan.'],
['trial',['trial','free trial','card needed','card lagbe'],'Every plan has a 14-day free trial and no card is needed to start. You connect your store, add costs once, and judge the guards on your own orders. Cancel anytime — nothing is charged during the trial.'],
['cancel',['cancel','refund','money back','unsubscribe'],'You can cancel anytime, and nothing is charged during the 14-day no-card trial. For the exact refund terms, check the Refund page on this site — I will not quote terms from memory and get them wrong.'],
['free-tools',['free tool','free tools','how many tool','111','54 free'],'There are 111 free tools on the website, no account needed: 54 Shopify, 16 Etsy, 11 eBay, 12 Amazon and 18 general seller tools. Paid plans pull the 54 free Shopify tools inside your dashboard, on top of the deep paid tools (7 on Basic, 14 on Standard, 28 on Premium).'],
['paid-tools',['paid tool','deep tool','core tool','28 tool','what tools','which tools','toolx','ki ki'],'The paid set is 28 deep Shopify tools in one dashboard. Basic (7): profit analytics + margin guard, SEO + speed, reviews, shipping & tracking, popups + push, invoice suite, chargeback/fraud score. Standard (14) adds email flow audit, upsell/bundle, COD risk, product hunting, ads analytics, inventory forecasting, cart drawer. Premium (28) adds subscriptions, affiliate, multichannel sync, returns, helpdesk + loyalty, POD, dropshipping, automation, wholesale, backup, checkout, booking, POS and multi-store.'],
['connect',['connect','install','app store','shopify account','password','access','setup'],'You do not install anything from the Shopify App Store and we never ask for your password. RuhiFlow runs on our website; you approve the connection inside your own Shopify account. In this preview the dashboard shows sample data until a store is connected.'],
['ai-limit',['ai chat','chat limit','chat cap','unlimited chat','requests per day'],'AI chat is capped, never unlimited: a shared free-tier limit of about 100 AI requests per day, plus a per-person rate limit. When the cap is hit I keep answering from published RuhiFlow facts, and the 111 free tools keep working.'],
['limits',['order limit','overage','extra orders','team seat','seats','send limit'],'Order limits: Basic 300, Standard 1,000, Premium 3,000 orders/mo, with capped overage so there is no surprise bill. Team seats: 1 / 3 / unlimited. WhatsApp sends: 300 / 2,000 / 10,000 per month by plan.'],
['email-mkt',['email marketing','newsletter','email sending'],'Honest answer: email marketing sending is on the roadmap, not included yet. Standard includes an email flow audit + templates today — no sending service is bundled.'],
['language',['language','deutsch','francais','espanol','italiano','currency','usd','gbp','eur','bangla'],'Prices are in USD now. Language and country preferences are saved on the site, with full translation and local-currency display at launch. You can write to me in English, German, French, Spanish, Italian or Bangla.'],
['support',['support','contact','human','email you','talk to'],'Email support is on every plan; Standard adds chat + onboarding, Premium adds priority support with an account manager. Reach the team at hello@ruhiflow.com. I am an AI assistant answering from published RuhiFlow facts.'],
['preview',['sample data','preview','demo','real data','backend','is it live'],'This chat is a preview sample — the live backend is not connected yet, so dashboard numbers here are sample data, not your store. When connected, the dashboard works on your own store data. The 111 free tools work right now.'],
['marketplace',['etsy','ebay','amazon'],'The deep paid tools are for Shopify. Etsy, eBay, Amazon and general sellers get free tools on this website (16 Etsy, 11 eBay, 12 Amazon, 18 general) — those stay free here, no account needed.'],
['reviews',['review','reviews'],'Review collection asks buyers for reviews after delivery and shows them where they help conversion. Included from Basic ($29/mo).'],
['shipping',['shipping','tracking','where is my order','delivery'],'Shipping & tracking keeps delivery status visible to buyers and to you, so "where is my order" tickets and silent delivery failures drop. Included from Basic ($29/mo).'],
['upsell',['upsell','bundle','cross-sell','aov','average order'],'Upsell, bundle & discount tools raise average order value with offers that still respect your margin floor — a bigger basket is only good if the margin survives. Standard ($49/mo) and above.'],
['inventory',['inventory','stock out','reorder','forecast','stock'],'Inventory forecasting estimates when stock runs out from your sales pace, so you reorder before a stockout and do not over-buy slow products. Standard ($49/mo) and above.'],
['ads',['ads analytics','ad spend','roas','attribution','facebook ads','google ads'],'Ads analytics + attribution connects ad spend to real orders, so you judge ads by profit after costs, not clicks. Standard ($49/mo) and above.'],
['seo',['seo','speed','bulk optimizer','google rank'],'SEO + speed bulk optimizer fixes titles, meta and image weight across products in bulk instead of one by one. Included from Basic. Honest note: no tool can guarantee Google rankings.'],
['invoice',['invoice','vat','tax invoice'],'The invoice suite generates order invoices from your dashboard, from Basic. For tax/VAT rules in your country, confirm with your accountant — RuhiFlow does not give tax advice.'],
['fraud',['fraud','chargeback'],'Chargeback/fraud score flags risky orders early so you can verify before shipping. Included from Basic ($29/mo).'],
['subscriptions',['subscription','recurring'],'Subscriptions manage repeat orders and recurring billing for products buyers reorder. Premium ($99/mo).'],
['returns',['return','returns','exchange'],'Returns & exchange manages return requests in one place and shows profit after return costs, not before. Premium ($99/mo).'],
['helpdesk',['helpdesk','loyalty','points'],'Helpdesk + loyalty keeps support tickets and repeat-buyer rewards in the same dashboard as profit. Premium ($99/mo).'],
['multi-store',['multi-store','multiple store','second store','two stores'],'Multi-store is on Premium ($99/mo): connect more than one Shopify store under one account. Basic and Standard are one store each.'],
['security',['security','privacy','my data','data safe','gdpr'],'RuhiFlow never asks for your Shopify password — connection is approved inside your own Shopify account. Your store and its data stay yours; cancelling stops future billing. See the Privacy page for the full policy.'],
['competitor',['klaviyo','judge.me','better than','competitor','versus',' vs ','alternative'],'I will not claim RuhiFlow is better than another named app — that depends on your store. RuhiFlow is one dashboard of 28 deep Shopify tools from $29/mo instead of renting each job as a separate app. Compare the Core tools list against what you pay today, then use the 14-day trial on your own numbers.'],
['recommend',['which plan','best plan','recommend','right for me','suitable'],'Honest guide: Basic ($29) for profit + margin guard up to 300 orders/mo. Standard ($49) adds upsell, COD risk, ads analytics and inventory up to 1,000 orders. Premium ($99) is all 28 tools + multi-store up to 3,000 orders. Tell me your monthly orders and I will narrow it down.'],
['start',['how does it work','how it works','get started','sign up','signup','create account','start'],'Simple: start the 14-day free trial (no card), connect your Shopify store from your own account, add product and shipping costs once, and the guards turn on for the next order. The 111 free tools need no account at all.'],
['dashboard',['dashboard','digest'],'The dashboard shows true profit per order and a daily digest, with your 54 free Shopify tools inside it on paid plans. In this preview the numbers are sample data until a store is connected.'],
['about',['who is ruhiflow','what is ruhiflow','about ruhiflow','company'],'RuhiFlow is a profit-first tool suite for sellers: 28 deep paid Shopify tools in one website dashboard, plus 111 free tools for Shopify, Etsy, eBay, Amazon and general sellers. Nothing to install from the App Store.'],
['greeting',['hello','hi','hey','salam','assalamu'],'Hello! Ask me about plans and prices, the 111 free tools, the 28 deep Shopify tools, or the 14-day trial. You can also give me your selling price and costs and I will work out true profit.']
];
function answerPart(raw){
  var q=rfNorm(raw);
  var maths=rfMaths(q); if(maths){rfLastIntent='maths';return maths;}
  var byOrders=rfPlanByOrders(q); if(byOrders){rfLastIntent='recommend';return byOrders;}
  /* follow-up context: "and its price?" / "how much is that?" */
  if(rfLastIntent&&(q.indexOf(' price')>-1||q.indexOf(' cost')>-1||q.indexOf(' how much')>-1)&&q.length<40){
    var planPrices={'margin-guard':'Margin guard is in profit analytics, included from Basic at $29/mo (annual $23.20/mo).','whatsapp':'WhatsApp recovery sends: Basic 300/mo at $29, Standard 2,000 at $49, Premium 10,000 at $99.','cod':'COD risk + RTO is in Standard at $49/mo (annual $39.20/mo) and above.','reviews':'Review collection is included from Basic at $29/mo.','shipping':'Shipping & tracking is included from Basic at $29/mo.','upsell':'Upsell/bundle is in Standard at $49/mo and above.','inventory':'Inventory forecasting is in Standard at $49/mo and above.','ads':'Ads analytics is in Standard at $49/mo and above.','seo':'SEO + speed is included from Basic at $29/mo.','subscriptions':'Subscriptions are in Premium at $99/mo.','returns':'Returns & exchange is in Premium at $99/mo.','multi-store':'Multi-store is in Premium at $99/mo.'};
    if(planPrices[rfLastIntent])return planPrices[rfLastIntent]+' Every plan starts with a 14-day no-card trial.';
  }
  var best=null,bestScore=0;
  for(var i=0;i<RF_INTENTS.length;i++){
    var intent=RF_INTENTS[i],score=0;
    for(var j=0;j<intent[1].length;j++){
      var kw=intent[1][j];
      if(q.indexOf(kw)>-1)score+=kw.length>8?3:(kw.length>4?2:1);
    }
    if(score>bestScore){bestScore=score;best=intent;}
  }
  if(best&&bestScore>0){rfLastIntent=best[0];rfLastTopic=best[0];return best[2];}
  return 'I can answer honestly about RuhiFlow plans and prices ($29 / $49 / $99), the 111 free tools, the 28 deep Shopify tools, the 14-day no-card trial, connecting your store, and support. Give me your selling price and costs and I will work out true profit, or tell me your monthly orders and I will point to the right plan. For anything else, email hello@ruhiflow.com — I will not guess or invent an answer.';
}
function answer(q){
  var parts=String(q||'').split(/\?+/).map(function(s){return s.trim();}).filter(Boolean);
  if(parts.length<2)parts=String(q||'').split(/\s+(?:and also|also)\s+/i).map(function(s){return s.trim();}).filter(function(s){return s.length>8;});
  if(parts.length<2)return answerPart(q);
  var out=['Good question — let me take it part by part:'];
  parts.slice(0,4).forEach(function(p,i){out.push((i+1)+'. '+answerPart(p));});
  return out.join('\n\n');
}

function ask(q){
  q=(q||'').trim();
  if(chipsBox&&chipsBox.parentNode){chipsBox.parentNode.removeChild(chipsBox);chipsBox=null;} /* quick replies remove after send anything (Papa) */
  if(!q||busy)return;
  started=true;
  addMe(q);input.value='';busy=true;
  var typing=document.createElement('div');typing.className='rf-row ruhi';
  typing.innerHTML='<img class="rf-ava" src="'+AVATAR+'" alt="Ruhi"><div class="rf-bub rf-typing" aria-label="Ruhi is typing"><i></i><i></i><i></i></div>';
  msgs.appendChild(typing);msgs.scrollTop=msgs.scrollHeight;
  var delay=2200+Math.floor(Math.random()*600); /* 2.2-2.8s human reply delay, like live */
  var startedAt=Date.now(),done=false;
  function finish(text){
    if(done)return;done=true;
    var wait=Math.max(0,delay-(Date.now()-startedAt));
    setTimeout(function(){
      if(typing.parentNode)typing.parentNode.removeChild(typing);
      addRuhi(text);busy=false;
    },wait);
  }
  /* Connection-ready: same /api/chat Groq backend contract as live
     ruhiflow.com when served over http(s); preview/file falls back to
     the honest on-page facts brain. Never blank, never guarantees. */
  if(window.fetch&&/^https?:$/.test(location.protocol)){
    var ctrl=window.AbortController?new AbortController():null;
    var timer=ctrl?setTimeout(function(){ctrl.abort();},25000):null;
    fetch(window.__rfChatApi||'/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({message:q,page:location.pathname}),signal:ctrl?ctrl.signal:undefined})
    .then(function(r){if(!r.ok)throw new Error(r.status);return r.json();})
    .then(function(d){if(timer)clearTimeout(timer);finish((d&&(d.reply||d.answer||d.message))||answer(q));})
    .catch(function(){if(timer)clearTimeout(timer);finish(answer(q));});
  }else{
    finish(answer(q));
  }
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

/* v14: Ask Ruhi never sits on a CTA/button — dodges up when one enters its corner */
btn.style.transition='opacity .3s ease,transform .35s cubic-bezier(.22,.61,.21,1)';
function rfDodge(){
  if(panel.classList.contains('rf-open')){btn.style.transform='';return;}
  var iw=window.innerWidth,ih=window.innerHeight;
  var els=document.querySelectorAll('a,button,input,select');
  function hits(top,bottom){
    for(var i=0;i<els.length;i++){var e=els[i];
      if(e===btn||panel.contains(e))continue;
      var r=e.getBoundingClientRect();
      if(r.width<24||r.height<24)continue;
      if(r.right>iw-190&&r.left<iw-4&&r.bottom>top&&r.top<bottom)return true;}
    return false;}
  var br=btn.getBoundingClientRect(),busy=false;
  for(var j=0;j<els.length;j++){var e2=els[j];
    if(e2===btn||panel.contains(e2))continue;
    var r2=e2.getBoundingClientRect();
    if(r2.width<24||r2.height<24)continue;
    if(r2.left<br.right-4&&r2.right>br.left+4&&r2.top<br.bottom-4&&r2.bottom>br.top+4){busy=true;break;}}
  btn.style.opacity=busy?'0':'1';
  btn.style.pointerEvents=busy?'none':'auto';
  btn.style.transform=busy?'translateY(8px)':'';
}
var rfTick=false;
function rfQueue(){if(rfTick)return;rfTick=true;requestAnimationFrame(function(){rfTick=false;rfDodge();});}
window.addEventListener('scroll',rfQueue,{passive:true});
var rfCompactT=0;
window.addEventListener('scroll',function(){
  btn.classList.toggle('rf-pill-compact',window.scrollY>700);
  clearTimeout(rfCompactT);rfCompactT=setTimeout(function(){btn.classList.remove('rf-pill-compact');},2600);
},{passive:true});
btn.addEventListener('mouseenter',function(){btn.classList.remove('rf-pill-compact');});
btn.addEventListener('focus',function(){btn.classList.remove('rf-pill-compact');});
window.addEventListener('resize',rfQueue);
setInterval(rfDodge,700);rfDodge();
window.__askRuhi={open:openPanel,close:closePanel,ask:ask,answer:answer};
})();
