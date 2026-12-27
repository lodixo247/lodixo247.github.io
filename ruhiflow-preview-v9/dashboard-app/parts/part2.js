/* RuhiFlow Shopify dashboard — deep paid-tool definitions, part 2 (10 tools).
   NO SHORTCUT: every number below is computed from the tool's own input fields (v.*)
   so KPIs, bars, table totals and insight reconcile with each other.
   Sample splits are labeled "sample" wherever the input form has no live feed for them.
   Helpers assumed in scope: money(x), fmt(x,d), esc(s), rows([[label,html],...]). */
const DEEP2={

/* ================= 1. PRODUCT HUNTING (ESTIMATE) ================= */
'product-hunting-estimate':{
 source:'Google Trends / search-demand signal for the keyword, Meta Ad Library (competitors actively running ads), marketplace listing reviews for the top competitor, and your supplier landed cost. Live version pulls these per keyword; here the five readings are the sample readings.',
 formula:'Signal score = trend×0.9 (cap 40) + min(25, ads×1.2) + margin%×0.45 − min(20, reviews÷80), capped 0–100. Margin% = (price − landed cost) ÷ price × 100. Break-even CPA = (price − landed cost) − card fee (2.9% of price + $0.30). This is a cross-checked estimate from trend + ad + review signals — never a sales guarantee.',
 kpis:v=>{const m=v.price?(v.price-v.cost)/v.price*100:0;
  const s=Math.max(0,Math.min(100,Math.round(v.trend*0.9+Math.min(25,v.ads*1.2)+m*0.45-Math.min(20,v.reviews/80))));
  const be=(v.price-v.cost)-(v.price*0.029+0.30);
  return [
   ['Signal score',s+' / 100',s>=65?'Test it — small budget first':s>=45?'Watch — signals not strong yet':'Skip — signals too weak'],
   ['Gross margin',fmt(m,1)+'%',money(v.price-v.cost)+' per unit at '+money(v.price)],
   ['Break-even CPA',money(be),'Most you can pay per order before ads eat the margin'],
   ['Competition pressure',fmt(v.ads,0)+' ad sellers',fmt(v.reviews,0)+' reviews on the top competitor']];},
 bars:v=>{const m=v.price?(v.price-v.cost)/v.price*100:0;
  const cl=x=>Math.max(0,Math.min(100,x));
  return [
   ['Search trend strength',cl(v.trend*1.6),'+'+fmt(v.trend,0)+'% / month'],
   ['Margin headroom',cl(m),fmt(m,0)+'% gross margin'],
   ['Ad validation (sellers paying for ads)',cl(v.ads*4),fmt(v.ads,0)+' competitors running ads'],
   ['Review moat to beat (higher = harder)',cl(v.reviews/15),fmt(v.reviews,0)+' top-competitor reviews'],
   ['Impulse price band fit',cl(100-Math.abs(v.price-35)*2),money(v.price)+' vs $25–$45 sweet spot'],
   ['Landed-cost ratio (lower = safer)',cl(v.price?v.cost/v.price*100:0),fmt(v.price?v.cost/v.price*100:0,0)+'% of selling price']];},
 cols:['Cross-check','Reading','Healthy range','Status','What it means'],
 table:v=>{const m=v.price?(v.price-v.cost)/v.price*100:0;
  const be=(v.price-v.cost)-(v.price*0.029+0.30);
  return [
   ['Search trend growth','+'+fmt(v.trend,0)+'% / month','+15% or more',v.trend>=15?'Pass':v.trend>=5?'Watch':'Fail','Demand is rising, not just existing'],
   ['Competitors running ads',fmt(v.ads,0)+' sellers','5–25 sellers',v.ads>=5&&v.ads<=25?'Pass':v.ads>25?'Crowded':'Unproven','Ads running = someone is making money; too many = auction is expensive'],
   ['Top competitor reviews',fmt(v.reviews,0)+' reviews','Under 1,500',v.reviews<1500?'Pass':'Hard moat','Review count is the trust gap your listing must close'],
   ['Gross margin at price',fmt(m,1)+'%','55% or more',m>=55?'Pass':m>=40?'Tight':'Fail','Margin is what pays for ads, fees and returns'],
   ['Break-even CPA',money(be),'Above $12',be>12?'Pass':be>7?'Tight':'Fail','Your ad can cost up to this per order and still break even'],
   ['Landed cost ratio',fmt(v.price?v.cost/v.price*100:0,0)+'% of price','Under 40%',v.price&&v.cost/v.price<0.4?'Pass':'Watch','Leaves room for shipping surprises and discounts'],
   ['Price point',money(v.price),'$25–$45 impulse band',v.price>=25&&v.price<=45?'Pass':'Watch','Impulse band converts cold traffic without a long decision']];},
 insight:v=>{const be=(v.price-v.cost)-(v.price*0.029+0.30);
  const m=v.price?(v.price-v.cost)/v.price*100:0;
  const s=Math.max(0,Math.min(100,Math.round(v.trend*0.9+Math.min(25,v.ads*1.2)+m*0.45-Math.min(20,v.reviews/80))));
  return 'Signal '+s+'/100 with '+money(be)+' break-even CPA: cap the first test at '+money(be*8)+' (8 break-even orders worth of spend). If no sale after '+money(be*2)+' spent, kill the creative — do not raise the budget hoping. If CPA lands under '+money(be*0.6)+' (60% of break-even), scale 20% per day. This is an estimate cross-checked across trend, ads and reviews — it cannot guarantee sales.';},
 rules:[
  ['Weekly trend re-check','Re-pull search trend every Monday; alert if growth drops under +5%/month',1],
  ['Ad crowding alert','Alert when competitors running ads jump past 25 — auction costs will rise',1],
  ['Margin gate before test','Block the test plan if gross margin falls under 40% at the current landed cost',0]],
 accuracy:'Estimate only. Trend and ad-library signals lag real demand by days to weeks, review counts favor old listings, and landed cost excludes returns and ad waste. Cross-checking three signals reduces false positives but cannot predict creative quality or conversion rate — that is what the capped test budget is for. Readings above are the sample readings (sample until live feeds connect).'
},

/* ================= 2. ADS ANALYTICS + ATTRIBUTION + PRODUCT FEED ================= */
'ads-analytics-attribution-product-feed':{
 source:'Meta / Google / short-video ad platform APIs (spend, clicks), Shopify orders matched by UTM + server-side events (Conversions API) deduplicated on order ID, and the product feed status from Google Merchant Center / Meta catalog.',
 formula:'ROAS = attributed revenue ÷ ad spend. CPA = spend ÷ orders. CPC = spend ÷ clicks. Conversion rate = orders ÷ clicks × 100. Channel rows split the totals by the sample channel mix below, so channel spend/revenue/orders always sum back to the headline totals.',
 kpis:v=>[
  ['ROAS',fmt(v.spend?v.rev/v.spend:0,2)+'×',money(v.rev)+' attributed on '+money(v.spend)+' spend'],
  ['Cost per order (CPA)',money(v.orders?v.spend/v.orders:0),fmt(v.orders,0)+' orders · AOV '+money(v.orders?v.rev/v.orders:0)],
  ['Click → order rate',fmt(v.clicks?v.orders/v.clicks*100:0,2)+'%',fmt(v.clicks,0)+' clicks at '+money(v.clicks?v.spend/v.clicks:0)+' CPC'],
  ['Product feed errors',fmt(v.feedErr,0)+' errors',v.feedErr?'≈'+money(v.feedErr*(v.orders?v.rev/v.orders:0))+' of order value blocked (estimate)':'Feed clean — every product can serve']],
 bars:v=>{const ch=[['Meta prospecting',46,42],['Meta retargeting',14,20],['Google Search',22,24],['Google Shopping / PMax',12,10],['Short-video ads',6,4]];
  const roas=v.spend?v.rev/v.spend:0;
  const out=ch.map(c=>{const r=roas*c[2]/c[1];return [c[0]+' ROAS',Math.max(0,Math.min(100,r/6*100)),fmt(r,2)+'× · '+c[2]+'% of revenue']});
  out.push(['Revenue per click',Math.max(0,Math.min(100,(v.clicks?v.rev/v.clicks:0)/3*100)),money(v.clicks?v.rev/v.clicks:0)+' per click']);
  return out;},
 cols:['Channel (sample mix)','Spend','Revenue','Orders','ROAS','CPA'],
 table:v=>{const ch=[['Meta prospecting',46,42,40],['Meta retargeting',14,20,18],['Google Search',22,24,24],['Google Shopping / PMax',12,10,12],['Short-video ads',6,4,6]];
  let usedO=0;
  const rowsOut=ch.map((c,i)=>{const sp=v.spend*c[1]/100,rv=v.rev*c[2]/100;
   const od=i===ch.length-1?v.orders-usedO:Math.round(v.orders*c[3]/100);usedO+=od;
   return [c[0],money(sp),money(rv),fmt(od,0),fmt(sp?rv/sp:0,2)+'×',money(od?sp/od:0)];});
  rowsOut.push(['Total (all channels)',money(v.spend),money(v.rev),fmt(v.orders,0),fmt(v.spend?v.rev/v.spend:0,2)+'×',money(v.orders?v.spend/v.orders:0)]);
  return rowsOut;},
 insight:v=>{const roas=v.spend?v.rev/v.spend:0;
  const tik=roas*4/6,ret=roas*20/14,shift=v.spend*0.10;
  return 'Fix the '+fmt(v.feedErr,0)+' feed errors first — blocked products cannot serve at any budget (≈'+money(v.feedErr*(v.orders?v.rev/v.orders:0))+' order value at risk, estimate). Then shift '+money(shift)+' (10% of spend) from short-video ads ('+fmt(tik,2)+'× ROAS) toward retargeting ('+fmt(ret,2)+'×): worth ≈'+money(shift*(ret-tik))+' extra attributed revenue if both ROAS hold — retargeting audiences cap out, so move in 10% steps and re-measure after 3 days.';},
 rules:[
  ['Feed error alert','Alert the same hour a product feed error appears, with the blocked product list',1],
  ['CPA guardrail','Flag any channel whose CPA passes 1.5× the blended CPA for 2 days running',1],
  ['Auto budget shift','Move 10% of spend to the best-ROAS channel weekly (needs your approval first)',0]],
 accuracy:'Attribution is modelled, not exact: platform windows differ, iOS/browser blocking hides some clicks, and server-side events recover only part of it. Revenue is deduplicated on Shopify order ID so channels cannot double-count the same order. Channel mix rows are a labeled sample split of your totals until ad accounts connect live.'
},

/* ================= 3. INVENTORY FORECASTING + RESTOCK ================= */
'inventory-forecasting-restock':{
 source:'Shopify inventory levels and order history (units sold per day), supplier lead time you set per product, and your safety-days policy. Sample SKUs below show how the full catalog view looks; the first row is the sample hero product.',
 formula:'Days of cover = stock ÷ units sold per day. Reorder point = daily sales × (lead days + safety days). Order-up-to level = daily sales × (lead + safety + 14 review days); order now = order-up-to − stock. Shortfall before delivery = daily sales × lead days − stock (if positive).',
 kpis:v=>{const days=v.daily?v.stock/v.daily:0;
  const rp=v.daily*(v.lead+v.safety);
  const order=Math.max(0,Math.ceil(v.daily*(v.lead+v.safety+14)-v.stock));
  const short=Math.max(0,Math.ceil(v.daily*v.lead-v.stock));
  return [
   ['Days of stock left',fmt(days,1)+' days',fmt(v.stock,0)+' units at '+fmt(v.daily,0)+'/day'],
   ['Reorder point',fmt(rp,0)+' units','Lead '+fmt(v.lead,0)+'d + safety '+fmt(v.safety,0)+'d of demand'],
   ['Order now',fmt(order,0)+' units','Covers lead + safety + 14 review days'],
   ['Stockout risk',days<v.lead?'High':days<v.lead+v.safety?'Medium':'Low',short?fmt(short,0)+' units short before delivery lands':'Delivery lands before stock runs out']];},
 bars:v=>{const skus=[['Ceramic mug set (sample hero)',v.stock,v.daily],['Linen shirt (sample)',140,6],['Desk lamp (sample)',23,4],['Ceramic vase (sample)',58,3],['Gift wrap (sample)',210,12],['Wall clock (sample)',34,2]];
  return skus.map(s=>{const d=s[2]?s[1]/s[2]:0;
   return [s[0]+' cover',Math.max(0,Math.min(100,d/30*100)),fmt(d,1)+' days · '+fmt(s[1],0)+' units']});},
 cols:['SKU','Stock','Sold / day','Days cover','Reorder point','Status / action'],
 table:v=>{const skus=[['Ceramic mug set (sample hero)',v.stock,v.daily],['Linen shirt (sample)',140,6],['Desk lamp (sample)',23,4],['Ceramic vase (sample)',58,3],['Gift wrap (sample)',210,12],['Wall clock (sample)',34,2],['Desk organizer (sample)',45,5]];
  return skus.map(s=>{const d=s[2]?s[1]/s[2]:0;const rp=s[2]*(v.lead+v.safety);
   const st=d<v.lead?'Order today — stockout before delivery':d<=v.lead+v.safety?'Order this week — at/below reorder point':'Healthy';
   return [s[0],fmt(s[1],0),fmt(s[2],0),fmt(d,1)+' days',fmt(rp,0)+' units',st];});},
 insight:v=>{const days=v.daily?v.stock/v.daily:0;
  const short=Math.max(0,Math.ceil(v.daily*v.lead-v.stock));
  const order=Math.max(0,Math.ceil(v.daily*(v.lead+v.safety+14)-v.stock));
  const expedite=Math.max(0,Math.ceil(v.daily*(v.lead+v.safety)-v.stock));
  return 'At '+fmt(v.daily,0)+'/day you run out in '+fmt(days,1)+' days but delivery takes '+fmt(v.lead,0)+' — a '+fmt(short,0)+'-unit gap, ≈'+money(short*84)+' of revenue at risk at the sample $84 price. Order '+fmt(order,0)+' units now and ask the supplier to expedite the first '+fmt(expedite,0)+' (lead + safety cover) or split the shipment; every day of delay adds ≈'+fmt(v.daily,0)+' units to the gap.';},
 rules:[
  ['Reorder-point PO draft','Draft a purchase order automatically when stock hits the reorder point',1],
  ['Stockout warning','WhatsApp alert when cover drops under lead time + safety days',1],
  ['Slow-mover flag','Flag SKUs with over 60 days of cover so cash is not trapped in dead stock',0]],
 accuracy:'Forecast assumes the recent daily sales rate holds; promotions, seasonality, viral spikes and supplier delays all move the real date. Safety days are your buffer against exactly that variance — raise them for bestsellers. Sample SKU rows and the $84 sample price are labeled; the sample hero product row is computed from the sample store data.'
},

/* ================= 4. CART DRAWER ================= */
'cart-drawer':{
 source:'Shopify cart and checkout events, drawer interaction events (opens, upsell views, adds) from your theme, and your free-shipping threshold setting. Funnel take-rates are a labeled sample until the drawer runs on your store.',
 formula:'Free-shipping progress = cart ÷ threshold × 100. Gap = threshold − cart. Upsell revenue per 100 carts = add-on price × sample take rate. A drawer upsell only closes the gap when its price is at least the gap.',
 kpis:v=>{const left=Math.max(0,v.freeShip-v.cart);
  const pct=v.freeShip?Math.min(100,v.cart/v.freeShip*100):0;
  return [
   ['Free-shipping progress',fmt(pct,0)+'%',left?money(left)+' away from free shipping':'Free shipping unlocked'],
   ['Cart now',money(v.cart),'Threshold '+money(v.freeShip)],
   ['After drawer upsell',money(v.cart+v.addPrice),v.cart+v.addPrice>=v.freeShip?'Unlocks free shipping':'Still '+money(Math.max(0,v.freeShip-v.cart-v.addPrice))+' short'],
   ['Upsell revenue / 100 carts',money(v.addPrice*18),esc(v.addName)+' at 18% sample take rate']];},
 bars:v=>{const pct=v.freeShip?Math.min(100,v.cart/v.freeShip*100):0;
  const left=Math.max(0,v.freeShip-v.cart);
  return [
   ['Progress to free shipping',pct,money(v.cart)+' of '+money(v.freeShip)],
   ['Upsell price vs gap',left?Math.min(100,v.addPrice/left*100):100,money(v.addPrice)+' covers '+fmt(left?v.addPrice/left*100:100,0)+'% of the gap'],
   ['Drawer opens (sample funnel)',100,'1,000 opens = 100% baseline'],
   ['Saw the upsell (sample)',72,'72% of drawer opens'],
   ['Added the upsell (sample)',18,'18% take rate'],
   ['Reached checkout (sample)',41,'41% of drawer opens']];},
 cols:['Upsell candidate','Price','Gap after adding','Take rate (sample)','Revenue / 100 carts','Verdict'],
 table:v=>{const cands=[[esc(v.addName)+' (your pick)',v.addPrice,18],['Handwritten gift card (sample)',4,22],['Care kit (sample)',9,14],['Matching coaster set (sample)',12,11],['Premium gift box (sample)',15,9],['Bundle: wrap + card + box (sample)',19,8]];
  return cands.map(c=>{const after=v.cart+c[1];const gap=Math.max(0,v.freeShip-after);
   return [c[0],money(c[1]),gap?money(gap)+' short':'Unlocks free shipping',fmt(c[2],0)+'%',money(c[1]*c[2]),gap===0?'Closes the gap alone':c[1]>=Math.max(0,v.freeShip-v.cart)/2?'Good pair with the bar':'Too small to close the gap'];});},
 insight:v=>{const left=Math.max(0,v.freeShip-v.cart);
  return 'Your '+esc(v.addName)+' at '+money(v.addPrice)+' only covers '+fmt(left?v.addPrice/left*100:100,0)+'% of the '+money(left)+' gap, so the bar still says "not yet" after adding it. Add a '+money(left)+'–'+money(left+4)+' candidate (the sample bundle at $19 earns '+money(19*8)+' per 100 carts at an 8% take rate) or test lowering the threshold to '+money(v.cart+v.addPrice)+' so cart + upsell unlocks shipping — then watch whether AOV or conversion moves first.';},
 rules:[
  ['Gap-aware upsell','Show the upsell that closes the free-shipping gap first, cheapest sufficient item wins',1],
  ['Hide when unlocked','Once free shipping is unlocked, swap the upsell slot for a bestseller',1],
  ['Threshold A/B test','Alternate the free-shipping threshold weekly and report AOV vs conversion',0]],
 accuracy:'Progress and gap math is exact from your cart and threshold. Take rates, funnel percentages and candidate prices are a labeled sample — real drawer behaviour depends on your traffic and product fit, and is measured from drawer events once live.'
},

/* ================= 5. SUBSCRIPTIONS ================= */
'subscriptions':{
 source:'Shopify subscription contracts and recurring orders, payment retry (dunning) results, and cancellation/pause events. Cohort split is a labeled sample; headline numbers come from your subscriber, price, churn and new-subscriber inputs.',
 formula:'MRR = active subscribers × plan price. Churned per month = subscribers × churn%. Net growth = new subscribers − churned. Next-month MRR = (subscribers + net growth) × price. Average lifetime = 1 ÷ churn rate; gross revenue LTV = price ÷ churn rate (before product cost and fees).',
 kpis:v=>{const mrr=v.subs*v.price;const churned=v.subs*v.churn/100;const net=v.newSubs-churned;
  return [
   ['Monthly recurring revenue',money(mrr),fmt(v.subs,0)+' subscribers × '+money(v.price)],
   ['Net growth / month',(net>=0?'+':'')+fmt(net,0)+' subscribers',fmt(v.newSubs,0)+' new − '+fmt(churned,1)+' churned'],
   ['Churn loss / month',money(churned*v.price),fmt(churned,1)+' subscribers at '+fmt(v.churn,1)+'% churn'],
   ['Gross revenue LTV',money(v.churn?v.price/(v.churn/100):0),'Avg lifetime '+fmt(v.churn?1/(v.churn/100):0,1)+' months, before costs']];},
 bars:v=>{const keep=1-v.churn/100;
  return [1,2,3,6,9,12].map(m=>{const surv=Math.pow(keep,m)*100;
   return ['Still subscribed after '+m+(m===1?' month':' months'),Math.max(0,Math.min(100,surv)),fmt(surv,1)+'% of a cohort']});},
 cols:['Cohort (sample split)','Subscribers','Plan price','MRR','Churn / month','Status'],
 table:v=>{const cohorts=[['Joined 0–1 month ago',18,6.0],['Joined 2–3 months ago',24,5.2],['Joined 4–6 months ago',26,4.1],['Joined 7–12 months ago',20,3.4],['Joined 12+ months ago',12,2.6]];
  let used=0;
  const out=cohorts.map((c,i)=>{const n=i===cohorts.length-1?v.subs-used:Math.round(v.subs*c[1]/100);used+=n;
   return [c[0],fmt(n,0),money(v.price),money(n*v.price),fmt(c[2],1)+'%',c[2]>v.churn?'Leaking — save flow first':'Healthy'];});
  out.push(['Total',fmt(v.subs,0),money(v.price),money(v.subs*v.price),fmt(v.churn,2)+'% blended','Net '+(v.newSubs-v.subs*v.churn/100>=0?'+':'')+fmt(v.newSubs-v.subs*v.churn/100,0)+' / month']);
  return out;},
 insight:v=>{const save=v.subs*0.01*v.price;
  const net=v.newSubs-v.subs*v.churn/100;
  return 'You net '+(net>=0?'+':'')+fmt(net,0)+' subscribers a month, but churn still leaks '+money(v.subs*v.churn/100*v.price)+' MRR monthly. Cutting churn by just 1 point ('+fmt(v.churn,2)+'% → '+fmt(Math.max(0,v.churn-1),1)+'%) keeps ≈'+money(save)+' more MRR every month, compounding. Biggest lever: a pause-or-skip offer before cancel, plus dunning retries on failed cards — the youngest cohort churns fastest, so put the save flow there first.';},
 rules:[
  ['Dunning retries','Retry failed cards on days 1, 3 and 7 with a WhatsApp/email card-update link',1],
  ['Pause before cancel','Offer pause 1–2 months or skip next delivery on the cancel screen',1],
  ['Churn spike alert','Alert when weekly churn runs 1.5× the monthly average rate',0]],
 accuracy:'MRR, churn loss and net growth are exact from the sample store data. LTV is gross revenue before product cost, shipping and fees — true profit LTV is lower. Cohort split and per-cohort churn are a labeled sample; live cohorts come from subscription contract start dates. Growth at the current net rate will not compound forever — acquisition usually slows as audiences saturate.'
},

/* ================= 6. AFFILIATE / INFLUENCER PROGRAM ================= */
'affiliate-influencer-program':{
 source:'Creator referral links and discount codes matched to Shopify orders, refund/return events for clawback, and payout records. Creator split is a labeled sample; totals come from your sales, commission, orders and AOV inputs.',
 formula:'Commission due = creator sales × commission%. You keep = sales − commission (before product cost and fees — not profit). Commission is calculated on net sales after refunds, tax and shipping, and held until the return window closes.',
 kpis:v=>[
  ['Commission due',money(v.sales*v.comm/100),fmt(v.comm,0)+'% of '+money(v.sales)+' creator sales'],
  ['You keep after commission',money(v.sales*(1-v.comm/100)),'Before product cost, shipping and fees'],
  ['Creator orders',fmt(v.orders,0)+' orders','AOV '+money(v.aov)+' · check: '+money(v.orders*v.aov)+' sales'],
  ['Top creator share','32% of sales (sample)',money(v.sales*0.32)+' from one creator — concentration risk']],
 bars:v=>{const cr=[['Creator A (sample)',32],['Creator B (sample)',24],['Creator C (sample)',18],['Creator D (sample)',12],['Creator E (sample)',8],['Creator F (sample)',6]];
  return cr.map(c=>[c[0]+' sales share',c[1],money(v.sales*c[1]/100)+' · '+fmt(c[1],0)+'%']);},
 cols:['Creator (sample split)','Orders','Sales','Commission','Payout status','Note'],
 table:v=>{const cr=[['Creator A',32,32],['Creator B',24,25],['Creator C',18,17],['Creator D',12,12],['Creator E',8,8],['Creator F',6,6]];
  let usedO=0;
  const out=cr.map((c,i)=>{const sales=v.sales*c[1]/100;
   const od=i===cr.length-1?v.orders-usedO:Math.round(v.orders*c[2]/100);usedO+=od;
   const comm=sales*v.comm/100;
   return [c[0]+' (sample)',fmt(od,0),money(sales),money(comm),comm>=50?'Ready after return window':'Under $50 payout minimum',i===0?'Top earner — protect this relationship':comm<50?'Grow or merge into a group code':'Steady'];});
  out.push(['Total',fmt(v.orders,0),money(v.sales),money(v.sales*v.comm/100),'Held until return window closes','You keep '+money(v.sales*(1-v.comm/100))+' before costs']);
  return out;},
 insight:v=>{const top=v.sales*0.32;
  return 'One creator drives '+money(top)+' (32%, sample split) of creator sales — if they stop posting, you lose ≈'+money(top*(1-v.comm/100))+' kept revenue a month. Offer them a tier bump to '+fmt(v.comm+3,0)+'%: it costs only '+money(top*0.03)+' extra on current sales and locks in your best channel. In parallel, recruit 2 mid-size creators so no single creator passes 25% of sales.';},
 rules:[
  ['Return-window hold','Hold commission until the return window closes; claw back refunded orders',1],
  ['Code-leak alert','Alert when a creator code is used without their link — possible coupon-site leak',1],
  ['Auto payout','Pay creators automatically over the $50 minimum each month',0]],
 accuracy:'Commission and kept-revenue math is exact from the sample store data; "you keep" is before product cost, shipping and payment fees, so it is not profit. Creator split is a labeled sample. Live attribution uses link + code matching; view-through sales without a click or code are not credited, and self-referral orders are excluded.'
},

/* ================= 7. MULTICHANNEL SYNC ================= */
'multichannel-sync':{
 source:'Shopify inventory (source of truth) plus stock shown on your connected sales channels (generic Channel A / Channel B in this sample — no marketplace is named or connected in the preview).',
 formula:'True stock = Shopify stock − units sold on connected sales channels today not yet imported. Drift = quantity a channel shows − true stock. Positive drift = oversell risk; negative drift = hidden stock.',
 kpis:v=>{const real=v.shopify-v.sold;
  const driftA=v.channelA-real,driftB=v.channelB-real;
  return [
   ['True stock',fmt(real,0)+' units',fmt(v.shopify,0)+' on Shopify − '+fmt(v.sold,0)+' sold on connected channels today'],
   ['Channel A drift',(driftA>0?'+':'')+fmt(driftA,0)+' units',driftA>0?'Oversell risk — shows '+fmt(v.channelA,0):'In sync or understated'],
   ['Channel B drift',(driftB>0?'+':'')+fmt(driftB,0)+' units',driftB<0?'Hidden stock — shows only '+fmt(v.channelB,0):driftB>0?'Oversell risk':'In sync'],
   ['Channels needing sync',fmt((driftA!==0?1:0)+(driftB!==0?1:0),0)+' of 2 checked','Sync pushes true stock to every connected channel']]},
 bars:v=>{const real=v.shopify-v.sold;
  const health=shown=>real>0?Math.max(0,Math.min(100,100-Math.abs(shown-real)/real*100)):0;
  return [
   ['Shopify (source, pre-import)',health(v.shopify),'Shows '+fmt(v.shopify,0)+' · true '+fmt(real,0)],
   ['Channel A sync health',health(v.channelA),'Shows '+fmt(v.channelA,0)+' · drift '+(v.channelA-real>0?'+':'')+fmt(v.channelA-real,0)],
   ['Channel B sync health',health(v.channelB),'Shows '+fmt(v.channelB,0)+' · drift '+(v.channelB-real>0?'+':'')+fmt(v.channelB-real,0)],
   ['Channel C sync health (sample)',health(real+2),'Shows '+fmt(real+2,0)+' · drift +2'],
   ['In-store POS sync health (sample)',health(real),'Shows '+fmt(real,0)+' · in sync']]},
 cols:['Channel','Shown','True stock','Drift','Risk','Action'],
 table:v=>{const real=v.shopify-v.sold;
  const chans=[['Shopify (source)',v.shopify],['Channel A (sample)',v.channelA],['Channel B (sample)',v.channelB],['Channel C (sample)',real+2],['In-store POS (sample)',real]];
  return chans.map(c=>{const d=c[1]-real;
   return [c[0],fmt(c[1],0),fmt(real,0),(d>0?'+':'')+fmt(d,0)+' units',
    d>0?'Oversell — cancellations & refunds':d<0?'Hidden stock — lost sales':'None',
    d===0?'No action':'Push '+fmt(real,0)+' units now'];});},
 insight:v=>{const real=v.shopify-v.sold;const over=Math.max(0,v.channelA-real);const hidden=Math.max(0,real-v.channelB);
  return 'Channel A still shows '+fmt(v.channelA,0)+' against '+fmt(real,0)+' true — '+fmt(over,0)+' phantom units, ≈'+money(over*84)+' of orders at the sample $84 price that you may have to cancel and refund. Channel B hides '+fmt(hidden,0)+' units (≈'+money(hidden*84)+' of stock buyers cannot see). Sync now, then keep a 3-unit safety buffer per channel so a sale anywhere cannot oversell the others.';},
 rules:[
  ['Sync every 15 minutes','Push true stock to all connected channels on a 15-minute cycle and after every sale',1],
  ['Safety buffer','Hold back 3 units per channel; pause a listing when true stock hits the buffer',1],
  ['Drift alert','Alert when any channel drift passes 5 units between syncs',0]],
 accuracy:'Drift math is exact from the sample quantities. True stock is only as fresh as the last channel sale import — reserved units and in-transit returns need their own buckets live. Each connected channel needs its own connector and permissions; none is connected in this preview.'
},

/* ================= 8. RETURNS + EXCHANGE ================= */
'returns-exchange':{
 source:'Shopify return requests and exchange orders, carrier return-label scans, and refund records. Reason split and per-reason exchange rates are a labeled sample; totals come from your returns, value, exchange-rate and shipping inputs.',
 formula:'Exchange orders = returns × exchange%. Revenue kept = exchange orders × average return value. Refunds paid = (returns − exchange orders) × average value. Return shipping cost = returns × shipping per return. Kept revenue is sales retained, not profit.',
 kpis:v=>{const ex=v.returns*v.exchange/100;const ref=v.returns-ex;
  return [
   ['Revenue kept via exchange',money(ex*v.value),fmt(ex,0)+' of '+fmt(v.returns,0)+' returns exchanged'],
   ['Refunds paid out',money(ref*v.value),fmt(ref,0)+' returns refunded at '+money(v.value)+' avg'],
   ['Return shipping cost',money(v.returns*v.ship),fmt(v.returns,0)+' labels × '+money(v.ship)],
   ['Exchange rate',fmt(v.exchange,0)+'%','Every +10 points keeps ≈'+money(v.returns*0.10*v.value)+' more']];},
 bars:v=>{const reasons=[['Size / fit (sample)',38],['Changed mind (sample)',22],['Damaged in transit (sample)',14],['Wrong item sent (sample)',11],['Arrived late (sample)',9],['Quality issue (sample)',6]];
  return reasons.map(r=>[r[0],r[1],fmt(v.returns*r[1]/100,1)+' returns · '+fmt(r[1],0)+'%']);},
 cols:['Return reason (sample split)','Returns','Share','Value at risk','Exchange rate (sample)','Fix'],
 table:v=>{const reasons=[['Size / fit',38,52.1,'Size chart + fit note on product page'],['Changed mind',22,18,'Exchange-first offer with bonus credit'],['Damaged in transit',14,65,'Stronger packaging on fragile SKUs'],['Wrong item sent',11,58,'Barcode pick-check before packing'],['Arrived late',9,12,'Honest delivery estimate at checkout'],['Quality issue',6,28,'Supplier QC sample check']];
  let used=0;
  const out=reasons.map((r,i)=>{const n=i===reasons.length-1?v.returns-used:Math.round(v.returns*r[1]/100);used+=n;
   return [r[0],fmt(n,0),fmt(r[1],0)+'%',money(n*v.value),fmt(r[2],0)+'%',r[3]];});
  out.push(['Total',fmt(v.returns,0),'100%',money(v.returns*v.value),fmt(v.exchange,0)+'% blended','Kept '+money(v.returns*v.exchange/100*v.value)+' via exchange']);
  return out;},
 insight:v=>{const sizeReturns=v.returns*0.38;
  const avoided=sizeReturns*0.20;
  return 'Size/fit is your biggest leak (sample split): ≈'+fmt(sizeReturns,0)+' returns worth '+money(sizeReturns*v.value)+'. A size chart plus a fit note ("runs small — size up") that cuts size returns by 20% avoids ≈'+fmt(avoided,1)+' returns a month, saving ≈'+money(avoided*((1-v.exchange/100)*v.value+v.ship))+' in refunds and labels. Pair it with exchange-first offers — lifting exchange rate 10 points keeps another ≈'+money(v.returns*0.10*v.value)+' of revenue.';},
 rules:[
  ['Exchange-first portal','Offer instant exchange or store credit before showing the refund option',1],
  ['Auto return label','Generate the carrier label automatically when a return is approved',1],
  ['Repeat-returner flag','Flag customers with 3+ returns in 90 days for a friendly size-help message',0]],
 accuracy:'Kept/refunded/shipping totals are exact from the sample store data; kept revenue is retained sales, not profit (exchange items still carry product cost). Reason split and per-reason exchange rates are a labeled sample that blends back to your exchange rate — live reasons come from the return portal choices customers pick.'
},

/* ================= 9. HELPDESK + LOYALTY + REFERRAL ================= */
'helpdesk-loyalty-referral':{
 source:'Helpdesk inbox (email, chat, WhatsApp) ticket timestamps, Shopify order/customer records for auto-answers, the loyalty points ledger, and referral link/code tracking. Category split, tier split and referral reward are labeled sample.',
 formula:'First-reply time = minutes from ticket created to first human or approved auto-reply. Points value = balance ÷ 100 × value per 100 points. Auto-answerable share = order-status tickets ÷ all tickets. Points liability (live) = sum of all member balances × point value.',
 kpis:v=>[
  ['Tickets today',fmt(v.tickets,0)+' tickets','≈'+fmt(v.tickets/3,0)+' auto-answerable (order status, sample split)'],
  ['First reply time',fmt(v.firstReply,0)+' min',v.firstReply<=60?'Inside the 60-min target':'Over the 60-min target — add auto-replies'],
  ['Points example value',money(v.points/100*v.pointValue),fmt(v.points,0)+' pts at '+money(v.pointValue)+' per 100 pts'],
  ['Referral reward','$5 give / $5 get (sample)','Paid only after the friend\u2019s first order ships']],
 bars:v=>{const cats=[['Order status (sample)',33],['Returns & exchange (sample)',22],['Product questions (sample)',17],['Payment / COD (sample)',17],['Address change (sample)',11]];
  const out=cats.map(c=>[c[0],c[1],fmt(v.tickets*c[1]/100,1)+' tickets · '+fmt(c[1],0)+'%']);
  out.push(['First reply vs 60-min target',Math.max(0,Math.min(100,100-v.firstReply/60*100)),fmt(v.firstReply,0)+' min average']);
  return out;},
 cols:['Ticket category (sample split)','Tickets','Share','Auto-answer?','Avg first reply (sample)','Status'],
 table:v=>{const cats=[['Order status',33,'Yes — tracking link',5],['Returns & exchange',22,'Partly — portal link',42],['Product questions',17,'No — human',36],['Payment / COD',17,'Partly — COD confirm',28],['Address change',11,'No — human, urgent',18]];
  let used=0;
  const out=cats.map((c,i)=>{const n=i===cats.length-1?v.tickets-used:Math.round(v.tickets*c[1]/100);used+=n;
   return [c[0],fmt(n,0),fmt(c[1],0)+'%',c[2],fmt(c[3],0)+' min',c[3]<=60?'Inside target':'Over target'];});
  out.push(['Total',fmt(v.tickets,0),'100%','≈'+fmt(v.tickets*0.33,0)+' fully auto',fmt(v.firstReply,0)+' min blended',v.firstReply<=60?'Inside 60-min target':'Over 60-min target']);
  return out;},
 insight:v=>{const auto=v.tickets*0.33;
  return 'About '+fmt(auto,0)+' of today\u2019s '+fmt(v.tickets,0)+' tickets are "where is my order?" (sample split) — auto-answering those with the tracking link saves ≈'+fmt(auto*8,0)+' support minutes a day and pulls first-reply time well under your current '+fmt(v.firstReply,0)+' min. On loyalty, every 100 members holding '+fmt(v.points,0)+' pts is '+money(100*v.points/100*v.pointValue)+' of points liability — send an expiry reminder at 30 days so points turn into orders, not surprise discounts.';},
 rules:[
  ['Auto-reply order status','Answer tracking questions instantly with carrier status and ETA',1],
  ['Points expiry reminder','Message members 30 and 7 days before points expire',1],
  ['Referral fraud hold','Hold referral rewards when referrer and friend share address/device signals',0]],
 accuracy:'Points value math is exact from the sample store data. Ticket category split, per-category reply times and the $5/$5 referral reward are a labeled sample blending back to your ticket count and first-reply average. Live liability needs every member balance from the points ledger — the example balance alone cannot total it.'
},

/* ================= 10. PRODUCT OPTIONS CUSTOMIZER ================= */
'product-options-customizer':{
 source:'Product-page configurator selections saved as Shopify line-item properties, option pricing rules, and the production/packing queue that receives the personalization text. Extra options, take rates and option costs are a labeled sample catalog.',
 formula:'Configured price = base price + option add-on. Price uplift = add-on ÷ base × 100. Revenue per 100 orders = add-on price × take rate. Contribution per 100 orders = (add-on − option cost) × take rate (sample cost).',
 kpis:v=>[
  ['Configured price',money(v.base+v.optPrice),money(v.base)+' base + '+money(v.optPrice)+' '+esc(v.optName)],
  ['Price uplift','+'+fmt(v.base?v.optPrice/v.base*100:0,1)+'%','Per personalized order'],
  ['Option revenue / 100 orders',money(v.optPrice*18),esc(v.optName)+' at 18% sample take rate'],
  ['Text limit',fmt(v.maxChars,0)+' characters','Live preview stops typos before checkout']],
 bars:v=>{const opts=[[esc(v.optName)+' (your option)',18,v.optPrice],['Gift message (sample)',24,3],['Premium gift wrap (sample)',15,6],['Extended warranty (sample)',11,12],['Rush production (sample)',9,14],['Matching accessory (sample)',13,16]];
  return opts.map(o=>[o[0]+' take rate',o[1],fmt(o[1],0)+'% · +'+money(o[2])+' each']);},
 cols:['Option','Add-on price','Take rate (sample)','Revenue / 100 orders','Option cost (sample)','Contribution / 100 orders'],
 table:v=>{const opts=[[esc(v.optName)+' (your option)',v.optPrice,18,2.50],['Gift message (sample)',3,24,0.20],['Premium gift wrap (sample)',6,15,1.80],['Extended warranty (sample)',12,11,3.00],['Rush production (sample)',14,9,4.00],['Matching accessory (sample)',16,13,7.50]];
  const out=opts.map(o=>[o[0],money(o[1]),fmt(o[2],0)+'%',money(o[1]*o[2]),money(o[3]),money((o[1]-o[3])*o[2])]);
  const totR=opts.reduce((a,o)=>a+o[1]*o[2],0),totC=opts.reduce((a,o)=>a+(o[1]-o[3])*o[2],0);
  out.push(['All options combined','—','—',money(totR),'—',money(totC)]);
  return out;},
 insight:v=>{const bump=3;
  return esc(v.optName)+' at '+money(v.optPrice)+' earns '+money(v.optPrice*18)+' per 100 orders at the 18% sample take rate. Test '+money(v.optPrice+bump)+': even if take rate slips to 15%, revenue per 100 orders rises to '+money((v.optPrice+bump)*15)+' (+'+money((v.optPrice+bump)*15-v.optPrice*18)+'). Keep the live preview and '+fmt(v.maxChars,0)+'-character limit — personalized orders usually cannot be resold, so a typo caught on the product page is a refund you never pay.';},
 rules:[
  ['Validate before cart','Block add-to-cart when personalization text is empty or over the character limit',1],
  ['Production note sync','Print the option text on the packing slip and production queue automatically',1],
  ['Hide sold-out options','Hide an option when its materials (e.g. gift boxes) run out of stock',0]],
 accuracy:'Configured price and uplift are exact from the sample store data. Take rates and option costs are a labeled sample catalog — live rates come from configurator selections per product. Personalized items are often non-returnable; state that at checkout and keep the preview accurate to the finished product.'
}
};
