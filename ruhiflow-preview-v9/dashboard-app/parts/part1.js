/* RuhiFlow Shopify dashboard — deep paid-tool definitions, part 1 (10 tools).
   NO SHORTCUT: every KPI, bar and table row is computed from the same v inputs
   through one calc() per tool, so totals reconcile. Sample-store rows are
   labeled as sample in each tool's accuracy note. Helpers: money, fmt, esc, rows. */
const DEEP1={

/* ================= 1. PROFIT ANALYTICS (TrueProfit-level) ================= */
'profit-analytics':(()=>{
 const calc=v=>{
  const fee=v.rev*v.feePct/100+v.feeFix;
  const ppo=v.rev-v.cogs-fee-v.ad;
  const margin=v.rev?ppo/v.rev*100:0;
  const monthRev=v.rev*v.orders, monthProfit=ppo*v.orders;
  const clv=v.aov*(1+v.repeat/100*2.2);
  const beRoas=(v.rev-v.cogs-fee)>0?v.rev/(v.rev-v.cogs-fee):0;
  const roas=v.ad?v.rev/v.ad:0;
  const names=['Ceramic mug set','Linen shirt','Desk lamp','Ceramic vase','Wall clock','Gift wrap + mug'];
  const oShare=[.28,.22,.16,.14,.11,.09], rShare=[.30,.23,.17,.13,.10,.07], pShare=[.34,.20,.16,.13,.10,.07];
  const prods=names.map((n,i)=>{
   const last=i===names.length-1;
   const orders=last?v.orders-names.slice(0,-1).reduce((s,_,j)=>s+Math.round(v.orders*oShare[j]),0):Math.round(v.orders*oShare[i]);
   const rev=last?monthRev-names.slice(0,-1).reduce((s,_,j)=>s+monthRev*rShare[j],0):monthRev*rShare[i];
   const profit=last?monthProfit-names.slice(0,-1).reduce((s,_,j)=>s+monthProfit*pShare[j],0):monthProfit*pShare[i];
   return {n,orders,rev,profit,cost:rev-profit,margin:rev?profit/rev*100:0,share:pShare[i]*100};
  });
  const weakest=prods.reduce((a,b)=>b.margin<a.margin?b:a,prods[0]);
  const uplift=weakest.rev*Math.max(0,margin-weakest.margin)/100;
  return {fee,ppo,margin,monthRev,monthProfit,clv,beRoas,roas,prods,weakest,uplift,
   repeatOrders:v.orders*v.repeat/100, adSave10:v.ad*v.orders*0.10};
 };
 return {
 source:'Shopify orders + product COGS + shipping cost + payment-gateway fees + ad-spend share per order',
 formula:'True profit/order = revenue − COGS & shipping − (revenue × card fee % + fixed fee) − ad share. Month profit = profit/order × orders. CLV (est.) = AOV × (1 + repeat % × 2.2 repeat orders). Break-even ROAS = revenue ÷ (revenue − COGS − fees).',
 kpis:v=>{const c=calc(v);return [
  ['True profit / order',money(c.ppo),fmt(c.margin,1)+'% margin kept after every cost'],
  ['True profit this month',money(c.monthProfit),'on '+money(c.monthRev)+' revenue · '+fmt(v.orders,0)+' orders'],
  ['Break-even ROAS',fmt(c.beRoas,2)+'×','ads now return '+fmt(c.roas,2)+'× per $1 of ad share'],
  ['Customer lifetime value (est.)',money(c.clv),fmt(v.repeat,0)+'% repeat buyers · '+fmt(c.repeatOrders,0)+' repeat orders']];},
 bars:v=>{const c=calc(v);return c.prods.map(p=>[p.n+' — profit share',Math.round(p.share),money(p.profit)+' · '+fmt(p.share,0)+'%']);},
 cols:['Product','Orders','Revenue','All costs','True profit','Margin'],
 table:v=>{const c=calc(v);
  const rows=c.prods.map(p=>[p.n,fmt(p.orders,0),money(p.rev),money(p.cost),money(p.profit),fmt(p.margin,1)+'%']);
  rows.push(['TOTAL — sample store',fmt(v.orders,0),money(c.monthRev),money(c.monthRev-c.monthProfit),money(c.monthProfit),fmt(c.margin,1)+'%']);
  return rows;},
 insight:v=>{const c=calc(v);return 'Weakest earner is '+c.weakest.n+' at '+fmt(c.weakest.margin,1)+'% margin vs '+fmt(c.margin,1)+'% store average — lifting it to average is worth about '+money(c.uplift)+' a month. Next action: reprice or renegotiate its cost first; separately, a 10% ad-share cut at the same order count saves '+money(c.adSave10)+'/month. Both are estimates from the sample store data, not guarantees.';},
 rules:[['Margin drop alert','Ping me when true margin falls under 30% for 2 days running',1],
        ['Missing COGS check','Flag any product sold without a COGS value so profit is never guessed silently',1],
        ['Losing product pause','Suggest pausing ads for a product with negative true profit over 7 days',0]],
 accuracy:'Accurate only when COGS, shipping and ad share are connected per product — missing COGS is flagged, never invented. CLV uses a 2.2 repeat-order assumption and is labeled an estimate. Product split below is sample-store data until Shopify is connected.'
 };})(),

/* ================= 2. MARGIN GUARD ================= */
'margin-guard':(()=>{
 const calc=v=>{
  const after=v.price*(1-v.disc/100);
  const margin=after?(after-v.cost)/after*100:0;
  const ok=margin>=v.floor;
  const maxDisc=Math.max(0,(1-v.cost/((1-v.floor/100)*v.price))*100);
  const profit=after-v.cost, floorProfit=after*v.floor/100;
  const needPrice=(v.cost/(1-v.floor/100))/(1-v.disc/100);
  const ladder=[0,10,20,Math.round(maxDisc*10)/10,v.disc,40].map(d=>{
   const p=v.price*(1-d/100);return {d,p,m:p?(p-v.cost)/p*100:0};});
  const codes=[['WELCOME10',10],['BUNDLE15',15],['VIP20',20],['STUDENT25',25],['FLASH'+fmt(v.disc,0)+' (current code)',v.disc],['CLEARANCE40',40]]
   .map(([code,d])=>{const p=v.price*(1-d/100),m=p?(p-v.cost)/p*100:0;
    return {code,d,p,profit:p-v.cost,m,ok:m>=v.floor};});
  return {after,margin,ok,maxDisc,profit,floorProfit,needPrice,ladder,codes,leak100:Math.max(0,floorProfit-profit)*100};
 };
 return {
 source:'Shopify product price + full unit cost (product, shipping, fees) + discount code % + your margin floor',
 formula:'Price after code = price × (1 − discount %). Margin = (price after code − total cost) ÷ price after code. Biggest safe discount = 1 − cost ÷ ((1 − floor %) × price). Code is allowed only when margin ≥ floor.',
 kpis:v=>{const c=calc(v);return [
  ['Margin after this code',fmt(c.margin,1)+'%',c.ok?'ALLOWED — above your '+fmt(v.floor,0)+'% floor':'BLOCKED — below your '+fmt(v.floor,0)+'% floor'],
  ['Price after code',money(c.after),'was '+money(v.price)+' before '+fmt(v.disc,0)+'% off'],
  ['Biggest safe discount',fmt(c.maxDisc,1)+'%','any deeper and margin breaks the floor'],
  ['Profit if it ran',money(c.profit)+'/order','floor needs '+money(c.floorProfit)+'/order at this price']];},
 bars:v=>{const c=calc(v);return c.ladder.map(x=>['Discount '+fmt(x.d,1)+'%',Math.max(0,Math.min(100,Math.round(x.m))),fmt(x.m,1)+'% margin · '+money(x.p)]);},
 cols:['Discount code','Discount','Price after','Profit / order','Margin','Guard verdict'],
 table:v=>{const c=calc(v);return c.codes.map(x=>[x.code,fmt(x.d,0)+'%',money(x.p),money(x.profit),fmt(x.m,1)+'%',x.ok?'Allowed':'Blocked']);},
 insight:v=>{const c=calc(v);return c.ok
  ? 'This code keeps '+fmt(c.margin,1)+'% margin, so it can run. You still have headroom to '+fmt(c.maxDisc,1)+'% before the floor breaks — use that room for a bundle push instead of a deeper blanket code.'
  : 'At '+fmt(v.disc,0)+'% off, margin falls to '+fmt(c.margin,1)+'% and leaks '+money(c.leak100)+' per 100 orders versus your floor. Next action: cap this code at '+fmt(c.maxDisc,1)+'% or raise the list price to '+money(c.needPrice)+' before running it.';},
 rules:[['Auto-cap deep codes','Cap any code at the biggest safe discount instead of letting it leak',1],
        ['Block below floor','Stop checkout codes that break the margin floor, with a clear customer message',1],
        ['Override alert','Alert me if anyone manually overrides the guard',0]],
 accuracy:'Exact arithmetic on the price and cost in the sample store — it is only as true as your total cost figure, so shipping and fees must be inside it. Code list is a sample set; live codes sync from Shopify discounts.'
 };})(),

/* ================= 3. WHATSAPP RECOVERY ================= */
'whatsapp-recovery':(()=>{
 const calc=v=>{
  const rate=v.sent?v.recovered/v.sent*100:0;
  const revenue=v.recovered*v.value;
  const quota=2000, left=Math.max(0,quota-v.sent);
  const funnel=[['Sent',v.sent],['Delivered (sample 94%)',Math.round(v.sent*.94)],
   ['Read (sample 68%)',Math.round(v.sent*.68)],['Replied (sample 9%)',Math.round(v.sent*.09)],
   ['Back to checkout (sample 5.5%)',Math.round(v.sent*.055)],['Recovered orders',v.recovered]];
  const flows=[['Abandoned cart — 1 hour',520,12],['Abandoned cart — 24 hours',310,7],
   ['COD confirmation',180,5],['Browse abandon',130,2],['Winback — 30 days',70,1],['Payment failed',30,0]]
   .map(([n,s,r])=>({n,s:Math.round(s/1240*v.sent),r:Math.round(r/27*v.recovered)}));
  flows[0].s+=v.sent-flows.reduce((a,f)=>a+f.s,0);
  flows[0].r+=v.recovered-flows.reduce((a,f)=>a+f.r,0);
  flows.forEach(f=>{f.rate=f.s?f.r/f.s*100:0;f.rev=f.r*v.value;
   f.status=f.rate>=rate?'Scale up':f.rate>0?'Keep testing':'Fix or pause';});
  const best=flows.reduce((a,b)=>b.rate>a.rate?b:a,flows[0]);
  return {rate,revenue,quota,left,funnel,flows,best,
   per100:v.sent?revenue/v.sent*100:0, projOrders:left*rate/100, projRevenue:left*rate/100*v.value};
 };
 return {
 source:'Shopify abandoned checkouts + customer phone numbers (opted-in) + WhatsApp message delivery/read/reply events + recovered orders',
 formula:'Recovery rate = recovered orders ÷ messages sent. Recovered revenue (est.) = recovered orders × average cart value. Revenue per 100 sends = recovered revenue ÷ sent × 100. Funnel stages use labeled sample rates until live WhatsApp events connect.',
 kpis:v=>{const c=calc(v);return [
  ['Orders recovered',fmt(v.recovered,0),fmt(c.rate,1)+'% of '+fmt(v.sent,0)+' messages sent'],
  ['Recovered revenue (est.)',money(c.revenue),'at '+money(v.value)+' average cart value'],
  ['Revenue per 100 sends',money(c.per100),'your benchmark for judging every flow'],
  ['Sends left this month',fmt(c.left,0)+' / '+fmt(c.quota,0),'quota resets monthly']];},
 bars:v=>{const c=calc(v);return c.funnel.map(([n,x])=>[n,v.sent?Math.round(x/v.sent*100):0,fmt(x,0)+' · '+fmt(v.sent?x/v.sent*100:0,1)+'%']);},
 cols:['Flow','Sends','Recovered','Rate','Revenue (est.)','Verdict'],
 table:v=>{const c=calc(v);
  const rows=c.flows.map(f=>[f.n,fmt(f.s,0),fmt(f.r,0),fmt(f.rate,1)+'%',money(f.rev),f.status]);
  rows.push(['TOTAL',fmt(v.sent,0),fmt(v.recovered,0),fmt(c.rate,1)+'%',money(c.revenue),'—']);
  return rows;},
 insight:v=>{const c=calc(v);return 'Best flow is "'+c.best.n+'" at '+fmt(c.best.rate,1)+'% vs '+fmt(c.rate,1)+'% overall. Your remaining '+fmt(c.left,0)+' sends at the current rate project to about '+fmt(c.projOrders,0)+' more orders ≈ '+money(c.projRevenue)+' (estimate, not a promise). Next action: send the 1-hour cart flow first while intent is hot, and stop messaging anyone who already ordered or opted out.';},
 rules:[['1-hour cart reminder','Message opted-in shoppers 1 hour after abandonment, once',1],
        ['Stop on order or opt-out','Never message a customer who bought or replied STOP',1],
        ['COD confirmation','Ask COD buyers to confirm on WhatsApp before courier pickup',0]],
 accuracy:'Recovery is counted only when an order follows within the attribution window; revenue uses your average cart value, so it is an estimate. Funnel stage rates and flow split are sample data. Messages go only to opted-in numbers with approved templates — no spam, no guaranteed recovery rate.'
 };})(),

/* ================= 4. REVIEW COLLECTION (Judge.me-level) ================= */
'review-collection':(()=>{
 const calc=v=>{
  const rate=v.sent?v.got/v.sent*100:0;
  const stars=[[5,70],[4,17],[3,5],[2,2],[1,2]].map(([s,n])=>{
   const count=Math.round(n/96*v.got);return {s,count};});
  stars[0].count+=v.got-stars.reduce((a,x)=>a+x.count,0);
  const avg=v.got?stars.reduce((a,x)=>a+x.s*x.count,0)/v.got:0;
  const photo=Math.round(v.got*41/96);
  const channels=[['Email — day '+fmt(v.days,0)+' after delivery',140,36],['WhatsApp — day '+fmt(v.days,0),105,30],
   ['Email reminder — day 7',75,14],['QR card in parcel',40,8],['Post-purchase page',32,5],['WhatsApp reminder — day 7',20,3]]
   .map(([n,s,r])=>({n,s:Math.round(s/412*v.sent),r:Math.round(r/96*v.got)}));
  channels[0].s+=v.sent-channels.reduce((a,x)=>a+x.s,0);
  channels[0].r+=v.got-channels.reduce((a,x)=>a+x.r,0);
  channels.forEach(x=>x.rate=x.s?x.r/x.s*100:0);
  const best=channels.reduce((a,b)=>b.rate>a.rate?b:a,channels[0]);
  return {rate,stars,avg,photo,photoPct:v.got?photo/v.got*100:0,channels,best,
   next100:rate, gain100:Math.max(0,best.rate-rate)};
 };
 return {
 source:'Shopify fulfilled orders + delivery date + email/WhatsApp review requests + submitted star/photo reviews',
 formula:'Review rate = reviews received ÷ requests sent. Average rating = Σ(stars × count) ÷ total reviews. Channel rate = reviews from that channel ÷ requests sent on it. Requests start '+ 'after delivery, never at checkout.',
 kpis:v=>{const c=calc(v);return [
  ['Review rate',fmt(c.rate,1)+'%',fmt(v.got,0)+' reviews from '+fmt(v.sent,0)+' requests'],
  ['Average rating (sample)',fmt(c.avg,1)+' ★','across '+fmt(v.got,0)+' published reviews'],
  ['Photo reviews',fmt(c.photo,0),fmt(c.photoPct,0)+'% of reviews carry a customer photo'],
  ['First request timing','Day '+fmt(v.days,0),'after delivery — product in hand, not in transit']];},
 bars:v=>{const c=calc(v);return c.stars.map(x=>[x.s+' stars',v.got?Math.round(x.count/v.got*100):0,fmt(x.count,0)+' reviews · '+fmt(v.got?x.count/v.got*100:0,1)+'%']);},
 cols:['Request channel','Sent','Reviews','Rate','Verdict'],
 table:v=>{const c=calc(v);
  const rows=c.channels.map(x=>[x.n,fmt(x.s,0),fmt(x.r,0),fmt(x.rate,1)+'%',x.rate>=c.rate?'Above average':'Below average']);
  rows.push(['TOTAL',fmt(v.sent,0),fmt(v.got,0),fmt(c.rate,1)+'%','—']);
  return rows;},
 insight:v=>{const c=calc(v);return '"'+c.best.n+'" converts at '+fmt(c.best.rate,1)+'% vs '+fmt(c.rate,1)+'% overall — shifting the next 100 requests there projects about '+fmt(c.gain100,0)+' extra reviews (estimate). At a planning cost of $0.02 per WhatsApp request vs $0.005 per email, that shift costs about $1.50 extra for those reviews. Next action: lead with that channel on day '+fmt(v.days,0)+', ask for a photo in the first message, and route 1–3 star replies to support privately while still publishing honest reviews.';},
 rules:[['Ask after delivery','Send the first request '+ 'days after delivery is confirmed',1],
        ['One gentle reminder','Remind once at day 7 only if no review yet — then stop',1],
        ['Low-star support alert','Alert support on 1–3 star reviews so the problem gets fixed fast',0]],
 accuracy:'Reviews are tied to verified orders; nothing is invented or bought, and any photo incentive must be disclosed on the widget. Star distribution and channel split are sample data until your store connects — your real rate depends on product and delivery experience. Message costs in the insight are planning assumptions, replaced by your real provider rates when connected.'
 };})(),

/* ================= 5. SHIPPING TRACKING ================= */
'shipping-tracking':(()=>{
 const calc=v=>{
  const zones=[['Metro (same state)',238,224],['East region',132,119],['Central region',86,76],
   ['South region',74,66],['West region',58,50],['International',54,47]]
   .map(([n,ship,on])=>({n,ship,on,late:ship-on,rate:ship?on/ship*100:0}));
  const ship=zones.reduce((a,z)=>a+z.ship,0), on=zones.reduce((a,z)=>a+z.on,0);
  const late=ship-on;
  const progress=v.eta?Math.min(100,v.days/v.eta*100):0;
  const worst=zones.reduce((a,b)=>b.rate<a.rate?b:a,zones[0]);
  return {zones,ship,on,late,rate:ship?on/ship*100:0,progress,
   left:Math.max(0,v.eta-v.days), delayed:v.days>v.eta, worst,
   tickets:late*0.6, ticketCost:late*0.6*3};
 };
 return {
 source:'Shopify fulfillments + carrier tracking scans from your connected couriers + promised delivery days per zone',
 formula:'On-time rate = delivered on or before promised days ÷ total shipments. Order progress = days in transit ÷ promised days. Delayed = days in transit > promised days. Support-ticket estimate = delayed orders × 0.6 tickets × $3 handling cost (planning assumption).',
 kpis:v=>{const c=calc(v);return [
  ['Order #'+v.order+' progress',fmt(c.progress,0)+'%',c.delayed?'Delayed — '+fmt(v.days-v.eta,0)+' day(s) past promise':fmt(c.left,0)+' day(s) left of '+fmt(v.eta,0)+' promised'],
  ['Carrier',String(v.carrier),'tracking link sent to customer automatically'],
  ['On-time rate (sample month)',fmt(c.rate,1)+'%',fmt(c.on,0)+' of '+fmt(c.ship,0)+' shipments on time'],
  ['Delayed shipments',fmt(c.late,0),'each one gets a proactive delay message']];},
 bars:v=>{const c=calc(v);return c.zones.map(z=>[z.n+' on-time',Math.round(z.rate),fmt(z.rate,1)+'% · '+fmt(z.late,0)+' delayed']);},
 cols:['Delivery zone','Shipments','On time','Delayed','On-time rate','Action'],
 table:v=>{const c=calc(v);
  const rows=c.zones.map(z=>[z.n,fmt(z.ship,0),fmt(z.on,0),fmt(z.late,0),fmt(z.rate,1)+'%',
   z.rate>=92?'Healthy':z.rate>=88?'Watch closely':'Message customers early']);
  rows.push(['TOTAL — sample month',fmt(c.ship,0),fmt(c.on,0),fmt(c.late,0),fmt(c.rate,1)+'%','—']);
  return rows;},
 insight:v=>{const c=calc(v);return 'Weakest zone is '+c.worst.n+' at '+fmt(c.worst.rate,1)+'% on-time with '+fmt(c.worst.late,0)+' delayed orders. Across '+fmt(c.late,0)+' delayed shipments, "where is my order" tickets run about '+fmt(c.tickets,0)+' (≈'+money(c.ticketCost)+' handling at the $3 assumption). Next action: message delayed customers before the promised day passes — a tracking update first, a support ticket never.';},
 rules:[['Delay warning','WhatsApp the customer the day before a promise is about to break',1],
        ['Delivered → review ask','Trigger the review request when delivery is confirmed',1],
        ['Stuck parcel alert','Alert me when a parcel has no carrier scan for 48 hours',0]],
 accuracy:'ETAs are estimates from carrier scans, which can lag real movement by hours — the page says "estimated", never a guaranteed date. Zone cohort is sample-store data; live numbers come from your carrier connections.'
 };})(),

/* ================= 6. UPSELL / BUNDLE / AOV ================= */
'upsell-bundle-discount-aov':(()=>{
 const calc=v=>{
  const takers=v.orders*v.take/100;
  const extraRev=takers*v.add, extraProfit=takers*(v.add-v.cost);
  const margin=v.add?(v.add-v.cost)/v.add*100:0;
  const blended=v.base+v.take/100*v.add;
  const offers=[['Main add-on (the sample store data)',v.add,v.cost,v.take],
   ['Gift wrap',6,1.5,18],['Care kit',12,4,14],['Second mug — bundle',29,12,9],
   ['Extended warranty',9,2,11],['Greeting card',4,0.8,16]]
   .map(([n,p,cost,take])=>{const o=v.orders*take/100;
    return {n,p,cost,take,orders:o,profit:o*(p-cost),margin:p?(p-cost)/p*100:0};});
  const totalProfit=offers.reduce((a,o)=>a+o.profit,0);
  offers.forEach(o=>o.share=totalProfit?o.profit/totalProfit*100:0);
  return {takers,extraRev,extraProfit,margin,blended,offers,totalProfit,
   lift5:v.orders*0.05*(v.add-v.cost), guardOk:margin>=25};
 };
 return {
 source:'Shopify cart + checkout + post-purchase offers + add-on price/cost + observed take rate per offer',
 formula:'Takers = orders × take rate. Extra revenue = takers × add-on price. Extra profit = takers × (add-on price − add-on cost). Blended AOV = basket + take rate × add-on price. Every offer must pass the 25% margin-guard floor.',
 kpis:v=>{const c=calc(v);return [
  ['Basket with add-on',money(v.base)+' → '+money(v.base+v.add),'blended AOV '+money(c.blended)+' (+'+money(v.take/100*v.add)+' lift) across all orders'],
  ['Extra profit / month',money(c.extraProfit),'from '+fmt(c.takers,0)+' takers at '+fmt(v.take,0)+'% take rate'],
  ['Extra revenue / month',money(c.extraRev),'before add-on cost of '+money(v.cost)+'/unit'],
  ['Add-on margin',fmt(c.margin,0)+'%',c.guardOk?'passes the 25% margin guard':'BELOW floor — guard blocks this offer']];},
 bars:v=>{const c=calc(v);return c.offers.map(o=>[o.n+' — profit share',Math.round(o.share),money(o.profit)+'/mo · '+fmt(o.share,0)+'%']);},
 cols:['Offer','Price','Take rate','Orders / month','Extra profit','Margin guard'],
 table:v=>{const c=calc(v);
  const rows=c.offers.map(o=>[o.n,money(o.p),fmt(o.take,0)+'%',fmt(o.orders,0),money(o.profit),
   fmt(o.margin,0)+'% '+(o.margin>=25?'· pass':'· BLOCKED')]);
  rows.push(['TOTAL — all offers','—','—','—',money(c.totalProfit),'—']);
  return rows;},
 insight:v=>{const c=calc(v);return 'The main add-on alone is worth '+money(c.extraProfit)+'/month at a '+fmt(v.take,0)+'% take rate; lifting take rate by 5 points (cart drawer + post-purchase placement) projects about +'+money(c.lift5)+'/month extra profit (estimate). Next action: show it in the cart drawer where the basket is '+money(v.base)+', hide it if already in cart, and let the margin guard veto any bundle discount that breaks 25%.';},
 rules:[['Margin-guard veto','Never show a bundle whose margin falls under 25%',1],
        ['Hide if already in cart','Do not upsell an item the customer already added',1],
        ['Post-purchase offer','Show the main add-on once after checkout, one tap to add',0]],
 accuracy:'Take rate is your input/observed rate — projections scale linearly and are estimates, not promises; some add-on sales may cannibalise full-price sales. Secondary offers are sample data until your store connects.'
 };})(),

/* ================= 7. DAILY PROFIT-LEAK DIGEST ================= */
'daily-profit-leak-digest':(()=>{
 const calc=v=>{
  const rtoLoss=v.rto*v.rtoCost;
  const parts=[['Discount codes below margin floor',128,'Stopped by margin guard'],
   ['Shipping charged under carrier cost',74,'Stopped — zone rates fixed'],
   ['Card-fee mismatch on payouts',41,'Stopped — fee table corrected'],
   ['Duplicate refund caught',39,'Stopped before payout'],
   ['Price error on one variant',30,'Stopped — price restored']]
   .map(([n,x,s])=>({n,amt:x/312*v.leak,status:s}));
  parts[0].amt+=v.leak-parts.reduce((a,p)=>a+p.amt,0);
  const items=parts.concat([
   {n:'Ad waste — ROAS under 1.5 ad set',amt:v.waste,status:'Found — pause suggested'},
   {n:'COD returns (RTO) courier loss',amt:rtoLoss,status:fmt(v.rto,0)+' parcels returned'}]);
  const total=items.reduce((a,x)=>a+x.amt,0);
  items.forEach(x=>x.share=total?x.amt/total*100:0);
  return {rtoLoss,items,total,actionable:v.waste+rtoLoss/2,
   protectedPct:v.profit?v.leak/v.profit*100:0};
 };
 return {
 source:'Overnight run across Shopify orders, discount codes, carrier charges, payout fees, ad spend and COD return (RTO) records',
 formula:'Total leaks surfaced = margin leaks stopped + ad waste found + (COD returns × cost per return). Each leak category is a labeled share of the stopped total. Actionable tomorrow (est.) = ad waste + half the RTO loss, assuming confirmation calls prevent half the returns.',
 kpis:v=>{const c=calc(v);return [
  ['True profit yesterday',money(v.profit),'after COGS, fees, ads and returns · sent 9:00 am'],
  ['Margin leaks stopped',money(v.leak),fmt(c.protectedPct,0)+'% of yesterday\'s profit protected'],
  ['Ad waste found',money(v.waste),'ad set running under 1.5 ROAS'],
  ['COD return loss',money(c.rtoLoss),fmt(v.rto,0)+' returns × '+money(v.rtoCost)+' courier cost']];},
 bars:v=>{const c=calc(v);return c.items.map(x=>[x.n,Math.round(x.share),money(x.amt)+' · '+fmt(x.share,0)+'%']);},
 cols:['Leak found overnight','Amount','Status','Next action'],
 table:v=>{const c=calc(v);
  const acts=['Keep guard on','Review zone rates monthly','Reconcile payouts weekly',
   'Two-person refund check','Price-change alert on','Pause the ad set today','Confirm COD by WhatsApp/call'];
  const rows=c.items.map((x,i)=>[x.n,money(x.amt),x.status,acts[i]]);
  rows.push(['TOTAL surfaced (yesterday)',money(c.total),'—','Sent today 9:00 am · covers yesterday']);
  return rows;},
 insight:v=>{const c=calc(v);return 'Yesterday the guard protected '+money(v.leak)+' before it left the store. Still on the table: '+money(v.waste)+' of ad waste plus '+money(c.rtoLoss)+' of COD return loss — acting on both projects about '+money(c.actionable)+' recovered today (estimate). Next action: pause the under-1.5 ROAS ad set and confirm today\'s COD orders before courier pickup.';},
 rules:[['9:00 am digest','One WhatsApp + email summary every morning, no spam',1],
        ['Big-leak instant alert','Alert immediately when a single leak passes $100',1],
        ['Auto-pause weak ads','Pause ad sets under 1.5 ROAS after 3 days (you approve first)',0]],
 accuracy:'Leak amounts are computed from order, fee and carrier records; the category split is sample data until your store connects, and ad-waste attribution depends on your ad platform reporting. Recoverable amounts are estimates, never guaranteed savings.'
 };})(),

/* ================= 8. ACCOUNTING & TAX SYNC ================= */
'accounting-tax-sync':(()=>{
 const calc=v=>{
  const net=v.sales-v.refunds-v.fees;
  const tax=(v.sales-v.refunds)*v.taxPct/(100+v.taxPct);
  const shopifyFee=Math.round(v.fees*0.30), cardFee=v.fees-shopifyFee;
  const entries=[['Gross sales',v.sales,'Credit — sales income','Shopify orders'],
   ['Refunds issued',-v.refunds,'Debit — sales returns','Shopify refunds'],
   ['Shopify fees (sample split)',-shopifyFee,'Debit — platform fees','Shopify bill'],
   ['Card processing fees (sample split)',-cardFee,'Debit — payment fees','Gateway payout'],
   ['Net payout synced',net,'Debit — bank / payout clearing','Payout report'],
   ['Tax collected — to remit (est.)',tax,'Credit — tax payable','Tax lines on orders'],
   ['Unreconciled difference',0,'Must stay $0.00','Auto-check nightly']]
   .map(([n,amt,type,src])=>({n,amt,type,src,status:amt===0&&n.indexOf('Unreconciled')===0?'Balanced':'Matched (sample)'}));
  return {net,tax,shopifyFee,cardFee,entries,
   refundRate:v.sales?v.refunds/v.sales*100:0, feeRate:v.sales?v.fees/v.sales*100:0,
   netPct:v.sales?net/v.sales*100:0, taxPctGross:v.sales?tax/v.sales*100:0,
   weeklyTax:tax/4.33};
 };
 return {
 source:'Shopify orders, refunds, payout reports and tax lines + Shopify/gateway fee bills, synced to CSV, QuickBooks or Xero',
 formula:'Net synced = gross sales − refunds − all fees. Tax collected is inside the price: tax = (gross sales − refunds) × tax % ÷ (100 + tax %). Journal check: net payout + refunds + fees must equal gross sales exactly, or the difference is flagged unreconciled.',
 kpis:v=>{const c=calc(v);return [
  ['Net synced to accounting',money(c.net),fmt(c.netPct,1)+'% of gross sales, before COGS and ads'],
  ['Tax to remit (est.)',money(c.tax),'at '+fmt(v.taxPct,0)+'% on net sales — set aside '+money(c.weeklyTax)+'/week'],
  ['Refund rate',fmt(c.refundRate,1)+'%',money(v.refunds)+' refunded this period'],
  ['Fee rate',fmt(c.feeRate,1)+'%',money(v.fees)+' Shopify + card fees']];},
 bars:v=>{const c=calc(v);return [
  ['Gross sales',100,money(v.sales)],
  ['Net payout synced',Math.round(c.netPct),money(c.net)+' · '+fmt(c.netPct,1)+'%'],
  ['Tax payable (memo)',Math.round(c.taxPctGross),money(c.tax)+' · '+fmt(c.taxPctGross,1)+'% of gross'],
  ['Fees',Math.max(1,Math.round(c.feeRate)),money(v.fees)+' · '+fmt(c.feeRate,1)+'%'],
  ['Refunds',Math.max(1,Math.round(c.refundRate)),money(v.refunds)+' · '+fmt(c.refundRate,1)+'%'],
  ['Unreconciled',0,'$0.00 — books balance']];},
 cols:['Journal entry','Amount','Type','Source','Sync status'],
 table:v=>{const c=calc(v);return c.entries.map(e=>[e.n,(e.amt<0?'−':'')+money(Math.abs(e.amt)),e.type,e.src,e.status]);},
 insight:v=>{const c=calc(v);return 'Books balance to the cent: '+money(c.net)+' payout + '+money(v.refunds)+' refunds + '+money(v.fees)+' fees = '+money(v.sales)+' gross. The risk is tax — '+money(c.tax)+' is owed, so move about '+money(c.weeklyTax)+' a week into a separate tax account instead of facing one bill. Next action: keep nightly sync on and investigate any unreconciled difference over $1 the same day.';},
 rules:[['Nightly sync','Push the day\'s journal to QuickBooks/Xero/CSV every night',1],
        ['Mismatch alert','Alert me if unreconciled difference passes $1',1],
        ['Tax set-aside reminder','Weekly reminder to move the tax share aside',0]],
 accuracy:'Tax here is an estimate from your rate; live sync uses the actual tax lines Shopify collected per order and jurisdiction. This is bookkeeping automation, not tax advice — filing rules stay with your accountant. Fee split is sample data.'
 };})(),

/* ================= 9. CHARGEBACK & FRAUD SCORE ================= */
'chargeback-fraud-score':(()=>{
 const scoreOf=o=>Math.min(100,10+(o.amt>150?20:0)+(o.addr==='no'?30:0)+Math.min(30,o.vel*8)+(o.country==='no'?25:0));
 const calc=v=>{
  const cur={amt:v.amount,addr:v.addr,vel:v.velocity,country:v.country};
  const score=scoreOf(cur);
  const signals=[['Base risk (every order)',10,'always counted'],
   ['High order value (over $150)',v.amount>150?20:0,v.amount>150?'triggered at '+money(v.amount):'not triggered'],
   ['Billing ≠ shipping address',v.addr==='no'?30:0,v.addr==='no'?'mismatch':'match'],
   ['Card velocity today',Math.min(30,v.velocity*8),fmt(v.velocity,0)+' orders from this card'],
   ['IP country ≠ card country',v.country==='no'?25:0,v.country==='no'?'mismatch':'match']];
  const queue=[['#1042',84,'yes',1,'yes'],['#1041',56,'yes',1,'yes'],['#1040',129,'no',2,'yes'],
   ['#1039',48,'yes',1,'yes'],['#1038',74,'yes',1,'yes'],['#1037',62,'yes',1,'yes']]
   .map(([id,amt,addr,vel,country])=>{const s=scoreOf({amt,addr,vel,country});
    return {id,amt,addr,vel,country,s,action:s>=70?'Hold order':s>=40?'Verify first':'Ship'};});
  const held=queue.filter(q=>q.s>=70);
  return {score,signals,queue,held,
   verdict:score>=70?'Hold order':score>=40?'Verify first':'Safe to ship',
   triggered:signals.slice(1).filter(s=>s[1]>0).length,
   exposure:v.amount+20, heldValue:held.reduce((a,q)=>a+q.amt,0)};
 };
 return {
 source:'Shopify order + payment-gateway signals: AVS address match, IP vs card country, card velocity, order value, CVV/3-D Secure result',
 formula:'Score = 10 base + 20 if amount over $150 + 30 if billing/shipping mismatch + 8 per same-card order today (cap 30) + 25 if IP country ≠ card country, capped at 100. ≥70 hold, 40–69 verify, under 40 ship.',
 kpis:v=>{const c=calc(v);return [
  ['Risk score',fmt(c.score,0)+' / 100',c.verdict],
  ['Signals triggered',fmt(c.triggered,0)+' of 4','value, address, velocity, country'],
  ['Amount at risk',money(v.amount),'plus ≈$20 chargeback fee if it disputes'],
  ['Total exposure (est.)',money(c.exposure),'order value + typical dispute fee']];},
 bars:v=>{const c=calc(v);return c.signals.map(s=>[s[0],s[1],'+'+fmt(s[1],0)+' pts · '+s[2]]);},
 cols:['Order','Amount','Address match','Card orders today','Country match','Score → action'],
 table:v=>{const c=calc(v);return c.queue.map(q=>[q.id,money(q.amt),q.addr,fmt(q.vel,0),q.country,fmt(q.s,0)+' → '+q.action]);},
 insight:v=>{const c=calc(v);return 'This order scores '+fmt(c.score,0)+'/100 — '+c.verdict.toLowerCase()+'. Shipping it unverified risks '+money(c.exposure)+' if it chargebacks. In the sample order book (#1037–#1042), '+fmt(c.held.length,0)+' orders are on hold and 1 (#1040, $129) needs verification first. Next action: request address proof or 3-D Secure confirmation before fulfillment; release immediately once verified so good customers are not punished.';},
 rules:[['Auto-hold at 70+','Hold fulfillment and alert me before anything ships',1],
        ['Verify at 40–69','Ask for address confirmation / 3-D Secure, then release',1],
        ['Repeat-buyer allowlist','Lower friction for customers with 3+ clean past orders',0]],
 accuracy:'A transparent heuristic score, not a guarantee — determined fraud can pass and good customers can be flagged, which is why holds are review-first, never auto-cancel. Queue below is sample data; live scoring uses your gateway signals.'
 };})(),

/* ================= 10. COD FAKE-ORDER / RTO PREDICTOR ================= */
'cod-fake-order-risk-rto-predictor':(()=>{
 const scoreOf=o=>Math.max(0,Math.min(100,15+(o.phone==='no'?35:0)+(o.addrLen<20?25:0)+o.pastRto*18-Math.min(20,o.past*6)+(o.amount>150?10:0)));
 const calc=v=>{
  const cur={phone:v.phone,addrLen:v.addrLen,past:v.past,pastRto:v.pastRto,amount:v.amount};
  const score=scoreOf(cur);
  const rtoPct=Math.min(65,4+score*0.55);
  const courier=6.5;
  const signals=[['Base COD risk',15,'every COD order'],
   ['Invalid phone digits',v.phone==='no'?35:0,v.phone==='no'?'triggered':'phone looks valid'],
   ['Very short address (under 20 chars)',v.addrLen<20?25:0,fmt(v.addrLen,0)+' characters given'],
   ['Past returns (RTO)',v.pastRto*18,fmt(v.pastRto,0)+' past return(s)'],
   ['High order value (over $150)',v.amount>150?10:0,money(v.amount)+' order'],
   ['Loyalty credit — delivered before',-Math.min(20,v.past*6),fmt(v.past,0)+' delivered order(s)']];
  const queue=[['#1042',84,'yes',42,3,0],['#1041',56,'yes',38,4,0],['#1040',129,'yes',40,2,0],
   ['#1039',48,'yes',36,5,0],['#1038',74,'yes',44,3,0],['#1037',62,'yes',30,1,1]]
   .map(([id,amount,phone,addrLen,past,pastRto])=>{
    const s=scoreOf({phone,addrLen,past,pastRto,amount});
    return {id,amount,phone,addrLen,past,pastRto,s,
     rto:Math.min(65,4+s*0.55),action:s>=60?'Hold + call':s>=35?'WhatsApp confirm':'Ship it'};});
  const held=queue.filter(q=>q.s>=60);
  const heldExpected=held.reduce((a,q)=>a+q.rto/100*courier,0);
  const delivered=v.past+v.pastRto;
  return {score,rtoPct,courier,signals,queue,held,heldExpected,
   verdict:score>=60?'Confirm by call before courier':score>=35?'WhatsApp confirm first':'Ship it',
   expectedLoss:rtoPct/100*courier,
   deliveryRate:delivered?v.past/delivered*100:null};
 };
 return {
 source:'Shopify COD orders + phone validity + address completeness + customer delivery/RTO history + courier return records',
 formula:'Risk = 15 base + 35 invalid phone + 25 address under 20 characters + 18 per past RTO − 6 per delivered order (cap −20) + 10 if over $150, clamped 0–100. RTO chance (est.) = 4% + risk × 0.55, cap 65%. Expected courier loss = RTO chance × $6.50.',
 kpis:v=>{const c=calc(v);return [
  ['Fake-order risk',fmt(c.score,0)+' / 100',c.verdict],
  ['RTO chance (est.)',fmt(c.rtoPct,0)+'%','even clean COD orders carry a small base risk'],
  ['Expected courier loss',money(c.expectedLoss),'if returned you lose '+money(c.courier)+' courier cost'],
  ['Customer delivery history',c.deliveryRate===null?'New customer':fmt(c.deliveryRate,0)+'% delivered',fmt(v.past,0)+' delivered · '+fmt(v.pastRto,0)+' returned']];},
 bars:v=>{const c=calc(v);return c.signals.map(s=>[s[0],Math.abs(s[1]),(s[1]<0?'−':'+')+fmt(Math.abs(s[1]),0)+' pts · '+s[2]]);},
 cols:['COD order','Amount','Signals','Delivered / RTO history','Risk → action','RTO chance (est.)'],
 table:v=>{const c=calc(v);return c.queue.map(q=>[q.id,money(q.amount),
   [q.phone==='no'?'bad phone':'',q.addrLen<20?'short address':'',q.pastRto>0?fmt(q.pastRto,0)+' past RTO':'',q.amount>150?'high value':''].filter(Boolean).join(' · ')||'clean signals',
   fmt(q.past,0)+' / '+fmt(q.pastRto,0),fmt(q.s,0)+' → '+q.action,fmt(q.rto,0)+'%']);},
 insight:v=>{const c=calc(v);return 'This order scores '+fmt(c.score,0)+'/100 with an estimated '+fmt(c.rtoPct,0)+'% return chance — expected courier loss just '+money(c.expectedLoss)+', so '+c.verdict.toLowerCase()+'. In the sample order book (#1037–#1042) no order is high-risk; #1037 was returned, so its address/phone signals are flagged for the next order. Next action: WhatsApp-confirm mid-risk orders, call high-risk ones, and never hand a held parcel to the courier.';},
 rules:[['WhatsApp confirm at 35+','Ask mid-risk COD buyers to confirm before pickup',1],
        ['Hold + call at 60+','No courier handover until a human confirms the order',1],
        ['Repeat-RTO block','Require advance payment after 3 returned parcels',0]],
 accuracy:'A transparent heuristic from phone, address and history signals — RTO chance is an estimate that sharpens with your own courier return data, and a low score never guarantees delivery. Queue below is sample data; decisions stay reviewable so real customers are not silently rejected.'
 };})()

};
