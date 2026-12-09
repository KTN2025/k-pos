/* web-extras.js — K-POS บน iPad/เว็บ: ตำแหน่งยอดรวม/ปุ่มจ่าย, ซ่อนเมนู, จอลูกค้า, คู่มือ (เก็บต่อเครื่องใน localStorage) */
(function(){
  if(window.__kWeb)return; window.__kWeb=true; var APP=!!window.KTNNative;
  var KEY='kpos-web-ui';
  function cfg(){try{return JSON.parse(localStorage.getItem(KEY)||'{}')}catch(e){return {}}}
  function save(p){var c=cfg();for(var k in p)c[k]=p[k];try{localStorage.setItem(KEY,JSON.stringify(c))}catch(e){}}
  var css = document.createElement('style');
  css.id = 'ktn-layout-css';
  css.textContent =
    '@media (min-width:761px){' +
    '#cart{display:flex!important;flex-direction:column}' +
    '#cart .cart-head{order:0}' +
    '#cart .cart-actions .btn{height:56px}' +
    '#cart .paybtn{height:56px;font-size:21px}' +
    'html[data-ktn-pos="top"] #cart .totals{order:1;border-top:0;border-bottom:1px solid var(--line,#ddd)}' +
    'html[data-ktn-pos="top"] #cart .cart-actions{order:2;padding:10px 16px;border-bottom:1px solid var(--line,#ddd)}' +
    'html[data-ktn-pos="top"] #cart .lines{order:3}' +
    'html[data-ktn-pos="middle"] #cart .lines{order:1;flex:0 0 42%;overflow:auto}' +
    'html[data-ktn-pos="middle"] #cart .totals{order:2}' +
    'html[data-ktn-pos="middle"] #cart .cart-actions{order:3;padding:10px 16px}' +
    '}' +
    'html.ktn-h-tables .nav[data-v="tables"],html.ktn-h-debts .nav[data-v="debts"],html.ktn-h-stock .nav[data-v="stock"],' +
    'html.ktn-h-kfc #kfcNav,html.ktn-h-reports .nav[data-v="reports"],html.ktn-h-sell .nav[data-v="sell"]{display:none!important}';
  if(!APP)document.head.appendChild(css);


  var NAVS=[['sell','ขาย'],['tables','โต๊ะ'],['debts','ค้างจ่าย'],['stock','สต๊อก'],['kfc','ต้นทุน'],['reports','รายงาน']];
  function applyUi(c){var h=document.documentElement;h.setAttribute('data-ktn-pos',c.cartPos||'bottom');
    var hid=(c.navHidden||'').split(',');NAVS.forEach(function(n){h.classList.toggle('ktn-h-'+n[0],hid.indexOf(n[0])>=0)});
    try{window.dispatchEvent(new Event('resize'))}catch(e){}}
  if(!APP)applyUi(cfg());
  function sync(){var c=document.getElementById('cart');if(!c)return;var b=c.querySelector('.paybtn'),g=c.querySelector('.totals .grand .num');if(!b||!g)return;
    var p=cfg().cartPos||'bottom';if(p==='bottom')return;var t='ชำระเงิน '+g.textContent.trim();if(b.textContent!==t)b.textContent=t}
  if(!APP)setInterval(sync,1500);

  /* ---- จอลูกค้า ---- */
  var ch=null;try{if(!APP)ch=new BroadcastChannel('kpos-cd')}catch(e){}
  var win=null,lastState='';
  var lastState = '';
  function txt(el) { return el ? el.textContent.replace(/\s+/g, ' ').trim() : ''; }
  function custState() {
    var st = { mode: 'idle', shop: '' };
    try { if (typeof S !== 'undefined' && S.settings) st.shop = S.settings.shopName || ''; } catch (e) {}
    var root = document.getElementById('modalRoot');
    var qb = root && root.querySelector('.qrbox');
    if (qb) {
      var src = '';
      var cv = qb.querySelector('canvas');
      try { if (cv) src = cv.toDataURL('image/png'); } catch (e) {}
      var im = qb.querySelector('img');
      if (!src && im) src = im.src;
      if (src) {
        var amt = qb.querySelector('.num');
        st.mode = 'pay'; st.qr = src; st.amount = txt(amt) ? '฿' + txt(amt).replace('฿', '') : '';
        st.label = 'ยอดที่ต้องชำระ';
        return st;
      }
    }
    var c = document.getElementById('cart');
    if (!c) return st;
    var items = [];
    Array.prototype.forEach.call(c.querySelectorAll('.line'), function (l) {
      var ln = l.querySelector('.ln');
      if (!ln) return;
      var cl = ln.cloneNode(true);
      Array.prototype.forEach.call(cl.querySelectorAll('.pill'), function (p) { p.remove(); });
      var o = txt(l.querySelector('.lo'));
      items.push({ n: txt(cl), q: txt(l.querySelector('.stepper .num')) || '1', t: txt(l.querySelector('.lt')), o: o.charAt(0) === '฿' ? '' : o });
    });
    if (!items.length) return st;
    var rows = [];
    Array.prototype.forEach.call(c.querySelectorAll('.totals .trow'), function (r) {
      if (r.classList.contains('grand')) return;
      var v = txt(r.querySelector('.num'));
      var lab = txt(r.firstElementChild);
      if (!v || !lab) return;
      rows.push({ l: lab, v: v });
    });
    st.mode = 'cart'; st.items = items; st.rows = rows;
    st.total = txt(c.querySelector('.totals .grand .num'));
    st.label = txt(c.querySelector('.cart-head h2')) || 'รายการสั่งซื้อ';
    return st;
  }

  function cfgMsg(){var c=cfg();return {urls:(c.adsUrls||'').split(/\s+/).filter(function(u){return /^https?:\/\//.test(u)}),sec:c.adsSec||8}}
  function pushAll(){if(!ch)return;ch.postMessage({t:'cfg',cfg:cfgMsg()});lastState=JSON.stringify(custState());ch.postMessage({t:'state',st:JSON.parse(lastState)})}
  function pushCust(){if(!ch)return;var j=JSON.stringify(custState());if(j!==lastState){lastState=j;ch.postMessage({t:'state',st:JSON.parse(j)})}}
  if(ch){ch.onmessage=function(e){if(e.data&&e.data.t==='hello')pushAll()};
    var pend=false;new MutationObserver(function(){if(pend)return;pend=true;setTimeout(function(){pend=false;pushCust()},250)}).observe(document.body,{childList:true,subtree:true,characterData:true});
    setInterval(pushCust,2000)}
  function openCust(){win=window.open('customer.html','kpos-customer','width=1024,height=700');if(!win)alert('เบราว์เซอร์บล็อกหน้าต่างใหม่ กรุณาอนุญาต pop-up');else setTimeout(pushAll,800)}

  function esc(t){return String(t).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  function sw(id,on){return '<label class="sw"><input type="checkbox" id="'+id+'" '+(on?'checked':'')+'><span></span></label>'}
  var GUIDE=[
   ['ขายและรับชำระเงิน','เมนู ขาย: แตะเมนูเพื่อเพิ่มลงตะกร้า ปรับจำนวนด้วย + / − แล้วกด ชำระเงิน เลือกเงินสด โอน/PromptPay หรือช่องทางอื่น'],
   ['โต๊ะและใบสั่งเข้าครัว','เมนู โต๊ะ: แตะโต๊ะเพื่อเปิดบิลและส่งเข้าครัว ตั้งค่าเครื่องพิมพ์/จอครัวได้ที่ ตั้งค่า → ครัว & QR สั่งอาหาร'],
   ['ลูกค้าสั่งผ่าน QR','พิมพ์ QR ติดโต๊ะ เมื่อลูกค้าสั่งจะมีแจ้งเตือน กดรับออเดอร์เพื่อส่งเข้าครัว หรือเปิดรับเข้าครัวอัตโนมัติ'],
   ['ค้างจ่าย และสต๊อก','ค้างจ่าย: บันทึกบิลที่ยังไม่จ่ายและรับชำระภายหลัง · สต๊อก: ตั้งจำนวนสินค้า ระบบตัดเมื่อขายและเตือนใกล้หมด'],
   ['จอลูกค้า (iPad/เว็บ)','ตั้งค่า → หน้าจอ & จอลูกค้า กด "เปิดจอลูกค้า" จะเปิดหน้าต่างใหม่ ลากไปจอที่สองหรือเสียบจอนอก แล้วดับเบิลคลิกเพื่อเต็มจอ'],
   ['ปิดกะ และรายงาน','เมนู รายงาน: ดูยอดขายรายวัน ก่อนปิดร้านตรวจเงินสดในลิ้นชักให้ตรงกับระบบ']];
  function renderScreen(body){
    if(APP){body.innerHTML='<p class="lbl">ในแอป Sunmi ตั้งค่าหน้าจอและจอลูกค้าที่หัวข้อ "เครื่อง & การพิมพ์"</p>';return}
    var s=cfg(),hid=(s.navHidden||'').split(',');
    body.innerHTML='<div style="display:grid;gap:12px;max-width:640px">'+
    '<div class="sect"><h3>หน้าจอขาย (เฉพาะเครื่องนี้)</h3></div>'+
    '<div class="lbl">ตำแหน่งสรุปยอดและปุ่มชำระเงิน (หน้าจอกว้าง/แนวนอน)</div><div class="seg" id="kw_pos">'+
    [['top','บนสุด'],['middle','กลาง'],['bottom','ล่างสุด']].map(function(m){return '<button type="button" data-p="'+m[0]+'" class="'+((s.cartPos||'bottom')===m[0]?'on':'')+'">'+m[1]+'</button>'}).join('')+'</div>'+
    '<div class="lbl">เมนูด้านข้างที่แสดง (ตั้งค่าซ่อนไม่ได้)</div>'+
    NAVS.map(function(n){return '<div class="toggle"><span class="tt"><b>'+n[1]+'</b></span>'+sw('kw_nv_'+n[0],hid.indexOf(n[0])<0)+'</div>'}).join('')+
    '<div class="sect"><h3>จอลูกค้า</h3></div>'+
    '<p class="lbl" style="margin:0">ว่างเล่นโฆษณา · ขายแสดงรายการและยอด · จ่าย QR แสดง QR พร้อมเพย์</p>'+
    '<div class="field"><label for="kw_ads">ลิงก์รูปโฆษณา (บรรทัดละ 1 ลิงก์ ขึ้นต้น https)</label><textarea id="kw_ads" rows="4" placeholder="https://.../promo1.jpg">'+esc(s.adsUrls||'')+'</textarea></div>'+
    '<div class="field"><label for="kw_sec">เปลี่ยนรูปทุกกี่วินาที</label><input id="kw_sec" inputmode="numeric" value="'+(s.adsSec||8)+'"></div>'+
    '<div><button type="button" class="btn primary" id="kw_open">เปิดจอลูกค้า</button></div></div>';
    var $=function(i){return body.querySelector('#'+i)};
    $('kw_pos').addEventListener('click',function(e){var b=e.target.closest('button[data-p]');if(!b)return;Array.prototype.forEach.call($('kw_pos').children,function(x){x.classList.toggle('on',x===b)});save({cartPos:b.dataset.p});applyUi(cfg())});
    NAVS.forEach(function(n){$('kw_nv_'+n[0]).addEventListener('change',function(){save({navHidden:NAVS.filter(function(m){return !$('kw_nv_'+m[0]).checked}).map(function(m){return m[0]}).join(',')});applyUi(cfg())})});
    function ads(){save({adsUrls:$('kw_ads').value.trim(),adsSec:parseInt($('kw_sec').value,10)||8});pushAll()}
    $('kw_ads').addEventListener('change',ads);$('kw_sec').addEventListener('change',ads);
    $('kw_open').addEventListener('click',function(){ads();openCust()});
  }
  function renderGuide(body){
    body.innerHTML='<div style="display:grid;gap:10px;max-width:640px">'+GUIDE.map(function(g,i){return '<details class="sect" style="padding:10px 14px"'+(i===0?' open':'')+'><summary style="font-weight:700;cursor:pointer">'+g[0]+'</summary><p style="margin:8px 0 0">'+g[1]+'</p></details>'}).join('')+
    '<a class="btn" style="text-align:center;text-decoration:none" href="guide.html" target="_blank" rel="noopener">เปิดคู่มือฉบับเต็ม (ส่งให้ลูกค้าได้)</a>'+
    '<a class="btn primary" style="text-align:center;text-decoration:none" href="https://lin.ee/RmteuQA" target="_blank" rel="noopener">ติดต่อ KTN ทาง LINE</a></div>';
  }
  window.KWeb={renderScreen:renderScreen,renderGuide:renderGuide};
})();
