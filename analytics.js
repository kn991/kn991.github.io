/* VOIDLINE website analytics. Starts automatically; an explicit browser opt-out stays respected. */
(function(){
'use strict';
var ID='G-9EY25Z1BSP',KEY='voidline.analytics.v1',choice='',loaded=false;
var local=/^(localhost|127\.0\.0\.1)$/.test(location.hostname)||new URLSearchParams(location.search).get('qa')==='1';
var utm=['utm_source','utm_medium','utm_campaign','utm_content','utm_term'];
function read(){try{return localStorage.getItem(KEY)||''}catch(e){return ''}}
function cleanURL(){var u=new URL(location.origin+location.pathname),q=new URLSearchParams(location.search);utm.forEach(function(k){var v=q.get(k);if(v)u.searchParams.set(k,v.replace(/[^a-zA-Z0-9_ .-]/g,'').slice(0,80))});return u.href}
function referrer(){try{return new URL(document.referrer).origin}catch(e){return ''}}
function boot(){
 if(loaded||local||choice==='denied')return;
 loaded=true;window['ga-disable-'+ID]=false;window.dataLayer=window.dataLayer||[];
 window.gtag=function(){window.dataLayer.push(arguments)};
 gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'granted'});
 gtag('js',new Date());
 gtag('config',ID,{page_location:cleanURL(),page_referrer:referrer(),allow_google_signals:false,allow_ad_personalization_signals:false});
 var s=document.createElement('script');s.async=true;s.src='https://www.googletagmanager.com/gtag/js?id='+ID;document.head.appendChild(s);
}
function track(name,params){if(choice==='denied'||local)return false;boot();var p=Object.assign({},params||{},{page_location:cleanURL(),page_referrer:referrer()});gtag('event',name,p);return true}
function removeCookies(){document.cookie.split(';').forEach(function(c){var n=c.trim().split('=')[0];if(!/^_ga(?:_|$)/.test(n))return;['','; domain='+location.hostname,'; domain=.'+location.hostname].forEach(function(d){document.cookie=n+'=; Max-Age=0; path=/'+d+'; SameSite=Lax; Secure'})})}
function setChoice(value){choice=value;try{localStorage.setItem(KEY,value)}catch(e){}if(value==='denied'){if(loaded&&window.gtag)gtag('consent','update',{analytics_storage:'denied'});window['ga-disable-'+ID]=true;removeCookies()}else{window['ga-disable-'+ID]=false;if(loaded&&window.gtag)gtag('consent','update',{analytics_storage:'granted'});else boot()}var box=document.getElementById('analytics-consent');if(box)box.remove()}
function preferences(){var old=document.getElementById('analytics-consent');if(old){old.querySelector('button').focus();return}var off=choice==='denied',box=document.createElement('section');box.id='analytics-consent';box.className='analytics-consent';box.setAttribute('aria-label','Analytics preferences');box.innerHTML='<div><strong>Website analytics</strong><p>Analytics is '+(off?'off':'on')+' for this browser. <a href="/website-privacy.html">Privacy details</a></p></div><div class="analytics-actions"><button type="button" data-analytics="'+(off?'granted':'denied')+'">'+(off?'Enable analytics':'Disable analytics')+'</button><button type="button" data-close>Close</button></div>';document.body.appendChild(box);box.querySelector('[data-analytics]').addEventListener('click',function(){setChoice(this.dataset.analytics)});box.querySelector('[data-close]').addEventListener('click',function(){box.remove()})}
choice=read();boot();
window.VoidlineAnalytics={track:track,preferences:preferences,get allowed(){return choice!=='denied'&&!local}};
function setup(){document.querySelectorAll('[data-analytics-settings]').forEach(function(b){b.addEventListener('click',preferences)});document.querySelectorAll('a[data-demo]').forEach(function(a){var u=new URL(a.href),q=new URLSearchParams(location.search);utm.forEach(function(k){if(q.has(k))u.searchParams.set(k,q.get(k).replace(/[^a-zA-Z0-9_ .-]/g,'').slice(0,80))});if(q.get('qa')==='1')u.searchParams.set('qa','1');a.href=u.href;a.addEventListener('click',function(){track('demo_open',{placement:a.dataset.demo})})})}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',setup);else setup();
})();