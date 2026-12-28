/* RuhiFlow app wiring v37 — production same-origin API, honest preview fallback.
   Live only on ruhiflow.com (or ?api=1 for staging test). On preview hosts
   forms keep their honest preview message; nothing fake-succeeds. */
(function(){
'use strict';
var LIVE = /(^|\.)ruhiflow\.com$/.test(location.hostname) || /[?&]api=1/.test(location.search);
window.__rfLive = LIVE;
function api(route, opts){
  opts = opts || {};
  return fetch('/api/' + route, {
    method: opts.method || 'GET',
    credentials: 'same-origin',
    headers: Object.assign({'Content-Type':'application/json'}, opts.csrf ? {'X-CSRF-Token':opts.csrf} : {}),
    body: opts.body ? JSON.stringify(opts.body) : undefined
  }).then(function(r){ return r.json().catch(function(){return{}}).then(function(d){ d.__status=r.status; return d; }); });
}
function csrf(){ return api('csrf').then(function(d){ return d.csrf_token || ''; }); }
function post(route, body){ return csrf().then(function(t){ return api(route,{method:'POST',csrf:t,body:body}); }); }
window.__rfApi = {api:api, post:post, live:LIVE};
function msg(form, text, ok){
  var m = form.querySelector('.msg') || document.createElement('p');
  m.className='msg'; m.setAttribute('role','status'); m.textContent=text;
  if(!m.parentNode) form.appendChild(m);
  m.style.color = ok ? '' : '#b3261e';
}
function busy(form,on){ var b=form.querySelector('button[type=submit]'); if(b){b.disabled=on; b.setAttribute('aria-busy',on?'true':'false');} }
function fieldErr(form,d){
  if(d && d.fields){ var k=Object.keys(d.fields)[0]; return d.fields[k]; }
  return (d && (d.message||d.error)) || 'Something went wrong. Please try again.';
}
document.addEventListener('DOMContentLoaded', function(){
  document.querySelectorAll('form[data-rf-auth]').forEach(function(form){
    var kind = form.getAttribute('data-rf-auth');
    form.addEventListener('submit', function(e){
      e.preventDefault();
      if(!LIVE){ msg(form,'Preview only — this connects live at launch on ruhiflow.com. Nothing was submitted.',true); return; }
      var fd = new FormData(form), body={};
      fd.forEach(function(v,k){ body[k]=v; });
      if(kind==='signup'){
        if(body.password !== body['confirm-password']){ msg(form,'Passwords do not match.'); return; }
        try{ localStorage.setItem('rf_pending_plan', JSON.stringify({plan:body.plan||'standard',billing:body.billing||'monthly',store:body.store||''})); }catch(_){}
        delete body['confirm-password']; delete body.plan; delete body.billing; delete body.store;
      }
      if(kind==='reset' || kind==='verify'){
        body.token = new URLSearchParams(location.search).get('token') || body.token || '';
        if(!body.token){ msg(form,'This link is missing its token. Request a new link.'); return; }
        delete body['confirm-password'];
      }
      busy(form,true);
      var route = {signup:'auth/signup',signin:'auth/login',forgot:'auth/forgot',reset:'auth/reset',verify:'auth/verify',resend:'auth/resend-verification'}[kind];
      post(route, body).then(function(d){
        busy(form,false);
        if(d.__status>=200 && d.__status<300){
          if(kind==='signin'){ location.href='dashboard.html'; return; }
          if(kind==='signup'){ msg(form,'Account created. Check your email to verify, then sign in. No card taken.',true); form.reset(); return; }
          if(kind==='verify'){ msg(form,'Email verified. You can sign in now.',true); return; }
          if(kind==='reset'){ msg(form,'Password updated. Sign in with your new password.',true); form.reset(); return; }
          msg(form, d.message || 'Done. Check your email.', true); form.reset();
        } else { msg(form, fieldErr(form,d)); }
      }).catch(function(){ busy(form,false); msg(form,'Network error. Please try again.'); });
    });
  });
  /* Dashboard: production session check + real sign out; preview stays sample-labelled */
  var signout = document.querySelector('[data-rf-signout]');
  if(signout){
    signout.addEventListener('click', function(e){
      if(!LIVE) return; /* preview: plain link to signin */
      e.preventDefault();
      post('auth/logout',{}).finally(function(){ location.href='signin.html'; });
    });
  }
  if(LIVE && /dashboard\.html$/.test(location.pathname)){
    api('auth/me').then(function(d){
      if(d.__status===401){ location.href='signin.html'; }
    }).catch(function(){});
  }
  /* Contact: no backend route — honest mailto compose, never fake-sent */
  document.querySelectorAll('form[data-rf-contact]').forEach(function(form){
    form.addEventListener('submit', function(e){
      e.preventDefault();
      var fd=new FormData(form);
      var subject=encodeURIComponent('RuhiFlow contact: '+(fd.get('topic')||'General'));
      var body=encodeURIComponent((fd.get('message')||'')+'\n\n— '+(fd.get('name')||'')+' <'+(fd.get('email')||'')+'>');
      msg(form,'Opening your email app to send this to hello@ruhiflow.com — nothing is sent until you press send there.',true);
      location.href='mailto:hello@ruhiflow.com?subject='+subject+'&body='+body;
    });
  });
});
  /* ---- Billing + store wiring (delegated: dashboard views render later) ----
     Preview (not LIVE): existing honest preview handlers run untouched.
     Live: real API calls; errors are shown plainly, nothing fake-succeeds. */
  function noteNear(el, text){
    var host = el.closest('article,section,form,div') || el.parentNode;
    var n = host.querySelector('.rf-wiring-note');
    if(!n){ n=document.createElement('p'); n.className='rf-wiring-note'; n.setAttribute('role','status');
      n.style.cssText='margin-top:12px;font-size:14px;line-height:1.55'; host.appendChild(n); }
    n.textContent = text;
  }
  function checkout(plan, interval, el){
    if(el){ el.setAttribute('aria-busy','true'); }
    return post('billing/checkout', {plan:plan, interval:interval}).then(function(d){
      if(el) el.removeAttribute('aria-busy');
      if(d.checkout_url){ location.href = d.checkout_url; return d; }
      var text = d.__status===401 ? 'Sign in first, then choose your plan — no card is taken before checkout.'
        : d.__status===403 ? 'Verify your email first, then checkout can open. Nothing was charged.'
        : d.__status===409 ? 'You already have an active subscription. Manage it from your dashboard billing page.'
        : d.__status===503 ? 'Checkout is not configured yet on the server. Nothing was charged — please try again after launch setup is complete.'
        : fieldErr(document.body, d);
      if(el) noteNear(el, text);
      return d;
    }).catch(function(){
      if(el){ el.removeAttribute('aria-busy'); noteNear(el,'Network error. Nothing was charged. Please try again.'); }
    });
  }
  window.__rfCheckout = checkout;

  /* Pricing/home plan CTAs: anonymous -> signup trial funnel (unchanged);
     signed-in live user -> POST /api/billing/checkout for the picked plan. */
  document.addEventListener('click', function(e){
    var a = e.target.closest && e.target.closest('[data-plan-cta]');
    if(!a || !LIVE) return;
    e.preventDefault();
    var plan = a.getAttribute('data-plan-cta');
    var interval = /[?&]billing=annual/.test(a.getAttribute('href')||'') ? 'annual' : 'monthly';
    api('auth/me').then(function(d){
      if(d.__status===401){ location.href = a.getAttribute('href'); return; }
      checkout(plan, interval, a);
    }).catch(function(){ location.href = a.getAttribute('href'); });
  }, true);

  /* Dashboard billing: Choose plan / Add payment method -> checkout (live).
     Preview keeps the existing sample-plan switcher and preview messages. */
  document.addEventListener('click', function(e){
    if(!LIVE || !e.target.closest) return;
    var annual = document.getElementById('annualBtn');
    var interval = annual && annual.getAttribute('aria-pressed')==='true' ? 'annual' : 'monthly';
    var planBtn = e.target.closest('[data-plan]');
    if(planBtn){
      e.preventDefault(); e.stopPropagation();
      checkout(String(planBtn.getAttribute('data-plan')).toLowerCase(), interval, planBtn);
      return;
    }
    var pay = e.target.closest('#payBtn');
    if(pay){
      e.preventDefault(); e.stopPropagation();
      var cur = document.querySelector('[data-plan].btn-green') || document.querySelector('[data-plan]');
      checkout(cur ? String(cur.getAttribute('data-plan')).toLowerCase() : 'standard', interval, pay);
    }
  }, true);

  /* Dashboard cancel/resume. Live: POST billing/cancel | billing/resume.
     Preview: existing modal runs, then a Resume button restores the sample. */
  function ensureResumeBtn(){
    var cancel = document.getElementById('cancelBtn');
    if(!cancel || document.getElementById('resumeBtn')) return null;
    var r = document.createElement('button');
    r.className='btn btn-green'; r.type='button'; r.id='resumeBtn';
    r.textContent='Resume subscription' + (LIVE ? '' : ' (preview)');
    cancel.parentNode.insertBefore(r, cancel.nextSibling);
    return r;
  }
  document.addEventListener('click', function(e){
    if(!e.target.closest) return;
    if(e.target.closest('#cancelConfirm')){
      if(!LIVE){ setTimeout(ensureResumeBtn, 50); return; }
      e.preventDefault(); e.stopPropagation();
      var modal=document.getElementById('modal'); if(modal) modal.classList.remove('on');
      var out=document.getElementById('billingOut');
      post('billing/cancel', {}).then(function(d){
        if(d.__status>=200 && d.__status<300){
          if(out) out.textContent = d.subscription && d.subscription.provider_cancel_required
            ? 'Cancellation recorded. Future billing stops at the end of the current period; provider confirmation is still pending — contact support if a charge appears.'
            : 'Subscription cancelled. Access runs to the end of the current period.';
          ensureResumeBtn();
        } else if(out) out.textContent = fieldErr(document.body, d);
      }).catch(function(){ if(out) out.textContent='Network error. Nothing was cancelled. Please try again.'; });
      return;
    }
    if(e.target.closest('#resumeBtn')){
      var out2=document.getElementById('billingOut');
      var cancel=document.getElementById('cancelBtn');
      if(!LIVE){
        if(out2) out2.textContent='Subscription resumed in preview only — nothing changed.';
        if(cancel){ cancel.textContent='Cancel subscription'; cancel.disabled=false; }
        e.target.closest('#resumeBtn').remove();
        return;
      }
      e.preventDefault(); e.stopPropagation();
      post('billing/resume', {}).then(function(d){
        if(d.__status>=200 && d.__status<300){
          if(out2) out2.textContent='Subscription resumed. Your plan continues as before.';
          var r=document.getElementById('resumeBtn'); if(r) r.remove();
        } else if(out2) out2.textContent = fieldErr(document.body, d);
      }).catch(function(){ if(out2) out2.textContent='Network error. Subscription was not resumed. Please try again.'; });
    }
  }, true);

  /* Dashboard connect store: live -> Shopify OAuth install, preview untouched.
     Delegated submit: the store form is rendered after this script loads. */
  document.addEventListener('submit', function(e){
    if(!LIVE || !e.target || e.target.id!=='storeForm') return;
    e.preventDefault(); e.stopPropagation();
    var shopEl=e.target.querySelector('input[name=url],input[name=store],input[name=shop],input');
    var shop=shopEl?shopEl.value.trim():'';
    var out=document.getElementById('storeOut');
    post('shopify/install',{shop:shop}).then(function(d){
      if(d.install_url){location.href=d.install_url;return;}
      if(out)out.textContent=(d.__status===503?'Store connection is not configured yet on the server. Nothing was connected.':fieldErr(e.target,d));
    }).catch(function(){if(out)out.textContent='Network error. Nothing was connected.';});
  }, true);
})();
