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


  function fitImg(file,cb){var r=new FileReader();r.onload=function(){var im=new Image();im.onload=function(){var W=1280,sc=Math.min(1,W/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*sc);c.height=Math.round(im.height*sc);var x=c.getContext('2d');x.fillStyle='#000';x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height);cb(c.toDataURL('image/jpeg',0.72))};im.onerror=function(){cb('')};im.src=r.result};r.onerror=function(){cb('')};r.readAsDataURL(file)}
  function adsList(t){return (t||'').split(/\s+/).filter(function(u){return /^(https?:\/\/|data:image\/)/.test(u)})}
  function adsGrid(list){return list.map(function(u,i){return '<div style="position:relative;width:96px;height:64px;border-radius:8px;overflow:hidden;border:1px solid var(--line);background:#000"><img src="'+(u.indexOf('data:')===0?u:esc(u))+'" style="width:100%;height:100%;object-fit:cover"><button type="button" data-del="'+i+'" aria-label="ลบรูป" style="position:absolute;top:2px;right:2px;width:22px;height:22px;border-radius:11px;background:rgba(0,0,0,.65);color:#fff;font-size:14px;line-height:20px">×</button></div>'}).join('')}
  function cfgMsg(){var c=cfg();return {urls:adsList(c.adsUrls),sec:c.adsSec||8}}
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
  var SK='kpos-sound';
  function sget(){try{return Object.assign({vol:.9,tone:'chime',rep:true},JSON.parse(localStorage.getItem(SK)||'{}'))}catch(e){return {vol:.9,tone:'chime',rep:true}}}
  function soundHtml(){var c=sget();return '<div class="sect"><h3>เสียงแจ้งเตือน (เฉพาะเครื่องนี้)</h3></div>'+
    '<div class="field"><label for="kw_vol">ความดัง <b id="kw_volv">'+Math.round(c.vol*100)+'%</b></label><input type="range" id="kw_vol" min="10" max="100" step="5" value="'+Math.round(c.vol*100)+'" style="width:100%"></div>'+
    '<div class="lbl">เลือกเสียง</div><div class="seg" id="kw_tone">'+[['chime','ติ๊งต่อง'],['bell','กริ่ง'],['short','บี๊บสั้น'],['soft','เสียงเบา']].map(function(m){return '<button type="button" data-t="'+m[0]+'" class="'+(c.tone===m[0]?'on':'')+'">'+m[1]+'</button>'}).join('')+'</div>'+
    '<div class="toggle"><span class="tt"><b>ดังซ้ำจนกว่าจะรับออเดอร์</b><small>ปิดไว้ = ดังครั้งเดียวตอนมีออเดอร์ใหม่</small></span>'+sw('kw_rep',c.rep)+'</div>'+
    '<div><button type="button" class="btn" id="kw_test">ทดสอบเสียง</button></div>'}
  function bindSound(body){var $=function(i){return body.querySelector('#'+i)};function sv(p){var c=sget();for(var k in p)c[k]=p[k];try{localStorage.setItem(SK,JSON.stringify(c))}catch(e){}}
    var test=function(){try{window.beep&&0}catch(e){}if(typeof window.__kBeep==='function')window.__kBeep(2)};
    $('kw_vol').addEventListener('input',function(){$('kw_volv').textContent=this.value+'%';sv({vol:this.value/100})});
    $('kw_vol').addEventListener('change',test);
    $('kw_tone').addEventListener('click',function(e){var b=e.target.closest('button[data-t]');if(!b)return;Array.prototype.forEach.call($('kw_tone').children,function(x){x.classList.toggle('on',x===b)});sv({tone:b.dataset.t});test()});
    $('kw_rep').addEventListener('change',function(){sv({rep:this.checked})});
    $('kw_test').addEventListener('click',test)}
  function renderScreen(body){
    if(APP){body.innerHTML='<div style="display:grid;gap:12px;max-width:640px"><p class="lbl" style="margin:0">ในแอป Sunmi ตั้งค่าหน้าจอและจอลูกค้าที่หัวข้อ "เครื่อง & การพิมพ์"</p>'+soundHtml()+'</div>';bindSound(body);return}
    var s=cfg(),hid=(s.navHidden||'').split(',');
    body.innerHTML='<div style="display:grid;gap:12px;max-width:640px">'+
    '<div class="sect"><h3>หน้าจอขาย (เฉพาะเครื่องนี้)</h3></div>'+
    '<div class="lbl">ตำแหน่งสรุปยอดและปุ่มชำระเงิน (หน้าจอกว้าง/แนวนอน)</div><div class="seg" id="kw_pos">'+
    [['top','บนสุด'],['middle','กลาง'],['bottom','ล่างสุด']].map(function(m){return '<button type="button" data-p="'+m[0]+'" class="'+((s.cartPos||'bottom')===m[0]?'on':'')+'">'+m[1]+'</button>'}).join('')+'</div>'+
    '<div class="lbl">เมนูด้านข้างที่แสดง (ตั้งค่าซ่อนไม่ได้)</div>'+
    NAVS.map(function(n){return '<div class="toggle"><span class="tt"><b>'+n[1]+'</b></span>'+sw('kw_nv_'+n[0],hid.indexOf(n[0])<0)+'</div>'}).join('')+
    '<div class="sect"><h3>จอลูกค้า</h3></div>'+
    '<p class="lbl" style="margin:0">ว่างเล่นโฆษณา · ขายแสดงรายการและยอด · จ่าย QR แสดง QR พร้อมเพย์</p>'+
    '<div class="lbl">รูปโฆษณา (เลือกจากเครื่องได้เลย ย่อรูปให้อัตโนมัติ สูงสุด 8 รูป)</div><div id="kw_grid" style="display:flex;gap:8px;flex-wrap:wrap">'+adsGrid(adsList(s.adsUrls))+'</div>'+
    '<div><button type="button" class="btn" id="kw_add">+ เพิ่มรูปจากเครื่อง</button><input type="file" id="kw_file" accept="image/*" multiple hidden></div>'+
    '<details><summary class="lbl" style="cursor:pointer">หรือใส่เป็นลิงก์รูป</summary><div class="field"><textarea id="kw_ads" rows="3" placeholder="https://.../promo1.jpg (บรรทัดละ 1 ลิงก์)">'+esc(adsList(s.adsUrls).filter(function(u){return u.indexOf('data:')!==0}).join('\n'))+'</textarea></div></details>'+
    '<div class="field"><label for="kw_sec">เปลี่ยนรูปทุกกี่วินาที</label><input id="kw_sec" inputmode="numeric" value="'+(s.adsSec||8)+'"></div>'+
    '<div><button type="button" class="btn primary" id="kw_open">เปิดจอลูกค้า</button></div>'+soundHtml()+'</div>';bindSound(body);
    var $=function(i){return body.querySelector('#'+i)};
    $('kw_pos').addEventListener('click',function(e){var b=e.target.closest('button[data-p]');if(!b)return;Array.prototype.forEach.call($('kw_pos').children,function(x){x.classList.toggle('on',x===b)});save({cartPos:b.dataset.p});applyUi(cfg())});
    NAVS.forEach(function(n){$('kw_nv_'+n[0]).addEventListener('change',function(){save({navHidden:NAVS.filter(function(m){return !$('kw_nv_'+m[0]).checked}).map(function(m){return m[0]}).join(',')});applyUi(cfg())})});
    var imgs=adsList(s.adsUrls).filter(function(u){return u.indexOf('data:')===0});
    function ads(){var links=adsList($('kw_ads').value);try{save({adsUrls:imgs.concat(links).join('\n'),adsSec:parseInt($('kw_sec').value,10)||8})}catch(e){}$('kw_grid').innerHTML=adsGrid(imgs.concat(links));pushAll()}
    $('kw_ads').addEventListener('change',ads);$('kw_sec').addEventListener('change',ads);
    $('kw_add').addEventListener('click',function(){$('kw_file').click()});
    $('kw_file').addEventListener('change',function(e){var fs=Array.prototype.slice.call(e.target.files||[]);var n=fs.length;if(!n)return;
      fs.forEach(function(f){fitImg(f,function(d){if(d&&imgs.length<8)imgs.push(d);if(--n===0){ads();e.target.value=''}})})});
    $('kw_grid').addEventListener('click',function(e){var b=e.target.closest('button[data-del]');if(!b)return;var i=+b.dataset.del;if(i<imgs.length)imgs.splice(i,1);else{var ls=$('kw_ads').value.split(/\s+/).filter(Boolean);ls.splice(i-imgs.length,1);$('kw_ads').value=ls.join('\n')}ads()});
    $('kw_open').addEventListener('click',function(){ads();openCust()});
  }
  function renderGuide(body){
    body.innerHTML='<div style="display:grid;gap:10px;max-width:640px">'+GUIDE.map(function(g,i){return '<details class="sect" style="padding:10px 14px"'+(i===0?' open':'')+'><summary style="font-weight:700;cursor:pointer">'+g[0]+'</summary><p style="margin:8px 0 0">'+g[1]+'</p></details>'}).join('')+
    '<a class="btn" style="text-align:center;text-decoration:none" href="guide.html" target="_blank" rel="noopener">เปิดคู่มือฉบับเต็ม (ส่งให้ลูกค้าได้)</a>'+
    '<a class="btn primary" style="text-align:center;text-decoration:none" href="https://lin.ee/RmteuQA" target="_blank" rel="noopener">ติดต่อ KTN ทาง LINE</a></div>';
  }
  window.KWeb={renderScreen:renderScreen,renderGuide:renderGuide};
})();
