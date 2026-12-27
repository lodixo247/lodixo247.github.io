/* NO SHORTCUT PLEASE - full dashboard app, final v6 design. Sample store data labeled. */
const PAID=__PAID__, FREE=__FREE__;
const $s=s=>document.querySelector(s), $$s=s=>[...document.querySelectorAll(s)];
const money=x=>!isFinite(x)?'—':(x<0?'-$':'$')+Math.abs(x).toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2});
const fmt=(x,d=2)=>isFinite(x)?Number(x).toLocaleString(undefined,{maximumFractionDigits:d}):'—';
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rows=l=>l.map(r=>`<div class="rfrow"><span>${esc(r[0])}</span><b>${r[1]}</b></div>`).join('');
let toastT;function toast(m){const t=$s('#toast');t.textContent=m;t.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('on'),3200)}

/* ---------- paid tool interiors: fields + real compute per tool ---------- */
const F=(n,l,v,t='number',step='any')=>({n,l,v,t,step});
/* Sample-store input values per paid tool (automatic data model — no manual form). */
const SAMPLE_INPUTS={
'profit-analytics':[F('rev','Order revenue $',84),F('cogs','Product + shipping cost $',31.20),F('feePct','Card fee %',2.9),F('feeFix','Card fee fixed $',0.30),F('ad','Ad spend share $',15.56),F('orders','Orders this month',642),F('aov','Average order value $',84),F('repeat','Repeat buyer %',28)],
'seo-speed-bulk-optimizer':[F('products','Products in catalog',312),F('missing','Products missing meta',86),F('images','Oversized images',412),F('load','Product page load (seconds)',3.8)],
'review-collection':[F('name','Customer name','Alex','text'),F('product','Product','Ceramic mug set','text'),F('days','Days after delivery',3),F('sent','Requests sent this month',412),F('got','Reviews received',96)],
'shipping-tracking':[F('order','Order number','1042','text'),F('carrier','Carrier','Generic courier A','text'),F('days','Days in transit',2),F('eta','Promised days',4)],
'popups-push-targeting':[F('visitors','Visitors / month',12000),F('showRate','Visitors targeted %',18),F('clickRate','Popup click rate %',4.5),F('convRate','Click-to-order %',6),F('aov','Average order $',84),F('pushSubs','Push subscribers',1240)],
'invoice-suite-tax-sync':[F('sales','Gross sales $',53928),F('refunds','Refunds $',1240),F('fees','Shopify + card fees $',1618),F('taxPct','Tax collected %',8)],
'chargeback-fraud-score':[F('amount','Order amount $',129),F('addr','Billing/shipping match?','no','select'),F('velocity','Orders from this card today',2),F('country','IP country = card country?','yes','select')],
'email-flow-audit-templates':[F('flows','Flows audited',6),F('issues','Issues found',14),F('openRate','Open rate %',28),F('clickRate','Click rate %',3.2)],
'upsell-bundle-discount-aov':[F('base','Basket now $',42),F('add','Add-on price $',39.70),F('cost','Add-on cost $',14),F('take','Take rate %',22),F('orders','Orders / month',642)],
'cod-fake-order-risk-rto-predictor':[F('phone','Phone digits valid?','yes','select'),F('addrLen','Address length (characters)',42),F('past','Past COD orders delivered',3),F('pastRto','Past returns (RTO)',0),F('amount','Order amount $',84)],
'product-hunting-estimate':[F('trend','Search trend growth % / month',38),F('ads','Competitors running ads',14),F('price','Selling price $',34),F('cost','Landed cost $',11),F('reviews','Top competitor reviews',820)],
'ads-analytics-attribution-product-feed':[F('spend','Ad spend $',9989.52),F('rev','Attributed revenue $',53928),F('clicks','Clicks',12840),F('orders','Orders',642),F('feedErr','Feed errors',3)],
'inventory-forecasting-restock':[F('stock','Units in stock',86),F('daily','Units sold / day',9),F('lead','Supplier lead days',12),F('safety','Safety days',5)],
'cart-drawer':[F('cart','Cart total $',42),F('freeShip','Free shipping from $',60),F('addName','Upsell item','Gift wrap','text'),F('addPrice','Upsell price $',6)],
'subscriptions':[F('subs','Active subscribers',214),F('price','Plan price $ / month',29),F('churn','Monthly churn %',4.39),F('newSubs','New subscribers / month',38)],
'affiliate-influencer-program':[F('sales','Creator sales $',4200),F('comm','Commission %',15),F('orders','Orders from creators',96),F('aov','Average order $',43.75)],
'multichannel-sync':[F('shopify','Shopify stock',86),F('channelA','Channel A stock shown',86),F('channelB','Channel B stock shown',74),F('sold','Sold on connected channels today',5)],
'returns-exchange':[F('returns','Returns this month',31),F('value','Average return value $',48),F('exchange','Turned into exchange %',42),F('ship','Return shipping $',6.5)],
'helpdesk-loyalty-referral':[F('tickets','Tickets today',18),F('firstReply','First reply (minutes)',24),F('points','Points balance example',340),F('pointValue','100 points = $',5)],
'product-options-customizer':[F('base','Base price $',42),F('optName','Option name','Engraving','text'),F('optPrice','Option add-on $',9),F('maxChars','Max characters',24)],
'print-on-demand-sync':[F('price','Selling price $',34),F('podCost','POD product + print $',13.5),F('ship','Shipping charged to you $',4.9),F('orders','Orders / month',120)],
'dropshipping-import':[F('supplier','Supplier price $',8.4),F('ship','Shipping $',3.2),F('price','Your price $',24.99),F('feePct','Fees %',5)],
'automation-workflow':[F('trigger','When this happens','COD order over $100','text'),F('action','Do this','WhatsApp confirm + tag VIP','text'),F('runs','Runs this month',186),F('savedMin','Minutes saved per run',4)],
'wholesale-b2b':[F('retail','Retail price $',42),F('qty','Bulk quantity',50),F('disc','Wholesale discount %',35),F('cost','Unit cost $',17)],
'backup-restore':[F('products','Products backed up',312),F('pages','Pages + blogs',48),F('days','Backup kept (days)',30)],
'checkout-customization':[F('banner','Checkout banner','Free shipping over $60','text'),F('trust','Trust line','Secure checkout · Easy 30-day returns','text'),F('cod','Show COD option?','yes','select')],
'appointment-booking':[F('service','Service','Consultation','text'),F('mins','Slot length (minutes)',30),F('open','Open hour (24h)',10),F('close','Close hour (24h)',18),F('booked','Already booked today',5)],
'pos-tools':[F('items','Items in sale',3),F('total','Sale total $',96),F('cash','Cash given $',100),F('taxPct','Tax % included',8)]
};

/* ---------- deep paid interiors (parts) ---------- */
__DEEP__
const DEEP={...DEEP1,...DEEP2,...DEEP3};
/* NO SHORTCUT PLEASE - Autopilot layer, Papa 2026-12-26 05:20.
   Paid tools are NOT manual calculators: data auto-syncs from connected
   sources, triggers fire actions, seller only approves exceptions.
   Sample store events labeled; live = Shopify connector + ad OAuth. */
const AUTO={
'profit-analytics':{src:[['Shopify orders','642 orders · sample'],['Product product cost (COGS)','312 SKUs · 3 missing flagged'],['Meta + Google ads','spend · sample hourly'],['Payment fees','Shopify Payments actuals']],
 pipe:['Order paid webhook','product cost (COGS)+fee+shipping+ad share matched','True profit written per order','Margin anomaly alert if drop >5pts'],
 log:[['09:42','Order #1042 profit computed $34.50 (41% margin)','auto'],['09:15','Ad spend sample Meta $38.20 / Google $12.40','auto'],['08:30','Margin anomaly: Linen shirt 35.7% vs 41.1% avg — alert sent','+$664.55/mo if fixed'],['Yesterday','3 SKUs missing product cost (COGS) flagged, profit shown as estimate','needs product cost (COGS)']],
 exc:[['Linen shirt margin 35.7% — reprice to $60.71?','Approve reprice'],['3 products missing product cost (COGS)','Import costs']],setup:['Connect Shopify (orders, products, inventory)','product cost (COGS) sync from cost-per-item or CSV once','Connect Meta/Google ad accounts']},
'seo-speed-bulk-optimizer':{src:[['Shopify products','312 SKUs · sample'],['Product images','weight + alt text'],['Theme speed signals','sample']],
 pipe:['Catalog scanned','Missing meta + oversized images flagged','Bulk fixes drafted','Seller approves before publish'],
 log:[['10:02','86 products missing meta — bulk drafts ready','approve to publish'],['09:31','412 oversized images queued for compression','auto'],['Yesterday','Weekly re-scan: 4 new products flagged','auto']],
 exc:[['Publish 86 bulk meta drafts?','Review drafts']],setup:['Connect Shopify products','Approve bulk-fix rules once']},
'review-collection':{src:[['Shopify fulfillments','delivered events'],['Customer contacts','opted-in only'],['Review widget','product pages · sample widget']],
 pipe:['Order delivered','Wait 3 days','Photo review request sent','Reminder day 7, coupon on photo'],
 log:[['09:00','38 requests sent automatically (sample)','auto'],['08:12','6 photo reviews published to widgets','auto'],['Yesterday','96 reviews this month, 4.6★ avg · 41 photo reviews','auto']],
 exc:[['2 reviews under 3★ need reply','Reply']],setup:['Connect Shopify fulfillments','Pick request delay once']},
'shipping-tracking':{src:[['Shopify fulfillments','tracking numbers'],['Courier status','generic courier sync (sample)'],['Customer WhatsApp','opted-in']],
 pipe:['Label created','Tracking page live','Status change = customer alert','Delay > promise = apology + alert'],
 log:[['09:40','Order #1042 out for delivery — WhatsApp sent','auto'],['09:05','3 delayed orders flagged, customers messaged','auto'],['Yesterday','60 delayed orders messaged proactively; est. 36 tickets avoided','saved ~$108']],
 exc:[['Order #1037 returned — reship or refund?','Decide']],setup:['Connect courier account once','Tracking page branding once']},
'popups-push-targeting':{src:[['Storefront visits','intent signals · sample'],['Cart value','live threshold'],['Web-push subscribers','opted-in only']],
 pipe:['Visitor intent detected','Targeting rule matched','Margin-checked popup/push shown','Clicks + orders tracked'],
 log:[['09:00','Exit-intent popup: 38 clicks yesterday (sample)','auto'],['Yesterday','Push opt-ins +24 subscribers','auto']],
 exc:[['Widen exit-intent to all visitors?','Keep targeted']],setup:['Storefront snippet via connector','Set frequency caps once']},
'invoice-suite-tax-sync':{src:[['Shopify orders + refunds','daily'],['Payment payouts','actual fees'],['Tax settings','store country auto']],
 pipe:['Day closes','Journal built per payout','Tax split by region','Export to QuickBooks/Xero/CSV (sample)'],
 log:[['00:10','Yesterday journal synced, $0.00 unreconciled','auto'],['Yesterday','Tax collected $3,902.81 (8% inclusive) split by region','auto']],
 exc:[['Review tax set-aside $3,902.81','Review']],setup:['Connect accounting once','Tax regions auto from store country']},
'chargeback-fraud-score':{src:[['Shopify order risk','native signal'],['Order history','velocity + address match'],['Customer history','past chargebacks']],
 pipe:['Order created','Risk scored 0-100','High = fulfillment hold + verify','Seller approves release'],
 log:[['09:51','Order #1040 flagged risk 56 (address mismatch) — verify first','protected $129'],['09:20','5 of 6 sample orders auto-cleared low risk','auto']],
 exc:[['Order #1040 risk 56 — verify or release?','Decide']],setup:['Set hold threshold once (70)']},
'email-flow-audit-templates':{src:[['Your email flows','welcome/cart/post-purchase/winback'],['Open + click rates','from your sender'],['Templates','profit-aware copy']],
 pipe:['Flows audited','Issues ranked by impact','Templates delivered','You paste into your own sender'],
 log:[['09:35','Cart flow audit: 3 issues, template updated','sample'],['09:10','Welcome flow open rate 28% — subject lines refreshed','sample'],['Yesterday','Winback template added','auto']],
 exc:[['Approve new cart-flow template?','Review']],setup:['Share flow stats or connect sender','No sending service included']},
'upsell-bundle-discount-aov':{src:[['Shopify products','margin per SKU'],['Cart events','live'],['Order history','bought-together pairs']],
 pipe:['Cart opens','Best margin-safe add-on chosen','Offer shown in drawer','Take rate A/B tested automatically'],
 log:[['09:44','Gift wrap attach 18%, +$520/mo profit run rate','auto'],['Yesterday','Bundle B beat A by 9% — B now default','auto']],
 exc:[['New bundle margin 19% under floor','Skip it']],setup:['Pick offer slots once','Margin floor shared with Profit analytics margin guard']},
'cod-fake-order-risk-rto-predictor':{src:[['Shopify COD orders','live'],['Customer history','past delivered/RTO'],['Address + phone','validity signals'],['Courier outcomes','delivered/returned sync']],
 pipe:['COD order created','Fake/RTO risk scored','High = WhatsApp/call confirm first','Courier booked only after confirm'],
 log:[['09:48','2 fake orders held before courier','saved $13 courier + stock'],['09:22','18 COD auto-confirmed on WhatsApp','auto'],['Yesterday','RTO rate 6.1% vs 11% before guard','saved ~$210/mo']],
 exc:[['Order #1037 returned — flag address/phone for next order','Review']],setup:['Connect courier outcomes once','Set confirm threshold once']},
'product-hunting-estimate':{src:[['Ad trend signals','estimate, labeled'],['Search trend','growth %'],['Supplier costs','your landed cost'],['Store margin','floor check']],
 pipe:['Daily signal scan','Trend+ads+margin scored','Saturation penalty applied','Test list ranked, cap suggested'],
 log:[['08:00','3 products crossed test threshold','auto'],['Yesterday','1 product dropped — saturation rising','auto']],
 exc:[['Test Ceramic diffuser, cap $50?','Approve test']],setup:['Pick niches once','Note: competitor sales are estimates, never exact']},
'ads-analytics-attribution-product-feed':{src:[['Meta Ads','spend hourly'],['Google Ads','spend hourly'],['Shopify orders','UTM matched'],['Product feed','errors monitored']],
 pipe:['Spend syncs hourly','Orders matched by UTM + blended','POAS vs break-even computed','Feed errors auto-fixed/alerted'],
 log:[['09:15','Blended ROAS 5.40×, POAS 2.22× — profitable (sample)','auto'],['08:40','Feed: 3 errors fixed automatically','auto'],['Yesterday','Campaign C under break-even 3 days — alert','saved $64']],
 exc:[['Pause Campaign C?','Pause it']],setup:['Connect Meta + Google once','UTM template applied once']},
'inventory-forecasting-restock':{src:[['Shopify inventory','levels live'],['Sales velocity','per SKU/day'],['Supplier lead times','set once'],['Incoming POs','tracked']],
 pipe:['Stock changes','Days-of-cover recomputed','Reorder point crossed = PO draft','Stockout risk alert ranked by $'],
 log:[['09:00','Desk lamp 5.8 days left — PO draft 101 units','auto'],['Yesterday','Dead stock $1,240 flagged for clearance','auto']],
 exc:[['Approve PO draft 101 units?','Approve PO']],setup:['Lead time per supplier once','Safety days once']},
'cart-drawer':{src:[['Theme cart','live'],['Free-shipping threshold','margin-checked'],['Upsell pool','margin-safe only']],
 pipe:['Add to cart','Drawer opens, progress bar','Best add-on shown','Gift unlocks automatically'],
 log:[['09:44','Drawer upsell attach 18%, +$1.08/cart avg (sample)','auto'],['Yesterday','Free-shipping unlock rate 31%','auto']],
 exc:[],setup:['Install drawer snippet once','Threshold once']},
'subscriptions':{src:[['Shopify checkout','recurring plans'],['Payment retries','smart dunning'],['Customer portal','skip/swap self-serve']],
 pipe:['Renewal due','Charge attempted','Fail = smart retry + message','Cancel click = save offer by reason'],
 log:[['09:00','214 subscribers, MRR $6,206','auto'],['08:20','9 failed payments recovered by retry','+$261'],['Yesterday','4 cancels saved with skip offer','auto']],
 exc:[['Churn up on Plan B — add discount save?','Add offer']],setup:['Create plans once','Dunning messages once']},
'affiliate-influencer-program':{src:[['Creator links','tracked'],['Shopify orders','attributed'],['Payout rules','per creator']],
 pipe:['Creator link clicked','Order attributed 30 days','Commission computed','Payout report monthly'],
 log:[['09:30','96 creator orders, $630 commission due','auto'],['Yesterday','Top creator ROAS 5.1 flagged to scale','auto']],
 exc:[['Approve monthly payouts $630?','Approve']],setup:['Commission % once','Creator links auto-generated']},
'multichannel-sync':{src:[['Shopify stock','source of truth'],['Other sales channels','generic Channel A/B in sample'],['Orders all channels','decrement once']],
 pipe:['Sale on any channel','Stock decremented everywhere','Drift check hourly','Oversell blocked'],
 log:[['09:25','Channel B drift −7 units corrected (sample)','auto'],['Yesterday','0 oversells across connected channels (sample)','auto']],
 exc:[['Channel A listing missing SKU','Fix listing']],setup:['Connect channels once']},
'returns-exchange':{src:[['Shopify orders','return portal'],['Return reasons','tracked'],['Exchange stock','live']],
 pipe:['Customer opens portal','Exchange/credit offered before refund','Auto-approve by rule','Label issued, stock updated'],
 log:[['09:12','13.0 returns turned into exchanges (41.96% sample)','kept $624.96'],['Yesterday','Top reason size — size chart suggested','auto']],
 exc:[['1 return flagged repeat abuse','Review']],setup:['Return window + rules once']},
'helpdesk-loyalty-referral':{src:[['WhatsApp/email inbox','one queue'],['Order + tracking','inside ticket'],['Points ledger','auto-posted']],
 pipe:['Message arrives','Order status auto-answered','Human only for exceptions','Points post on delivery'],
 log:[['09:40','18 tickets, 6 auto-resolved (order status)','saved ~48 min'],['Yesterday','340 pts example = $17 off, referral live','auto']],
 exc:[['2 tickets need human reply','Reply']],setup:['Connect inbox once','Points rules once']},
'product-options-customizer':{src:[['Product page','live preview'],['Option pricing','margin-checked'],['Order notes','production-ready']],
 pipe:['Customer customizes','Price updates live','Preview shown','Order carries exact spec'],
 log:[['09:33','Engraving attach 18%, +$9/order','auto']],
 exc:[],setup:['Define options once']},
'print-on-demand-sync':{src:[['POD provider','catalog + orders'],['Shopify orders','auto-forwarded'],['Tracking','synced back']],
 pipe:['Order paid','Sent to POD automatically','Printed + shipped','Tracking to customer'],
 log:[['09:20','120 orders/mo auto-fulfilled, $1,872/mo profit, zero stock (sample)','auto'],['Yesterday','1 design file error flagged before print','auto']],
 exc:[['Approve new design file?','Approve']],setup:['Connect POD provider once']},
'dropshipping-import':{src:[['Supplier catalog','price/stock sync'],['Shopify orders','auto-forwarded'],['Tracking','synced']],
 pipe:['Supplier price changes','Your price re-margined','Order forwarded','Tracking to customer'],
 log:[['09:18','Supplier +$0.40 — price adjusted, margin kept','auto'],['Yesterday','4 out-of-stock items auto-hidden','auto']],
 exc:[['Supplier slow 9 days — switch?','Review']],setup:['Connect supplier once','Markup rule once']},
'automation-workflow':{src:[['Shopify events','orders/customers/stock'],['WhatsApp/email','actions'],['Tags + notes','actions']],
 pipe:['Event fires','Conditions checked','Action executed','Result logged with time saved'],
 log:[['09:45','186 runs all workflows, 12.4 hrs saved, $223.26 labor value','auto'],['Yesterday','VIP tag + WhatsApp on COD >$100 ran 56×','auto']],
 exc:[['New rule draft ready to enable','Enable']],setup:['Pick rules once, then autopilot']},
'wholesale-b2b':{src:[['Trade accounts','approved buyers'],['Bulk price rules','per tier'],['Net terms','invoice tracking']],
 pipe:['Buyer logs in','Bulk prices shown','Order on net terms','Invoice + reminder automatic'],
 log:[['09:10','50-unit order $1,365, profit $515','auto'],['Yesterday','2 invoices reminded, 1 paid','auto']],
 exc:[['Approve new trade account?','Approve']],setup:['Tiers + terms once']},
'backup-restore':{src:[['Products/pages/blogs','daily snapshot'],['Themes','versioned'],['Restore preview','before apply']],
 pipe:['Daily 9:00','Full snapshot taken','Change diff recorded','One-click restore with preview'],
 log:[['09:00','2,789 objects backed up, 394.5 MB (sample structure)','auto'],['Yesterday','Theme change detected, prior version kept','auto']],
 exc:[],setup:['Nothing — runs from day one']},
'checkout-customization':{src:[['Checkout rules','banner/trust/COD'],['Cart value','conditions'],['Customer tags','conditions']],
 pipe:['Checkout opens','Rules evaluated','Banner/COD shown or hidden','Conversion tracked'],
 log:[['09:30','COD hidden for 2 repeat-RTO customers','auto'],['Yesterday','Free-shipping banner lift tracked','auto']],
 exc:[['Note: checkout UI needs extension; much is Plus-only','Understand']],setup:['Rules once','Limit: checkout extension + plan limits apply']},
'appointment-booking':{src:[['Calendar','live slots'],['Bookings','paid/free'],['WhatsApp reminders','automatic']],
 pipe:['Customer books','Slot locked, payment taken','Reminder 1h before','No-show follow-up'],
 log:[['09:05','5 booked today, 11 slots free','auto'],['Yesterday','Reminders cut no-shows','auto']],
 exc:[['1 reschedule request','Approve']],setup:['Services + hours once']},
'pos-tools':{src:[['In-store sales','POS sync'],['Online stock','one inventory'],['Tax rules','store country']],
 pipe:['Sale in store','Stock decremented online','Receipt sent','Day report merged with online'],
 log:[['09:50','In-store + online profit in one profit & loss (P&L)','auto']],
 exc:[],setup:['Pair POS once']}
};

/* ---------- plan preview + honest limits ---------- */
const PLANS={basic:{name:'Basic',level:1,price:29,tools:7,orders:300,over:'$0.10',cap:'$30',wa:'300',team:1,stores:'1 store',history:'6 months',support:'Email support'},
standard:{name:'Standard',level:2,price:49,tools:14,orders:1000,over:'$0.07',cap:'$60',wa:'2,000',team:3,stores:'1 store',history:'1 year',support:'Chat support + onboarding'},
premium:{name:'Premium',level:3,price:99,tools:28,orders:3000,over:'$0.05',cap:'$120',wa:'10,000',team:999,stores:'Multi-store + store switcher (preview)',history:'All-time history',support:'Priority support + account manager'}};
let PLAN='standard';
const COUNTRIES=['United States · USD','United Kingdom · GBP','Germany · EUR','Australia · AUD','Canada · CAD','India · INR'];
const LIMITS={
'checkout-customization':'Platform limit: checkout UI changes need a Shopify checkout extension; full checkout control is limited by Shopify plan (much of it is Plus-only). This preview does not change a live checkout.',
'cart-drawer':'Platform limit: the drawer needs a theme app extension installed on your storefront. This preview does not install anything.',
'subscriptions':'Platform limit: recurring billing needs a subscription connector / selling-plan setup and payment retries through Shopify. No live subscription is created in this preview.',
'pos-tools':'Platform limit: in-store selling needs Shopify POS hardware/app paired to the store. This preview only shows the synced-stock model.',
'backup-restore':'Platform limit: backup/restore needs a connector with the right scopes; some Shopify data cannot be recreated exactly (see accuracy note). Nothing is backed up in this preview.',
'product-options-customizer':'Platform limit: live preview options need a storefront widget/theme extension. This preview does not add a widget to a live product page.',
'review-collection':'Platform limit: the photo-review widget needs a storefront widget/theme extension; requests need an email/WhatsApp connector. Nothing is sent in this preview.',
'multichannel-sync':'Platform limit: every connected sales channel needs its own connector, permissions and (where required) platform review. No channel is connected in this preview.',
'email-flow-audit-templates':'Scope limit: audit + templates only — no email sending service is included or purchased for you. You send from your own sender. Nothing is sent in this preview.',
'ads-analytics-attribution-product-feed':'Platform limit: spend/feed data needs Meta/Google ad-account connectors (OAuth). No ad account is connected in this preview.',
'invoice-suite-tax-sync':'Platform limit: journal sync needs an accounting connector (QuickBooks/Xero/CSV export). Nothing is synced in this preview.',
'shipping-tracking':'Platform limit: live tracking needs courier connectors. Generic courier names are used in this sample; no courier is connected.',
'returns-exchange':'Platform limit: return labels need a courier connector; the portal needs a storefront page. Nothing is issued in this preview.',
'helpdesk-loyalty-referral':'Platform limit: inbox/points need email/WhatsApp connectors and a points ledger. Nothing is connected in this preview.',
'affiliate-influencer-program':'Platform limit: creator payouts need a payment route; commission is held until the return window closes. No payout runs in this preview.',
'wholesale-b2b':'Platform limit: trade pricing needs customer-account / B2B setup on Shopify (plan-dependent). No trade account exists in this preview.',
'appointment-booking':'Platform limit: live slots need a calendar connector and timezone setup. This preview uses a sample week.',
'dropshipping-import':'Platform limit: importing needs a supplier connector/feed; supplier prices can change without notice. Nothing is imported in this preview.',
'print-on-demand-sync':'Platform limit: fulfillment needs a print-on-demand provider connector. No order is forwarded in this preview.',
'automation-workflow':'Platform limit: actions run on Shopify events delivered to the connector; delayed webhooks can delay a run. Nothing executes in this preview.',
'seo-speed-bulk-optimizer':'Platform limit: bulk SEO/image fixes write through the Shopify connector with your approval. Rankings are never guaranteed. Nothing is changed in this preview.',
'profit-analytics':'Data limit: true profit needs product cost (COGS), shipping, fees and ad spend connected; missing product cost (COGS) is flagged, never invented. Sample store shown.',
'chargeback-fraud-score':'Data limit: scoring uses gateway signals (AVS, velocity, country). It is a heuristic, never a guarantee; holds are review-first.',
'cod-fake-order-risk-rto-predictor':'Data limit: RTO chance is an estimate from phone/address/history signals; a low score never guarantees delivery.',
'product-hunting-estimate':'Estimate only: trend/ad/review signals cannot guarantee sales. Competitor sales are never exact.',
'popups-push-targeting':'Platform limit: popups/push need a storefront snippet/extension through the connector and opted-in subscribers. Nothing is shown on a live store in this preview.',
'upsell-bundle-discount-aov':'Platform limit: offers need a cart/checkout extension; every offer must pass the seo-speed-bulk-optimizer floor. Nothing is shown on a live store in this preview.',
'inventory-forecasting-restock':'Data limit: forecast assumes recent daily sales hold; promotions/seasonality move the real date. PO drafts need your approval.'};
function sampleTag(t){return `<span class="pill dark">${esc(t||'Sample preview · not connected')}</span>`}
function planSwitcher(){return `<div class="planswitch" role="group" aria-label="Plan preview switcher">
 <span>Preview as</span>${Object.keys(PLANS).map(k=>`<button type="button" class="btn ${PLAN===k?'btn-green':''}" data-planpreview="${k}" aria-pressed="${PLAN===k}">${PLANS[k].name}</button>`).join('')}</div>`}
function setPlan(k){PLAN=k;const p=PLANS[k];
 const sf=$s('#sidePlan');if(sf)sf.innerHTML=`<b>${p.name} · $${p.price}/mo</b><p>${p.tools} of 28 paid tools included · 54 free Shopify tools in this dashboard · sample preview</p>`;
 const ub=$s('#usageBar');if(ub)ub.style.width=Math.min(100,642/p.orders*100)+'%';
 const ut=$s('#usageText');if(ut)ut.innerHTML=`<b style="color:#0a0a0a">642</b> / ${p.orders.toLocaleString()} orders this month (sample)`;
 const _list=$s('#paidList');
 $$s('[data-paid]').forEach(c=>{const locked=+c.dataset.tier>p.level;c.classList.toggle('locked',locked);
  const badge=c.querySelector('.plan');if(badge){badge.textContent=locked?(+c.dataset.tier===3?'Premium':'Standard'):'Included';badge.classList.toggle('inc',!locked)}
  const act=c.querySelector('.pact');if(act)act.textContent=locked?'Upgrade':'Open tool';
  const st=c.querySelector('.pstat');if(st){if(!st.dataset.orig)st.dataset.orig=st.textContent;
   st.textContent=locked?'Upgrade to unlock':st.dataset.orig}});
 if(_list){const incH=$s('#includedHead')?.closest('.ghead'),lockH=$s('#lockedHead')?.closest('.ghead');
  const cards=$$s('[data-paid]');
  if(incH)_list.appendChild(incH);
  cards.filter(c=>+c.dataset.tier<=p.level).forEach(c=>_list.appendChild(c));
  if(lockH)_list.appendChild(lockH);
  cards.filter(c=>+c.dataset.tier>p.level).forEach(c=>_list.appendChild(c));}
 const inc=$s('#includedHead');if(inc)inc.innerHTML=`Included in your ${p.name} plan <span>· ${p.tools} tools</span>`;
 const prem=$s('#lockedHead');if(prem)prem.innerHTML=`Locked on ${p.name} <span>· ${28-p.tools} tools · upgrade to unlock</span>`;
 const note=$s('#paidPlanNote');if(note)note.textContent=`${p.name} includes ${p.tools} tools. The other ${28-p.tools} unlock on a higher plan. Sample preview — no store connected.`;
 $$s('[data-planpreview]').forEach(b=>{b.classList.toggle('btn-green',b.dataset.planpreview===k);b.setAttribute('aria-pressed',b.dataset.planpreview===k)});
 if(typeof applyTools==='function')applyTools();
}

/* ---------- views ---------- */
const main=$s('main');
function autoVals(p){const v={};(SAMPLE_INPUTS[p.slug]||[]).forEach(f=>v[f.n]=f.v);return v}
function deepHtml(p,v,locked){
 const d=DEEP[p.slug];const a=AUTO[p.slug];
 const kpis=d.kpis(v),bars=d.bars(v),tbl=d.table(v);
 const dis=locked?'disabled aria-disabled="true"':'';
 return `<section class="panel lockbar" style="align-items:flex-start"><div><b data-autopilot-head>● Autopilot preview — sample store, not connected</b>
 <p>How it will run live: data auto-syncs from connected sources, triggers fire actions, results are logged in dollars, you only approve exceptions. In this preview <b>0 live sources are connected</b> and every number below is sample data.</p></div>
 <div style="margin-left:auto;display:flex;gap:8px;flex-wrap:wrap"><button class="btn" data-syncnow ${dis} style="background:#fff;color:#101412">Sync now</button>
 <button class="btn btn-green" data-pause ${dis}>Pause autopilot</button></div></section>
 ${LIMITS[p.slug]?`<section class="panel glass"><h3>Honest platform limit</h3><p style="color:var(--grey);font-size:14px;line-height:1.6;margin-top:6px">${esc(LIMITS[p.slug])}</p></section>`:''}
 <div class="grid3">${a.src.map(x=>`<section class="panel glass"><span class="pill dark">○ Sample source · not connected</span><h3 style="margin-top:8px">${esc(x[0])}</h3><p style="color:var(--grey);font-size:13.5px;margin-top:4px">${esc(x[1])}</p></section>`).join('')}
 <section class="panel glass"><span class="pill dark">Data completeness — honest</span>
 <p style="color:var(--grey);font-size:13.5px;line-height:1.6;margin-top:8px"><b style="color:#141414">Live sources connected in this preview: 0.</b>
 Missing before live accuracy: ${a.src.map(x=>esc(x[0])).join(', ')}. No coverage percentage is claimed — missing data is flagged, never guessed silently.</p></section></div>
 <section class="panel glass"><h3>How it runs itself <small style="color:var(--grey);font-weight:600">(live design · sample preview)</small></h3><div class="grid3" style="margin-top:12px;grid-template-columns:repeat(4,1fr)">
 ${a.pipe.map((x,i)=>`<section class="panel glass" style="padding:14px"><span class="pill ${i===a.pipe.length-1?'':'dark'}">Step ${i+1}${i<a.pipe.length-1?' →':''}</span><p style="font-weight:650;font-size:14px;line-height:1.5;margin-top:8px">${esc(x)}</p></section>`).join('')}</div></section>
 <div>${sampleTag('Sample preview KPIs · not live')}</div>
 <div class="dkpis">${kpis.map(k=>`<section class="panel glass dkpi"><span>${esc(k[0])}</span><b>${esc(k[1])}</b><small>${esc(k[2])}</small></section>`).join('')}</div>
 <div class="grid2b"><section class="panel glass"><h3>Breakdown — sample preview</h3><div class="dbars">${bars.map(b=>`<div class="dbar"><span>${esc(b[0])}</span><i><em style="width:${Math.max(2,Math.min(100,b[1]))}%\"></em></i><b>${esc(b[2])}</b></div>`).join('')}</div></section>
 <section class="panel dinsight"><span class="pill">Action for you · sample preview</span><p>${esc(d.insight(v))}</p><small>Computed from the sample store · connect Shopify for live numbers</small></section></div>
 <div class="grid2b"><section class="panel glass"><h3>Executed automatically — result ledger <small style="color:var(--grey);font-weight:600">(sample preview)</small></h3>
 ${a.log.map(l=>`<div class="rfrow"><span><b>${esc(l[0])}</b> · ${esc(l[1])}</span><span class="pill">${esc(l[2])}</span></div>`).join('')}
 <div data-synclog></div></section>
 <section class="panel glass"><h3>Exceptions — only these need you <small style="color:var(--grey);font-weight:600">(sample)</small></h3>
 ${a.exc.length?a.exc.map((e,i)=>`<div class="rfrow"><span>${esc(e[0])}</span><button class="btn btn-green" data-exc="${i}" ${dis}>${esc(e[1])}</button></div>`).join(''):'<p style="color:var(--grey);font-size:14px">None in this sample. Live, autopilot handles the rest and queues only exceptions here.</p>'}
 <p class="rfnote" data-excout></p></section></div>
 <section class="panel glass"><div class="dthead"><h3>Live records — synced, not typed <small style="color:var(--grey);font-weight:600">(sample rows)</small></h3><span class="pill dark">${tbl.length} rows · sample</span>
 <input type="search" data-dsearch placeholder="Filter records…" aria-label="Filter records">
 <button class="btn" type="button" data-dexport ${dis}>Export CSV</button></div>
 <div class="tblwrap" tabindex="0" aria-label="Scrollable records table"><table class="tbl" data-dtable><tr>${d.cols.map(c=>`<th>${esc(c)}</th>`).join('')}</tr>
 ${tbl.map(r=>`<tr>${r.map(c=>`<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</table></div>
 <p class="rfnote" data-dempty hidden>No records match that filter. <button class="btn" type="button" data-dclear>Clear filter</button></p></section>
 <div class="grid2b"><section class="panel glass"><h3>Automation rules ${locked?'<small style="color:var(--grey)">(locked on '+PLANS[PLAN].name+')</small>':''}</h3>
 ${d.rules.map(r=>`<label class="toggle"><input type="checkbox" data-drule ${r[2]?'checked':''} ${dis}><span>${esc(r[0])}<small>${esc(r[1])}</small></span></label>`).join('')}
 <p class="rfnote" data-druleout></p></section>
 <section class="panel glass"><h3>One-time setup — then automatic</h3>
 ${a.setup.map(x=>`<div class="rfrow"><span>✓ ${esc(x)}</span><span class="pill">once</span></div>`).join('')}
 ${rows([['Runs on',esc(d.source)],['Formula',esc(d.formula)],['Accuracy',esc(d.accuracy)]])}</section></div>`;
}
function paidView(p){
 const locked=p.tier>PLANS[PLAN].level;
 const need=p.tier===3?'Premium':'Standard';
 return `<div class="vhead"><div><h2>${esc(p.name)}</h2><p>${esc(p.desc)} · autopilot tool — connected data, automatic actions, dollar result ledger. No daily manual entry. Sample store preview, 0 live sources connected.</p></div>
 <div class="sp">${sampleTag()}<span class="pill ${locked?'dark':''}">${locked?'Locked · '+need:'Included · '+PLANS[PLAN].name}</span><button class="btn" data-go="#/overview">← Overview</button></div></div>
 ${planSwitcher()}
 ${locked?`<div class="lockbar"><div><b>Locked on ${PLANS[PLAN].name} — ${need} tool</b><p>Full interior shown as a sample preview, but Sync, Pause, exception approve, Export and automation rules are disabled until you upgrade. Nothing runs on a live store from this preview.</p></div><button class="btn btn-green" data-go="#/billing" style="margin-left:auto">Upgrade to ${need}</button></div>`:''}
 <div data-deepout>${deepHtml(p,autoVals(p),locked)}</div>`;
}
function freeView(f){
 return `<div class="vhead"><div><h2>${esc(f.name)}</h2><p>Free Shopify tool · ${esc(f.cat)} · runs in your browser, inputs are not uploaded. Free tools stay inside this dashboard only.</p></div>
 <div class="sp"><span class="pill">Free</span><button class="btn" data-go="#/overview">← Overview</button></div></div>
 ${f.form}
 <section class="panel glass"><h3>This tool answers once. Your dashboard watches daily.</h3>
 <p style="color:var(--grey);font-size:14px;line-height:1.6;margin-top:6px">All 54 free Shopify tools live inside your paid dashboard,
 next to 28 deep tools that watch every order automatically after a one-time setup. 14-day free trial, no card needed. Email marketing is on the roadmap, postponed — it is not included today.</p>
 <div class="rfactions"><button class="btn btn-green" data-go="#/billing">See plans</button></div></section>`;
}
const ORDERS=[['1042','Alex M.','Ceramic mug set',84,'COD','Out for delivery'],['1041','Sarah K.','Linen shirt',56,'Paid','Delivered'],['1040','David H.','Desk lamp',129,'Paid','Shipped'],['1039','Emma S.','Gift wrap + mug',48,'COD','Confirmed'],['1038','James C.','Wall clock',74,'Paid','Delivered'],['1037','Olivia J.','Ceramic vase',62,'COD','Returned']];
const EXCEPTIONS=[['Profit analytics · margin guard','STUDENT25 breaks floor on 2 SKUs — cap or exempt?','Cap it','#/tool/profit-analytics'],
['Chargeback & fraud','Order #1040 risk 56 — verify address before release','Verify','#/tool/chargeback-fraud-score'],
['Inventory','Desk lamp 5.8 days cover — PO draft 101 units','Approve PO','#/tool/inventory-forecasting-restock'],
['Profit analytics','Linen shirt margin 35.7% vs 41.1% store average','Reprice','#/tool/profit-analytics'],
['Shipping','Order #1037 returned — reship or refund?','Decide','#/tool/shipping-tracking'],
['Ads','Campaign under break-even 3 days — pause?','Pause it','#/tool/ads-analytics-attribution-product-feed']];
const ACTIVITY=[['09:42','Profit analytics','Order #1042 true profit $34.50 computed (sample)','auto'],
['09:35','WhatsApp recovery','27 recovered this month, +$1,512 sample revenue','auto'],
['09:15','Ads analytics','Spend synced in sample: ROAS 5.40×, POAS 2.22×','auto'],
['09:00','Daily digest','Yesterday: profit $1,108 · leaks stopped $312 · surfaced $443.50','auto'],
['08:40','Profit analytics · margin guard','FLASH30 capped to 21.4% — saved $7.22/order (sample)','auto'],
['Yesterday','Accounting','Journal balanced, $0.00 unreconciled, tax $3,902.81 (sample)','auto']];
const STATIC={
orders:()=>`<div class="vhead"><div><h2>Orders</h2><p>642 orders this month · sample order book #1037–#1042 shown. COD orders get risk-checked before courier. AOV $84.00.</p></div>
 <div class="sp">${sampleTag()}<button class="btn" id="csvBtn">Export CSV (filtered)</button></div></div>
 <section class="panel glass"><div class="rfactions" style="margin:0 0 12px" role="group" aria-label="Filter orders">${['All','COD','Paid','Returned'].map((x,i)=>`<button class="btn ${i?'':'btn-green'}" data-ofilter="${x}" aria-pressed="${i===0}">${x}</button>`).join('')}</div>
 <div class="tblwrap" tabindex="0"><table class="tbl"><tr><th>Order</th><th>Customer</th><th>Item</th><th>Total</th><th>Payment</th><th>Status</th><th></th></tr>
 ${ORDERS.map(o=>`<tr data-orow="${o[4]} ${o[5]}"><td><b>#${o[0]}</b></td><td>${o[1]}</td><td>${o[2]}</td><td>${money(o[3])}</td><td><span class="pill ${o[4]==='COD'?'warn':''}">${o[4]}</span></td><td>${o[5]}</td><td><button class="btn" data-order="${o[0]}">Open</button></td></tr>`).join('')}</table></div>
 <p class="rfnote" id="orderEmpty" hidden>No orders match that filter.</p></section>`,
products:()=>`<div class="vhead"><div><h2>Products</h2><p>Stock is synced from Shopify (sample preview, not connected). You do not edit stock here — only exceptions need you.</p></div><div class="sp">${sampleTag()}</div></div>
 <section class="panel glass"><div class="tblwrap" tabindex="0"><table class="tbl"><tr><th>Product</th><th>Price</th><th>Stock (sample)</th><th>Sold/day</th><th>Days left</th><th>Exception</th></tr>
 ${[['Ceramic mug set',84,86,9,'Below reorder point 153'],['Linen shirt',56,140,6,'—'],['Desk lamp',129,23,4,'PO draft 101 units'],['Ceramic vase',62,58,3,'—']].map(p=>`<tr><td><b>${p[0]}</b></td><td>${money(p[1])}</td><td>${p[2]} units</td><td>${p[3]}</td><td>${(p[2]/p[3]).toFixed(1)}</td><td>${p[4]==='—'?'—':`<button class="btn" data-go="#/tool/inventory-forecasting-restock">${p[4]}</button>`}</td></tr>`).join('')}</table></div>
 <p class="rfnote">Days left matches Inventory forecasting (stock ÷ sold/day). Reorder exceptions: 3 SKUs including Desk organizer.</p></section>`,
customers:()=>`<div class="vhead"><div><h2>Customers</h2><p>Repeat buyers (sample subset — their average order is $84.00, matching store AOV). Search by name.</p></div></div>
 <section class="panel glass"><label style="display:grid;gap:7px;font-weight:650;font-size:13.5px;max-width:360px">Search customers<input id="custQ" type="search" placeholder="Type a name…" autocomplete="off" style="padding:11px 12px;border:1px solid var(--stroke2);border-radius:8px;font:inherit;min-height:44px;font-size:16px"></label>
 <div class="tblwrap" tabindex="0" style="margin-top:14px"><table class="tbl"><tr><th>Customer</th><th>Orders</th><th>Spent</th><th>Average order</th><th>Last order</th></tr>
 ${[['Alex M.',6,504,'Today'],['Sarah K.',4,336,'Yesterday'],['David H.',3,252,'2 days ago'],['Emma S.',8,672,'3 days ago']].map(c=>`<tr data-crow="${c[0].toLowerCase()}"><td><b>${c[0]}</b></td><td>${c[1]}</td><td>${money(c[2])}</td><td>${money(c[2]/c[1])}</td><td>${c[3]}</td></tr>`).join('')}</table></div>
 <p class="rfnote" id="custEmpty" hidden>No customers match that search.</p></section>`,
exceptions:()=>`<div class="vhead"><div><h2>Exceptions inbox</h2><p>Everything autopilot could not decide alone, in one place. Sample preview — approving here executes nothing live.</p></div><div class="sp">${sampleTag()}</div></div>
 <section class="panel glass">${EXCEPTIONS.map((e,i)=>`<div class="rfrow"><span><b>${esc(e[0])}</b> · ${esc(e[1])}</span><span style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" data-go="${e[3]}">Open tool</button><button class="btn btn-green" data-excapprove="${i}">${esc(e[2])}</button></span></div>`).join('')}
 <p class="rfnote" id="excOut">${EXCEPTIONS.length} open exceptions (sample).</p></section>`,
activity:()=>`<div class="vhead"><div><h2>Activity &amp; audit log</h2><p>Who/what did what, when. Sample preview entries — live entries come from the connector event log.</p></div><div class="sp">${sampleTag()}</div></div>
 <section class="panel glass"><div class="tblwrap" tabindex="0"><table class="tbl"><tr><th>Time</th><th>Tool</th><th>Event</th><th>By</th></tr>
 ${ACTIVITY.map(a=>`<tr><td><b>${a[0]}</b></td><td>${esc(a[1])}</td><td>${esc(a[2])}</td><td><span class="pill">${a[3]}</span></td></tr>`).join('')}</table></div></section>`,
integrations:()=>`<div class="vhead"><div><h2>Integrations</h2><p>Connect UI preview only — nothing here is connected. Live automation needs a Shopify connector (unlisted/public app route with review + protected-data approval where required), plus each platform's own OAuth.</p></div><div class="sp">${sampleTag('Preview · 0 connected')}</div></div>
 <div class="grid3">${[['Shopify store','Orders, products, inventory, discounts','Required for all 28 paid tools'],
 ['Meta + Google ads','Spend, clicks, product feed','Ads analytics + profit ad share'],
 ['WhatsApp Business','Recovery, COD confirm, digest','Approved templates + opted-in numbers'],
 ['Couriers','Tracking, COD outcomes, return labels','Generic courier connectors'],
 ['Accounting','QuickBooks / Xero / CSV journal','Invoice suite + tax sync'],
 ['Email marketing','Roadmap — postponed','Not included today; no date promised']]
 .map(x=>`<section class="panel glass"><span class="pill dark">○ Not connected · preview</span><h3 style="margin-top:8px">${x[0]}</h3>
 <p style="color:var(--grey);font-size:13.5px;line-height:1.55;margin-top:4px">${x[1]}<br>${x[2]}</p>
 <div class="rfactions">${x[0]==='Email marketing'?'<button class="btn" disabled aria-disabled="true">Roadmap — not available yet</button>':`<button class="btn" data-connect="${x[0]}">Connect (preview)</button>`}</div></section>`).join('')}</div>
 <section class="panel glass"><h3>Website-only tension, stated plainly</h3>
 <p style="color:var(--grey);font-size:14px;line-height:1.65;margin-top:6px">RuhiFlow is sold from its own website, not listed on the Shopify App Store — no App Store listing is claimed.
 But live Shopify automation still needs Shopify's app/connector route: an unlisted or public app, Shopify review where required, and protected-customer-data approval for order/customer data.
 Until that connector is approved and you connect your store, this dashboard is a sample preview and cannot read or change your store.</p></section>`,
ads:()=>paidView(PAID.find(p=>p.slug==='ads-analytics-attribution-product-feed')),
billing:()=>{const cur=PLANS[PLAN];return `<div class="vhead"><div><h2>Billing &amp; plan</h2><p>Previewing as ${cur.name} · sample usage 642 orders this month · 14-day trial on the plan you pick, no card needed. If you don't pick a plan after the trial, dashboard access pauses — nothing is charged.</p></div>
 <div class="sp"><button class="btn" id="annualBtn" aria-pressed="false">Annual −20%</button></div></div>
 ${planSwitcher()}
 <div class="grid3">${Object.keys(PLANS).map(k=>{const p=PLANS[k];return `
 <section class="panel glass" style="display:flex;flex-direction:column;${k===PLAN?'outline:2px solid var(--green)':''}"><span class="pill ${k===PLAN?'':'dark'}">${p.name}${k===PLAN?' · previewing':''}</span>
 <div class="big" style="margin-top:10px">$<span data-price="${p.price}">${p.price}</span><span style="font-size:15px;color:var(--grey)">/mo</span></div>
 <p style="color:var(--grey);font-size:14px;line-height:1.65">${p.tools} deep tools + all 54 free Shopify tools<br>
 ${p.orders.toLocaleString()} orders/mo · overage ${p.over}/order, capped at ${p.cap}/mo<br>
 WhatsApp sends ${p.wa}/mo · Team ${p.team===999?'unlimited':p.team} seat${p.team===1?'':'s'} · ${p.stores}<br>
 History ${p.history} · ${p.support}</p>
 <p style="color:var(--grey);font-size:12.5px;line-height:1.55">Includes: ${PAID.filter(x=>x.tier<=p.level).map(x=>x.name).join(', ')}.</p>
 <p class="rfnote" data-annualtotal="${p.price}">Monthly billing shown. Or annual: $${(p.price*0.8*12).toFixed(2)} billed once a year (20% less).</p>
 <div class="rfactions" style="margin-top:auto;padding-top:14px"><button class="btn ${k===PLAN?'btn-green':''}" data-plan="${p.name}">${k===PLAN?'Current preview plan':'Choose '+p.name+' (preview)'}</button></div></section>`}).join('')}</div>
 <section class="panel glass"><h3>Usage (sample)</h3><div class="meter"><i style="width:${Math.min(100,642/cur.orders*100)}%"></i></div>
 <p style="font-size:14px;color:var(--grey)">642 / ${cur.orders.toLocaleString()} orders · WhatsApp sends ${PLAN==='basic'?'300/mo included for digest + review requests':'1,240 / '+cur.wa} · Extra orders ${cur.over} each, capped at ${cur.cap}/month — no surprise bill. Email marketing is postponed (roadmap), not billed or included today.</p></section>
 <div class="grid2b"><section class="panel glass"><h3>Subscription (sample)</h3>
 ${rows([['Plan',cur.name+' · $'+cur.price+'/mo'],['Trial status','Trial active (sample)'],['Trial ends','14 days after signup — exact date shown live'],['Payment method','No card on file in preview'],['Annual total billed','$'+(cur.price*0.8*12).toFixed(2)+' / year if annual chosen'],['Refund','Full refund within 7 days of your first payment; after that, cancel stops future billing']])}
 <div class="rfactions"><button class="btn" id="payBtn">Add payment method (preview)</button>
 <button class="btn" id="cancelBtn">Cancel subscription</button></div>
 <p class="rfnote" id="billingOut"></p></section>
 <section class="panel glass"><h3>Invoices (sample)</h3><div class="tblwrap" tabindex="0"><table class="tbl"><tr><th>Invoice</th><th>Period</th><th>Amount</th><th>Status</th></tr>
 <tr><td>INV-0002</td><td>This month</td><td>$${cur.price}.00</td><td>Trial — $0 due</td></tr>
 <tr><td>INV-0001</td><td>Last month</td><td>$${cur.price}.00</td><td>Paid (sample)</td></tr></table></div>
 <p class="rfnote">Live invoices download as PDF from here.</p></section></div>`},
team:()=>{const cap=PLANS[PLAN].team;return `<div class="vhead"><div><h2>Team</h2><p>${PLANS[PLAN].name} includes ${cap===999?'unlimited':cap} seat${cap===1?'':'s'}. Owner cannot be removed. Sample preview.</p></div><div class="sp">${sampleTag()}</div></div>
 ${planSwitcher()}
 <section class="panel glass"><div id="teamList">
 <div class="rfrow"><span><b>Store owner</b> · Owner</span><span class="pill dark">Owner · cannot remove</span></div>
 ${PLAN!=='basic'?'<div class="rfrow"><span><b>Support</b> · Member</span><button class="btn" data-remove>Remove</button></div>':''}
 <div class="rfrow"><span><b>invited@store.example</b> · Viewer · <i>pending invite</i></span><button class="btn" data-remove>Revoke</button></div></div>
 <form id="inviteForm" style="margin-top:16px"><div class="fgrid"><label>Invite by email<input name="email" type="email" required autocomplete="email" placeholder="name@store.com"></label>
 <label>Role<select name="role"><option>Member</option><option>Admin</option><option>Viewer</option></select></label></div>
 <div class="rfactions"><button class="btn btn-green" type="submit">Send invite</button></div>
 <p class="rfnote" id="teamOut">Seats used: ${PLAN==='basic'?'2 of 1 — over Basic cap, upgrade or revoke the pending invite':'3 of '+(cap===999?'unlimited':cap)} (sample).</p></form></section>`},
store:()=>`<div class="vhead"><div><h2>Store connection</h2><p>You connect Shopify yourself through Shopify's approval screen. RuhiFlow never asks for your Shopify password. <b>Not connected in this preview.</b></p></div><div class="sp">${sampleTag('Not connected')}</div></div>
 <section class="panel glass"><form id="storeForm"><div class="fgrid">
 <label>Store URL<input name="url" type="text" value="demo-store.myshopify.com" required autocomplete="url" pattern="[A-Za-z0-9.\\-]+\\.[A-Za-z]{2,}(/.*)?" title="Enter a store domain like demo-store.myshopify.com"></label>
 <label>Store country<select name="country" id="countrySel">${COUNTRIES.map(c=>`<option>${c}</option>`).join('')}</select></label>
 <label>Timezone<select name="tz"><option>America/New_York</option><option>America/Chicago</option><option>America/Los_Angeles</option><option>Europe/London</option><option>Europe/Berlin</option><option>Asia/Dhaka</option></select></label>
 <label>Currency<select name="currency"><option>USD</option><option>GBP</option><option>EUR</option><option>AUD</option><option>BDT</option></select></label></div>
 <div class="rfactions"><button class="btn btn-green" type="submit">Connect store (preview)</button>
 <button class="btn" type="button" id="disconnectBtn">Disconnect</button><span class="pill dark">○ Not connected · sample store</span></div>
 <div class="out" id="storeOut"></div></form></section>
 <div class="grid2b"><section class="panel glass"><h3>Connector route &amp; scopes</h3>
 <p style="color:var(--grey);font-size:14px;line-height:1.65">Live automation needs a Shopify app connector (unlisted/public app, review + protected-data approval where Shopify requires it).
 RuhiFlow is sold website-only and is <b>not</b> claimed as Shopify App Store listed. Requested scopes (preview): read orders, products, inventory, discounts, fulfillments; write only where a tool action needs it and you approved the rule.</p></section>
 <section class="panel glass"><h3>Sync history (sample)</h3>
 ${rows([['Last live sync','Never — preview only'],['Sample data','642 orders · $53,928 revenue · AOV $84'],['Stores on '+PLANS[PLAN].name,PLANS[PLAN].stores]])}
 <p class="rfnote">Premium multi-store switcher is a preview design; no second store is connected.</p></section></div>`,
notifications:()=>`<div class="vhead"><div><h2>Notifications</h2><p>One daily digest, not spam. Inbox, channels and quiet hours — sample preview.</p></div><div class="sp">${sampleTag()}</div></div>
 <section class="panel glass"><h3>Inbox (sample)</h3>
 ${[['09:00','Digest: yesterday profit $1,108, leaks stopped $312'],['08:40','Margin guard capped FLASH30 at 21.4%'],['Yesterday','Desk lamp stock 5.8 days — PO draft ready']].map(n=>`<div class="rfrow"><span><b>${n[0]}</b> · ${n[1]}</span><span class="pill dark">sample</span></div>`).join('')}</section>
 <section class="panel glass"><h3>Alert preferences</h3>${[['Daily digest','Every morning 9:00, covers yesterday'],['Margin guard blocks','When a code is stopped'],['COD risk flags','High-risk orders only'],['Stock warnings','Before you run out'],['Weekly summary','Monday morning']].map((n,i)=>`
 <label class="toggle"><input type="checkbox" data-notif ${i<4?'checked':''}><span>${n[0]}<small>${n[1]}</small></span></label>`).join('')}
 <div class="fgrid" style="margin-top:14px">
 <label>Channel<select id="notifChannel"><option>WhatsApp + email</option><option>WhatsApp only</option><option>Email only</option><option>Dashboard only</option></select></label>
 <label>Quiet hours start<input type="time" id="quietStart" value="22:00"></label>
 <label>Quiet hours end<input type="time" id="quietEnd" value="07:00"></label></div>
 <div class="out" id="notifOut"></div></section>`,
settings:()=>`<div class="vhead"><div><h2>Settings</h2><p>Account, security, language and guard defaults. Sample preview — nothing is saved live.</p></div><div class="sp">${sampleTag()}</div></div>
 <section class="panel glass"><form id="setForm"><div class="fgrid">
 <label>Your name<input name="name" autocomplete="name" placeholder="Your name"></label>
 <label>Language<select name="lang"><option>English</option><option>Deutsch (at launch)</option><option>Français (at launch)</option><option>Español (at launch)</option><option>Italiano (at launch)</option></select></label>
 <label>Default margin floor %<input name="floor" type="number" value="25" min="0" max="100" required></label>
 <label>Store country<select name="country">${COUNTRIES.map(c=>`<option>${c}</option>`).join('')}</select></label>
 <label>Timezone<select name="tz"><option>America/New_York</option><option>America/Chicago</option><option>America/Los_Angeles</option><option>Europe/London</option><option>Europe/Berlin</option><option>Asia/Dhaka</option></select></label>
 <label>Currency<select name="currency"><option>USD</option><option>GBP</option><option>EUR</option><option>AUD</option><option>BDT</option></select></label>
 <label>Current password<input name="pw0" type="password" autocomplete="current-password"></label>
 <label>New password<input name="pw1" type="password" autocomplete="new-password" placeholder="Min 8 characters"></label>
 <label>Confirm password<input name="pw2" type="password" autocomplete="new-password"></label></div>
 <label class="toggle"><input type="checkbox" id="showPw"><span>Show passwords</span></label>
 <div class="rfactions"><button class="btn btn-green" type="submit">Save settings</button></div>
 <div class="out" id="setOut"></div></form></section>
 <div class="grid2b"><section class="panel glass"><h3>Account security (preview)</h3>
 ${rows([['Two-factor authentication','Not set up in preview'],['Active sessions','1 session (this browser, sample)'],['Last sign-in','Sample only']])}
 <div class="rfactions"><button class="btn" data-security="2FA setup">Set up 2FA (preview)</button>
 <button class="btn" data-security="Session revoke">Revoke other sessions</button></div></section>
 <section class="panel glass"><h3>Your data</h3>
 <p style="color:var(--grey);font-size:14px;line-height:1.6">Export your dashboard data or delete your account. Deletion is permanent live; in preview nothing is deleted.</p>
 <div class="rfactions"><button class="btn" data-security="Data export">Export my data</button>
 <button class="btn" data-security="Account delete">Delete account</button></div>
 <p class="rfnote" id="secOut"></p></section></div>`,
help:()=>`<div class="vhead"><div><h2>Help</h2><p>Answers first, humans when you need them. ${PLANS[PLAN].support} on ${PLANS[PLAN].name}.</p></div>
 <div class="sp"><button class="btn btn-green" id="askBtn2">Ask Ruhi</button></div></div>
 <section class="panel glass">${[['How do I connect Shopify?','Store connection page → enter your store URL → approve on Shopify through the connector. We never see your password. Live automation needs the Shopify app-connector route (unlisted/public app, review and protected-data approval where Shopify requires it). RuhiFlow is sold website-only; no Shopify App Store listing is claimed. Until connected, this is a sample preview with 0 live sources.'],
 ['What happens after the 14-day trial?','54 Shopify tools are included free with any paid plan. During your 14-day trial everything is open. If you do not pick a plan, dashboard access pauses — no card was taken, so nothing is charged.'],
 ['Why was a discount blocked?','The margin guard inside Profit analytics stopped a code that would drop margin under your floor. Sample: SAVE30 leaves 15.8% margin vs a 25% floor; biggest safe discount is 21.4%. Blocking at checkout needs the Shopify discount/checkout function through the connector.'],
 ['Can I cancel anytime?','Yes — Cancel subscription is in Billing & plan. Full refund within 7 days of your first payment; after that, cancelling stops future billing.'],
 ['Is email marketing included?','No. Email marketing is postponed on the roadmap and is not included or billed today. Email flow audit + templates is included as shown per plan.'],
 ['What are the platform limits?','Checkout, cart drawer, subscriptions, POS, backup, widgets and each sales channel need their connector/extension and Shopify permissions. Every paid tool page states its honest limit; nothing runs live from this preview.']].map(f=>`
 <details style="padding:12px 0;border-bottom:1px solid rgba(20,20,20,.08)"><summary style="font-weight:700;cursor:pointer;min-height:44px;display:flex;align-items:center">${f[0]}</summary>
 <p style="color:var(--grey);font-size:14px;line-height:1.6">${f[1]}</p></details>`).join('')}</section>`,
notfound:()=>`<div class="vhead"><div><h2>Page not found</h2><p>That dashboard page does not exist. Pick a tool from Overview or search above.</p></div>
 <div class="sp"><button class="btn btn-green" data-go="#/overview">← Overview</button></div></div>`,
};
function showView(html,title){
 $$s('.view').forEach(v=>v.remove());
 $s('#view-overview').classList.remove('on');
 const d=document.createElement('div');d.className='view on';d.innerHTML=html;main.appendChild(d);
 document.title=title+' · RuhiFlow Dashboard (sample preview)';window.scrollTo({top:0});
 bindView(d);return d;
}
function showOverview(){
 $$s('.view').forEach(v=>v.remove());
 $s('#view-overview').classList.add('on');
 document.title='Overview · RuhiFlow Dashboard (sample preview)';
}
function bindDeep(root,slug,locked){
 const sn=root.querySelector('[data-syncnow]');
 if(sn&&!locked)sn.onclick=()=>{sn.disabled=true;const old=sn.textContent;sn.textContent='Syncing preview…';
  setTimeout(()=>{sn.disabled=false;sn.textContent=old;const o=root.querySelector('[data-synclog]');
   if(o)o.innerHTML='<div class="rfrow"><span><b>Now</b> · Preview sync simulated — no live source is connected, so sample numbers are unchanged</span><span class="pill dark">sample</span></div>';
   toast('Preview sync simulated · 0 live sources connected')},600)};
 const pz=root.querySelector('[data-pause]');
 if(pz&&!locked)pz.onclick=()=>{const on=pz.textContent.includes('Pause');
  pz.textContent=on?'Resume autopilot':'Pause autopilot';
  const head=root.querySelector('[data-autopilot-head]');
  if(head)head.textContent=on?'○ Autopilot paused (preview) — sample store, not connected':'● Autopilot preview — sample store, not connected';
  toast(on?'Autopilot paused in preview — live actions would queue, not execute':'Autopilot resumed (preview)')};
 root.querySelectorAll('[data-exc]').forEach(b=>{if(locked)return;b.onclick=()=>{
  b.textContent='Done ✓';b.disabled=true;
  const o=root.querySelector('[data-excout]');if(o)o.textContent='Exception approved in preview — live, autopilot would execute it now.';
  toast('Approved (preview)')}});
 const q=root.querySelector('[data-dsearch]');
 const applyFilter=()=>{const t=q?q.value.toLowerCase():'';
  let shown=0;root.querySelectorAll('[data-dtable] tr').forEach((r,i)=>{if(i){const show=r.textContent.toLowerCase().includes(t);r.style.display=show?'':'none';if(show)shown++}});
  const em=root.querySelector('[data-dempty]');if(em)em.hidden=shown>0;};
 if(q)q.oninput=applyFilter;
 const dc=root.querySelector('[data-dclear]');if(dc)dc.onclick=()=>{if(q)q.value='';applyFilter()};
 const ex=root.querySelector('[data-dexport]');
 if(ex&&!locked)ex.onclick=()=>{const rows=[...root.querySelectorAll('[data-dtable] tr')].filter(r=>r.style.display!=='none').map(r=>[...r.children].map(c=>'"'+c.textContent.replace(/"/g,'""')+'"').join(','));
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([rows.join('\n')],{type:'text/csv'}));
  a.download='ruhiflow-'+slug+'.csv';a.click();toast('CSV exported · filtered sample records')};
 const rules=root.querySelectorAll('[data-drule]');
 const upd=()=>{const o=root.querySelector('[data-druleout]');if(o)o.textContent=[...rules].filter(r=>r.checked).length+' of '+rules.length+' automation rules on'+(locked?' (locked on '+PLANS[PLAN].name+')':'')+'.'};
 rules.forEach(r=>r.onchange=()=>{upd();toast('Automation rule '+(r.checked?'on':'off')+' (preview)')});upd();
}
function bindView(root){
 root.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>location.hash=b.dataset.go);
 root.querySelectorAll('[data-planpreview]').forEach(b=>b.onclick=()=>{setPlan(b.dataset.planpreview);route();toast('Previewing as '+PLANS[PLAN].name+' · sample data')});
 const slug=location.hash.split('/').pop();
 const p=PAID.find(x=>x.slug===slug);
 if(root.querySelector('[data-deepout]'))bindDeep(root,slug,p?p.tier>PLANS[PLAN].level:false);
 if(root.querySelector('[data-rftool]'))initRfTool();
 let orderFilter='All';
 const csv=root.querySelector('#csvBtn');if(csv)csv.onclick=()=>{
  const list=ORDERS.filter(o=>orderFilter==='All'||(o[4]+' '+o[5]).includes(orderFilter));
  const blob=new Blob(['order,customer,item,total,payment,status\n'+list.map(o=>o.join(',')).join('\n')],{type:'text/csv'});
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='ruhiflow-orders.csv';a.click();toast('CSV downloaded · '+list.length+' filtered sample orders')};
 root.querySelectorAll('[data-ofilter]').forEach(b=>b.onclick=()=>{orderFilter=b.dataset.ofilter;
  root.querySelectorAll('[data-ofilter]').forEach(x=>{x.classList.remove('btn-green');x.setAttribute('aria-pressed','false')});
  b.classList.add('btn-green');b.setAttribute('aria-pressed','true');
  let shown=0;root.querySelectorAll('[data-orow]').forEach(r=>{const show=orderFilter==='All'||r.dataset.orow.includes(orderFilter);r.style.display=show?'':'none';if(show)shown++});
  const em=root.querySelector('#orderEmpty');if(em)em.hidden=shown>0;});
 root.querySelectorAll('[data-order]').forEach(b=>b.onclick=()=>{
  const o=ORDERS.find(x=>x[0]===b.dataset.order);
  const profit=o[0]==='1042'?34.50:o[3]*0.41076;
  openModal(`<h3>Order #${o[0]} (sample)</h3>`+rows([['Customer',o[1]],['Item',o[2]],['Total',money(o[3])],['Payment',o[4]],['Status',o[5]],['True profit (sample est.)',money(profit)]]))});
 const cq=root.querySelector('#custQ');if(cq)cq.oninput=()=>{let shown=0;
  root.querySelectorAll('[data-crow]').forEach(r=>{const show=r.dataset.crow.includes(cq.value.toLowerCase());r.style.display=show?'':'none';if(show)shown++});
  const em=root.querySelector('#custEmpty');if(em)em.hidden=shown>0;};
 root.querySelectorAll('[data-excapprove]').forEach(b=>b.onclick=()=>{b.textContent='Done ✓';b.disabled=true;
  const o=root.querySelector('#excOut');if(o)o.textContent='Approved in preview — live, autopilot would execute it now.';toast('Exception approved (preview)')});
 root.querySelectorAll('[data-connect]').forEach(b=>b.onclick=()=>toast(b.dataset.connect+': connect flow is preview only · 0 connected'));
 const ab=root.querySelector('#annualBtn');if(ab){let annual=false;ab.onclick=()=>{annual=!annual;ab.setAttribute('aria-pressed',annual);
  root.querySelectorAll('[data-price]').forEach(s=>s.textContent=annual?(+s.dataset.price*0.8).toFixed(2):s.dataset.price);
  ab.textContent=annual?'Monthly prices':'Annual −20%';toast(annual?'Annual prices shown · total billed once a year (see each plan)':'Monthly prices shown')}}
 root.querySelectorAll('[data-plan]').forEach(b=>b.onclick=()=>toast(b.dataset.plan===PLANS[PLAN].name?b.dataset.plan+' is the current preview plan':b.dataset.plan+' selected · checkout opens at launch (preview)'));
 const pay=root.querySelector('#payBtn');if(pay)pay.onclick=()=>{root.querySelector('#billingOut').textContent='Payment method capture is preview only — no card is collected here.'};
 const cancel=root.querySelector('#cancelBtn');if(cancel)cancel.onclick=()=>{
  const box=$s('#modalBox');
  box.innerHTML=`<h3>Cancel subscription? (preview)</h3>
  <p style="color:var(--grey);font-size:14px;line-height:1.6;margin-top:8px">This is a preview — nothing will be cancelled and no charge changes here. Live, cancelling stops future billing at the end of the current period, you keep access until then, and a full refund applies within 7 days of your first payment. You can resubscribe anytime.</p>
  <div class="rfactions"><button class="btn btn-green" type="button" id="cancelKeep">Keep my plan</button>
  <button class="btn" type="button" id="cancelConfirm">Yes, cancel (preview)</button></div>`;
  $s('#modal').classList.add('on');
  const keep=box.querySelector('#cancelKeep'),conf=box.querySelector('#cancelConfirm');
  keep.onclick=()=>{$s('#modal').classList.remove('on');root.querySelector('#billingOut').textContent='Kept your plan — nothing changed (preview).';toast('Plan kept · nothing changed');cancel.focus()};
  conf.onclick=()=>{$s('#modal').classList.remove('on');root.querySelector('#billingOut').textContent='Cancel confirmed in preview only — nothing was cancelled. Live, future billing would stop and access would run to the end of the period.';toast('Cancel confirmed (preview) · nothing cancelled');cancel.textContent='Subscription cancelled (preview)';cancel.disabled=true};
  keep.focus()};
 const inv=root.querySelector('#inviteForm');if(inv)inv.onsubmit=e=>{e.preventDefault();
  const cap=PLANS[PLAN].team;const used=root.querySelectorAll('#teamList .rfrow').length;
  const out=root.querySelector('#teamOut');
  if(cap!==999&&used>=cap){out.textContent='Seat cap reached on '+PLANS[PLAN].name+' ('+cap+'). Upgrade or remove a seat before inviting.';toast('Team seat cap reached');return}
  const em=inv.elements.email.value,role=inv.elements.role.value;
  root.querySelector('#teamList').insertAdjacentHTML('beforeend',`<div class="rfrow"><span><b>${esc(em)}</b> · ${esc(role)} · <i>pending invite</i></span><button class="btn" data-remove>Revoke</button></div>`);
  bindRemove(root);out.textContent='Pending invite prepared for '+em+' (preview, no email sent).';toast('Invite pending (preview)');inv.reset()};
 bindRemove(root);
 const sf=root.querySelector('#storeForm');if(sf)sf.onsubmit=e=>{e.preventDefault();
  root.querySelector('#storeOut').innerHTML=rows([['Store',esc(sf.elements.url.value)],['Country',esc(sf.elements.country.value)],['Timezone',esc(sf.elements.tz.value)],['Currency',esc(sf.elements.currency.value)],['Status','Not connected — preview only, sample store shown']]);
  toast('Preview only · store not connected')};
 const dc=root.querySelector('#disconnectBtn');if(dc)dc.onclick=()=>toast('Nothing to disconnect — preview is not connected');
 const notifUpd=()=>{const on=root.querySelectorAll('[data-notif]:checked').length;const o=root.querySelector('#notifOut');
  if(o)o.innerHTML=`<p style="font-size:14px">${on} of 5 alerts on · channel ${esc(root.querySelector('#notifChannel')?.value||'')} · quiet ${esc(root.querySelector('#quietStart')?.value||'')}–${esc(root.querySelector('#quietEnd')?.value||'')} (preview).</p>`};
 root.querySelectorAll('[data-notif]').forEach(c=>c.onchange=notifUpd);
 ['#notifChannel','#quietStart','#quietEnd'].forEach(sel=>{const e=root.querySelector(sel);if(e)e.onchange=notifUpd});
 const showPw=root.querySelector('#showPw');if(showPw)showPw.onchange=()=>{
  root.querySelectorAll('input[type=password],input[data-pw]').forEach(i=>{i.type=showPw.checked?'text':'password';i.dataset.pw='1'})};
 const set=root.querySelector('#setForm');if(set)set.onsubmit=e=>{e.preventDefault();
  const p0=set.elements.pw0.value,p1=set.elements.pw1.value,p2=set.elements.pw2.value,out=root.querySelector('#setOut');
  if(p1&&!p0){out.innerHTML='<p style="color:#b3261e;font-weight:700">Enter your current password to change it.</p>';return}
  if(p1&&(p1.length<8||p1!==p2)){out.innerHTML='<p style="color:#b3261e;font-weight:700">Password must be 8+ characters and match.</p>';return}
  out.innerHTML=rows([['Name',esc(set.elements.name.value||'—')],['Language',esc(set.elements.lang.value)],['Margin floor',esc(set.elements.floor.value)+'%'],['Country',esc(set.elements.country.value)],['Timezone',esc(set.elements.tz.value)],['Currency',esc(set.elements.currency.value)],['Password',p1?'Updated (preview)':'Unchanged']]);
  toast('Settings saved (preview)')};
 root.querySelectorAll('[data-security]').forEach(b=>b.onclick=()=>{
  const o=root.querySelector('#secOut');if(o)o.textContent=b.dataset.security+': preview only — nothing changed live.';toast(b.dataset.security+' (preview)')});
 const a2=root.querySelector('#askBtn2');if(a2)a2.onclick=openAsk;
}
function bindRemove(root){root.querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{b.closest('.rfrow').remove();toast('Removed (preview)')})}
function openModal(html){$s('#modalBox').innerHTML=html+'<div class="rfactions"><button class="btn btn-green" onclick="document.getElementById(\'modal\').classList.remove(\'on\')">Close</button></div>';
 $s('#modal').classList.add('on')}
$s('#modal').addEventListener('click',e=>{if(e.target.id==='modal')e.target.classList.remove('on')});
function openAsk(){$s('#askPanel').classList.add('on');$s('#askInput').focus()}
function syncNav(kind,slug){
 const core={'profit-analytics':'Profit analytics','seo-speed-bulk-optimizer':'SEO + speed bulk optimizer','email-flow-audit-templates':'Email flow audit + templates','review-collection':'Review collection','shipping-tracking':'Shipping & tracking','upsell-bundle-discount-aov':'Upsell & bundle'};
 $$s('#nav .nav').forEach(b=>{
  let on=false;
  if(kind==='overview'||kind===''||!kind)on=b.dataset.tool==='Overview';
  else if(kind==='tool')on=core[slug]?core[slug]===b.dataset.tool:b.dataset.tool==='Paid tools';
  else if(kind==='free')on=b.dataset.tool==='Free Shopify tools';
  else if(kind==='orders')on=b.dataset.tool==='Orders';
  else if(kind==='settings')on=b.dataset.tool==='Settings';
  else on=b.dataset.view===kind;
  b.classList.toggle('on',on);
  if(on)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});
}
function route(){
 const h=location.hash.replace(/^#\/?/,'');
 const [kind,slug]=h.split('/');
 if(window.closeDrawer)window.closeDrawer(false);
 syncNav(kind,slug);
 if(kind==='tool'){const p=PAID.find(x=>x.slug===slug);if(p){showView(paidView(p),p.name);return}}
 if(kind==='free'){const f=FREE.find(x=>x.slug===slug);if(f){showView(freeView(f),f.name);return}}
 if(kind===''||kind==='overview'){showOverview();return}
 if(STATIC[kind]){showView(STATIC[kind](),kind[0].toUpperCase()+kind.slice(1));return}
 showView(STATIC.notfound(),'Page not found');
}
window.addEventListener('hashchange',route);

/* technical audit fixes */
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){const m=document.getElementById('modal');
  if(m&&m.classList.contains('on'))m.classList.remove('on')}});
matchMedia('(min-width:761px)').addEventListener('change',e=>{
 if(e.matches){document.body.classList.remove('drawer');
  const sc=document.querySelector('.scrim');if(sc)sc.classList.remove('on')}});
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-plan]');
 if(b){setPlan(b.dataset.plan.toLowerCase());route();
  toast('Previewing as '+b.dataset.plan+' · sample data')}
 const ab=e.target.closest('#annualBtn');
 if(ab)setTimeout(()=>{const on=ab.getAttribute('aria-pressed')==='true';
  document.querySelectorAll('.planNote').forEach(n=>n.textContent=on?'Billed annually.':'Billed monthly.')},30);
},true);
