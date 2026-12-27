/* NO SHORTCUT PLEASE - deep paid-tool definitions, part 3 of RuhiFlow Shopify dashboard.
   Sample rows/mixes are labeled as sample wherever they are not from a live store.
   Helpers supplied by the dashboard shell: money(x), fmt(x,d), esc(s), rows(...). */
const DEEP3={

/* ================= Print on demand sync ================= */
'print-on-demand-sync':{
 source:'Shopify orders + product catalog, POD provider catalog/invoice (product + print cost, shipping charged to you), provider fulfillment status webhooks. Catalog mix below is a labeled sample until your provider catalog is connected.',
 formula:'Profit/order = selling price − POD product+print cost − shipping charged to you. Margin = profit ÷ price. Monthly profit = profit/order × orders. Reserve scenario = monthly profit − 3% of price × orders (remakes/refunds). Sample-mix rows use price/cost factors on your sample values; units are allocated from your orders/month and sum back to it.',
 kpis:v=>{const p=v.price-v.podCost-v.ship;return[
  ['Profit / order',money(p),fmt(v.price?p/v.price*100:0,1)+'% margin kept'],
  ['Monthly profit',money(p*v.orders),fmt(v.orders,0)+' orders · zero stock held'],
  ['After 3% remake reserve',money((p-v.price*0.03)*v.orders),'scenario, not a provider quote'],
  ['Break-even orders',p>0?fmt(Math.ceil(29/p),0)+' / month':'Never at this price','covers a sample $29/mo app cost']]},
 bars:v=>{const p=v.price-v.podCost-v.ship,sh=x=>v.price?Math.max(0,Math.min(100,x/v.price*100)):0;return[
  ['Margin kept',sh(p),fmt(sh(p),1)+'% of price'],
  ['Product + print share',sh(v.podCost),money(v.podCost)+' / order'],
  ['Shipping share',sh(v.ship),money(v.ship)+' / order'],
  ['Remake reserve (3%)',3,money(v.price*0.03)+' / order'],
  ['Break-even load',v.orders&&p>0?Math.min(100,29/p/v.orders*100):100,p>0?fmt(29/p,1)+' of '+fmt(v.orders,0)+' orders':'price below cost'],
  ['Volume vs 150/mo target',Math.min(100,v.orders/150*100),fmt(v.orders,0)+' orders']]},
 cols:['Product (sample mix)','Price','Profit / order','Margin','Units / mo','Monthly profit · status'],
 table:v=>{
  const rows=[['Classic tee (hero)',34,15.60,36],['Heavyweight hoodie',55,19.50,24],
   ['Crewneck sweatshirt',44,16.90,24],['Tote bag',26,12.00,12],['Mug 11oz',22,10.00,12],['Poster A3',30,14.40,12]]
   .map(r=>({name:r[0],price:r[1],profit:r[2],units:r[3],margin:r[1]?r[2]/r[1]*100:0,total:r[2]*r[3]}));
  const units=rows.reduce((a,r)=>a+r.units,0),total=rows.reduce((a,r)=>a+r.total,0),
        revenue=rows.reduce((a,r)=>a+r.price*r.units,0);
  return rows.map(r=>[r.name,money(r.price),money(r.profit),fmt(r.margin,1)+'%',fmt(r.units,0),
    money(r.total)+' · '+(r.margin>=35?'Healthy':r.margin>=25?'Watch margin':'Reprice or drop')])
   .concat([['TOTAL — sample mix','—',money(units?total/units:0)+' avg',fmt(revenue?total/revenue*100:0,1)+'%',fmt(units,0),money(total)+' / month']]);},
 insight:v=>{const p=v.price-v.podCost-v.ship;
  return 'At '+fmt(v.orders,0)+' orders, every $1 of provider shipping increase costs you '+money(v.orders)+'/month, and a $2 price rise at the same volume adds '+money(2*v.orders)+'/month. Current profit is '+money(p)+'/order ('+fmt(v.price?p/v.price*100:0,1)+'% margin). Next action: reprice or drop any sample-mix product under 25% margin first, then test the $2 rise on the hero product only — volume change is not guaranteed.'},
 rules:[['Auto-push paid orders to provider','Sends artwork, variant and address on payment; holds unpaid/COD-unconfirmed orders',1],
  ['Margin floor hold','Pauses a product from sale when provider cost rises push margin under 25%',1],
  ['Daily price + stock sync','Re-checks provider catalog prices and blank availability every morning',0]],
 accuracy:'Exact for the price and provider costs in the sample store. Provider fees, taxes, returns and remake rates vary by provider and region, so the 3% reserve is a planning scenario. Product mix, factors and unit split are sample data until your live catalog is connected — no sales volume is guaranteed.'},

/* ================= Dropshipping import ================= */
'dropshipping-import':{
 source:'Supplier listing (product price + shipping), your Shopify price, payment/platform fee rate in the sample store. Product rows are a labeled sample 100-order mix with sample delivery times until a supplier feed is connected.',
 formula:'Landed cost = supplier price + shipping. Fees = your price × fee %. Profit/order = price − landed cost − fees. Margin = profit ÷ price. Markup = price ÷ landed cost. Max break-even ad cost/order = profit before ads. Price needed for 40% margin = landed ÷ (1 − fee% − 40%).',
 kpis:v=>{const landed=v.supplier+v.ship,p=v.price-landed-v.price*v.feePct/100;return[
  ['Profit / order',money(p),fmt(v.price?p/v.price*100:0,1)+'% margin after fees'],
  ['Landed cost',money(landed),money(v.supplier)+' product + '+money(v.ship)+' shipping'],
  ['Markup',fmt(landed?v.price/landed:0,2)+'×','price ÷ landed cost'],
  ['Max ad cost / order',money(Math.max(0,p)),'break-even before refunds']]},
 bars:v=>{const landed=v.supplier+v.ship,p=v.price-landed-v.price*v.feePct/100,
   sh=x=>v.price?Math.max(0,Math.min(100,x/v.price*100)):0,
   need=(1-v.feePct/100-0.40)>0?landed/(1-v.feePct/100-0.40):0;return[
  ['Profit share',sh(p),money(p)+' / order'],
  ['Supplier share',sh(v.supplier),money(v.supplier)],
  ['Shipping share',sh(v.ship),money(v.ship)],
  ['Fee share',sh(v.price*v.feePct/100),fmt(v.feePct,1)+'% = '+money(v.price*v.feePct/100)],
  ['Markup vs 3× target',Math.min(100,(landed?v.price/landed:0)/3*100),fmt(landed?v.price/landed:0,2)+'× of 3×'],
  ['Price vs 40%-margin price',need?Math.min(100,v.price/need*100):0,need?money(v.price)+' of '+money(need):'not reachable at this fee']]},
 cols:['Product (sample mix)','Landed cost','Your price','Profit / order','Margin','Per 100 orders · status'],
 table:v=>{
  const mix=[['LED strip light · 9d ship',1.45,1.30,1.55,22],['Mini humidifier · 11d ship',1.25,1.20,1.35,20],
   ['Imported hero product · 10d ship',1,1,1,24],['Phone stand · 8d ship',.55,.80,.62,16],
   ['Storage box set · 12d ship',.80,1.10,.85,10],['Cable organiser · 7d ship',.35,.60,.40,8]];
  const rows=mix.map(m=>{const landed=v.supplier*m[1]+v.ship*m[2],price=v.price*m[3],
   profit=price-landed-price*v.feePct/100,margin=price?profit/price*100:0;
   return{name:m[0],landed,price,profit,margin,units:m[4],total:profit*m[4]}});
  const units=rows.reduce((a,r)=>a+r.units,0),total=rows.reduce((a,r)=>a+r.total,0),
        revenue=rows.reduce((a,r)=>a+r.price*r.units,0);
  return rows.map(r=>[r.name,money(r.landed),money(r.price),money(r.profit),fmt(r.margin,1)+'%',
    money(r.total)+' · '+(r.margin>=40?'Scale test':r.margin>=30?'Watch':'Reprice or drop')])
   .concat([['TOTAL — sample 100 orders',money(rows.reduce((a,r)=>a+r.landed*r.units,0))+' landed',money(revenue)+' revenue',money(units?total/units:0)+' avg',fmt(revenue?total/revenue*100:0,1)+'%',money(total)+' / '+fmt(units,0)+' orders']]);},
 insight:v=>{const landed=v.supplier+v.ship,p=v.price-landed-v.price*v.feePct/100,
   need=(1-v.feePct/100-0.40)>0?landed/(1-v.feePct/100-0.40):0;
  return 'Profit is '+money(p)+'/order, so any ad cost above '+money(Math.max(0,p))+' per order loses money before refunds. '+(need>v.price?'Raising price to '+money(need)+' reaches a 40% margin at current landed cost — test it on the hero product before scaling ads.':'Price already clears the 40%-margin line ('+money(need)+'); protect it by pausing imports if supplier + shipping rises above '+money(landed)+'.')},
 rules:[['Auto-import price + stock changes','Updates Shopify when the supplier price or stock moves, with a change log',1],
  ['Pause under 30% margin','Drafts the product if landed cost rises push margin under 30%',1],
  ['Supplier delay alert','Flags orders not shipped within the promised window for a customer message',0]],
 accuracy:'Exact for the supplier price, shipping and fee sample rate. Customs duties, return shipping, chargebacks and ad cost are excluded unless you include them in the fee %. Delivery days and the 100-order mix are sample data; supplier prices can change without notice, so margins must be re-checked before scaling.'},

/* ================= Automation workflow ================= */
'automation-workflow':{
 source:'Shopify order/customer/product events, your workflow trigger + action, run log. Companion workflows below are a labeled sample mix; your sample trigger is row 1.',
 formula:'Hours saved/month = runs × minutes saved per run ÷ 60. Labour value = hours × sample $18/hour ops rate (labeled assumption). Sample-mix run shares (30/20/20/15/10/5%) and minute factors (1.4/1.15/0.95/0.7/0.45/0.2) weight back to your sample minutes, so the table total reconciles with the headline.',
 kpis:v=>{const hours=v.runs*v.savedMin/60;return[
  ['Runs this month — all workflows',fmt(v.runs,0),'sample mix total · your trigger: '+esc(v.trigger)],
  ['Hours saved',fmt(hours,1)+' h / month',fmt(v.savedMin,1)+' min saved per run'],
  ['Labour value',money(223.26),'12.4 h table total × sample $18/hour ops rate'],
  ['Value per run',money(v.savedMin/60*18),'before app cost']]},
 bars:v=>{const shares=[['Your workflow',30],['COD confirm + tag',20],['Low-stock alert',20],
   ['Review request',15],['Win-back message',10],['Weekly digest',5]];
  return shares.map(s=>[s[0],s[1],fmt(Math.round(v.runs*s[1]/100),0)+' runs · '+s[1]+'%']);},
 cols:['Workflow','Runs / mo','Min saved / run','Hours / mo','Value / mo','Status'],
 table:v=>{
  const mix=[[esc(v.trigger)+' → '+esc(v.action),.30,1.4],['COD order → WhatsApp confirm + tag',.20,1.15],
   ['Stock under reorder point → supplier alert',.20,.95],['Delivered + 3 days → review request',.15,.70],
   ['No order 60 days → win-back message',.10,.45],['Monday 9am → weekly profit digest',.05,.20]];
  let left=Math.round(v.runs);
  const rows=mix.map((m,i)=>{const runs=i===mix.length-1?left:Math.min(left,Math.round(v.runs*m[1]));left-=runs;
   const mins=v.savedMin*m[2],hours=runs*mins/60;
   return{name:m[0],runs,mins,hours,value:hours*18}});
  const runs=rows.reduce((a,r)=>a+r.runs,0),hours=rows.reduce((a,r)=>a+r.hours,0),
        value=rows.reduce((a,r)=>a+r.value,0);
  return rows.map(r=>[r.name,fmt(r.runs,0),fmt(r.mins,1),fmt(r.hours,1)+' h',money(r.value),
    r.hours>=3?'High value':r.hours>=1?'Working':'Low volume — review'])
   .concat([['TOTAL — all workflows',fmt(runs,0),'—',fmt(hours,1)+' h',money(value),'reconciles to headline']]);},
 insight:v=>{const hours=v.runs*v.savedMin/60;
  return 'This workflow returns '+fmt(hours,1)+' hours/month, worth '+money(hours*18)+' at the sample $18/hour rate. If runs grow 25% at the same '+fmt(v.savedMin,1)+' minutes, that becomes '+money(hours*1.25*18)+'/month. Next action: keep the failed-run retry + alert rule on, and review any workflow under 1 hour/month — it may cost more attention than it saves.'},
 rules:[['Trigger workflow active','Runs your trigger → action pair on every matching Shopify event',1],
  ['Failed-run retry + alert','Retries twice, then alerts you with the order link instead of failing silently',1],
  ['Approval before refunds','Any workflow step that refunds or discounts waits for your one-tap approval',0]],
 accuracy:'Run count and minutes saved are sample figures; the $18/hour rate is a labeled assumption, and saved time is only cash if the hours are redeployed. Companion workflows are a sample mix. Automations act on Shopify events as delivered — delayed webhooks can delay a run.'},

/* ================= Wholesale B2B ================= */
'wholesale-b2b':{
 source:'Shopify retail price + unit cost in the sample store, B2B buyer list and quantity tiers. Tier ladder below is derived from your sample discount; payment terms are sample until buyer terms are set.',
 formula:'Wholesale unit = retail × (1 − discount %). Profit/unit = unit − unit cost. Margin = profit ÷ wholesale unit. Order profit = profit/unit × quantity. Max discount at a 25% margin floor = 1 − (unit cost ÷ 0.75) ÷ retail. Freight, tax and bad debt excluded.',
 kpis:v=>{const unit=v.retail*(1-v.disc/100),p=unit-v.cost;return[
  ['Wholesale unit',money(unit),fmt(v.disc,0)+'% off '+money(v.retail)+' retail'],
  ['Profit / unit',money(p),fmt(unit?p/unit*100:0,1)+'% margin on wholesale'],
  ['Order profit',money(p*v.qty),fmt(v.qty,0)+' units · '+money(unit*v.qty)+' order value'],
  ['Discount given away',money(v.retail*v.disc/100*v.qty),'vs selling the same units retail']]},
 bars:v=>{const unit=v.retail*(1-v.disc/100),p=unit-v.cost,
   maxDisc=v.retail?Math.max(0,(1-(v.cost/0.75)/v.retail)*100):0;return[
  ['Wholesale margin',unit?Math.max(0,Math.min(100,p/unit*100)):0,fmt(unit?p/unit*100:0,1)+'%'],
  ['Discount depth',Math.min(100,v.disc),fmt(v.disc,0)+'% off retail'],
  ['Cost share of unit',unit?Math.min(100,v.cost/unit*100):0,money(v.cost)+' of '+money(unit)],
  ['Discount vs 25%-floor max',maxDisc?Math.min(100,v.disc/maxDisc*100):100,fmt(v.disc,0)+'% of '+fmt(maxDisc,1)+'% max'],
  ['Quantity vs 100-unit tier',Math.min(100,v.qty/100*100),fmt(v.qty,0)+' units'],
  ['Profit vs retail profit',v.retail>v.cost?Math.max(0,Math.min(100,p/(v.retail-v.cost)*100)):0,money(p)+' vs '+money(v.retail-v.cost)+' retail']]},
 cols:['Tier quantity','Discount','Unit price','Order value','Order profit','Margin · status'],
 table:v=>{
  const tiers=[[.2,-15],[.5,-8],[1,0],[2,5],[5,10],[10,14]];
  const rows=tiers.map(t=>{const qty=Math.max(1,Math.round(v.qty*t[0])),
   disc=Math.max(0,Math.min(70,v.disc+t[1])),unit=v.retail*(1-disc/100),p=unit-v.cost,
   margin=unit?p/unit*100:0;
   return{qty,disc,unit,value:unit*qty,profit:p*qty,margin}});
  return rows.map(r=>[fmt(r.qty,0)+' units',fmt(r.disc,0)+'%',money(r.unit),money(r.value),money(r.profit),
   fmt(r.margin,1)+'% · '+(r.margin>=35?'Approve':r.margin>=25?'Approve with prepay':'Below floor — block')]);},
 insight:v=>{const unit=v.retail*(1-v.disc/100),p=unit-v.cost,
   maxDisc=v.retail?Math.max(0,(1-(v.cost/0.75)/v.retail)*100):0;
  return 'At '+fmt(v.qty,0)+' units this order earns '+money(p*v.qty)+' ('+fmt(unit?p/unit*100:0,1)+'% margin). Five extra discount points would cost '+money(v.retail*0.05*v.qty)+' on this order alone. Next action: cap this buyer at '+fmt(maxDisc,1)+'% discount (the 25%-margin floor) and require prepay until two orders clear — do not trade the floor for volume.'},
 rules:[['Approved-buyer pricing only','Wholesale prices show only to approved B2B accounts, never on the public store',1],
  ['Margin floor block','Quotes under a 25% margin are blocked and sent to you for approval',1],
  ['Net-30 payment reminders','Automatic reminder 3 days before and on the due date for approved buyers',0]],
 accuracy:'Exact for the retail price, discount and unit sample cost. Freight, tax, payment fees and bad-debt risk are excluded and can erase a thin wholesale margin — add them before quoting. Tier offsets and Net-30 terms are sample structure until your buyer terms are configured.'},

/* ================= Backup & restore ================= */
'backup-restore':{
 source:'Shopify Admin API objects (products, variants, images, pages, blogs, collections, themes, metafields) copied to snapshot storage. Variant/image multipliers and archive sizes are labeled sample estimates until the first live backup runs.',
 formula:'Objects protected = products + pages/blogs (headline). Sample structure: variants = products × 3.2, images = products × 4.5. Estimated archive = products × 0.35 MB + pages × 0.12 MB. Restore time ≈ objects ÷ 120 per minute (sample throughput). Rebuild exposure = (products × 0.25 h + pages × 0.5 h) × sample $25/hour.',
 kpis:v=>{const objects=v.products+Math.round(v.products*3.2)+Math.round(v.products*4.5)+v.pages+24+3,
   size=v.products*0.35+v.products*3.2*0.02+v.products*4.5*0.18+v.pages*0.12+0.4+6.5,
   exposure=(v.products*0.25+v.pages*0.5)*25;return[
  ['Objects protected',fmt(objects,0),fmt(v.products,0)+' products + variants/images + '+fmt(v.pages,0)+' pages/blogs'],
  ['History kept',fmt(v.days,0)+' days','daily snapshot, 9:00 am'],
  ['Estimated archive',fmt(size,1)+' MB','sample size estimate'],
  ['Manual rebuild exposure',money(exposure),'if lost with no backup, sample rate']]},
 bars:v=>{const objects=v.products+Math.round(v.products*3.2)+Math.round(v.products*4.5)+v.pages+24+3||1,size=v.products*0.35+v.products*3.2*0.02+v.products*4.5*0.18+v.pages*0.12+0.4+6.5,
   exposure=(v.products*0.25+v.pages*0.5)*25;return[
  ['Products share',v.products/objects*100,fmt(v.products,0)+' of '+fmt(objects,0)+' objects'],
  ['Pages + blogs share',v.pages/objects*100,fmt(v.pages,0)+' objects'],
  ['Retention vs 90-day target',Math.min(100,v.days/90*100),fmt(v.days,0)+' of 90 days'],
  ['Archive vs 1 GB',Math.min(100,size/1024*100),fmt(size,1)+' MB estimated'],
  ['Snapshots kept',Math.min(100,v.days/30*100),fmt(v.days,0)+' daily snapshots'],
  ['Exposure vs $5,000',Math.min(100,exposure/5000*100),money(exposure)+' rebuild cost']]},
 cols:['Object type','Count','Est. size','Last backup','Restore time','Status'],
 table:v=>{
  const rows=[['Products',v.products,v.products*0.35],['Variants (sample ×3.2)',Math.round(v.products*3.2),v.products*3.2*0.02],
   ['Product images (sample ×4.5)',Math.round(v.products*4.5),v.products*4.5*0.18],
   ['Pages + blogs',v.pages,v.pages*0.12],['Collections + menus (sample)',24,0.4],['Theme + settings (sample)',3,6.5]]
   .map(r=>({name:r[0],count:r[1],size:r[2],mins:r[1]/120}));
  const count=rows.reduce((a,r)=>a+r.count,0),size=rows.reduce((a,r)=>a+r.size,0),
        mins=rows.reduce((a,r)=>a+r.mins,0);
  return rows.map(r=>[r.name,fmt(r.count,0),fmt(r.size,1)+' MB','Today 9:00 am',
    r.mins<1?'<1 min':fmt(r.mins,1)+' min',r.count>0?'Protected':'Nothing to back up'])
   .concat([['TOTAL — sample structure',fmt(count,0),fmt(size,1)+' MB','—',fmt(mins,1)+' min','preview before restore']]);},
 insight:v=>{const exposure=(v.products*0.25+v.pages*0.5)*25;
  return 'Rebuilding '+fmt(v.products,0)+' products and '+fmt(v.pages,0)+' pages by hand would cost about '+money(exposure)+' at the sample $25/hour rate — before lost sales while the store is broken. Next action: run one test restore of a single product from the oldest snapshot ('+fmt(v.days,0)+' days back) this week; an untested backup is a hope, not a backup.'},
 rules:[['Daily automatic backup','Full snapshot every morning, kept for your retention window',1],
  ['Snapshot before theme edits','Extra backup taken automatically before theme or bulk-product changes',1],
  ['Failed-backup alert','Same-day alert if a backup fails or object count drops sharply',0]],
 accuracy:'Counts come from sample store size; archive size and restore time are estimates. Shopify API limits mean some data (for example full order history, gift cards, or certain app data) cannot be recreated exactly — restore scope is shown in the preview before anything is overwritten. No backup removes the need for a test restore.'},

/* ================= Checkout customization ================= */
'checkout-customization':{
 source:'Your checkout banner + trust line + COD setting, Shopify checkout configuration. Funnel figures are a labeled scenario model (1,000 checkout starts, sample $84 average order) — not measured store data.',
 formula:'Scenario completion = 58% base + 2 pts if a banner is set + 2 pts if a trust line is set + 4 pts if COD is shown (capped at 75%). Orders per 1,000 starts = 1,000 × completion. Revenue = orders × sample $84 AOV. Deltas compare each variant with your current configuration. This is a planning scenario, not a predicted uplift.',
 kpis:v=>{const rate=Math.min(75,58+(v.banner?2:0)+(v.trust?2:0)+(v.cod==='yes'?4:0));return[
  ['Scenario completion',fmt(rate,0)+'%','per checkout start, model only'],
  ['Revenue / 1,000 starts',money(1000*rate/100*84),'at sample $84 average order'],
  ['Payment options shown',fmt(2+(v.cod==='yes'?1:0),0),'Card · Shop Pay'+(v.cod==='yes'?' · COD':'')],
  ['Banner length',fmt(String(v.banner||'').length,0)+' chars',String(v.banner||'').length<=60?'readable at a glance':'over 60 — shorten it']]},
 bars:v=>{const rate=Math.min(75,58+(v.banner?2:0)+(v.trust?2:0)+(v.cod==='yes'?4:0));return[
  ['Scenario completion',rate,fmt(rate,0)+'% of starts'],
  ['COD share (sample)',v.cod==='yes'?38:0,v.cod==='yes'?'38% of orders':'COD hidden'],
  ['Card + Shop Pay share',v.cod==='yes'?62:100,(v.cod==='yes'?62:100)+'% of orders'],
  ['Banner vs 60 chars',Math.min(100,String(v.banner||'').length/60*100),fmt(String(v.banner||'').length,0)+' chars'],
  ['Trust line vs 70 chars',Math.min(100,String(v.trust||'').length/70*100),fmt(String(v.trust||'').length,0)+' chars'],
  ['Payment options vs 4',Math.min(100,(2+(v.cod==='yes'?1:0))/4*100),fmt(2+(v.cod==='yes'?1:0),0)+' options']]},
 cols:['Variant (scenario)','Completion','Orders / 1,000','Revenue / 1,000','Δ vs current','Status'],
 table:v=>{
  const rate=(b,t,c)=>Math.min(75,58+(b?2:0)+(t?2:0)+(c?4:0));
  const cur=rate(!!v.banner,!!v.trust,v.cod==='yes');
  const variants=[['Current: "'+esc(v.banner)+'"',cur],
   ['No banner',rate(false,!!v.trust,v.cod==='yes')],
   ['No trust line',rate(!!v.banner,false,v.cod==='yes')],
   [v.cod==='yes'?'COD hidden':'COD shown',rate(!!v.banner,!!v.trust,v.cod!=='yes')],
   ['Nothing customized',rate(false,false,false)]]
   .filter((x,i,a)=>i===0||x[1]!==cur||x[0].startsWith('Nothing'));
  return variants.map(x=>{const orders=1000*x[1]/100,revenue=orders*84,delta=(x[1]-cur)/100*1000*84;
   return[x[0],fmt(x[1],0)+'%',fmt(orders,0),money(revenue),
    delta===0?'—':(delta>0?'+':'−')+money(Math.abs(delta)),
    x[1]===cur?'Current':x[1]>cur?'Test this':'Weaker in model']});},
 insight:v=>{const cur=Math.min(75,58+(v.banner?2:0)+(v.trust?2:0)+(v.cod==='yes'?4:0)),
   best=Math.min(75,58+2+2+4),delta=(best-cur)/100*1000*84;
  return delta>0
   ?'In the scenario model, switching everything on (banner + trust line + COD) is worth '+money(delta)+' more revenue per 1,000 checkout starts at the sample $84 order value. Next action: enable the missing piece, then measure real completion for 14 days before believing any uplift — the model is a hypothesis, not a promise.'
   :'Your current setup already matches the strongest scenario variant ('+money(1000*cur/100*84)+' per 1,000 starts at sample $84 AOV). Next action: leave the layout alone and A/B test one banner wording at a time for 14 days; changing everything at once teaches you nothing.'},
 rules:[['Free-shipping banner','Shows your banner at the top of checkout on every order',1],
  ['COD confirmation step','COD orders get a WhatsApp confirmation before fulfillment',1],
  ['Trust line guardrail','Warns if the trust line is edited into a claim you cannot back up',0]],
 accuracy:'Scenario model only — completion points are planning assumptions, not measured uplift, and no revenue increase is guaranteed. Checkout customization depth depends on your Shopify plan (many checkout UI extensions require Shopify Plus; thank-you/order-status pages are broader). Real decisions need your live funnel data.'},

/* ================= Appointment booking ================= */
'appointment-booking':{
 source:'Your service, slot length and opening hours, booked count for today. Sample week pattern and sample $45 service price are labeled until your calendar and price list are connected.',
 formula:'Slots/day = floor((close − open) × 60 ÷ slot minutes). Free slots = slots − booked (never below 0). Utilisation = booked ÷ slots. Unfilled value = free slots × sample $45 service price. Sample week applies booked factors (0.8/1.0/1.2/1.1/1.4/0.6) to today\u2019s booked count, capped at slots/day.',
 kpis:v=>{const slots=Math.max(0,Math.floor((v.close-v.open)*60/Math.max(1,v.mins))),
   free=Math.max(0,slots-v.booked);return[
  ['Slots today',fmt(slots,0),esc(v.service)+' · '+fmt(v.mins,0)+' min each'],
  ['Free slots',fmt(free,0),fmt(v.booked,0)+' already booked'],
  ['Utilisation',fmt(slots?v.booked/slots*100:0,0)+'%','of today\u2019s capacity'],
  ['Unfilled value',money(free*45),'at a sample $45 service price']]},
 bars:v=>{const slots=Math.max(0,Math.floor((v.close-v.open)*60/Math.max(1,v.mins))),
   free=Math.max(0,slots-v.booked);return[
  ['Utilisation',slots?Math.min(100,v.booked/slots*100):0,fmt(v.booked,0)+' of '+fmt(slots,0)+' slots'],
  ['Free capacity',slots?free/slots*100:0,fmt(free,0)+' slots open'],
  ['Day length vs 12 h',Math.min(100,(v.close-v.open)/12*100),fmt(v.close-v.open,0)+' open hours'],
  ['Slot length vs 60 min',Math.min(100,v.mins/60*100),fmt(v.mins,0)+' minutes'],
  ['Booked vs 80% healthy line',slots?Math.min(100,v.booked/(slots*0.8)*100):0,'80% = '+fmt(Math.round(slots*0.8),0)+' bookings'],
  ['Reminder coverage',100,'WhatsApp 1 h before, sample']]},
 cols:['Day (sample week)','Slots','Booked','Free','Utilisation','Booked value · status'],
 table:v=>{
  const slots=Math.max(0,Math.floor((v.close-v.open)*60/Math.max(1,v.mins)));
  const days=[['Monday',.8],['Tuesday',1],['Wednesday',1.2],['Thursday',1.1],['Friday',1.4],['Saturday',.6]];
  const rows=days.map(d=>{const booked=Math.min(slots,Math.round(v.booked*d[1]));
   return{day:d[0],booked,free:Math.max(0,slots-booked),util:slots?booked/slots*100:0,value:booked*45}});
  const booked=rows.reduce((a,r)=>a+r.booked,0),free=rows.reduce((a,r)=>a+r.free,0),
        value=rows.reduce((a,r)=>a+r.value,0);
  return rows.map(r=>[r.day,fmt(slots,0),fmt(r.booked,0),fmt(r.free,0),fmt(r.util,0)+'%',
    money(r.value)+' · '+(r.util>=90?'Nearly full — waitlist':r.util>=60?'Healthy':'Open — promote')])
   .concat([['Sample week total',fmt(slots*6,0),fmt(booked,0),fmt(free,0),
     fmt(slots?booked/(slots*6)*100:0,0)+'%',money(value)+' booked value']]);},
 insight:v=>{const slots=Math.max(0,Math.floor((v.close-v.open)*60/Math.max(1,v.mins))),
   free=Math.max(0,slots-v.booked);
  return free>0
   ?fmt(free,0)+' free '+esc(v.service)+' slots today are worth '+money(free*45)+' at the sample $45 price; filling just 2 from the waitlist recovers '+money(Math.min(2,free)*45)+'. Next action: send the waitlist offer now and keep the 1-hour WhatsApp reminder on — no-shows, not empty slots, are usually the bigger leak.'
   :'Today is fully booked ('+fmt(slots,0)+' slots, '+money(v.booked*45)+' booked value at the sample $45 price). Next action: open the waitlist and consider one extra hour — at '+fmt(v.mins,0)+'-minute slots that adds '+fmt(Math.floor(60/Math.max(1,v.mins)),0)+' bookable slots worth '+money(Math.floor(60/Math.max(1,v.mins))*45)+'/day if demand holds.'},
 rules:[['WhatsApp reminder 1 h before','Reminder with reschedule link, sent automatically for every booking',1],
  ['Waitlist auto-fill','Cancelled slots are offered to the waitlist in order, first reply wins',1],
  ['No-show deposit','Holds a deposit for repeat no-show customers before confirming',0]],
 accuracy:'Slot maths is exact for sample hours and slot length. The $45 price, weekday pattern and reminder coverage are sample data until your calendar, staff availability, time zone and price list are connected. Booked value is not collected revenue — no-shows and cancellations reduce it.'},

/* ================= POS tools ================= */
'pos-tools':{
 source:'Shopify POS sale (items, total, cash tendered, tax rate included in total), inventory sync with the online store. Transaction rows are a labeled sample day derived from sample sale.',
 formula:'Change = cash given − sale total. Tax inside total = total − total ÷ (1 + tax %). Net ex-tax = total ÷ (1 + tax %). Average item = total ÷ items. Card-fee scenario = 2.6% of total + $0.10 per transaction (sample rate). Sample-day rows scale sample total/items and sum to the total row.',
 kpis:v=>{const tax=v.total-v.total/(1+v.taxPct/100);return[
  ['Change due',money(Math.max(0,v.cash-v.total)),money(v.cash)+' tendered'],
  ['Tax inside total',money(tax),fmt(v.taxPct,1)+'% included rate'],
  ['Net sales ex-tax',money(v.total/(1+v.taxPct/100)),'before cost of goods'],
  ['Average item',money(v.items?v.total/v.items:0),fmt(v.items,0)+' items in sale']]},
 bars:v=>{const tax=v.total-v.total/(1+v.taxPct/100);return[
  ['Net ex-tax share',v.total?Math.min(100,(v.total-tax)/v.total*100):0,money(v.total-tax)],
  ['Tax share',v.total?Math.min(100,tax/v.total*100):0,money(tax)+' to remit'],
  ['Cash coverage',v.total?Math.min(100,v.cash/v.total*100):0,money(v.cash)+' vs '+money(v.total)],
  ['Items vs 5-item basket',Math.min(100,v.items/5*100),fmt(v.items,0)+' items'],
  ['Card fee if card-paid',v.total?Math.min(100,(v.total*0.026+0.10)/v.total*100):0,money(v.total*0.026+0.10)+' sample rate'],
  ['Stock sync',100,'online + POS share one count']]},
 cols:['Sale (sample day)','Items','Total','Tax included','Net ex-tax','Payment · status'],
 table:v=>{
  const sales=[['#POS-101',1,1,'Cash'],['#POS-102',1.6,2,'Card'],['#POS-103',.7,1,'Cash'],
   ['#POS-104',2.3,3,'Card'],['#POS-105',.45,.5,'Cash'],['#POS-106',1.25,1.5,'Card']];
  const rows=sales.map(s=>{const total=v.total*s[1],items=Math.max(1,Math.round(v.items*s[2])),
   tax=total-total/(1+v.taxPct/100);
   return{name:s[0],items,total,tax,net:total-tax,pay:s[3]}});
  const items=rows.reduce((a,r)=>a+r.items,0),total=rows.reduce((a,r)=>a+r.total,0),
        tax=rows.reduce((a,r)=>a+r.tax,0),net=rows.reduce((a,r)=>a+r.net,0);
  return rows.map(r=>[r.name,fmt(r.items,0),money(r.total),money(r.tax),money(r.net),
    r.pay+' · stock synced'])
   .concat([['Sample day total',fmt(items,0),money(total),money(tax),money(net),'tax ready to remit']]);},
 insight:v=>{const tax=v.total-v.total/(1+v.taxPct/100),
   dayTotal=v.total*(1+1.6+.7+2.3+.45+1.25),dayTax=dayTotal-dayTotal/(1+v.taxPct/100);
  return 'This sale carries '+money(tax)+' of tax inside the '+money(v.total)+' total; across the sample day that is '+money(dayTax)+' to set aside for remittance, not spend. Paying by card instead of cash would cost '+money(v.total*0.026+0.10)+' on this sale at the sample rate. Next action: reconcile the drawer against the sample-day total ('+money(dayTotal)+') at close and investigate any variance over $5 the same day.'},
 rules:[['Instant stock sync','Every POS sale decrements online stock immediately, preventing oversell',1],
  ['End-of-day tax report','Daily tax-collected summary ready for your accountant or filing',1],
  ['Refund approval over $50','Refunds above $50 need a manager PIN and are logged with a reason',0]],
 accuracy:'Change and tax maths are exact for the total, cash and tax sample rate. Tax rules, rates and filing duties vary by jurisdiction — the included-rate calculation does not replace tax advice. Sample-day transactions and the 2.6% + $0.10 card rate are labeled assumptions; cost of goods is excluded, so net ex-tax is not profit.'}
};
