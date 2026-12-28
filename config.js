/* K-POS: ลิงก์เซิร์ฟเวอร์ */
window.K_CENTRAL = 'https://script.google.com/macros/s/AKfycbyu3hDtnKR4A5IkuCRTIhS5TkvUEWTrfSXJQTwRFFoc-0UeqiZFkhwz7haQerw8KiUb/exec';
window.K_POS_SERVER = 'https://script.google.com/macros/s/AKfycbz6IsvEYvremb4w_AXxYxzzpPUeInZckNGtMsTZtWsjHb8yCUbWJDM_knHSHCY_twr_JA/exec';

/* ช่องทางติดต่อ KTN + ประกาศ: แก้ได้ในหน้าคุมร้าน › ตั้งค่า (ทุกหน้าอ่านจากที่นี่ เก็บสำรองไว้ใช้ตอนออฟไลน์) */
(function(){
  var K='ktn-contact',DEF='https://lin.ee/RmteuQA',c={};
  try{c=JSON.parse(localStorage.getItem(K))||{}}catch(e){}
  function url(){return /^https:\/\/[^\s"'<>]+$/.test(c.line||'')?c.line:DEF}
  function phone(){return String(c.phone||'').replace(/[^\d+\- ]/g,'')}
  window.KTN_LINE=url;
  window.KTN_TXT=function(){return 'LINE: '+url().replace(/^https:\/\//,'')+(phone()?' · โทร '+phone():'')};
  window.KTN_NEWS=function(){return c.news&&c.news.text?c.news:null};
  function fill(){
    Array.prototype.forEach.call(document.querySelectorAll('[data-ktn-txt]'),function(e){e.textContent=window.KTN_TXT()});
    Array.prototype.forEach.call(document.querySelectorAll('a[data-ktn-line]'),function(e){e.href=url()})}
  function pull(){
    if(!window.K_CENTRAL||!navigator.onLine||Date.now()-(c.at||0)<36e5)return;
    fetch(window.K_CENTRAL+'?action=packages').then(function(r){return r.json()}).then(function(j){if(!j.ok||!j.pay)return;
      c={line:j.pay.line,phone:j.pay.phone,news:j.pay.news,at:Date.now()};try{localStorage.setItem(K,JSON.stringify(c))}catch(e){}
      fill();if(window.onKtnContact)window.onKtnContact()}).catch(function(){})}
  document.addEventListener('DOMContentLoaded',function(){fill();pull();setInterval(pull,6e5)});
})();
