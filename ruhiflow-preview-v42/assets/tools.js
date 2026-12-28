/* NO SHORTCUT PLEASE - RuhiFlow real free tools, Papa 2026-12-26.
   Client-side only: inputs never leave the browser in this preview.
   Tools that need live/API data run in honest manual/paste mode. */
(function(){
"use strict";
var form=document.querySelector('[data-rftool]'); if(!form)return;
var slug=form.getAttribute('data-rftool'), kind=form.getAttribute('data-kind');
var out=form.querySelector('.rfout'), preview=form.querySelector('.rfpreview');
/* Named lookup via querySelector, never form.elements[n]: fields named
   length/item collide with HTMLFormControlsCollection.length/.item(). */
function f(n){return form.querySelector('[name="'+n+'"]')}
/* Example-data chip: initial output uses example/default values on every
   tool, so it is labelled until a field actually differs from its default. */
var rfFields=Array.prototype.slice.call(form.querySelectorAll('input,textarea,select'));
var rfInitial=rfFields.map(function(el){return String(el.value||'')});
var rfUserChanged=false;
var exampleChip=document.createElement('div');
exampleChip.setAttribute('role','status');
var rfGrid=form.querySelector('.rfgrid');
if(rfGrid&&rfGrid.parentNode)rfGrid.parentNode.insertBefore(exampleChip,rfGrid.nextSibling);
else if(out&&out.parentNode)out.parentNode.insertBefore(exampleChip,out);
function isExampleResult(){
 if(rfUserChanged)return false;
 for(var i=0;i<rfFields.length;i++){if(String(rfFields[i].value||'')!==rfInitial[i])return false}
 return true;
}
function refreshExampleChip(){
 var ex=isExampleResult();
 exampleChip.className='rfexample '+(ex?'is-example':'is-yours');
 exampleChip.textContent=ex?'Example result \u2014 enter your numbers':'Your result \u2014 based on the numbers you entered';
}
function v(n){var e=f(n);return e?String(e.value||'').trim():''}
var rfClamp='';function num(n,d){var x=parseFloat(v(n));if(!isFinite(x))return d||0;if(x<0){rfClamp='Negative values were treated as 0';x=0}if(x>1e12){rfClamp='Very large values were capped';x=1e12}if(/pct$/i.test(n)&&!/^(markupPct|liftPct|dutyPct)$/.test(n)&&x>100){rfClamp='Percentages over 100% were capped at 100%';x=100}return x}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function money(x){if(!isFinite(x))return '—';if(Math.abs(x)<0.005)x=0;var s=x<0?'-$':'$';return s+Math.abs(x).toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2})}
function fmt(x,d){if(isFinite(x)&&Math.abs(x)<0.0000001)x=0;return isFinite(x)?Number(x).toLocaleString(undefined,{maximumFractionDigits:d==null?2:d}):'—'}
function pct(x){return isFinite(x)?fmt(x,2)+'%':'—'}
function rows(list){return '<div class="rfrows">'+list.map(function(r){return '<div class="rfrow"><span>'+esc(r[0])+'</span><b>'+r[1]+'</b></div>'}).join('')+'</div>'}
function show(title,big,body){refreshExampleChip();var note=rfClamp?'<p class="rfclampnote">Check your numbers: '+rfClamp+'.</p>':'';rfClamp='';out.innerHTML='<h3>'+esc(title)+'</h3>'+(big?'<div class="big">'+big+'</div>':'')+(body||'')+note}
function list(items){return '<ul>'+items.map(function(x){return '<li>'+x+'</li>'}).join('')+'</ul>'}
function words(s){return (String(s).toLowerCase().match(/[a-z0-9][a-z0-9'-]*/g)||[])}
function lines(s){return String(s).split(/\n+/).map(function(x){return x.trim()}).filter(Boolean)}
function copyText(text,btn){function done(){if(btn){var o=btn.textContent;btn.textContent='Copied ✓';setTimeout(function(){btn.textContent=o},1600)}}
 if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(text).then(done).catch(function(){fallback()})}else fallback();
 function fallback(){var ta=document.createElement('textarea');ta.value=text;document.body.appendChild(ta);ta.select();try{document.execCommand('copy')}catch(e){}ta.remove();done()}}
function download(name,content,type){var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([content],{type:type||'text/plain'}));a.download=name;document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},400)}
var lastText='';
function fileSize(bytes){if(bytes<1024)return bytes+' B';if(bytes<1048576)return (bytes/1024).toFixed(1)+' KB';return (bytes/1048576).toFixed(2)+' MB'}
function textResult(title,text,note){lastText=text;show(title,'','<pre>'+esc(text)+'</pre>'+(note?'<p>'+esc(note)+'</p>':''))}

/* ---------- calculators ---------- */
function profitCalc(feeDefault){
 var price=num('price'),shipCharged=num('shipCharged'),cost=num('cost'),shipPaid=num('shipPaid'),feePct=(f('feePct')&&v('feePct')==='')?0:num('feePct',feeDefault),ad=num('ad'),refundPct=num('refundPct');
 var revenue=price+shipCharged, fees=revenue*feePct/100, refund=revenue*refundPct/100;
 var profit=revenue-cost-shipPaid-fees-ad-refund;
 return {revenue:revenue,fees:fees,profit:profit,margin:revenue?profit/revenue*100:0};
}
function qrSvg(text,size){try{var q=new QRCode(-1,QRErrorCorrectLevel.M);q.addData(unescape(encodeURIComponent(text)));q.make();var n=q.getModuleCount(),tile=size/n,rects='';for(var r=0;r<n;r++)for(var c=0;c<n;c++)if(q.isDark(r,c))rects+='<rect x="'+(c*tile).toFixed(1)+'" y="'+(r*tile).toFixed(1)+'" width="'+Math.ceil(tile)+'" height="'+Math.ceil(tile)+'"/>';return '<svg width="'+size+'" height="'+size+'" viewBox="0 0 '+size+' '+size+'" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="QR code"><rect width="100%" height="100%" fill="#fff"/><g fill="#0a0a0a">'+rects+'</g></svg>'}catch(e){return '<p>QR text too long</p>'}}
function calc(){
 var a,b,c,d,e,g;
 if(slug==='shopify-landed-cost-tariff-calculator'){var customs=num('unitCost')*num('qty'),duty=customs*num('dutyPct')/100,mpf=customs>0?Math.min(651.50,Math.max(31.67,customs*0.003464)):0,hmf=customs*0.00125;
var total=customs+duty+mpf+hmf+num('freight')+num('broker')+num('other'),per=num('qty')?total/num('qty'):0;
var profit=num('price')-per-num('price')*num('feePct')/100;
var denom30=1-0.30-num('feePct')/100,priceFor30=denom30>0?per/denom30:null;
show('Landed cost per unit',money(per),rows([['Customs value',money(customs)],['Duty at '+pct(num('dutyPct')),money(duty)],['MPF 0.3464% (min $31.67 / max $651.50)',money(mpf)],['Harbor Maintenance 0.125% (ocean)',money(hmf)],['Freight + broker + other',money(num('freight')+num('broker')+num('other'))],['Total landed shipment',money(total)],['Profit at '+money(num('price')),money(profit)+' ('+pct(num('price')?profit/num('price')*100:0)+')'],['Price needed for 30% margin',priceFor30===null?'No price hits 30% at this fee %':money(priceFor30)]])+'<p>Rates checked 27 Dec 2026: MPF 0.3464%, HMF 0.125% (CBP). Duty depends on your HS code and country of origin — confirm in the official HTS before ordering; US de minimis ended 29 Aug 2025. Next step: if margin is under 25%, raise price or renegotiate freight before you reorder.</p>');return;}
 if(slug==='tiktok-shop-fee-calculator'){var rev=num('price')+num('shipCharged'),comm=rev*num('feePct')/100,aff=num('price')*num('affiliatePct')/100;
var profit=rev-num('cost')-num('shipPaid')-comm-aff-num('ad');
var beDenom=1-num('feePct')/100-num('affiliatePct')/100,be=beDenom>0?(num('cost')+num('shipPaid')+num('ad')-num('shipCharged')*(1-num('feePct')/100))/beDenom:null;
show('Profit per TikTok Shop order',money(profit),rows([['Buyer pays',money(rev)],['TikTok commission '+pct(num('feePct')),money(comm)],['Affiliate commission',money(aff)],['Product + shipping + ads',money(num('cost')+num('shipPaid')+num('ad'))],['Margin',pct(rev?profit/rev*100:0)],['Break-even price',be===null?'No break-even at these rates':money(be)],['Profit if affiliate were 20%',money(profit-num('price')*(20-num('affiliatePct'))/100)]])+'<p>Commission reports conflict (6% vs 8% since Aug 2026) — rate is editable; verify your category rate in TikTok Seller Academy. Checked 27 Dec 2026. Next step: only raise affiliate % if profit stays positive at 20%.</p>');return;}
 if(slug==='walmart-marketplace-fee-calculator'){var ref=num('price')*num('referralPct')/100,fees=ref+num('wfsFee')+num('storage');
var profit=num('price')-fees-num('cost')-num('inbound')-num('ad');
var wDenom=1-0.30-num('referralPct')/100,price30=wDenom>0?(num('cost')+num('inbound')+num('ad')+num('wfsFee')+num('storage'))/wDenom:null;
show('Profit per Walmart unit',money(profit),rows([['Referral fee '+pct(num('referralPct')),money(ref)],['WFS fulfillment + storage',money(num('wfsFee')+num('storage'))],['Product + inbound + ads',money(num('cost')+num('inbound')+num('ad'))],['Margin',pct(num('price')?profit/num('price')*100:0)],['Price needed for 30% margin',price30===null?'No price hits 30% at this referral %':money(price30)]])+'<p>Walmart referral fees run across 36 category tiers — enter your category rate from Seller Center; WFS fee depends on size/weight tier. Checked 27 Dec 2026. Next step: compare this margin with the same product on Amazon before sending inventory to WFS.</p>');return;}
 if(slug==='amazon-acos-tacos-calculator'){var acos=num('adSales')?num('adSpend')/num('adSales')*100:0,tacos=num('totalSales')?num('adSpend')/num('totalSales')*100:0;
var be=num('marginPct'),cpc=num('clicks')?num('adSpend')/num('clicks'):0,cvr=num('clicks')?num('orders')/num('clicks')*100:0;
var aov=num('orders')?num('adSales')/num('orders'):0,maxCpc=aov*be/100*(cvr/100);
var verdict=(!num('adSpend')||!num('adSales'))?'Enter ad spend and ad sales to judge ACOS':acos<be*0.7?'Profitable — room to scale carefully':acos<be?'Profitable but thin — tighten bids':'Above break-even — cut bids or fix listing/price';
show('ACOS '+pct(acos)+' · TACOS '+pct(tacos),esc(verdict),rows([['Break-even ACOS (= margin)',pct(be)],['Ad profit after ads',money(num('adSales')*be/100-num('adSpend'))],['Average CPC',money(cpc)],['Conversion rate',pct(cvr)],['Average order value',money(aov)],['Max CPC at break-even',money(maxCpc)]])+'<p>ACOS alone lies: watch TACOS — if TACOS falls while total sales grow, ads are building organic rank. Next step: bids above max CPC need a price or conversion fix first.</p>');return;}
 if(slug==='etsy-sale-profit-calculator'){function prof(p){var rev=p+num('shipCharged');var f=rev*num('feePct')/100+Math.min(rev*num('offsitePct')/100,100)+0.20;return rev-num('cost')-num('shipPaid')-f}
var salePrice=num('price')*(1-Math.min(100,Math.max(0,num('salePct')))/100),before=prof(num('price')),after=prof(salePrice);
var lift=after>0?Math.max(0,(before/after-1)*100):Infinity;
show('Profit during the sale',money(after)+' / order',rows([['Sale price',money(salePrice)],['Profit before sale',money(before)],['Profit lost per order',money(before-after)],['Margin during sale',pct((salePrice+num('shipCharged'))?after/(salePrice+num('shipCharged'))*100:0)],['Extra orders needed to break even',isFinite(lift)?pct(lift):'Never at this margin']])+'<p>Fees checked 27 Dec 2026: transaction 6.5% + payment ~3% + $0.20 listing (editable combined rate). Next step: run the sale only if your usual sale lift beats the break-even lift above.</p>');return;}
 if(slug==='etsy-ads-roas-calculator'){var spend=num('budget')*num('days'),roas=spend?num('revenue')/spend:0,beRoas=num('marginPct')?100/num('marginPct'):0;
var cpo=num('orders')?spend/num('orders'):0,maxCpo=num('price')*num('marginPct')/100;
var profit=num('revenue')*num('marginPct')/100-spend;
show('ROAS '+fmt(roas,2)+'×',!spend?'Enter a daily budget and revenue':profit>=0?'Ads are paying for themselves':'Ads are losing money',rows([['Total spend',money(spend)],['Break-even ROAS',fmt(beRoas,2)+'×'],['Cost per order',money(cpo)],['Max cost per order your margin allows',money(maxCpo)],['Profit after ads',money(profit)],['Daily budget at break-even for this revenue',money(num('days')?num('revenue')*num('marginPct')/100/num('days'):0)]])+'<p>Next step: if ROAS is under break-even for 2 weeks, cut budget to your best listing only — Etsy Ads cannot target keywords, so listing quality is the lever.</p>');return;}
 if(slug==='amazon-fba-storage-aged-fee-calculator'){var monthly=num('units')*num('cuft')*num('rate'),aged=num('months')>=6?num('units')*num('agedPerUnit'):0;
var total=monthly+aged,per=num('units')?total/num('units'):0,removalTotal=num('units')*num('removal');
var monthsToRemoval=total?removalTotal/total:0;
show('Storage cost '+money(total)+' / month',money(per)+' per unit / month',rows([['Months in storage',fmt(num('months'),0)+(num('months')>=6?' — aged surcharge applies':' — surcharge starts at month 6 (in '+fmt(Math.max(0,6-num('months')),0)+' mo)')],['Base storage',money(monthly)],['Aged surcharge (6+ months)',money(aged)],['Next 3 months if nothing sells',money(total*3)],['Remove everything instead',money(removalTotal)],['Removal pays for itself in',fmt(monthsToRemoval,1)+' months'],['Storage as % of price',pct(num('price')?per/num('price')*100:0)]])+'<p>2026 reference rates checked 27 Dec 2026: standard storage ~$0.78/cu ft (Jan–Sep), aged surcharges from $0.50/unit rising with age; a unified age fee was announced from 1 Feb 2027 — verify your tier in Seller Central. Next step: discount or remove before the next age band.</p>');return;}
 if(slug==='print-on-demand-profit-calculator'){var rev=num('price')+num('shipCharged'),fees=rev*num('feePct')/100,ret=rev*num('returnPct')/100;
var profit=rev-num('baseCost')-num('shipPaid')-fees-ret-num('ad');
var podDenom=1-0.30-num('feePct')/100-num('returnPct')/100,price30=podDenom>0?(num('baseCost')+num('shipPaid')+num('ad'))/podDenom-num('shipCharged'):null;
show('POD profit per order',money(profit),rows([['Revenue',money(rev)],['Base + print + shipping',money(num('baseCost')+num('shipPaid'))],['Fees + return allowance + ads',money(fees+ret+num('ad'))],['Margin',pct(rev?profit/rev*100:0)],['Price needed for 30% margin',price30===null?'No price hits 30% at these fee/return %':money(price30)],['Profit on 100 orders',money(profit*100)]])+'<p>Base costs differ Printful vs Printify and by garment/region — enter your provider quote. Checked 27 Dec 2026. Next step: POD margins live or die on returns; a size chart beats a price cut.</p>');return;}
 if(slug==='sales-tax-nexus-checker'){var overSales=num('threshold')>0&&num('sales')>=num('threshold'),overTxn=num('txnThreshold')>0&&num('txns')>=num('txnThreshold');
var verdict=(overSales||overTxn)?'Likely nexus in this state — register and collect':'Under both thresholds in this state';
var headroom=Math.max(0,num('threshold')-num('sales'));
show('Nexus check',esc(verdict),rows([['Sales vs threshold',money(num('sales'))+' / '+money(num('threshold'))],['Transactions vs threshold',fmt(num('txns'),0)+' / '+fmt(num('txnThreshold'),0)],['Sales headroom left',money(headroom)],['States to check one by one',fmt(num('states'),0)]])+'<p>Thresholds checked 27 Dec 2026: most states $100,000, CA/NY/TX $500,000; some states dropped the transaction test. Marketplace sales (Amazon/Etsy/eBay) are usually collected by the marketplace — your own Shopify sales are your problem. This is a planning check, not tax advice; confirm with a CPA or your tax app before registering.</p>');return;}
 if(slug==='shopify-reorder-point-calculator'){var demandLead=num('dailySales')*num('leadDays');
var safety=Math.max(0,num('maxDaily')*num('maxLead')-demandLead);
var rop=demandLead+safety,annual=num('dailySales')*365;
var eoq=num('unitCost')&&num('holdingPct')?Math.sqrt(2*annual*num('orderCost')/(num('unitCost')*num('holdingPct')/100)):0;
show('Reorder at '+fmt(Math.ceil(rop),0)+' units left',fmt(Math.ceil(eoq),0)+' units per order (EOQ)',rows([['Demand during lead time',fmt(demandLead,0)+' units'],['Safety stock',fmt(Math.ceil(safety),0)+' units'],['Cash in safety stock',money(safety*num('unitCost'))],['Annual demand',fmt(annual,0)+' units'],['Orders per year at EOQ',eoq?fmt(annual/eoq,1):'—']])+'<p>Next step: set the reorder alert at the reorder point, not at zero — lead time is where stockouts are born. Review after every promotion; demand spikes break averages.</p>');return;}
 if(slug==='shopify-wholesale-price-calculator'){var ws=num('retail')*(1-num('wholesalePct')/100),profit=ws-num('cost')-num('shipPerUnit');
var margin=ws?profit/ws*100:0,floorDenom=1-num('minMargin')/100,floor=floorDenom>0?(num('cost')+num('shipPerUnit'))/floorDenom:null;
show('Wholesale price '+money(ws),money(profit)+' profit / unit',rows([['Retailer margin at retail',pct(num('retail')?(num('retail')-ws)/num('retail')*100:0)],['Your margin',pct(margin)],['Lowest wholesale price at '+pct(num('minMargin'))+' margin',floor===null?'No price hits that margin':money(floor)],['Profit on minimum order',money(profit*num('moq'))],['Verdict',(floor!==null&&ws>=floor&&ws>0)?'<span class="pass">Wholesale price clears your margin floor</span>':'<span class="fail">Below your floor — raise price or MOQ</span>']])+'<p>Keystone (50% off retail) is the retail norm; below that, retailers stop reordering. Next step: protect MAP pricing so wholesale buyers cannot undercut your store.</p>');return;}
 if(slug==='shopify-google-review-qr-generator'){var link='https://search.google.com/local/writereview?placeid='+encodeURIComponent(v('placeId'));
var qr=qrSvg(link,220);
preview.innerHTML='<div style="text-align:center;padding:18px"><b>'+esc(v('business'))+'</b><p>'+esc(v('headline'))+'</p>'+qr+'</div>';
textResult('Your Google review link',link,(v('placeId')?'':'Add your Place ID first — the link above will not open your review form yet. ')+'Print the QR on a thank-you insert. Find your Place ID in Google Business Profile. QR is generated locally in your browser; scan-test before printing. Next step: ask after delivery, never pay for reviews — Google removes incentivised ones.');return;}
 if(slug==='receipt-maker'){var rowsIn=lines(v('items')).map(function(l){var p=l.split('|').map(function(x){return x.trim()});return{name:p[0]||'Item',qty:Math.max(0,parseFloat(p[1])||1),price:Math.max(0,parseFloat(p[2])||0)}});
var sub=rowsIn.reduce(function(s,r){return s+r.qty*r.price},0),disc=Math.max(0,Math.min(num('discount'),sub)),tax=(sub-disc)*num('taxPct')/100,total=sub-disc+tax;
var text=v('business')+'\nRECEIPT\nCustomer: '+v('customer')+'\nDate: '+new Date().toLocaleDateString()+'\n'+rowsIn.map(function(r){return r.name+'  x'+r.qty+'  '+money(r.qty*r.price)}).join('\n')+'\nSubtotal '+money(sub)+'\nDiscount -'+money(disc)+'\nTax '+pct(num('taxPct'))+' '+money(tax)+'\nTOTAL '+money(total)+'\nPaid ('+v('method')+') '+money(num('paid'))+'\nBalance '+money(total-num('paid'))+'\nThank you for your order.';
preview.innerHTML='<pre style="white-space:pre-wrap">'+esc(text)+'</pre>';
textResult('Receipt ready',text,'Copy it, or print this page (Ctrl/Cmd+P) for a paper/PDF receipt. Next step: keep the receipt number with the order for returns and warranty claims.');return;}
 if(slug==='estimate-generator'){var rowsIn=lines(v('items')).map(function(l){var p=l.split('|').map(function(x){return x.trim()});return{name:p[0]||'Item',qty:Math.max(0,parseFloat(p[1])||1),price:Math.max(0,parseFloat(p[2])||0)}});
var sub=rowsIn.reduce(function(s,r){return s+r.qty*r.price},0),tax=sub*num('taxPct')/100,total=sub+tax,dep=total*num('depositPct')/100;
var valid=new Date(Date.now()+Math.max(0,num('validDays'))*864e5).toLocaleDateString();
var text=v('business')+'\nESTIMATE\nPrepared for: '+v('customer')+'\nDate: '+new Date().toLocaleDateString()+'  Valid until: '+valid+'\n'+rowsIn.map(function(r){return r.name+'  x'+r.qty+'  '+money(r.qty*r.price)}).join('\n')+'\nSubtotal '+money(sub)+'\nTax '+money(tax)+'\nTOTAL '+money(total)+'\nDeposit due to start ('+pct(num('depositPct'))+') '+money(dep)+'\nBalance on delivery '+money(total-dep);
preview.innerHTML='<pre style="white-space:pre-wrap">'+esc(text)+'</pre>';
textResult('Estimate ready',text,'Copy into email or print to PDF. Next step: a deposit + validity date stops scope creep and stale-price arguments.');return;}
 if(slug==='ebay-sell-through-calculator'){var str=num('active')?num('sold')/num('active')*100:0,perDay=num('sold')/90;
var days=perDay?num('active')/perDay:0,profit=num('price')*(1-num('feePct')/100)-num('cost');
var verdict=str>=60?'Strong demand — buy with confidence':str>=30?'Healthy — buy small, price sharp':str>=15?'Slow — only at a deep discount':'Weak demand — pass or expect a long hold';
show('Sell-through '+pct(str),esc(verdict),rows([['Sold per day (market)',fmt(perDay,1)],['Days for current stock to clear',fmt(days,0)],['Profit per sale after fees',money(profit)],['Margin',pct(num('price')?profit/num('price')*100:0)]])+'<p>Count sold/active from eBay sold-listings search for the exact item. Next step: high sell-through with thin profit still loses — both numbers must pass.</p>');return;}
 if(slug==='etsy-star-seller-checker'){var checks=[[num('responsePct')>=95&&num('responsePct')<=100,'Message response '+pct(num('responsePct'))+' (need 95–100%)'],[num('shipPct')>=95&&num('shipPct')<=100,'On-time shipping '+pct(num('shipPct'))+' (need 95–100%)'],[num('rating')>=4.8&&num('rating')<=5,'Rating '+fmt(num('rating'),2)+' from '+fmt(num('reviews'),0)+' reviews (need 4.8–5.0)'],[num('sales')>=300&&num('orders')>=5,'Sales '+money(num('sales'))+' / '+fmt(num('orders'),0)+' orders (need $300 + 5)']];
var score=checks.filter(function(c){return c[0]}).length/checks.length*100;
var need5=num('rating')<4.8?Math.ceil((4.8*num('reviews')-num('rating')*num('reviews'))/0.2):0;
scoreShow('Star Seller check',score,checks,'Recovery math: about '+fmt(Math.max(0,need5),0)+' straight 5-star reviews to reach 4.8 from '+fmt(num('reviews'),0)+' reviews; one new 1-star review would move your rating to '+fmt(num('reviews')>=0?(num('rating')*num('reviews')+1)/(num('reviews')+1):0,2)+'. Thresholds checked 27 Dec 2026 — Etsy reviews a rolling 3-month window. Next step: response time is the fastest fix; set a 24h reply routine.');return;}
 if(slug==='barcode-sku-generator'){var list=[];for(var i=0;i<Math.min(500,Math.max(1,Math.round(num('count'))));i++){list.push(v('prefix').toUpperCase()+'-'+(num('start')+i)+(v('variant')?'-'+v('variant').toUpperCase():''))}
preview.innerHTML='<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px">'+list.slice(0,24).map(function(s){return '<div style="border:1px dashed #999;padding:10px;text-align:center">'+qrSvg(s,80)+'<div><b>'+esc(s)+'</b></div></div>'}).join('')+'</div>';
textResult(list.length+' SKUs generated',list.join('\n'),'Internal SKUs are free to invent. Selling on Amazon/Walmart/retail needs GS1-registered UPCs — never buy cheap barcode numbers from resellers. Next step: one SKU per variant, never reuse a retired SKU.');return;}
 if(slug==='shopify-schema-generator'){var schema={'@context':'https://schema.org','@type':'Product',name:v('name'),sku:v('sku'),brand:{'@type':'Brand',name:v('brand')},offers:{'@type':'Offer',url:v('url'),priceCurrency:v('currency'),price:num('price').toFixed(2),availability:'https://schema.org/InStock',shippingDetails:{'@type':'OfferShippingDetails',shippingRate:{'@type':'MonetaryAmount',value:'0',currency:v('currency')}},hasMerchantReturnPolicy:{'@type':'MerchantReturnPolicy',returnPolicyCategory:'https://schema.org/MerchantReturnFiniteReturnWindow',merchantReturnDays:30}}};
if(v('gtin'))schema.gtin=v('gtin');
if(num('reviewCount')>0)schema.aggregateRating={'@type':'AggregateRating',ratingValue:Math.min(5,Math.max(0,num('rating'))),reviewCount:Math.round(num('reviewCount'))};
var code='<script type="application/ld+json">\n'+JSON.stringify(schema,null,2)+'\n<\/script>';
textResult('Product schema ready',code,'Warning: most Shopify themes already emit basic product schema — check for duplicates before pasting, and only include rating/GTIN that are real. Fake review schema risks Google manual action. Next step: validate in Google Rich Results Test.');return;}
 if(slug==='shopify-label-template-maker'){var card='<div style="border:1px dashed #999;padding:16px;text-align:center"><b>'+esc(v('business'))+'</b><h3>'+esc(v('headline'))+'</h3><p>'+esc(v('message'))+'</p>'+(v('code')?'<p>Next order: <b>'+esc(v('code'))+'</b></p>':'')+(v('reviewUrl')?qrSvg(v('reviewUrl'),110)+'<p>Scan to review</p>':'')+'</div>';
preview.innerHTML='<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">'+Array(Math.min(24,Math.max(1,Math.round(num('copies'))))).fill(card).join('')+'</div>';
textResult('Insert ready to print',v('business')+' — '+v('headline')+'\n'+v('message')+'\nCode: '+v('code'),'Print this page (Ctrl/Cmd+P), cut on the dashed lines. A review QR on the insert is the cheapest review tool you own. Next step: one code per insert batch so you can measure repeat orders.');return;}
 if(slug==='shopify-a-b-test-calculator'){
  var va=num('visitorsA'),ca=num('convA'),vb=num('visitorsB'),cb=num('convB');
  if(va<=0||vb<=0){show('Enter both variants','','<p>Visitors must be above zero for A and B.</p>');return}
  var pa=ca/va,pb=cb/vb,pool=(ca+cb)/(va+vb),se=Math.sqrt(pool*(1-pool)*(1/va+1/vb)),z=se?(pb-pa)/se:0;
  var p=2*(1-norm(Math.abs(z))),conf=num('confidence',95)>=99?99:num('confidence',95)>=95?95:90,need=conf>=99?2.576:conf>=95?1.96:1.645;
  var verdict=Math.abs(z)>=need?(pb>pa?'B is winning':'A is winning'):'No clear winner yet';
  show('A/B test result',esc(verdict),rows([['Variant A conversion',pct(pa*100)+' ('+fmt(ca,0)+'/'+fmt(va,0)+')'],['Variant B conversion',pct(pb*100)+' ('+fmt(cb,0)+'/'+fmt(vb,0)+')'],['Relative uplift B vs A',pa?pct((pb-pa)/pa*100):'—'],['z-score',fmt(z,3)],['Two-sided p-value',fmt(p,4)],['Confidence needed','z ≥ '+need+' for '+fmt(conf,0)+'%']])+'<p>Do not stop early just because one day looks good; wait for a full buying cycle.</p>');return;
 }
 if(slug==='shopify-aov-calculator'||slug==='shopify-conversion-rate-calculator'){
  var rev=num('revenue'),orders=num('orders'),sessions=num('sessions'),target=num('target');
  if(slug.indexOf('aov')>-1){var aov=orders?rev/orders:0;show('Average order value',money(aov),rows([['Revenue',money(rev)],['Orders',fmt(orders,0)],['Items per order',orders?fmt(num('items')/orders,2):'—'],['Revenue at target AOV',target&&orders?money(target*orders):'—'],['Extra revenue to target',target&&orders?money(Math.max(0,target*orders-rev)):'—']]));}
  else{var cr=sessions?orders/sessions*100:0;show('Conversion rate',pct(cr),rows([['Sessions',fmt(sessions,0)],['Orders',fmt(orders,0)],['Revenue per session',sessions?money(rev/sessions):'—'],['Orders at target rate',target&&sessions?fmt(sessions*target/100,0):'—'],['Revenue at target rate',target&&sessions&&orders?money(rev/orders*sessions*target/100):'—']]));}
  return;
 }
 if(slug==='shopify-app-cost-audit'){
  var apps=lines(v('apps')).map(function(line){var p=line.split('|').map(function(x){return x.trim()});return{name:p[0]||'App',cost:Math.max(0,parseFloat(p[1])||0),essential:/^(y|yes|essential)$/i.test(p[2]||'')}});
  var total=apps.reduce(function(s,x){return s+x.cost},0),orders2=num('orders');
  show('App cost audit',money(total)+' / month',rows([['Apps listed',fmt(apps.length,0)],['Yearly cost',money(total*12)],['Cost per order',orders2?money(total/orders2):'—'],['Review first',esc(apps.filter(function(x){return !x.essential}).sort(function(x,y){return y.cost-x.cost}).slice(0,3).map(function(x){return x.name+' '+money(x.cost)}).join(', ')||'None marked optional')]])+'<p>Format: App name | monthly cost | essential yes/no. An app that cannot name the orders or hours it saves is a removal candidate.</p>');return;
 }
 if(slug==='shopify-break-even-roas-calculator'){
  var price=num('price'),costs=num('cost')+num('shipPaid')+num('other'),fee=num('feePct');
  var contrib=price-costs-price*fee/100, margin=price?contrib/price*100:0;
  show('Break-even ROAS',contrib>0?fmt(price/contrib,2)+'×':'No break-even',rows([['Contribution per order',money(contrib)],['Contribution margin',pct(margin)],['Maximum CPA before loss',money(Math.max(0,contrib))],['Break-even ad spend per $100 revenue',contrib>0?money(contrib/price*100):'—']])+'<p>Below this ROAS the ad is buying losses, before fixed costs and returns.</p>');return;
 }
 if(slug==='shopify-bundle-profit-simulator'){
  var items=num('items',1),unitCost=num('unitCost'),bundle=num('bundlePrice'),sep=num('separatePrice'),ship=num('shipPaid'),fee2=num('feePct'),disc=num('discountPct');
  var revenue=bundle*(1-Math.min(100,Math.max(0,disc))/100),profit=revenue-items*unitCost-ship-revenue*fee2/100,sepProfit=sep-items*unitCost-ship-sep*fee2/100;
  show('Bundle profit',money(profit),rows([['Bundle revenue after discount',money(revenue)],['Product cost',money(items*unitCost)],['Margin',revenue?pct(profit/revenue*100):'—'],['Profit if sold separately',money(sepProfit)],['Bundle advantage',money(profit-sepProfit)]]));return;
 }
 if(slug==='shopify-clv-calculator'){
  var aov2=num('aov'),freq=num('ordersYear'),years=num('years'),gm=num('marginPct');
  var revClv=aov2*freq*years,profClv=revClv*gm/100;
  show('Customer lifetime value',money(profClv)+' profit CLV',rows([['Revenue CLV',money(revClv)],['Orders over lifetime',fmt(freq*years,1)],['Gross margin',pct(gm)],['Suggested max CAC (⅓ profit CLV)',money(profClv/3)]])+'<p>Forecast only: it moves with repeat rate and margin, so re-check with real cohorts.</p>');return;
 }
 if(slug==='shopify-cod-profit-calculator'){
  var p3=num('price'),c3=num('cost'),del=num('deliveryCost'),ret=num('returnCost'),conf=num('confirmPct',100)/100,deliv=num('deliveryPct')/100;
  var delivered=p3-c3-del,failed=-del-ret,expected=conf*(deliv*delivered+(1-deliv)*failed);
  var be=(del+ret)/(delivered+del+ret)*100;
  show('Expected COD profit',money(expected)+' / placed order',rows([['Profit on delivered order',money(delivered)],['Loss on failed/returned order',money(failed)],['Confirmation × delivery success',pct(conf*deliv*100)],['Break-even delivery rate',isFinite(be)?pct(be):'—']])+'<p>Confirmation calls and address checks protect this number more than a lower product cost does.</p>');return;
 }
 if(slug==='shopify-discount-calculator'){
  var orig=num('price'),dp=num('discountPct'),da=num('discountAmount'),qty=num('qty',1),tax=num('taxPct');
  var unit=Math.max(0,da>0?orig-da:orig*(1-Math.min(100,Math.max(0,dp))/100)),saved=(orig-unit)*qty,total=unit*qty*(1+tax/100);
  show('Discounted price',money(unit),rows([['You save per item',money(orig-unit)],['Total saved',money(saved)],['Subtotal for '+fmt(qty,0),money(unit*qty)],['Total incl. tax',money(total)]]));return;
 }
 if(slug==='shopify-discount-impact-calculator'){
  var base=profitCalc(2.9),price4=num('price'),disc4=num('discountPct'),lift=num('liftPct');
  var rev4=price4*(1-Math.min(100,Math.max(0,disc4))/100)+num('shipCharged'),profit4=rev4-num('cost')-num('shipPaid')-rev4*((f('feePct')&&v('feePct')==='')?0:num('feePct',2.9))/100-num('ad')-rev4*num('refundPct')/100;
  var extraNeeded=profit4>0?Math.max(0,(base.profit/profit4-1)*100):Infinity;
  show('Discount impact',money(profit4)+' / order',rows([['Profit before discount',money(base.profit)],['Profit after discount',money(profit4)],['Margin after',rev4?pct(profit4/rev4*100):'—'],['Extra orders needed to break even',isFinite(extraNeeded)?pct(extraNeeded):'Never at this margin'],['Your expected lift',pct(lift)],['Verdict',lift>=extraNeeded?'<span class="pass">Lift covers the discount</span>':'<span class="fail">Lift does not cover it</span>']]));return;
 }
 if(slug==='shopify-free-shipping-threshold-calculator'){
  var aov3=num('aov'),margin3=num('marginPct')/100,ship3=num('shipCost');
  var needed=margin3>0?ship3/margin3:0,rec=Math.max(aov3*1.15,aov3+needed);
  show('Suggested free-shipping threshold',money(rec),rows([['Current AOV',money(aov3)],['Basket increase needed',pct(aov3?(rec/aov3-1)*100:0)],['Extra gross profit at threshold',money((rec-aov3)*margin3)],['Shipping cost to cover',money(ship3)],['Safe test range',money(rec*0.95)+' – '+money(rec*1.1)]])+'<p>Test one threshold for at least two buying cycles; do not change it daily.</p>');return;
 }
 if(slug==='shopify-plan-comparison'){
  var sales=num('monthlySales'),ord=num('orders'),plans=[['Basic',num('basicFee'),num('basicRate')],['Shopify',num('midFee'),num('midRate')],['Advanced',num('advFee'),num('advRate')]];
  var calcPlans=plans.map(function(pl){var card=sales*pl[2]/100+ord*0.30;return{name:pl[0],sub:pl[1],card:card,total:pl[1]+card}}).sort(function(x,y){return x.total-y.total});
  show('Cheapest plan on these numbers',esc(calcPlans[0].name)+' · '+money(calcPlans[0].total)+'/mo',
   '<table><tr><th>Plan</th><th>Subscription</th><th>Card fees est.</th><th>Total</th></tr>'+calcPlans.map(function(pl){return '<tr><td>'+esc(pl.name)+'</td><td>'+money(pl.sub)+'</td><td>'+money(pl.card)+'</td><td><b>'+money(pl.total)+'</b></td></tr>'}).join('')+'</table><p>Subscription and card-rate defaults are editable examples — verify current Shopify pricing for your country before switching. Features (staff, locations, reports) can still justify a higher plan.</p>');return;
 }
 if(slug==='shopify-currency-converter'){
  var amt=num('amount'),rate=num('rate');
  show('Converted amount',fmt(amt*rate,2)+' '+esc(v('to')||''),rows([['From',fmt(amt,2)+' '+esc(v('from')||'')],['Rate used','1 '+esc(v('from')||'')+' = '+fmt(rate,6)+' '+esc(v('to')||'')],['Inverse rate',rate?'1 '+esc(v('to')||'')+' = '+fmt(1/rate,6)+' '+esc(v('from')||''):'—']])+'<p>Manual rate mode: enter today\'s rate from your bank/payment provider. This preview does not fetch live FX, so it never invents a rate.</p>');return;
 }
 if(slug==='shopify-shipping-calculator'||slug==='etsy-shipping-calculator'||slug==='ebay-shipping-calculator'){
  var weight=num('weight'),l=num('length'),w=num('width'),h=num('height'),divisor=num('divisor',5000),baseRate=num('baseRate'),perKg=num('perKg');
  var dim=divisor?l*w*h/divisor:0,bill=Math.max(weight,dim),costShip=baseRate+Math.max(0,bill-1)*perKg;
  show('Estimated shipping cost',money(costShip),rows([['Actual weight',fmt(weight,2)+' kg'],['Dimensional weight',fmt(dim,2)+' kg'],['Billable weight',fmt(bill,2)+' kg'],['Base + per-kg rate',money(baseRate)+' + '+money(perKg)+'/kg after first kg']])+'<p>Manual carrier-rate mode: enter your carrier\'s base and per-kg rates. Live carrier quotes need a carrier account/API.</p>');return;
 }
 if(slug==='ebay-sales-tax-calculator'){
  var sale=num('price')+num('shipCharged'),taxRate=num('taxPct'),tax=sale*taxRate/100;
  show('Sales tax collected',money(tax),rows([['Taxable amount',money(sale)],['Tax rate',pct(taxRate)],['Buyer total',money(sale+tax)],['Note','eBay usually collects/remits where required — confirm your state/country rule'] ]));return;
 }
 if(slug==='amazon-fba-calculator'||slug==='amazon-fba-fee-calculator'){
  var pr=num('price'),referral=pr*num('referralPct')/100,fba=num('fbaFee'),storage=num('storageFee'),cost5=num('cost'),inbound=num('inbound');
  var totalFees=referral+fba+storage,profit5=pr-totalFees-cost5-inbound;
  show(slug.indexOf('fee')>-1?'Total FBA-related fees':'FBA profit per unit',money(slug.indexOf('fee')>-1?totalFees:profit5),
   rows([['Referral fee',money(referral)],['FBA fulfillment fee',money(fba)],['Storage allocation',money(storage)],['Product + inbound cost',money(cost5+inbound)],['Profit per unit',money(profit5)],['Margin',pr?pct(profit5/pr*100):'—']])+'<p>Enter the fee for your size tier/category from Seller Central; Amazon fee tables change and this tool does not invent them.</p>');return;
 }
 if(slug==='marketplace-fee-comparison-calculator'){
  var sale2=num('price')+num('shipCharged'),cost6=num('cost')+num('shipPaid');
  var mk=[['Shopify',num('shopifyPct')],['Etsy',num('etsyPct')],['eBay',num('ebayPct')],['Amazon',num('amazonPct')]].map(function(m){var fee=sale2*m[1]/100;return{name:m[0],fee:fee,profit:sale2-cost6-fee}}).sort(function(x,y){return y.profit-x.profit});
  show('You keep most on',esc(mk[0].name)+' · '+money(mk[0].profit),
   '<table><tr><th>Marketplace</th><th>Fees</th><th>Profit</th></tr>'+mk.map(function(m){return '<tr><td>'+m.name+'</td><td>'+money(m.fee)+'</td><td><b>'+money(m.profit)+'</b></td></tr>'}).join('')+'</table><p>Fee percentages are editable — use the rate for your category, country and plan. Fixed per-order fees (e.g. Etsy $0.20 listing, Shopify 30¢) are not included.</p>');return;
 }
 if(slug==='markup-calculator'){
  var c7=num('cost'),mkp=num('markupPct'),pr7=c7*(1+mkp/100);
  show('Selling price',money(pr7),rows([['Cost',money(c7)],['Markup',pct(mkp)],['Gross profit',money(pr7-c7)],['Gross margin (not markup)',pr7?pct((pr7-c7)/pr7*100):'—']]));return;
 }
 if(slug==='break-even-calculator'){
  var fixed=num('fixedCosts'),unitPrice=num('price'),unitVar=num('cost')+num('shipPaid')+unitPrice*num('feePct')/100,contrib2=unitPrice-unitVar;
  show('Break-even units',contrib2>0?fmt(Math.ceil(fixed/contrib2),0)+' orders':'No break-even',rows([['Fixed costs',money(fixed)],['Contribution per order',money(contrib2)],['Break-even revenue',contrib2>0?money(Math.ceil(fixed/contrib2)*unitPrice):'—']]));return;
 }
 if(slug==='roi-calculator'){
  var inv=num('invested'),ret=num('returned'),gain=ret-inv;
  show('Return on investment',inv?pct(gain/inv*100):'—',rows([['Invested',money(inv)],['Returned (total back)',money(ret)],['Net gain',money(gain)],['Money multiple',inv?fmt(ret/inv,2)+'×':'—']]));return;
 }
 if(slug==='profit-margin-calculator'){
  var r=profitCalc(0),gross=num('price')+num('shipCharged')-num('cost')-num('shipPaid');
  show('Net margin',pct(r.margin),rows([['Revenue',money(r.revenue)],['Gross profit before fees',money(gross)],['Fees',money(r.fees)],['Net profit',money(r.profit)],['Gross margin',r.revenue?pct(gross/r.revenue*100):'—']]));return;
 }
 if(slug==='etsy-pricing-calculator'){
  var cost8=num('cost')+num('shipPaid'),targetMargin=num('targetMargin')/100,fee8=num('feePct')/100;
  var denom=1-targetMargin-fee8,price8=denom>0?cost8/denom:0;
  show('Price for your target margin',money(price8),rows([['Total cost',money(cost8)],['Target margin',pct(num('targetMargin'))],['Fee allowance',pct(num('feePct'))],['Profit at this price',money(price8*targetMargin)]])+(denom<=0?'<p>Margin + fees reach 100%, so no price can hit that target.</p>':'<p>Check the result against what buyers pay for similar work before listing.</p>'));return;
 }
 /* generic fee/profit family with marketplace-specific extra fields */
 var extraFee=0,extraLabel='';
 if(slug==='etsy-offsite-ads-calculator'){extraFee=Math.min((num('price')+num('shipCharged'))*num('extra')/100,100);extraLabel='Offsite Ads fee (capped $100)'}
 if(slug==='ebay-promoted-listings-calculator'){extraFee=(num('price')+num('shipCharged'))*num('extra')/100;extraLabel='Promoted Listings fee'}
 var res=profitCalc(10);res.profit-=extraFee;res.margin=res.revenue?res.profit/res.revenue*100:0;
 var feeOnly=/fee-calculator$/.test(slug);
 /* Break-even: solve revenue - cost - shipPaid - ad - revenue*(fee%+refund%)
    - extraFee(revenue) = 0 for revenue, then subtract shipping charged.
    Ad cost and refund allowance are included, not ignored. */
 var beFixed=num('cost')+num('shipPaid')+num('ad');
 var beRate=(((f('feePct')&&v('feePct')==='')?0:num('feePct',10))+num('refundPct'))/100;
 var beRevenue=null;
 if(slug==='ebay-promoted-listings-calculator'){
  var beDenomP=1-beRate-num('extra')/100;
  if(beDenomP>0)beRevenue=beFixed/beDenomP;
 }else if(slug==='etsy-offsite-ads-calculator'){
  var beDenomO=1-beRate-num('extra')/100;
  var beUncapped=beDenomO>0?beFixed/beDenomO:null;
  if(beUncapped!==null&&beUncapped*num('extra')/100<=100)beRevenue=beUncapped;
  else if(1-beRate>0)beRevenue=(beFixed+100)/(1-beRate);
 }else if(1-beRate>0){
  beRevenue=beFixed/(1-beRate);
 }
 var bePrice=beRevenue===null?null:beRevenue-num('shipCharged');
 var beText=bePrice===null?'No break-even at these rates':bePrice<=0?'$0.00 (shipping charged already covers costs)':money(bePrice);
 show(feeOnly?'Fees on this sale':'Profit per sale',money(feeOnly?res.fees+extraFee:res.profit),
  rows([['Buyer pays',money(res.revenue)],['Payment/platform fees',money(res.fees)]]
   .concat(extraLabel?[[extraLabel,money(extraFee)]]:[])
   .concat(num('ad')?[['Ad cost per order',money(num('ad'))]]:[])
   .concat(num('refundPct')?[['Refund/return allowance',money(res.revenue*num('refundPct')/100)]]:[])
   .concat([['Product + shipping cost',money(num('cost')+num('shipPaid'))],['Profit',money(res.profit)],['Margin',pct(res.margin)],
   ['Break-even price',beText]]))+
  '<p>Fee % is editable because category, country and plan change it — enter the rate that applies to your account. Break-even price includes ad cost and refund allowance where you entered them.</p>');
}
function norm(x){var t=1/(1+0.2316419*x);var d=0.3989423*Math.exp(-x*x/2);return 1-d*t*(0.3193815+t*(-0.3565638+t*(1.781478+t*(-1.821256+t*1.330274))))}

/* ---------- checkers & manual-data tools ---------- */
function scoreShow(title,score,checks,note){
 var cls=score>=80?'pass':score>=55?'warn':'fail';
 show(title,'<span class="'+cls+'">'+fmt(score,0)+' / 100</span>',
  list(checks.map(function(c){return (c[0]?'<span class="pass">✓</span> ':'<span class="fail">✗</span> ')+esc(c[1])}))+(note?'<p>'+esc(note)+'</p>':''));
}
function check(){
 var text=v('text'),kw=v('keyword').toLowerCase(),w=words(text),checks=[],score=0;
 if(/title-checker$/.test(slug)){
  var limit=slug.indexOf('amazon')===0?200:slug.indexOf('etsy')===0?140:80;
  checks=[[text.length>=40,'Length '+text.length+' characters (aim 40–'+limit+')'],
   [text.length<=limit,'Within the '+limit+'-character display limit'],
   [!kw||text.toLowerCase().indexOf(kw)>-1,'Main keyword "'+(kw||'—')+'" appears'],
   [!!kw&&text.toLowerCase().indexOf(kw)>-1&&text.toLowerCase().indexOf(kw)<60,'Main keyword sits early, not buried'],
   [!/(best|#1|guaranteed|free shipping|sale|discount)/i.test(text),'No unsupported superlative/promo claim'],
   [new Set(w).size>=w.length*0.75,'Little word repetition ('+new Set(w).size+' unique of '+w.length+')'],
   [/[0-9]/.test(text),'Contains a concrete detail (size, count or spec)']];
  score=checks.filter(function(c){return c[0]}).length/checks.length*100;
  scoreShow('Title check',score,checks,'Fix the first ✗, then re-check. Search ranking also depends on price, photos and sales history — no title score guarantees rank.');return;
 }
 if(slug==='etsy-tag-checker'){
  var tags=text.split(/[\n,]+/).map(function(x){return x.trim()}).filter(Boolean);
  var long=tags.filter(function(t){return t.length>20}),dup=tags.length-new Set(tags.map(function(t){return t.toLowerCase()})).size;
  checks=[[tags.length===13,tags.length+' tags (Etsy allows 13 — use all of them)'],
   [long.length===0,long.length?long.length+' tag(s) over 20 characters: '+long.join(', '):'Every tag within 20 characters'],
   [dup===0,dup?dup+' duplicate tag(s)':'No duplicates'],
   [tags.every(function(t){return words(t).length>=2}),'Every tag is a phrase buyers type, not one word'],
   [!kw||tags.join(' ').toLowerCase().indexOf(kw)>-1,'Main keyword appears in tags']];
  score=checks.filter(function(c){return c[0]}).length/checks.length*100;
  scoreShow('Tag check',score,checks,'Mix material, use, recipient and occasion phrases instead of repeating the title.');return;
 }
 if(slug==='amazon-bullet-point-checker'){
  var bullets=lines(text);
  checks=[[bullets.length>=5,bullets.length+' bullets (aim 5)'],
   [bullets.every(function(b){return b.length>=60&&b.length<=250}),'Each bullet 60–250 characters'],
   [bullets.every(function(b){return /^[A-Z][A-Z /&-]{2,}:/.test(b)||/^[A-Z ]{3,}—/.test(b)}),'Each bullet starts with a clear benefit heading'],
   [!/(guarantee|cure|best|#1|clinically)/i.test(text),'No unsupported guarantee/health claim'],
   [/[0-9]/.test(text),'Concrete specs/numbers included']];
  score=checks.filter(function(c){return c[0]}).length/checks.length*100;
  scoreShow('Bullet point check',score,checks,'Lead with the buyer benefit, then the fact that proves it.');return;
 }
 if(slug==='amazon-backend-keyword-checker'){
  var bytes=new Blob([text]).size,bw=words(text),dup2=bw.length-new Set(bw).size;
  checks=[[bytes<=250,bytes+' bytes (Amazon backend limit is 250 bytes)'],
   [dup2===0,dup2?dup2+' repeated word(s) wasting bytes':'No repeated words'],
   [!/[,;]/.test(text),'Space-separated, no commas wasting bytes'],
   [!/(nike|adidas|apple|samsung)/i.test(text),'No other-brand terms that can suppress the listing'],
   [bw.length>=10,bw.length+' search terms']];
  score=checks.filter(function(c){return c[0]}).length/checks.length*100;
  scoreShow('Backend keyword check',score,checks,'Use synonyms and misspellings buyers type; do not repeat title words.');return;
 }
 if(slug==='shopify-seo-checker'){
  var title=v('title'),meta=v('meta'),url=v('url'),h1=v('heading');
  checks=[[title.length>=30&&title.length<=60,'Page title '+title.length+' chars (aim 30–60)'],
   [meta.length>=120&&meta.length<=160,'Meta description '+meta.length+' chars (aim 120–160)'],
   [!kw||title.toLowerCase().indexOf(kw)>-1,'Keyword in page title'],
   [!kw||h1.toLowerCase().indexOf(kw)>-1,'Keyword in H1 heading: "'+h1.slice(0,60)+'" ('+h1.length+' chars)'],
   [/^[a-z0-9\-\/]+$/.test(url.replace(/^https?:\/\/[^\/]+/,''))&&url.length<90,'Clean, short URL ('+url.length+' chars): '+url.slice(0,70)],
   [w.length>=150,'Page copy '+w.length+' words (aim 150+ useful words)'],
   [!/(lorem|placeholder|coming soon)/i.test(text),'No placeholder copy']];
  score=checks.filter(function(c){return c[0]}).length/checks.length*100;
  scoreShow('SEO page check',score,checks,'Manual/paste mode: this checks what you paste. Live crawl, index status and rankings need Search Console/backend access.');return;
 }
 if(slug==='shopify-accessibility-checker'){
  function lum(hex){var c=hex.replace('#','');if(c.length===3)c=c.split('').map(function(x){return x+x}).join('');
   var rgb=[0,2,4].map(function(i){var x=parseInt(c.substr(i,2),16)/255;return x<=0.03928?x/12.92:Math.pow((x+0.055)/1.055,2.4)});
   return 0.2126*rgb[0]+0.7152*rgb[1]+0.0722*rgb[2]}
  var l1=lum(v('fg')||'#141414'),l2=lum(v('bg')||'#ffffff'),ratio=(Math.max(l1,l2)+0.05)/(Math.min(l1,l2)+0.05);
  var imgs=(text.match(/<img\b[^>]*>/gi)||[]),noAlt=imgs.filter(function(t){return !/alt\s*=\s*"[^"]+"/i.test(t)}).length;
  var heads=(text.match(/<h[1-6][\s>]/gi)||[]).length,links=(text.match(/<a\b/gi)||[]).length,
      inputs=(text.match(/<input\b/gi)||[]).length,labels=(text.match(/<label[\s>]/gi)||[]).length;
  checks=[[ratio>=4.5,'Text contrast '+fmt(ratio,2)+':1 (WCAG AA needs 4.5:1)'],
   [noAlt===0,imgs.length?noAlt+' of '+imgs.length+' images missing alt text':'No <img> tags pasted to check'],
   [/<h1[\s>]/i.test(text),'Page has an H1 heading ('+heads+' headings found)'],
   [!/<a[^>]*>\s*(click here|here)\s*<\/a>/i.test(text),'No vague "click here" links ('+links+' links found)'],
   [labels>=inputs,inputs?labels+' labels for '+inputs+' form inputs':'No form inputs pasted to check'],
   [words(text).length>=20,'Pasted copy: '+words(text).length+' words checked']];
  score=checks.filter(function(c){return c[0]}).length/checks.length*100;
  scoreShow('Accessibility check',score,checks,'Paste mode only — a full audit also needs keyboard and screen-reader testing on the live store.');return;
 }
 if(slug==='shopify-speed-checker'){
  var lcp=num('lcp'),cls=num('cls'),inp=num('inp'),size=num('pageSize'),req=num('requests'),img=num('images');
  checks=[[lcp>0&&lcp<=2.5,'LCP '+fmt(lcp,2)+'s (good ≤ 2.5s)'],
   [cls<=0.1,'CLS '+fmt(cls,3)+' (good ≤ 0.1)'],
   [inp>0&&inp<=200,'INP '+fmt(inp,0)+'ms (good ≤ 200ms)'],
   [size>0&&size<=1600,'Page weight '+fmt(size,0)+' KB (aim ≤ 1,600 KB)'],
   [req>0&&req<=80,fmt(req,0)+' requests (aim ≤ 80)'],
   [img<=30,fmt(img,0)+' images — compress/resize the largest first']];
  score=checks.filter(function(c){return c[0]}).length/checks.length*100;
  scoreShow('Speed checklist',score,checks,'Manual mode: paste numbers from PageSpeed Insights. This tool does not fetch your store, so it never invents a speed score. Fix images first, then apps/scripts.');return;
 }
 if(slug==='shopify-store-checker'){
  var items=['ssl','policies','contact','shipping','returns','reviews','search','mobile'].filter(function(n){return v(n)==='yes'});
  checks=[['ssl','policies','contact','shipping','returns','reviews','search','mobile'].map(function(n){
    var label={ssl:'HTTPS/SSL active',policies:'Policy pages published',contact:'Visible contact route',shipping:'Shipping cost/time stated before checkout',returns:'Returns window stated',reviews:'Reviews or proof visible',search:'Search works on the storefront',mobile:'Checked on a real phone'}[n];
    return [v(n)==='yes',label]} )][0];
  score=items.length/8*100;
  scoreShow('Store readiness',score,checks,'Manual checklist mode for '+(v('store')||'your store')+'. A live crawl needs store access/backend; tick only what you verified.');return;
 }
 if(slug==='keyword-suggestion-tool'||slug==='amazon-keyword-tool'||slug==='ebay-keyword-tool'){
  var seed=kw||text.toLowerCase(),base=words(seed).join(' ');
  var mods=['for women','for men','gift','handmade','personalized','small','large','vintage','modern','for home','for office','set','pack','with name','birthday gift','christmas gift'];
  var ideas=mods.map(function(m){return base+' '+m});
  textResult('Keyword ideas to test',ideas.join('\n'),'Ideas from your words, not live search volume. Check demand in the marketplace search bar / keyword tool before building listings around them.');return;
 }
 if(slug==='shopify-keyword-trend'){
  var kws=lines(text).map(function(line){var p=line.split('|').map(function(x){return x.trim()});
   var vol=parseFloat(p[1])||0,comp=parseFloat(p[2])||0,cpc=parseFloat(p[3])||0;
   return{kw:p[0],vol:vol,comp:comp,cpc:cpc,score:vol?Math.round(Math.log10(vol+1)*25-comp*0.4+(cpc?Math.min(15,cpc*3):0)):0}}).sort(function(a,b){return b.score-a.score});
  show('Keyword score (your data)','',
   '<table><tr><th>Keyword</th><th>Volume</th><th>Competition</th><th>Score</th></tr>'+kws.map(function(k){return '<tr><td>'+esc(k.kw)+'</td><td>'+fmt(k.vol,0)+'</td><td>'+fmt(k.comp,0)+'</td><td><b>'+k.score+'</b></td></tr>'}).join('')+'</table><p>Format: keyword | monthly volume | competition 0–100 | CPC. Manual data mode — real trend/volume needs a keyword-data API, so nothing here is invented.</p>');return;
 }
 if(slug==='seasonal-demand-calendar'){
  var prod=(kw||text||'your product').toLowerCase();
  var seasons=[['Jan','New year, organisation, fitness'],['Feb',"Valentine's Day"],['Mar','Spring, Mother\'s Day (UK)'],['Apr','Easter, spring cleaning'],['May',"Mother's Day (US), weddings begin"],['Jun',"Father's Day, summer, weddings"],['Jul','Summer, travel, back-to-school prep'],['Aug','Back to school'],['Sep','Autumn, Halloween prep'],['Oct','Halloween, early Christmas shopping'],['Nov','Black Friday, Christmas peak begins'],['Dec','Christmas, last-minute gifts, New Year']];
  var hit=/christmas|ornament|holiday/.test(prod)?'Sep–Dec':/valentine|heart|rose/.test(prod)?'Jan–Feb':/wedding|bride/.test(prod)?'Apr–Sep':/school|backpack|notebook/.test(prod)?'Jul–Sep':/halloween|costume/.test(prod)?'Sep–Oct':'Year-round, with gift peaks Nov–Dec';
  show('Seasonal demand plan',esc(hit),'<table><tr><th>Month</th><th>Buyer moment</th></tr>'+seasons.map(function(s){return '<tr><td>'+s[0]+'</td><td>'+esc(s[1])+'</td></tr>'}).join('')+'</table><p>List 6–8 weeks before the peak for "'+esc(prod)+'" so search history builds before buyers arrive. Calendar guidance, not live demand data.</p>');return;
 }
 if(slug==='competitor-teardown-tool'||slug==='shopify-competitor-store-monitor'){
  var rowsIn=lines(text).map(function(line){var p=line.split('|').map(function(x){return x.trim()});return{who:p[0]||'',title:p[1]||'',price:parseFloat(p[2])||0}});
  var you=rowsIn.filter(function(r){return /^you/i.test(r.who)})[0],comps=rowsIn.filter(function(r){return !/^you/i.test(r.who)});
  var avg=comps.length?comps.reduce(function(s,r){return s+r.price},0)/comps.length:0;
  show('Competitor snapshot','',
   '<table><tr><th>Who</th><th>Title</th><th>Price</th><th>Title length</th></tr>'+rowsIn.map(function(r){return '<tr><td>'+esc(r.who)+'</td><td>'+esc(r.title)+'</td><td>'+money(r.price)+'</td><td>'+r.title.length+'</td></tr>'}).join('')+'</table>'+
   rows([['Competitor average price',money(avg)],['Your price gap',you?money(you.price-avg):'Add a YOU line'],['Longest competitor title',comps.length?fmt(Math.max.apply(null,comps.map(function(r){return r.title.length})),0)+' chars':'—']])+
   '<p>Manual snapshot mode: paste what you see today and date it. Automatic monitoring needs scheduled backend/API access — this preview does not scrape stores.</p>');return;
 }
 if(slug==='rank-snapshot-tracker'){
  var snaps=lines(text).map(function(line){var p=line.split('|').map(function(x){return x.trim()});return{kw:p[0],pos:parseFloat(p[1])||0,date:p[2]||''}});
  var byKw={};snaps.forEach(function(s){(byKw[s.kw]=byKw[s.kw]||[]).push(s)});
  var summary=Object.keys(byKw).map(function(k){var arr=byKw[k].sort(function(a,b){return a.date<b.date?-1:1});
   var first=arr[0],last=arr[arr.length-1];return[k,first.pos+' → '+last.pos+' ('+(last.pos<first.pos?'▲ improved':last.pos>first.pos?'▼ dropped':'— same')+')']});
  show('Rank snapshots','',rows(summary.map(function(r){return[r[0],esc(r[1])]}))+'<p>Manual snapshot mode: record position + date weekly. Live rank tracking needs a rank-data API/backend.</p>');return;
 }
 show('Check result','','<p>'+esc(text.slice(0,400))+'</p>');
}

/* ---------- generators ---------- */
function titleCase(s){return String(s).replace(/\w\S*/g,function(t){return t.charAt(0).toUpperCase()+t.slice(1).toLowerCase()})}
function generate(){
 var product=v('product'),audience=v('audience'),feature=v('features'),material=v('material'),kw=v('keyword');
 if(/title-generator$/.test(slug)){
  var limit=slug.indexOf('amazon')===0?200:140;
  var parts=[titleCase(product),material&&titleCase(material),audience&&('for '+titleCase(audience)),feature&&titleCase(feature)];
  var variants=[
   parts.filter(Boolean).join(' | '),
   [titleCase(product),feature&&titleCase(feature),audience&&('Gift for '+titleCase(audience))].filter(Boolean).join(', '),
   [material&&titleCase(material),titleCase(product),audience&&('for '+titleCase(audience)),'Handmade Gift'].filter(Boolean).join(' — '),
   [titleCase(product)+' — '+titleCase(feature||'Quality Made'),material&&titleCase(material),audience&&titleCase(audience)].filter(Boolean).join(' | ')];
  textResult('Title options ('+limit+'-char limit)',variants.map(function(t,i){return (i+1)+'. '+t+'  ['+t.length+' chars]'}).join('\n\n'),'Keep only claims that are true for your product, then run the title checker.');return;
 }
 if(slug==='etsy-tag-generator'){
  var trimTag=function(t){t=String(t).toLowerCase().replace(/\s+/g,' ').trim();if(t.length<=20)return t;var cut=t.slice(0,20);var sp=cut.lastIndexOf(' ');return (sp>8?cut.slice(0,sp):cut).trim()};
  var seeds=[product,material+' '+product,product+' gift','gift for '+audience,audience+' gift',product+' for '+audience,'handmade '+product,product+' birthday gift','personalized '+product,product+' for home',product+' set','unique '+product,'custom '+product,product+' present',material+' gift'];
  var tags=seeds.map(trimTag).filter(function(t,i,a){return t&&a.indexOf(t)===i}).slice(0,13);
  textResult(tags.length+' Etsy tags generated (13 max)',tags.join(', '),'Each tag is within 20 characters and trimmed at a word boundary. Replace any phrase buyers would not type, then check with the tag checker.');return;
 }
 if(/name-generator$/.test(slug)){
  var seed=(kw||product||'shop').replace(/[^a-z]/gi,'');
  var style=v('style')||'modern';
  var suffix=style==='handmade'?['Craft','Atelier','Maker','Nest','Studio']:style==='luxury'?['Maison','Noir','Atelier','Royale','Elite']:style==='playful'?['Pop','Loop','Bean','Joy','Nest']:['Lab','Works','Co','Hub','Studio'];
  var prefix=style==='luxury'?['Maison ','The ','Atelier ']:style==='handmade'?['The ','Little ','Wild ']:['','Get ','Try '];
  var names=[];suffix.forEach(function(s){names.push(titleCase(seed)+' '+s)});prefix.forEach(function(p){names.push(p+titleCase(seed)+' '+suffix[0])});
  names.push(titleCase(seed)+' & Co',titleCase(seed)+'ly',titleCase(seed)+'ora');
  textResult('Name ideas',names.join('\n'),'Availability is not checked here — verify domain, marketplace name and trademark before printing anything.');return;
 }
 if(/description-generator$|description-template$/.test(slug)||slug==='amazon-bullet-point-generator'){
  var feats=lines(feature.replace(/,/g,'\n'));
  if(slug==='amazon-bullet-point-generator'){
   var prod=(product||'this product').trim();
   var bullets=(feats.length?feats:['Quality materials','Easy to use','Made to last','Ready to gift','Backed by support']).slice(0,5)
    .map(function(ft,i){return ft.toUpperCase().slice(0,42)+' — '+titleCase(prod)+' with '+ft.toLowerCase()+' designed for '+(audience||'everyday use')+(material?', made with '+material:'')+'.'});
   textResult('Amazon bullet points',bullets.join('\n'),'Replace every line with a true, specific fact about your product. No guarantee or health claims.');return;
  }
  var desc=titleCase(product)+' made for '+(audience||'you')+'.\n\n'+
   (material?'Crafted from '+material+', ':'')+'it is built for everyday use and made to be kept, not replaced.\n\n'+
   'Why buyers choose it:\n'+(feats.length?feats:['Quality finish','Easy to use','Ready to gift']).map(function(ft){return '• '+titleCase(ft)}).join('\n')+
   '\n\nWhat you receive: 1 × '+product+'.\nCare: follow the care label / instructions included.\nQuestions? Message us before ordering and we will help you choose.';
  textResult('Product description draft',desc,'Template draft from your facts — edit into your voice and delete anything that is not true.');return;
 }
 if(slug==='shopify-discount-code-generator'){
  var prefix2=(v('prefix')||'SAVE').toUpperCase().replace(/[^A-Z0-9]/g,''),count=Math.min(200,Math.max(1,num('count',20))),len=Math.min(16,Math.max(4,num('length',6)));
  var chars='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',codes=new Set();
  while(codes.size<count){var code=prefix2+'-';for(var i=0;i<len;i++)code+=chars[Math.floor(Math.random()*chars.length)];codes.add(code)}
  textResult(count+' discount codes',Array.from(codes).join('\n'),'Codes are generated here; create them in Shopify admin (Discounts) before sharing, or they will not work at checkout.');return;
 }
 if(slug==='shopify-utm-builder'){
  var base=v('url');if(!/^https?:\/\//i.test(base)){show('Add a full URL','','<p>Start with https:// so the tagged link works everywhere.</p>');return}
  var u=new URL(base);
  [['utm_source','source'],['utm_medium','medium'],['utm_campaign','campaign'],['utm_term','term'],['utm_content','content']].forEach(function(p){if(v(p[1]))u.searchParams.set(p[0],v(p[1]).replace(/\s+/g,'-').toLowerCase())});
  textResult('Tagged URL',u.toString(),'Use one naming style for source/medium/campaign so analytics reports stay clean.');return;
 }
 if(slug==='shopify-invoice-generator'||slug==='shopify-packing-slip-generator'){
  var qty=num('qty',1),unit=num('unitPrice'),tax2=num('taxPct'),ship2=num('shipping');
  var sub=qty*unit,total=sub*(1+tax2/100)+ship2;
  var doc=(slug.indexOf('invoice')>-1?'INVOICE':'PACKING SLIP')+'\n'+v('store')+'\nOrder: '+v('order')+'\nCustomer: '+v('customer')+'\nDate: '+new Date().toISOString().slice(0,10)+'\n\n'+
   v('item')+' × '+qty+(slug.indexOf('invoice')>-1?' @ '+money(unit)+' = '+money(sub):'')+
   (slug.indexOf('invoice')>-1?'\nTax ('+tax2+'%): '+money(sub*tax2/100)+'\nShipping: '+money(ship2)+'\nTOTAL: '+money(total):'\nNotes: '+v('notes'))+
   '\n\nThank you for your order.';
  textResult(slug.indexOf('invoice')>-1?'Invoice':'Packing slip',doc,'Copy, download or print. Check tax/legal invoice requirements for your country.');return;
 }
 if(/policy-generator$|terms-generator$/.test(slug)){
  var store=v('store')||'Our store',email=v('email')||'our contact email',days=v('days')||'30',country=v('country')||'your country';
  var doc2;
  if(slug.indexOf('refund')>-1)doc2='Refund & Returns Policy — '+store+'\n\nYou may request a return within '+days+' days of delivery. Items must be unused and in original packaging unless faulty.\nTo start a return, contact '+email+' with your order number. Approved refunds are issued to the original payment method within 5–10 business days after we receive and inspect the item.\nReturn shipping is the buyer\'s responsibility unless the item arrived damaged or incorrect. Personalised and hygiene items cannot be returned unless faulty, where the law of '+country+' allows.';
  else if(slug.indexOf('terms')>-1)doc2='Terms of Service — '+store+'\n\nBy ordering from '+store+' you agree to these terms. Prices and availability may change; an order is accepted when we confirm it by email.\nPayment is taken at checkout. Delivery times are estimates. To the extent allowed by the law of '+country+', our liability is limited to the price paid for the item.\nQuestions: '+email+'.';
  else doc2='Store Policies — '+store+'\n\nShipping: orders are processed in 1–3 business days; delivery estimates are shown at checkout.\nReturns: contact '+email+' within '+days+' days of delivery to start a return.\nPrivacy: we use your details only to fulfil orders and support you, and never sell personal data.\nQuestions about any policy: '+email+' ('+country+').';
  textResult('Policy draft',doc2,'Draft only, not legal advice. Review against your country\'s consumer law before publishing.');return;
 }
 if(slug==='shopify-size-chart-maker'){
  var unit2=v('unit')||'cm',rowsIn2=lines(v('rows')).map(function(line){return line.split('|').map(function(x){return x.trim()})});
  var conv=function(x){var n=parseFloat(x);if(!isFinite(n))return x;return unit2==='cm'?fmt(n,1)+' cm / '+fmt(n/2.54,1)+' in':fmt(n,1)+' in / '+fmt(n*2.54,1)+' cm'};
  var html='<table><tr><th>Size</th><th>Chest</th><th>Waist</th><th>Length</th></tr>'+rowsIn2.map(function(r){return '<tr><td>'+esc(r[0]||'')+'</td><td>'+esc(conv(r[1]||''))+'</td><td>'+esc(conv(r[2]||''))+'</td><td>'+esc(conv(r[3]||''))+'</td></tr>'}).join('')+'</table>';
  lastText=html;show('Size chart','',html+'<p>Format per line: Size | Chest | Waist | Length, in '+esc(unit2)+'. Copy gives the HTML table for your product page.</p>');return;
 }
 textResult('Generated draft',[product,audience,feature].filter(Boolean).join('\n'),'Edit before publishing.');
}

/* ---------- storefront widgets (preview + install snippet) ---------- */
var rfCountdownTimer=null;
function widget(){
 var msg=v('message')||v('heading')||'Free shipping over $50',bg=v('bg')||'#008060',fg=v('fg')||'#ffffff';
 var style='background:'+bg+';color:'+fg+';padding:14px 18px;border-radius:12px;font-family:inherit;text-align:center';
 var previewHtml='',code='';
 if(slug==='shopify-announcement-bar'){previewHtml='<div style="'+style+'">'+esc(msg)+(v('link')?' <a href="'+esc(v('link'))+'" style="color:inherit;font-weight:800">Shop now</a>':'')+'</div>';
  code='<div style="'+style+'">'+esc(msg)+(v('link')?' <a href="'+esc(v('link'))+'" style="color:inherit;font-weight:800">Shop now</a>':'')+'</div>';}
 else if(slug==='shopify-countdown-timer'){var end=v('end');previewHtml='<div style="'+style+'"><b>'+esc(msg)+'</b><div data-rf-countdown style="font-size:30px;font-weight:850">--:--:--</div></div>';
  code='<div style="'+style+'"><b>'+esc(msg)+'</b><div id="rf-countdown"></div></div>\n<script>(function(){var end=new Date("'+esc(end)+'").getTime();setInterval(function(){var d=isFinite(end)?Math.max(0,end-Date.now()):0,h=Math.floor(d/3.6e6),m=Math.floor(d%3.6e6/6e4),s=Math.floor(d%6e4/1e3);document.getElementById("rf-countdown").textContent=h+"h "+m+"m "+s+"s"},1000)})();<\/script>';
  setTimeout(function(){var el=preview.querySelector('[data-rf-countdown]');if(!el)return;var endT=new Date(end).getTime();
   var tick=function(){if(!isFinite(endT)){el.textContent='Pick an end date';return}var d=Math.max(0,endT-Date.now());el.textContent=Math.floor(d/3.6e6)+'h '+Math.floor(d%3.6e6/6e4)+'m '+Math.floor(d%6e4/1e3)+'s'};tick();if(rfCountdownTimer)clearInterval(rfCountdownTimer);rfCountdownTimer=setInterval(tick,1000)},50);}
 else if(slug==='shopify-age-verification'||slug==='shopify-cookie-banner'||slug==='shopify-popup-maker'){
  var btn=v('button')||(slug.indexOf('cookie')>-1?'Accept':'Enter');
  previewHtml='<div style="'+style+';max-width:460px;margin:auto"><h3 style="margin:0 0 8px">'+esc(v('heading')||msg)+'</h3><p style="margin:0 0 14px">'+esc(msg)+'</p><button type="button" style="background:#fff;color:#0a0a0a;border:0;border-radius:999px;padding:11px 22px;font-weight:800">'+esc(btn)+'</button></div>';
  code='<!-- Paste before </body> in theme.liquid; wire the button to your consent/app logic -->\n<div id="rf-widget" style="'+style+';position:fixed;inset:auto 16px 16px 16px;z-index:9999"><b>'+esc(v('heading')||msg)+'</b><p>'+esc(msg)+'</p><button onclick="document.getElementById(\'rf-widget\').remove()">'+esc(btn)+'</button></div>';}
 else if(slug==='shopify-faq-maker'){
  var faqs=lines(v('rows')).map(function(line){var p=line.split('|');return{q:(p[0]||'').trim(),a:(p[1]||'').trim()}});
  previewHtml=faqs.map(function(x){return '<details style="background:#fff;border-radius:10px;padding:14px 16px;margin:8px 0"><summary style="font-weight:800">'+esc(x.q)+'</summary><p>'+esc(x.a)+'</p></details>'}).join('');
  code=previewHtml+'\n<script type="application/ld+json">'+JSON.stringify({'@context':'https://schema.org','@type':'FAQPage',mainEntity:faqs.map(function(x){return{'@type':'Question',name:x.q,acceptedAnswer:{'@type':'Answer',text:x.a}}})})+'<\/script>';}
 else if(slug==='shopify-trust-badges'){
  var badges=lines(v('rows').replace(/,/g,'\n'));
  previewHtml='<div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:center">'+badges.map(function(b){return '<span style="'+style+';padding:10px 16px;font-weight:800">✓ '+esc(b)+'</span>'}).join('')+'</div>';
  code=previewHtml;}
 else if(slug==='shopify-mega-menu'||slug==='shopify-search-and-filter'||slug==='shopify-store-locator'||slug==='shopify-instagram-feed'){
  var items=lines(v('rows'));
  if(slug==='shopify-search-and-filter'){
   previewHtml='<input data-rf-filter placeholder="Search products…" style="width:100%;padding:12px;border-radius:10px;border:1px solid #ccc;margin-bottom:12px"><div data-rf-items style="display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px">'+items.map(function(x){return '<div data-name="'+esc(x.toLowerCase())+'" style="background:#fff;border-radius:10px;padding:16px"><b>'+esc(x)+'</b></div>'}).join('')+'</div>';
   setTimeout(function(){var inp=preview.querySelector('[data-rf-filter]');if(inp)inp.addEventListener('input',function(){var q=inp.value.toLowerCase();preview.querySelectorAll('[data-name]').forEach(function(el){el.style.display=el.getAttribute('data-name').indexOf(q)>-1?'':'none'})})},50);
   code='<!-- Demo filter: connect to your Shopify product data/theme search for the full catalogue -->\n'+previewHtml;
  }else if(slug==='shopify-instagram-feed'){
   previewHtml='<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px">'+items.map(function(x,i){return '<div style="aspect-ratio:1;border-radius:10px;background:'+['#005c45','#0a0a0a','#3f6212','#3f3f3f','#0b6e4f','#4c4c46'][i%6]+';color:#fff;display:grid;place-items:center;padding:10px;text-align:center;font-weight:750">'+esc(x)+'</div>'}).join('')+'</div><p style="text-align:center">@'+esc(v('username')||'yourstore')+'</p>';
   code='<!-- Layout preview only: live Instagram posts need Meta API/token or an approved app -->\n'+previewHtml;
  }else{
   previewHtml='<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px">'+items.map(function(x){var p=x.split('|');return '<div style="background:#fff;border-radius:12px;padding:16px"><b>'+esc((p[0]||'').trim())+'</b><p style="margin:6px 0 0;color:#4d4d4d">'+esc((p[1]||'').trim())+'</p></div>'}).join('')+'</div>';
   code=previewHtml;
  }
 }
 else if(slug==='shopify-quick-view'||slug==='shopify-wishlist'||slug==='shopify-preorder-button'||slug==='shopify-gift-wrap'||slug==='shopify-file-upload'||slug==='shopify-sales-pop'){
  var label=v('button')||msg;
  previewHtml='<div style="background:#fff;border-radius:14px;padding:20px;max-width:420px;margin:auto;text-align:center"><b style="font-size:19px">'+esc(v('product')||msg)+'</b><p style="color:#4d4d4d">'+esc(msg)+'</p>'+
   (slug==='shopify-file-upload'?'<input type="file" name="rfUpload" data-rf-upload accept="'+esc(v('accept')||'image/*')+'" style="width:100%"><p data-rf-file-out aria-live="polite" style="font-weight:750;overflow-wrap:anywhere">No file chosen yet \u2014 pick a file to test this preview.</p>':'')+
   '<button type="button" data-rf-demo style="'+style+';border:0;border-radius:999px;font-weight:850;cursor:pointer;margin-top:10px">'+esc(label)+'</button><p data-rf-demo-out style="font-weight:750"></p></div>';
  setTimeout(function(){var b=preview.querySelector('[data-rf-demo]'),o=preview.querySelector('[data-rf-demo-out]');
   if(b)b.addEventListener('click',function(){
    if(slug==='shopify-file-upload'){var fi=preview.querySelector('[data-rf-upload]'),chosen=fi&&fi.files&&fi.files[0];
     o.textContent=chosen?'Chosen file: '+chosen.name+' ('+fileSize(chosen.size)+') \u2014 preview only, not uploaded. Connect this button in your theme/app to receive files.':'Choose a file above first \u2014 this preview does not upload it.';return}
    o.textContent=slug==='shopify-wishlist'?'Saved to wishlist in this browser \u2713':'Preview only \u2014 connect this button in your theme/app to make it live.'})},50);
  code='<!-- Preview snippet: connect to theme product/cart/app logic before launch -->\n'+previewHtml;
 }
 else{previewHtml='<div style="'+style+'">'+esc(msg)+'</div>';code=previewHtml}
 preview.innerHTML=previewHtml;
 lastText=code;
 show('Install snippet','','<pre>'+esc(code)+'</pre><p>Preview above is live. Paste the snippet into your theme (usually theme.liquid or a custom-liquid section) and test on a duplicate theme first. Features needing storage, checkout or account sync still need an app/backend.</p>');
}

/* ---------- image & design canvas tools ---------- */
var imgObj=null,imgName='image',lastRemovedPct=0;
function drawCanvas(){
 var canvas=form.querySelector('canvas.rfcanvas');if(!canvas)return;
 var ctx=canvas.getContext('2d'),W=canvas.width,H=canvas.height;
 var isDesign=/banner|logo|gift-card|thumbnail|infographic|scene/.test(slug);
 if(isDesign){
  ctx.fillStyle=v('bg')||'#008060';ctx.fillRect(0,0,W,H);
  if(imgObj){var s=Math.max(W/imgObj.width,H/imgObj.height);ctx.globalAlpha=0.9;ctx.drawImage(imgObj,(W-imgObj.width*s)/2,(H-imgObj.height*s)/2,imgObj.width*s,imgObj.height*s);ctx.globalAlpha=1;
   ctx.fillStyle='rgba(0,0,0,.38)';ctx.fillRect(0,0,W,H)}
  ctx.fillStyle=v('fg')||'#ffffff';ctx.textAlign='center';
  ctx.font='850 '+Math.round(H*0.14)+'px Manrope, Arial, sans-serif';
  wrapText(ctx,v('heading')||v('brand')||'Your headline',W/2,H*0.42,W*0.86,H*0.16);
  ctx.font='600 '+Math.round(H*0.055)+'px Manrope, Arial, sans-serif';
  wrapText(ctx,v('subtext')||v('slogan')||'',W/2,H*0.68,W*0.82,H*0.07);
  if(v('cta')){ctx.font='800 '+Math.round(H*0.05)+'px Manrope, Arial, sans-serif';ctx.fillText(v('cta'),W/2,H*0.86)}
  return;
 }
 ctx.clearRect(0,0,W,H);
 var bright=num('brightness',100),contrast=num('contrast',100),sat=num('saturation',100);
 var fit=v('fit')||'cover';
 if(fit==='contain'){ctx.fillStyle=v('bg')||'#ffffff';ctx.fillRect(0,0,W,H)}
 ctx.filter='brightness('+bright+'%) contrast('+contrast+'%) saturate('+sat+'%)';
 if(imgObj){
  var s=fit==='contain'?Math.min(W/imgObj.width,H/imgObj.height):Math.max(W/imgObj.width,H/imgObj.height);
  ctx.drawImage(imgObj,(W-imgObj.width*s)/2,(H-imgObj.height*s)/2,imgObj.width*s,imgObj.height*s);
 }else{
  /* Sample scene (4:3) so brightness/fit/tolerance visibly respond before upload. */
  var sw=fit==='contain'?Math.min(W,H*4/3):Math.max(W,H*4/3),sh=sw*3/4,sx=(W-sw)/2,sy=(H-sh)/2;
  var grad=ctx.createLinearGradient(sx,sy,sx+sw,sy+sh);grad.addColorStop(0,'#f7f7f2');grad.addColorStop(1,'#e3e8e0');
  ctx.fillStyle=grad;ctx.fillRect(sx,sy,sw,sh);
  ctx.fillStyle='#c0392b';ctx.beginPath();ctx.arc(W/2,H*0.44,Math.min(sw,sh)*0.24,0,7);ctx.fill();
  ctx.fillStyle='#1a5276';ctx.fillRect(sx+sw*0.14,sy+sh*0.68,sw*0.72,sh*0.13);
  ctx.fillStyle='#4d4d4d';ctx.font='700 '+Math.max(16,Math.round(Math.min(W,H)*0.035))+'px Arial';ctx.textAlign='center';
  ctx.fillText('Sample preview — upload your photo',W/2,sy+sh*0.94);
 }
 ctx.filter='none';
 if(slug==='background-remover-clean-background'){
  var tol=num('tolerance',28),data=ctx.getImageData(0,0,W,H),px=data.data;
  var corners=[[0,0],[W-1,0],[0,H-1],[W-1,H-1]].map(function(c){var i=(c[1]*W+c[0])*4;return[px[i],px[i+1],px[i+2]]});
  var bgc=[0,1,2].map(function(k){return corners.reduce(function(s2,c){return s2+c[k]},0)/4});
  var removed=0;
  for(var i=0;i<px.length;i+=4){var dist=Math.sqrt(Math.pow(px[i]-bgc[0],2)+Math.pow(px[i+1]-bgc[1],2)+Math.pow(px[i+2]-bgc[2],2));
   if(dist<tol*2.2){px[i+3]=0;removed++}else if(dist<tol*3.4)px[i+3]=Math.round(px[i+3]*(dist-tol*2.2)/(tol*1.2))}
  lastRemovedPct=px.length?removed/(px.length/4)*100:0;
  ctx.putImageData(data,0,0);
 }
}
function wrapText(ctx,text,x,y,maxW,lineH){
 var wordsArr=String(text).split(/\s+/),line='',yy=y;
 wordsArr.forEach(function(word){var test=line?line+' '+word:word;
  if(ctx.measureText(test).width>maxW&&line){ctx.fillText(line,x,yy);line=word;yy+=lineH}else line=test});
 if(line)ctx.fillText(line,x,yy);
}
function imageTool(){
 var canvas=form.querySelector('canvas.rfcanvas');
 var reqW=num('width',1080),reqH=num('height',1080),capPx=6000;
 var w=Math.round(Math.min(capPx,Math.max(50,reqW))),h=Math.round(Math.min(capPx,Math.max(50,reqH)));
 var wasCapped=(reqW!==w||reqH!==h);
 if(canvas&&(canvas.width!==w||canvas.height!==h)){canvas.width=w;canvas.height=h}
 drawCanvas();
 var sizeNote=wasCapped?'Requested '+fmt(reqW,0)+' \u00d7 '+fmt(reqH,0)+' px was capped to the '+fmt(capPx,0)+' px limit \u2014 actual output size is '+fmt(w,0)+' \u00d7 '+fmt(h,0)+' px. ':'Actual output size is '+fmt(w,0)+' \u00d7 '+fmt(h,0)+' px. ';
 var note=sizeNote+(slug==='background-remover-clean-background'?'Corner-colour removal works best on plain backgrounds; busy scenes need an AI model/API. Download PNG for transparency.':
  /optimizer/.test(slug)?'Download uses your quality setting; compare file size after download. Original never leaves your browser.':
  'Your photo never leaves your browser in this preview.');
 var dlRows=[['Output size',fmt(w,0)+' × '+fmt(h,0)+' px'],['Download format',(v('format')||'png').toUpperCase()+(f('quality')?' · quality '+fmt(Math.min(100,Math.max(1,num('quality',90))),0)+'% (jpg/webp)':'')]];
 if(slug==='background-remover-clean-background')dlRows.push(['Tolerance',fmt(num('tolerance',28),0)],['Background removed',pct(lastRemovedPct)+' of pixels']);
 var isDesignTool=/banner|logo|gift-card|thumbnail|infographic|scene/.test(slug);
 dlRows.push(imgObj?['Original photo',fmt(imgObj.width,0)+' × '+fmt(imgObj.height,0)+' px']:isDesignTool?['Background photo','None — solid colour background']:['Photo','Sample preview — upload yours above, controls already respond']);
 show('Ready to download',fmt(w,0)+' × '+fmt(h,0),'<p>'+esc(note)+'</p>'+rows(dlRows));
}
function barcode(){
 var value=(v('code')||'SKU-1001').toUpperCase(),qty=Math.min(60,Math.max(1,Math.round(num('qty',12))));
 /* Code 39 patterns (wide/narrow), start/stop * */
 var P={'0':'nnnwwnwnn','1':'wnnwnnnnw','2':'nnwwnnnnw','3':'wnwwnnnnn','4':'nnnwwnnnw','5':'wnnwwnnnn','6':'nnwwwnnnn','7':'nnnwnnwnw','8':'wnnwnnwnn','9':'nnwwnnwnn','A':'wnnnnwnnw','B':'nnwnnwnnw','C':'wnwnnwnnn','D':'nnnnwwnnw','E':'wnnnwwnnn','F':'nnwnwwnnn','G':'nnnnnwwnw','H':'wnnnnwwnn','I':'nnwnnwwnn','J':'nnnnwwwnn','K':'wnnnnnnww','L':'nnwnnnnww','M':'wnwnnnnwn','N':'nnnnwnnww','O':'wnnnwnnwn','P':'nnwnwnnwn','Q':'nnnnnnwww','R':'wnnnnnwwn','S':'nnwnnnwwn','T':'nnnnwnwwn','U':'wwnnnnnnw','V':'nwwnnnnnw','W':'wwwnnnnnn','X':'nwnnwnnnw','Y':'wwnnwnnnn','Z':'nwwnwnnnn','-':'nwnnnnwnw','.':'wwnnnnwnn',' ':'nwwnnnwnn','$':'nwnwnwnnn','/':'nwnwnnnwn','+':'nwnnnwnwn','%':'nnnwnwnwn','*':'nwnnwnwnn'};
 var clean=value.split('').filter(function(c){return P[c]}).join('')||'SKU1001';
 function bars(code){var x=10,rects='';('*'+code+'*').split('').forEach(function(ch){var pat=P[ch];
   for(var i=0;i<9;i++){var bw=pat[i]==='w'?3:1;if(i%2===0)rects+='<rect x="'+x+'" y="6" width="'+bw+'" height="54" fill="#000"/>';x+=bw}x+=1});
  return '<svg width="'+(x+10)+'" height="86" viewBox="0 0 '+(x+10)+' 86" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" fill="#fff"/>'+rects+'<text x="'+((x+10)/2)+'" y="78" text-anchor="middle" font-family="monospace" font-size="13">'+esc(code)+'</text></svg>'}
 var one=bars(clean);
 preview.innerHTML='<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:12px">'+Array(qty).fill('<div style="background:#fff;border:1px solid #ddd;border-radius:8px;padding:10px;text-align:center"><b>'+esc(v('product')||'Product')+'</b><br>'+one+(v('price')?'<br><b>'+money(num('price'))+'</b>':'')+'</div>').join('')+'</div>';
 lastText=one;
 show('Barcode labels ready',fmt(qty,0)+' labels','<p>Code 39 barcode for "'+esc(clean)+'". Print at 100% scale and scan-test one label before printing a full sheet. Copy gives the SVG.</p>');
}
function qr(){
 var text=v('url')||v('text')||'https://ruhiflow.com',size=Math.min(1024,Math.max(128,num('size',512)));
 try{
  var q=new QRCode(-1,QRErrorCorrectLevel.M);q.addData(unescape(encodeURIComponent(text)));q.make();
  var count=q.getModuleCount(),canvas=form.querySelector('canvas.rfcanvas');
  canvas.width=size;canvas.height=size;var ctx=canvas.getContext('2d'),tile=size/count;
  ctx.fillStyle=v('bg')||'#ffffff';ctx.fillRect(0,0,size,size);ctx.fillStyle=v('fg')||'#0a0a0a';
  for(var r=0;r<count;r++)for(var c=0;c<count;c++)if(q.isDark(r,c))ctx.fillRect(Math.round(c*tile),Math.round(r*tile),Math.ceil(tile),Math.ceil(tile));
  show('QR code ready',fmt(size,0)+' × '+fmt(size,0),'<p>Scan it with your phone before printing. Static QR: the destination is baked in, so test the exact URL first.</p>');
 }catch(e){show('Text too long','','<p>Shorten the URL/text and try again.</p>')}
}
function run(){
 try{
  if(kind==='calc')calc();
  else if(kind==='check')check();
  else if(kind==='gen')generate();
  else if(kind==='widget')widget();
  else if(kind==='image'||kind==='design')imageTool();
  else if(kind==='barcode')barcode();
  else if(kind==='qr')qr();
 }catch(err){show('Check your inputs','','<p>'+esc(err.message||err)+'</p>')}
}
form.addEventListener('submit',function(e){e.preventDefault();run()});
form.addEventListener('input',function(e){
 if(slug==='shopify-file-upload'&&e.target.hasAttribute&&e.target.hasAttribute('data-rf-upload')){
  var chosenFile=e.target.files&&e.target.files[0];
  rfUserChanged=!!chosenFile;refreshExampleChip();
  var feedback=preview.querySelector('[data-rf-file-out]');
  if(feedback)feedback.textContent=chosenFile?'Chosen file: '+chosenFile.name+' ('+fileSize(chosenFile.size)+') \u2014 preview only, not uploaded.':'No file chosen yet \u2014 pick a file to test this preview.';
  return;
 }
 if(e.target.type==='file'){var file=e.target.files&&e.target.files[0];if(!file)return;imgName=file.name;
  var img=new Image();img.onload=function(){imgObj=img;run()};img.src=URL.createObjectURL(file);return}
 if(kind==='calc'||kind==='check'||kind==='widget'||kind==='gen'||kind==='barcode'||kind==='qr')run();
 else if(kind==='image'||kind==='design')imageTool();
});
form.querySelectorAll('[data-action]').forEach(function(btn){
 btn.addEventListener('click',function(){
  var action=btn.getAttribute('data-action');
  if(action==='run')run();
  if(action==='copy'){if(!lastText)run();copyText(lastText||out.innerText,btn)}
  if(action==='download-text'){if(!lastText)run();download(slug+'.txt',lastText||out.innerText)}
  if(action==='download-image'){var canvas=form.querySelector('canvas.rfcanvas');if(!canvas)return;run();
   var fmt2=v('format')||'png',mime=fmt2==='jpg'?'image/jpeg':fmt2==='webp'?'image/webp':'image/png';
   var a=document.createElement('a');a.href=canvas.toDataURL(mime,Math.min(1,Math.max(.1,num('quality',90)/100)));a.download=slug+'.'+fmt2;a.click()}
  if(action==='print'){window.print()}
  if(action==='reset'){form.reset();lastText='';rfUserChanged=false;imgObj=null;run()}
 });
});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',run);else run();
})();
//---------------------------------------------------------------------
// QRCode for JavaScript
//
// Copyright (c) 2009 Kazuhiko Arase
//
// URL: http://www.d-project.com/
//
// Licensed under the MIT license:
//   http://www.opensource.org/licenses/mit-license.php
//
// The word "QR Code" is registered trademark of
// DENSO WAVE INCORPORATED
//   http://www.denso-wave.com/qrcode/faqpatent-e.html
//
//---------------------------------------------------------------------

//---------------------------------------------------------------------
// QR8bitByte
//---------------------------------------------------------------------

function QR8bitByte(data) {
	this.mode = QRMode.MODE_8BIT_BYTE;
	this.data = data;
}

QR8bitByte.prototype = {

	getLength : function(buffer) {
		return this.data.length;
	},

	write : function(buffer) {
		for (var i = 0; i < this.data.length; i++) {
			// not JIS ...
			buffer.put(this.data.charCodeAt(i), 8);
		}
	}
};

//---------------------------------------------------------------------
// QRCode
//---------------------------------------------------------------------

function QRCode(typeNumber, errorCorrectLevel) {
	this.typeNumber = typeNumber;
	this.errorCorrectLevel = errorCorrectLevel;
	this.modules = null;
	this.moduleCount = 0;
	this.dataCache = null;
	this.dataList = new Array();
}

QRCode.prototype = {

	addData : function(data) {
		var newData = new QR8bitByte(data);
		this.dataList.push(newData);
		this.dataCache = null;
	},

	isDark : function(row, col) {
		if (row < 0 || this.moduleCount <= row || col < 0 || this.moduleCount <= col) {
			throw new Error(row + "," + col);
		}
		return this.modules[row][col];
	},

	getModuleCount : function() {
		return this.moduleCount;
	},

	make : function() {
		// Calculate automatically typeNumber if provided is < 1
		if (this.typeNumber < 1 ){
			var typeNumber = 1;
			for (typeNumber = 1; typeNumber < 40; typeNumber++) {
				var rsBlocks = QRRSBlock.getRSBlocks(typeNumber, this.errorCorrectLevel);

				var buffer = new QRBitBuffer();
				var totalDataCount = 0;
				for (var i = 0; i < rsBlocks.length; i++) {
					totalDataCount += rsBlocks[i].dataCount;
				}

				for (var i = 0; i < this.dataList.length; i++) {
					var data = this.dataList[i];
					buffer.put(data.mode, 4);
					buffer.put(data.getLength(), QRUtil.getLengthInBits(data.mode, typeNumber) );
					data.write(buffer);
				}
				if (buffer.getLengthInBits() <= totalDataCount * 8)
					break;
			}
			this.typeNumber = typeNumber;
		}
		this.makeImpl(false, this.getBestMaskPattern() );
	},

	makeImpl : function(test, maskPattern) {

		this.moduleCount = this.typeNumber * 4 + 17;
		this.modules = new Array(this.moduleCount);

		for (var row = 0; row < this.moduleCount; row++) {

			this.modules[row] = new Array(this.moduleCount);

			for (var col = 0; col < this.moduleCount; col++) {
				this.modules[row][col] = null;//(col + row) % 3;
			}
		}

		this.setupPositionProbePattern(0, 0);
		this.setupPositionProbePattern(this.moduleCount - 7, 0);
		this.setupPositionProbePattern(0, this.moduleCount - 7);
		this.setupPositionAdjustPattern();
		this.setupTimingPattern();
		this.setupTypeInfo(test, maskPattern);

		if (this.typeNumber >= 7) {
			this.setupTypeNumber(test);
		}

		if (this.dataCache == null) {
			this.dataCache = QRCode.createData(this.typeNumber, this.errorCorrectLevel, this.dataList);
		}

		this.mapData(this.dataCache, maskPattern);
	},

	setupPositionProbePattern : function(row, col)  {

		for (var r = -1; r <= 7; r++) {

			if (row + r <= -1 || this.moduleCount <= row + r) continue;

			for (var c = -1; c <= 7; c++) {

				if (col + c <= -1 || this.moduleCount <= col + c) continue;

				if ( (0 <= r && r <= 6 && (c == 0 || c == 6) )
						|| (0 <= c && c <= 6 && (r == 0 || r == 6) )
						|| (2 <= r && r <= 4 && 2 <= c && c <= 4) ) {
					this.modules[row + r][col + c] = true;
				} else {
					this.modules[row + r][col + c] = false;
				}
			}
		}
	},

	getBestMaskPattern : function() {

		var minLostPoint = 0;
		var pattern = 0;

		for (var i = 0; i < 8; i++) {

			this.makeImpl(true, i);

			var lostPoint = QRUtil.getLostPoint(this);

			if (i == 0 || minLostPoint >  lostPoint) {
				minLostPoint = lostPoint;
				pattern = i;
			}
		}

		return pattern;
	},

	createMovieClip : function(target_mc, instance_name, depth) {

		var qr_mc = target_mc.createEmptyMovieClip(instance_name, depth);
		var cs = 1;

		this.make();

		for (var row = 0; row < this.modules.length; row++) {

			var y = row * cs;

			for (var col = 0; col < this.modules[row].length; col++) {

				var x = col * cs;
				var dark = this.modules[row][col];

				if (dark) {
					qr_mc.beginFill(0, 100);
					qr_mc.moveTo(x, y);
					qr_mc.lineTo(x + cs, y);
					qr_mc.lineTo(x + cs, y + cs);
					qr_mc.lineTo(x, y + cs);
					qr_mc.endFill();
				}
			}
		}

		return qr_mc;
	},

	setupTimingPattern : function() {

		for (var r = 8; r < this.moduleCount - 8; r++) {
			if (this.modules[r][6] != null) {
				continue;
			}
			this.modules[r][6] = (r % 2 == 0);
		}

		for (var c = 8; c < this.moduleCount - 8; c++) {
			if (this.modules[6][c] != null) {
				continue;
			}
			this.modules[6][c] = (c % 2 == 0);
		}
	},

	setupPositionAdjustPattern : function() {

		var pos = QRUtil.getPatternPosition(this.typeNumber);

		for (var i = 0; i < pos.length; i++) {

			for (var j = 0; j < pos.length; j++) {

				var row = pos[i];
				var col = pos[j];

				if (this.modules[row][col] != null) {
					continue;
				}

				for (var r = -2; r <= 2; r++) {

					for (var c = -2; c <= 2; c++) {

						if (r == -2 || r == 2 || c == -2 || c == 2
								|| (r == 0 && c == 0) ) {
							this.modules[row + r][col + c] = true;
						} else {
							this.modules[row + r][col + c] = false;
						}
					}
				}
			}
		}
	},

	setupTypeNumber : function(test) {

		var bits = QRUtil.getBCHTypeNumber(this.typeNumber);

		for (var i = 0; i < 18; i++) {
			var mod = (!test && ( (bits >> i) & 1) == 1);
			this.modules[Math.floor(i / 3)][i % 3 + this.moduleCount - 8 - 3] = mod;
		}

		for (var i = 0; i < 18; i++) {
			var mod = (!test && ( (bits >> i) & 1) == 1);
			this.modules[i % 3 + this.moduleCount - 8 - 3][Math.floor(i / 3)] = mod;
		}
	},

	setupTypeInfo : function(test, maskPattern) {

		var data = (this.errorCorrectLevel << 3) | maskPattern;
		var bits = QRUtil.getBCHTypeInfo(data);

		// vertical
		for (var i = 0; i < 15; i++) {

			var mod = (!test && ( (bits >> i) & 1) == 1);

			if (i < 6) {
				this.modules[i][8] = mod;
			} else if (i < 8) {
				this.modules[i + 1][8] = mod;
			} else {
				this.modules[this.moduleCount - 15 + i][8] = mod;
			}
		}

		// horizontal
		for (var i = 0; i < 15; i++) {

			var mod = (!test && ( (bits >> i) & 1) == 1);

			if (i < 8) {
				this.modules[8][this.moduleCount - i - 1] = mod;
			} else if (i < 9) {
				this.modules[8][15 - i - 1 + 1] = mod;
			} else {
				this.modules[8][15 - i - 1] = mod;
			}
		}

		// fixed module
		this.modules[this.moduleCount - 8][8] = (!test);

	},

	mapData : function(data, maskPattern) {

		var inc = -1;
		var row = this.moduleCount - 1;
		var bitIndex = 7;
		var byteIndex = 0;

		for (var col = this.moduleCount - 1; col > 0; col -= 2) {

			if (col == 6) col--;

			while (true) {

				for (var c = 0; c < 2; c++) {

					if (this.modules[row][col - c] == null) {

						var dark = false;

						if (byteIndex < data.length) {
							dark = ( ( (data[byteIndex] >>> bitIndex) & 1) == 1);
						}

						var mask = QRUtil.getMask(maskPattern, row, col - c);

						if (mask) {
							dark = !dark;
						}

						this.modules[row][col - c] = dark;
						bitIndex--;

						if (bitIndex == -1) {
							byteIndex++;
							bitIndex = 7;
						}
					}
				}

				row += inc;

				if (row < 0 || this.moduleCount <= row) {
					row -= inc;
					inc = -inc;
					break;
				}
			}
		}

	}

};

QRCode.PAD0 = 0xEC;
QRCode.PAD1 = 0x11;

QRCode.createData = function(typeNumber, errorCorrectLevel, dataList) {

	var rsBlocks = QRRSBlock.getRSBlocks(typeNumber, errorCorrectLevel);

	var buffer = new QRBitBuffer();

	for (var i = 0; i < dataList.length; i++) {
		var data = dataList[i];
		buffer.put(data.mode, 4);
		buffer.put(data.getLength(), QRUtil.getLengthInBits(data.mode, typeNumber) );
		data.write(buffer);
	}

	// calc num max data.
	var totalDataCount = 0;
	for (var i = 0; i < rsBlocks.length; i++) {
		totalDataCount += rsBlocks[i].dataCount;
	}

	if (buffer.getLengthInBits() > totalDataCount * 8) {
		throw new Error("code length overflow. ("
			+ buffer.getLengthInBits()
			+ ">"
			+  totalDataCount * 8
			+ ")");
	}

	// end code
	if (buffer.getLengthInBits() + 4 <= totalDataCount * 8) {
		buffer.put(0, 4);
	}

	// padding
	while (buffer.getLengthInBits() % 8 != 0) {
		buffer.putBit(false);
	}

	// padding
	while (true) {

		if (buffer.getLengthInBits() >= totalDataCount * 8) {
			break;
		}
		buffer.put(QRCode.PAD0, 8);

		if (buffer.getLengthInBits() >= totalDataCount * 8) {
			break;
		}
		buffer.put(QRCode.PAD1, 8);
	}

	return QRCode.createBytes(buffer, rsBlocks);
}

QRCode.createBytes = function(buffer, rsBlocks) {

	var offset = 0;

	var maxDcCount = 0;
	var maxEcCount = 0;

	var dcdata = new Array(rsBlocks.length);
	var ecdata = new Array(rsBlocks.length);

	for (var r = 0; r < rsBlocks.length; r++) {

		var dcCount = rsBlocks[r].dataCount;
		var ecCount = rsBlocks[r].totalCount - dcCount;

		maxDcCount = Math.max(maxDcCount, dcCount);
		maxEcCount = Math.max(maxEcCount, ecCount);

		dcdata[r] = new Array(dcCount);

		for (var i = 0; i < dcdata[r].length; i++) {
			dcdata[r][i] = 0xff & buffer.buffer[i + offset];
		}
		offset += dcCount;

		var rsPoly = QRUtil.getErrorCorrectPolynomial(ecCount);
		var rawPoly = new QRPolynomial(dcdata[r], rsPoly.getLength() - 1);

		var modPoly = rawPoly.mod(rsPoly);
		ecdata[r] = new Array(rsPoly.getLength() - 1);
		for (var i = 0; i < ecdata[r].length; i++) {
            var modIndex = i + modPoly.getLength() - ecdata[r].length;
			ecdata[r][i] = (modIndex >= 0)? modPoly.get(modIndex) : 0;
		}

	}

	var totalCodeCount = 0;
	for (var i = 0; i < rsBlocks.length; i++) {
		totalCodeCount += rsBlocks[i].totalCount;
	}

	var data = new Array(totalCodeCount);
	var index = 0;

	for (var i = 0; i < maxDcCount; i++) {
		for (var r = 0; r < rsBlocks.length; r++) {
			if (i < dcdata[r].length) {
				data[index++] = dcdata[r][i];
			}
		}
	}

	for (var i = 0; i < maxEcCount; i++) {
		for (var r = 0; r < rsBlocks.length; r++) {
			if (i < ecdata[r].length) {
				data[index++] = ecdata[r][i];
			}
		}
	}

	return data;

}

//---------------------------------------------------------------------
// QRMode
//---------------------------------------------------------------------

var QRMode = {
	MODE_NUMBER :		1 << 0,
	MODE_ALPHA_NUM : 	1 << 1,
	MODE_8BIT_BYTE : 	1 << 2,
	MODE_KANJI :		1 << 3
};

//---------------------------------------------------------------------
// QRErrorCorrectLevel
//---------------------------------------------------------------------

var QRErrorCorrectLevel = {
	L : 1,
	M : 0,
	Q : 3,
	H : 2
};

//---------------------------------------------------------------------
// QRMaskPattern
//---------------------------------------------------------------------

var QRMaskPattern = {
	PATTERN000 : 0,
	PATTERN001 : 1,
	PATTERN010 : 2,
	PATTERN011 : 3,
	PATTERN100 : 4,
	PATTERN101 : 5,
	PATTERN110 : 6,
	PATTERN111 : 7
};

//---------------------------------------------------------------------
// QRUtil
//---------------------------------------------------------------------

var QRUtil = {

    PATTERN_POSITION_TABLE : [
	    [],
	    [6, 18],
	    [6, 22],
	    [6, 26],
	    [6, 30],
	    [6, 34],
	    [6, 22, 38],
	    [6, 24, 42],
	    [6, 26, 46],
	    [6, 28, 50],
	    [6, 30, 54],
	    [6, 32, 58],
	    [6, 34, 62],
	    [6, 26, 46, 66],
	    [6, 26, 48, 70],
	    [6, 26, 50, 74],
	    [6, 30, 54, 78],
	    [6, 30, 56, 82],
	    [6, 30, 58, 86],
	    [6, 34, 62, 90],
	    [6, 28, 50, 72, 94],
	    [6, 26, 50, 74, 98],
	    [6, 30, 54, 78, 102],
	    [6, 28, 54, 80, 106],
	    [6, 32, 58, 84, 110],
	    [6, 30, 58, 86, 114],
	    [6, 34, 62, 90, 118],
	    [6, 26, 50, 74, 98, 122],
	    [6, 30, 54, 78, 102, 126],
	    [6, 26, 52, 78, 104, 130],
	    [6, 30, 56, 82, 108, 134],
	    [6, 34, 60, 86, 112, 138],
	    [6, 30, 58, 86, 114, 142],
	    [6, 34, 62, 90, 118, 146],
	    [6, 30, 54, 78, 102, 126, 150],
	    [6, 24, 50, 76, 102, 128, 154],
	    [6, 28, 54, 80, 106, 132, 158],
	    [6, 32, 58, 84, 110, 136, 162],
	    [6, 26, 54, 82, 110, 138, 166],
	    [6, 30, 58, 86, 114, 142, 170]
    ],

    G15 : (1 << 10) | (1 << 8) | (1 << 5) | (1 << 4) | (1 << 2) | (1 << 1) | (1 << 0),
    G18 : (1 << 12) | (1 << 11) | (1 << 10) | (1 << 9) | (1 << 8) | (1 << 5) | (1 << 2) | (1 << 0),
    G15_MASK : (1 << 14) | (1 << 12) | (1 << 10)	| (1 << 4) | (1 << 1),

    getBCHTypeInfo : function(data) {
	    var d = data << 10;
	    while (QRUtil.getBCHDigit(d) - QRUtil.getBCHDigit(QRUtil.G15) >= 0) {
		    d ^= (QRUtil.G15 << (QRUtil.getBCHDigit(d) - QRUtil.getBCHDigit(QRUtil.G15) ) );
	    }
	    return ( (data << 10) | d) ^ QRUtil.G15_MASK;
    },

    getBCHTypeNumber : function(data) {
	    var d = data << 12;
	    while (QRUtil.getBCHDigit(d) - QRUtil.getBCHDigit(QRUtil.G18) >= 0) {
		    d ^= (QRUtil.G18 << (QRUtil.getBCHDigit(d) - QRUtil.getBCHDigit(QRUtil.G18) ) );
	    }
	    return (data << 12) | d;
    },

    getBCHDigit : function(data) {

	    var digit = 0;

	    while (data != 0) {
		    digit++;
		    data >>>= 1;
	    }

	    return digit;
    },

    getPatternPosition : function(typeNumber) {
	    return QRUtil.PATTERN_POSITION_TABLE[typeNumber - 1];
    },

    getMask : function(maskPattern, i, j) {

	    switch (maskPattern) {

	    case QRMaskPattern.PATTERN000 : return (i + j) % 2 == 0;
	    case QRMaskPattern.PATTERN001 : return i % 2 == 0;
	    case QRMaskPattern.PATTERN010 : return j % 3 == 0;
	    case QRMaskPattern.PATTERN011 : return (i + j) % 3 == 0;
	    case QRMaskPattern.PATTERN100 : return (Math.floor(i / 2) + Math.floor(j / 3) ) % 2 == 0;
	    case QRMaskPattern.PATTERN101 : return (i * j) % 2 + (i * j) % 3 == 0;
	    case QRMaskPattern.PATTERN110 : return ( (i * j) % 2 + (i * j) % 3) % 2 == 0;
	    case QRMaskPattern.PATTERN111 : return ( (i * j) % 3 + (i + j) % 2) % 2 == 0;

	    default :
		    throw new Error("bad maskPattern:" + maskPattern);
	    }
    },

    getErrorCorrectPolynomial : function(errorCorrectLength) {

	    var a = new QRPolynomial([1], 0);

	    for (var i = 0; i < errorCorrectLength; i++) {
		    a = a.multiply(new QRPolynomial([1, QRMath.gexp(i)], 0) );
	    }

	    return a;
    },

    getLengthInBits : function(mode, type) {

	    if (1 <= type && type < 10) {

		    // 1 - 9

		    switch(mode) {
		    case QRMode.MODE_NUMBER 	: return 10;
		    case QRMode.MODE_ALPHA_NUM 	: return 9;
		    case QRMode.MODE_8BIT_BYTE	: return 8;
		    case QRMode.MODE_KANJI  	: return 8;
		    default :
			    throw new Error("mode:" + mode);
		    }

	    } else if (type < 27) {

		    // 10 - 26

		    switch(mode) {
		    case QRMode.MODE_NUMBER 	: return 12;
		    case QRMode.MODE_ALPHA_NUM 	: return 11;
		    case QRMode.MODE_8BIT_BYTE	: return 16;
		    case QRMode.MODE_KANJI  	: return 10;
		    default :
			    throw new Error("mode:" + mode);
		    }

	    } else if (type < 41) {

		    // 27 - 40

		    switch(mode) {
		    case QRMode.MODE_NUMBER 	: return 14;
		    case QRMode.MODE_ALPHA_NUM	: return 13;
		    case QRMode.MODE_8BIT_BYTE	: return 16;
		    case QRMode.MODE_KANJI  	: return 12;
		    default :
			    throw new Error("mode:" + mode);
		    }

	    } else {
		    throw new Error("type:" + type);
	    }
    },

    getLostPoint : function(qrCode) {

	    var moduleCount = qrCode.getModuleCount();

	    var lostPoint = 0;

	    // LEVEL1

	    for (var row = 0; row < moduleCount; row++) {

		    for (var col = 0; col < moduleCount; col++) {

			    var sameCount = 0;
			    var dark = qrCode.isDark(row, col);

				for (var r = -1; r <= 1; r++) {

				    if (row + r < 0 || moduleCount <= row + r) {
					    continue;
				    }

				    for (var c = -1; c <= 1; c++) {

					    if (col + c < 0 || moduleCount <= col + c) {
						    continue;
					    }

					    if (r == 0 && c == 0) {
						    continue;
					    }

					    if (dark == qrCode.isDark(row + r, col + c) ) {
						    sameCount++;
					    }
				    }
			    }

			    if (sameCount > 5) {
				    lostPoint += (3 + sameCount - 5);
			    }
		    }
	    }

	    // LEVEL2

	    for (var row = 0; row < moduleCount - 1; row++) {
		    for (var col = 0; col < moduleCount - 1; col++) {
			    var count = 0;
			    if (qrCode.isDark(row,     col    ) ) count++;
			    if (qrCode.isDark(row + 1, col    ) ) count++;
			    if (qrCode.isDark(row,     col + 1) ) count++;
			    if (qrCode.isDark(row + 1, col + 1) ) count++;
			    if (count == 0 || count == 4) {
				    lostPoint += 3;
			    }
		    }
	    }

	    // LEVEL3

	    for (var row = 0; row < moduleCount; row++) {
		    for (var col = 0; col < moduleCount - 6; col++) {
			    if (qrCode.isDark(row, col)
					    && !qrCode.isDark(row, col + 1)
					    &&  qrCode.isDark(row, col + 2)
					    &&  qrCode.isDark(row, col + 3)
					    &&  qrCode.isDark(row, col + 4)
					    && !qrCode.isDark(row, col + 5)
					    &&  qrCode.isDark(row, col + 6) ) {
				    lostPoint += 40;
			    }
		    }
	    }

	    for (var col = 0; col < moduleCount; col++) {
		    for (var row = 0; row < moduleCount - 6; row++) {
			    if (qrCode.isDark(row, col)
					    && !qrCode.isDark(row + 1, col)
					    &&  qrCode.isDark(row + 2, col)
					    &&  qrCode.isDark(row + 3, col)
					    &&  qrCode.isDark(row + 4, col)
					    && !qrCode.isDark(row + 5, col)
					    &&  qrCode.isDark(row + 6, col) ) {
				    lostPoint += 40;
			    }
		    }
	    }

	    // LEVEL4

	    var darkCount = 0;

	    for (var col = 0; col < moduleCount; col++) {
		    for (var row = 0; row < moduleCount; row++) {
			    if (qrCode.isDark(row, col) ) {
				    darkCount++;
			    }
		    }
	    }

	    var ratio = Math.abs(100 * darkCount / moduleCount / moduleCount - 50) / 5;
	    lostPoint += ratio * 10;

	    return lostPoint;
    }

};


//---------------------------------------------------------------------
// QRMath
//---------------------------------------------------------------------

var QRMath = {

	glog : function(n) {

		if (n < 1) {
			throw new Error("glog(" + n + ")");
		}

		return QRMath.LOG_TABLE[n];
	},

	gexp : function(n) {

		while (n < 0) {
			n += 255;
		}

		while (n >= 256) {
			n -= 255;
		}

		return QRMath.EXP_TABLE[n];
	},

	EXP_TABLE : new Array(256),

	LOG_TABLE : new Array(256)

};

for (var i = 0; i < 8; i++) {
	QRMath.EXP_TABLE[i] = 1 << i;
}
for (var i = 8; i < 256; i++) {
	QRMath.EXP_TABLE[i] = QRMath.EXP_TABLE[i - 4]
		^ QRMath.EXP_TABLE[i - 5]
		^ QRMath.EXP_TABLE[i - 6]
		^ QRMath.EXP_TABLE[i - 8];
}
for (var i = 0; i < 255; i++) {
	QRMath.LOG_TABLE[QRMath.EXP_TABLE[i] ] = i;
}

//---------------------------------------------------------------------
// QRPolynomial
//---------------------------------------------------------------------

function QRPolynomial(num, shift) {

	if (num.length == undefined) {
		throw new Error(num.length + "/" + shift);
	}

	var offset = 0;

	while (offset < num.length && num[offset] == 0) {
		offset++;
	}

	this.num = new Array(num.length - offset + shift);
	for (var i = 0; i < num.length - offset; i++) {
		this.num[i] = num[i + offset];
	}
}

QRPolynomial.prototype = {

	get : function(index) {
		return this.num[index];
	},

	getLength : function() {
		return this.num.length;
	},

	multiply : function(e) {

		var num = new Array(this.getLength() + e.getLength() - 1);

		for (var i = 0; i < this.getLength(); i++) {
			for (var j = 0; j < e.getLength(); j++) {
				num[i + j] ^= QRMath.gexp(QRMath.glog(this.get(i) ) + QRMath.glog(e.get(j) ) );
			}
		}

		return new QRPolynomial(num, 0);
	},

	mod : function(e) {

		if (this.getLength() - e.getLength() < 0) {
			return this;
		}

		var ratio = QRMath.glog(this.get(0) ) - QRMath.glog(e.get(0) );

		var num = new Array(this.getLength() );

		for (var i = 0; i < this.getLength(); i++) {
			num[i] = this.get(i);
		}

		for (var i = 0; i < e.getLength(); i++) {
			num[i] ^= QRMath.gexp(QRMath.glog(e.get(i) ) + ratio);
		}

		// recursive call
		return new QRPolynomial(num, 0).mod(e);
	}
};

//---------------------------------------------------------------------
// QRRSBlock
//---------------------------------------------------------------------

function QRRSBlock(totalCount, dataCount) {
	this.totalCount = totalCount;
	this.dataCount  = dataCount;
}

QRRSBlock.RS_BLOCK_TABLE = [

	// L
	// M
	// Q
	// H

	// 1
	[1, 26, 19],
	[1, 26, 16],
	[1, 26, 13],
	[1, 26, 9],

	// 2
	[1, 44, 34],
	[1, 44, 28],
	[1, 44, 22],
	[1, 44, 16],

	// 3
	[1, 70, 55],
	[1, 70, 44],
	[2, 35, 17],
	[2, 35, 13],

	// 4
	[1, 100, 80],
	[2, 50, 32],
	[2, 50, 24],
	[4, 25, 9],

	// 5
	[1, 134, 108],
	[2, 67, 43],
	[2, 33, 15, 2, 34, 16],
	[2, 33, 11, 2, 34, 12],

	// 6
	[2, 86, 68],
	[4, 43, 27],
	[4, 43, 19],
	[4, 43, 15],

	// 7
	[2, 98, 78],
	[4, 49, 31],
	[2, 32, 14, 4, 33, 15],
	[4, 39, 13, 1, 40, 14],

	// 8
	[2, 121, 97],
	[2, 60, 38, 2, 61, 39],
	[4, 40, 18, 2, 41, 19],
	[4, 40, 14, 2, 41, 15],

	// 9
	[2, 146, 116],
	[3, 58, 36, 2, 59, 37],
	[4, 36, 16, 4, 37, 17],
	[4, 36, 12, 4, 37, 13],

	// 10
	[2, 86, 68, 2, 87, 69],
	[4, 69, 43, 1, 70, 44],
	[6, 43, 19, 2, 44, 20],
	[6, 43, 15, 2, 44, 16],

	// 11
	[4, 101, 81],
	[1, 80, 50, 4, 81, 51],
	[4, 50, 22, 4, 51, 23],
	[3, 36, 12, 8, 37, 13],

	// 12
	[2, 116, 92, 2, 117, 93],
	[6, 58, 36, 2, 59, 37],
	[4, 46, 20, 6, 47, 21],
	[7, 42, 14, 4, 43, 15],

	// 13
	[4, 133, 107],
	[8, 59, 37, 1, 60, 38],
	[8, 44, 20, 4, 45, 21],
	[12, 33, 11, 4, 34, 12],

	// 14
	[3, 145, 115, 1, 146, 116],
	[4, 64, 40, 5, 65, 41],
	[11, 36, 16, 5, 37, 17],
	[11, 36, 12, 5, 37, 13],

	// 15
	[5, 109, 87, 1, 110, 88],
	[5, 65, 41, 5, 66, 42],
	[5, 54, 24, 7, 55, 25],
	[11, 36, 12],

	// 16
	[5, 122, 98, 1, 123, 99],
	[7, 73, 45, 3, 74, 46],
	[15, 43, 19, 2, 44, 20],
	[3, 45, 15, 13, 46, 16],

	// 17
	[1, 135, 107, 5, 136, 108],
	[10, 74, 46, 1, 75, 47],
	[1, 50, 22, 15, 51, 23],
	[2, 42, 14, 17, 43, 15],

	// 18
	[5, 150, 120, 1, 151, 121],
	[9, 69, 43, 4, 70, 44],
	[17, 50, 22, 1, 51, 23],
	[2, 42, 14, 19, 43, 15],

	// 19
	[3, 141, 113, 4, 142, 114],
	[3, 70, 44, 11, 71, 45],
	[17, 47, 21, 4, 48, 22],
	[9, 39, 13, 16, 40, 14],

	// 20
	[3, 135, 107, 5, 136, 108],
	[3, 67, 41, 13, 68, 42],
	[15, 54, 24, 5, 55, 25],
	[15, 43, 15, 10, 44, 16],

	// 21
	[4, 144, 116, 4, 145, 117],
	[17, 68, 42],
	[17, 50, 22, 6, 51, 23],
	[19, 46, 16, 6, 47, 17],

	// 22
	[2, 139, 111, 7, 140, 112],
	[17, 74, 46],
	[7, 54, 24, 16, 55, 25],
	[34, 37, 13],

	// 23
	[4, 151, 121, 5, 152, 122],
	[4, 75, 47, 14, 76, 48],
	[11, 54, 24, 14, 55, 25],
	[16, 45, 15, 14, 46, 16],

	// 24
	[6, 147, 117, 4, 148, 118],
	[6, 73, 45, 14, 74, 46],
	[11, 54, 24, 16, 55, 25],
	[30, 46, 16, 2, 47, 17],

	// 25
	[8, 132, 106, 4, 133, 107],
	[8, 75, 47, 13, 76, 48],
	[7, 54, 24, 22, 55, 25],
	[22, 45, 15, 13, 46, 16],

	// 26
	[10, 142, 114, 2, 143, 115],
	[19, 74, 46, 4, 75, 47],
	[28, 50, 22, 6, 51, 23],
	[33, 46, 16, 4, 47, 17],

	// 27
	[8, 152, 122, 4, 153, 123],
	[22, 73, 45, 3, 74, 46],
	[8, 53, 23, 26, 54, 24],
	[12, 45, 15, 28, 46, 16],

	// 28
	[3, 147, 117, 10, 148, 118],
	[3, 73, 45, 23, 74, 46],
	[4, 54, 24, 31, 55, 25],
	[11, 45, 15, 31, 46, 16],

	// 29
	[7, 146, 116, 7, 147, 117],
	[21, 73, 45, 7, 74, 46],
	[1, 53, 23, 37, 54, 24],
	[19, 45, 15, 26, 46, 16],

	// 30
	[5, 145, 115, 10, 146, 116],
	[19, 75, 47, 10, 76, 48],
	[15, 54, 24, 25, 55, 25],
	[23, 45, 15, 25, 46, 16],

	// 31
	[13, 145, 115, 3, 146, 116],
	[2, 74, 46, 29, 75, 47],
	[42, 54, 24, 1, 55, 25],
	[23, 45, 15, 28, 46, 16],

	// 32
	[17, 145, 115],
	[10, 74, 46, 23, 75, 47],
	[10, 54, 24, 35, 55, 25],
	[19, 45, 15, 35, 46, 16],

	// 33
	[17, 145, 115, 1, 146, 116],
	[14, 74, 46, 21, 75, 47],
	[29, 54, 24, 19, 55, 25],
	[11, 45, 15, 46, 46, 16],

	// 34
	[13, 145, 115, 6, 146, 116],
	[14, 74, 46, 23, 75, 47],
	[44, 54, 24, 7, 55, 25],
	[59, 46, 16, 1, 47, 17],

	// 35
	[12, 151, 121, 7, 152, 122],
	[12, 75, 47, 26, 76, 48],
	[39, 54, 24, 14, 55, 25],
	[22, 45, 15, 41, 46, 16],

	// 36
	[6, 151, 121, 14, 152, 122],
	[6, 75, 47, 34, 76, 48],
	[46, 54, 24, 10, 55, 25],
	[2, 45, 15, 64, 46, 16],

	// 37
	[17, 152, 122, 4, 153, 123],
	[29, 74, 46, 14, 75, 47],
	[49, 54, 24, 10, 55, 25],
	[24, 45, 15, 46, 46, 16],

	// 38
	[4, 152, 122, 18, 153, 123],
	[13, 74, 46, 32, 75, 47],
	[48, 54, 24, 14, 55, 25],
	[42, 45, 15, 32, 46, 16],

	// 39
	[20, 147, 117, 4, 148, 118],
	[40, 75, 47, 7, 76, 48],
	[43, 54, 24, 22, 55, 25],
	[10, 45, 15, 67, 46, 16],

	// 40
	[19, 148, 118, 6, 149, 119],
	[18, 75, 47, 31, 76, 48],
	[34, 54, 24, 34, 55, 25],
	[20, 45, 15, 61, 46, 16]
];

QRRSBlock.getRSBlocks = function(typeNumber, errorCorrectLevel) {

	var rsBlock = QRRSBlock.getRsBlockTable(typeNumber, errorCorrectLevel);

	if (rsBlock == undefined) {
		throw new Error("bad rs block @ typeNumber:" + typeNumber + "/errorCorrectLevel:" + errorCorrectLevel);
	}

	var length = rsBlock.length / 3;

	var list = new Array();

	for (var i = 0; i < length; i++) {

		var count = rsBlock[i * 3 + 0];
		var totalCount = rsBlock[i * 3 + 1];
		var dataCount  = rsBlock[i * 3 + 2];

		for (var j = 0; j < count; j++) {
			list.push(new QRRSBlock(totalCount, dataCount) );
		}
	}

	return list;
}

QRRSBlock.getRsBlockTable = function(typeNumber, errorCorrectLevel) {

	switch(errorCorrectLevel) {
	case QRErrorCorrectLevel.L :
		return QRRSBlock.RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 0];
	case QRErrorCorrectLevel.M :
		return QRRSBlock.RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 1];
	case QRErrorCorrectLevel.Q :
		return QRRSBlock.RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 2];
	case QRErrorCorrectLevel.H :
		return QRRSBlock.RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 3];
	default :
		return undefined;
	}
}

//---------------------------------------------------------------------
// QRBitBuffer
//---------------------------------------------------------------------

function QRBitBuffer() {
	this.buffer = new Array();
	this.length = 0;
}

QRBitBuffer.prototype = {

	get : function(index) {
		var bufIndex = Math.floor(index / 8);
		return ( (this.buffer[bufIndex] >>> (7 - index % 8) ) & 1) == 1;
	},

	put : function(num, length) {
		for (var i = 0; i < length; i++) {
			this.putBit( ( (num >>> (length - i - 1) ) & 1) == 1);
		}
	},

	getLengthInBits : function() {
		return this.length;
	},

	putBit : function(bit) {

		var bufIndex = Math.floor(this.length / 8);
		if (this.buffer.length <= bufIndex) {
			this.buffer.push(0);
		}

		if (bit) {
			this.buffer[bufIndex] |= (0x80 >>> (this.length % 8) );
		}

		this.length++;
	}
};

