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
})();
