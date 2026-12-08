(function(){
  'use strict';
  var KEY='dauan_access', FONT='font-family:Arial,Helvetica,sans-serif;';
  var SIZES=[100,118,136,156,180];
  var S={size:0,hc:false,sp:false,rm:false,big:false,read:false,voice:false,dbl:false};
  try{var saved=JSON.parse(localStorage.getItem(KEY)||'null');if(saved)for(var k in saved)if(k in S)S[k]=saved[k];}catch(e){}
  function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
  try{if(sessionStorage.getItem('dauan_voice_num')==='1'&&S.voice)setTimeout(function(){if(!document.getElementById('dauAnWelcomeGate'))showNum(true)},1000)}catch(e){}
  var css=document.createElement('style');
  css.textContent=
   '.dauan-hc body,.dauan-hc main,.dauan-hc section,.dauan-hc header,.dauan-hc footer,.dauan-hc div{background-color:#000!important;color:#fff!important}'+
   '.dauan-hc a,.dauan-hc button,.dauan-hc label{color:#ffd400!important}'+
   '.dauan-hc button,.dauan-hc input,.dauan-hc select,.dauan-hc textarea{background:#000!important;color:#ffd400!important;border:2px solid #ffd400!important}'+
   '.dauan-hc *{border-color:#ffd400!important}'+
   '.dauan-sp body,.dauan-sp p,.dauan-sp li{line-height:1.9!important;letter-spacing:.03em!important;word-spacing:.08em!important}'+
   '.dauan-rm *,.dauan-rm *::before,.dauan-rm *::after{animation:none!important;transition:none!important;scroll-behavior:auto!important}'+
   'button,a,div,p,li,img{touch-action:manipulation}'+
   '.dauan-big button,.dauan-big a,.dauan-big [role=button],.dauan-big input,.dauan-big select{min-height:44px!important;min-width:44px!important}'+
   ':focus-visible{outline:4px solid #ffd400!important;outline-offset:3px!important}'+
   '#dauanAccBtn{position:fixed;left:14px;bottom:184px;z-index:2147483638;width:54px;height:54px;border-radius:50%;border:2px solid #7a1616;background:#7a1616;color:#fff;font-size:1.6rem;cursor:pointer;box-shadow:0 3px 10px rgba(0,0,0,.25)}'+
   '#dauanAcc{width:min(460px,94vw);max-height:88vh;border:none;border-radius:14px;padding:0;background:#fffaf0;color:#2a1a14;z-index:2147483645;'+FONT+'}'+
   '#dauanAcc .ac-row{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0}'+
   '#dauanAcc button{min-height:46px;min-width:46px;padding:8px 14px;border-radius:999px;border:1px solid #7a1616;background:#fff;color:#7a1616;font-weight:700;font-size:1rem;cursor:pointer;'+FONT+'}'+
   '#dauanAcc button.on{background:#7a1616;color:#fff}'+
   '#dauanAcc label.ck{display:flex;align-items:center;gap:10px;font-weight:700;font-size:1.02rem;padding:8px 0;min-height:44px}'+
   '#dauanAcc input[type=checkbox]{width:22px;height:22px}';
  document.head.appendChild(css);

  function apply(){
    var h=document.documentElement;
    h.style.fontSize=SIZES[S.size]+'%';
    h.classList.toggle('dauan-hc',S.hc);
    h.classList.toggle('dauan-sp',S.sp);
    h.classList.toggle('dauan-rm',S.rm);
    h.classList.toggle('dauan-big',S.big);
    save();
  }

  var auto=null,rate=0.92,last='',hi=-1;

  /* ----- Đọc to nội dung ----- */
  function speak(t){
    if(!t)return;
    var msg=String(t).slice(0,4000);
    last=msg;
    if(window.dauanAudience&&typeof window.dauanAudience.feedback==='function'){
      window.dauanAudience.feedback(msg);
      return;
    }
    if(!('speechSynthesis' in window))return;
    window.speechSynthesis.cancel();
    var u=new SpeechSynthesisUtterance(msg);u.lang='vi-VN';u.rate=rate;
    window.speechSynthesis.speak(u);
  }
  function readPage(){
    var out=[];
    document.querySelectorAll('h1,h2,h3,p,li').forEach(function(el){
      var r=el.getBoundingClientRect();
      if(r.bottom>0&&r.top<window.innerHeight&&el.offsetParent!==null){var t=el.textContent.replace(/\s+/g,' ').trim();if(t)out.push(t)}
    });
    speak(out.length?out.join('. '):'Không có nội dung hiển thị trên màn hình.');
  }

  /* ----- Đọc tên nút khi chạm hoặc chọn ----- */
  var lastRead='',rt=null;
  function readTarget(el){
    var t=el.getAttribute('aria-label')||el.getAttribute('title')||el.textContent||'';
    t=t.replace(/\s+/g,' ').trim();
    if(!t||t===lastRead)return;
    lastRead=t;clearTimeout(rt);rt=setTimeout(function(){speak(t)},250);
  }
  var TGT='button,a,[role=button],input,select,textarea,label';
  document.addEventListener('focusin',function(e){if(S.read&&e.target.closest&&e.target.closest(TGT))readTarget(e.target.closest(TGT))},true);
  document.addEventListener('click',function(e){if(S.read&&e.target.closest&&e.target.closest(TGT)&&!e.target.closest('#dauanAcc'))readTarget(e.target.closest(TGT))},true);

  /* ----- Nhấn đúp để nghe thông tin vùng ----- */
  var pend=null,marked=null;
  var ACT='a[href],button,summary,[role=button],[role=link],[role=tab],[onclick]';
  var AREA=ACT+',input,select,textarea,label,img,tr,li,figure,article,.card,h1,h2,h3,h4,h5,h6,p,table,form,nav,section,header,footer,aside,dialog,div';
  function clean(x){return (x||'').replace(/\s+/g,' ').trim()}
  function describe(el){
    var tag=el.tagName.toLowerCase(),role=el.getAttribute('role');
    var kind=(role==='button'||tag==='button'||tag==='summary')?'Nút':tag==='a'?'Liên kết':tag==='img'?'Hình ảnh':/^h\d$/.test(tag)?'Tiêu đề':tag==='li'?'Mục':tag==='tr'?'Hàng':tag==='table'?'Bảng':tag==='select'?'Danh sách chọn':(tag==='input'||tag==='textarea')?'Ô nhập':tag==='p'?'Đoạn văn':'Vùng';
    var name=el.getAttribute('aria-label')||(tag==='img'?el.alt:'');
    var state='';
    if(tag==='input'||tag==='select'||tag==='textarea'){
      name=name||(el.labels&&el.labels[0]&&el.labels[0].textContent)||el.placeholder||el.name;
      if(el.type==='checkbox'||el.type==='radio'){kind='Ô chọn';state=el.checked?'đã chọn':'chưa chọn'}
      else if(el.type!=='password')state=el.value?'giá trị: '+(tag==='select'&&el.options[el.selectedIndex]?el.options[el.selectedIndex].text:el.value):'đang trống';
    }
    if(!name){
      name=el.innerText||el.title;
      var alts=Array.prototype.map.call(el.querySelectorAll('img[alt]'),function(i){return i.alt}).filter(Boolean);
      if(alts.length)name=(name||'')+'. Hình: '+alts.join(', ');
    }
    if(el.disabled)state+=' không khả dụng';
    if(el.getAttribute('aria-expanded'))state+=el.getAttribute('aria-expanded')==='true'?' đang mở':' đang đóng';
    return [kind,clean(name)||'không có mô tả',clean(state)].filter(Boolean).join('. ');
  }
  function readArea(t){
    if(t.closest('.maplibregl-map'))return speak('Vùng bản đồ. Dùng giọng nói: lên, xuống, sang trái, sang phải, vào trong, ra ngoài.');
    var el=t.closest(AREA)||t;
    while(el.parentElement&&el!==document.body&&!clean(el.innerText)&&!el.matches('img,input,select,textarea,button,a'))el=el.parentElement;
    if(marked)marked.style.outline=marked.dataset.ol||'';
    marked=el;el.dataset.ol=el.style.outline;el.style.outline='4px solid #ffd400';
    speak(describe(el));
  }
  document.addEventListener('click',function(e){
    if(!S.dbl||!e.isTrusted||!e.detail||!e.target.closest)return;
    var t=e.target,act=t.closest(ACT);
    if(t.closest('input,select,textarea,label')){if(e.detail===2)readArea(t);return}
    if(pend&&Date.now()-pend.at<450&&(pend.t===t||(act&&pend.act===act))){
      clearTimeout(pend.timer);pend=null;e.preventDefault();e.stopImmediatePropagation();readArea(t);return;
    }
    pend={t:t,act:act,at:Date.now()};
    if(act){
      e.preventDefault();e.stopImmediatePropagation();
      pend.timer=setTimeout(function(){pend=null;act.click()},460);
    }
  },true);
  document.addEventListener('dblclick',function(e){if(S.dbl){e.preventDefault();e.stopPropagation()}},true);
  function setDbl(v){S.dbl=v;apply();refreshPanel();speak(v?'Đã bật nhấn đúp để đọc. Chạm một lần để chọn, nhấn đúp để nghe.':'Đã tắt nhấn đúp để đọc.')}
  document.addEventListener('keydown',function(e){
    if(e.altKey&&e.code==='KeyD'){e.preventDefault();setDbl(!S.dbl)}
    else if(e.key==='Escape'&&window.speechSynthesis)speechSynthesis.cancel();
  });

  /* ----- Điều khiển bằng giọng nói ----- */
  var rec=null;
  function say(m){
    var n=document.getElementById('dauanVoiceMsg');
    if(!n){n=document.createElement('div');n.id='dauanVoiceMsg';n.setAttribute('role','status');n.style.cssText='position:fixed;left:14px;bottom:260px;max-width:80vw;padding:8px 12px;border-radius:10px;background:#2a1a14;color:#fff;z-index:2147483642;pointer-events:none';}
    (document.querySelector('dialog[open]')||document.body).appendChild(n);
    n.textContent=m;n.hidden=false;clearTimeout(n.t);n.t=setTimeout(function(){n.hidden=true},3500);
  }
  function has(t,list){return list.split('|').some(function(w){return (' '+t+' ').indexOf(' '+w+' ')>-1})}
  function shown(el){var r=el.getBoundingClientRect();return r.width>0&&r.height>0&&r.bottom>0&&r.top<innerHeight&&getComputedStyle(el).visibility!=='hidden'}
  function mapKey(code){
    var top=document.querySelector('dialog[open],.modal.show');
    var c=Array.prototype.filter.call((top||document).querySelectorAll('.maplibregl-canvas'),shown)[0];
    if(!c)return false;
    c.dispatchEvent(new KeyboardEvent('keydown',{keyCode:code,which:code,bubbles:true,cancelable:true}));
    return true;
  }
  function move(x,y){
    if(mapKey(x<0?37:x>0?39:y<0?38:40))return;
    var root=document.querySelector('dialog[open],.modal.show'),axis=x?'Width':'Height';
    var list=Array.prototype.filter.call((root||document.body).querySelectorAll('*'),function(e){
      return shown(e)&&e['scroll'+axis]>e['client'+axis]+20&&/auto|scroll/.test(getComputedStyle(e)[x?'overflowX':'overflowY']);
    });
    var el=(!x&&!root)?window:(list[0]||(root?root:window));
    el.scrollBy({left:x*innerWidth*0.6,top:y*innerHeight*0.7,behavior:S.rm?'auto':'smooth'});
  }
  var zoom=1;
  function zoomBy(d){
    if(mapKey(d>0?187:189))return;
    zoom=d?Math.max(0.8,Math.min(1.6,zoom+d*0.1)):1;document.body.style.zoom=zoom;
  }
  function close(){
    var d=document.querySelector('dialog[open]');if(d){d.close();return true}
    var b=Array.prototype.filter.call(document.querySelectorAll('[data-bs-dismiss],.btn-close,[aria-label^="Đóng"]'),shown)[0];
    if(b){b.click();return true}
    return false;
  }
  var PAGES={'trang chủ':'index.html','bản đồ':'ban-do.html','địa danh':'dia-danh.html','nhân vật':'nhan-vat.html','trận chiến':'tran-chien.html','sự kiện':'su-kien.html'};
  var AUTOSTEP=2;
  function stopScroll(){clearInterval(auto);auto=null}
  ['wheel','touchstart','keydown'].forEach(function(n){addEventListener(n,stopScroll,{passive:true})});
  function visibleAll(q){return Array.prototype.filter.call((document.querySelector('dialog[open],.modal.show')||document).querySelectorAll(q),function(e){return e.getClientRects().length&&clean(e.innerText||e.value||e.placeholder||e.getAttribute('aria-label')||'')})}
  function field(){
    var a=document.activeElement,q='input:not([type]),input[type=text],input[type=search],input[type=email],input[type=tel],input[type=number],textarea';
    if(a&&a.matches(q))return a;
    return Array.prototype.filter.call((document.querySelector('dialog[open],.modal.show')||document).querySelectorAll(q),function(e){return e.getClientRects().length})[0];
  }
  function fill(el,v){el.scrollIntoView({block:'center'});el.focus();el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}))}
  function heading(d){
    var h=visibleAll('h1,h2,h3');if(!h.length)return speak('Không có tiêu đề');
    hi=Math.max(0,Math.min(h.length-1,hi+d));h[hi].scrollIntoView({block:'center'});speak(clean(h[hi].innerText));
  }
  function extra(t){
    var m;
    if(has(t,'dừng'))stopScroll();
    if(t==='mục tiếp'||t==='mục sau')heading(1);
    else if(t==='mục trước')heading(-1);
    else if(t==='đọc tiêu đề')speak(visibleAll('h1,h2,h3').map(function(e){return clean(e.innerText)}).join('. ')||'Không có tiêu đề');
    else if(t==='đang ở đâu'||t==='trang gì')speak('Bạn đang ở trang '+document.title);
    else if(t==='cuộn tự động'){stopScroll();auto=setInterval(function(){scrollBy({top:AUTOSTEP,behavior:'instant'})},40)}
    else if(t==='dừng cuộn'){}
    else if(t==='đọc nhanh hơn'||t==='đọc chậm hơn'){rate=Math.max(0.5,Math.min(1.8,rate+(t==='đọc nhanh hơn'?0.2:-0.2)));speak('Tốc độ đọc mới')}
    else if(t==='đọc lại')speak(last||'Chưa có gì để đọc lại');
    else if(t==='đi đâu'){var pg=Object.keys(PAGES).join(', ');speak('Bạn có thể mở: '+pg+'. Hoặc nói đọc trang, đọc các nút, hay trợ giúp.')}
    else if(t==='thêm chữ')changeSize(1);
    else if(t==='mấy giờ'){var d=new Date();speak('Bây giờ là '+d.getHours()+' giờ '+d.getMinutes()+' phút')}
    else if(t==='tải lại'||t==='tải lại trang')location.reload();
    else if(t==='đặt lại'){S.size=0;S.hc=S.sp=S.rm=S.big=false;apply();refreshPanel();zoomBy(0)}
    else if((m=t.match(/^(bật|tắt) (giãn dòng|nút to|hiệu ứng|đọc tên nút)$/))){
      var on=m[1]==='bật';
      if(m[2]==='giãn dòng')S.sp=on;else if(m[2]==='nút to')S.big=on;else if(m[2]==='hiệu ứng')S.rm=!on;else S.read=on;
      apply();refreshPanel();
    }
    else if(t==='xóa ô'||t==='xoá ô'){var g=field();if(g)fill(g,'')}
    else return false;
    return true;
  }

  /* ----- Từ điển đồng nghĩa: lệnh chuẩn : các cách nói khác ----- */
  var DICT={
    'lên':'đi lên|cuộn lên|kéo lên|lướt lên|lên trên','xuống':'đi xuống|cuộn xuống|kéo xuống|lướt xuống|xuống dưới',
    'sang trái':'qua trái|rẽ trái|trái|kéo sang trái','sang phải':'qua phải|rẽ phải|phải|kéo sang phải',
    'phóng to':'vào trong|zoom vào|lại gần|to lên|phóng lớn','thu nhỏ':'ra ngoài|zoom ra|ra xa|nhỏ lại|bé lại',
    'đầu trang':'lên đầu|về đầu|trên cùng','cuối trang':'xuống cuối|đến cuối|dưới cùng',
    'quay lại':'trở lại|trở về|lùi lại|trang trước','tiến tới':'đi tiếp|trang sau',
    'đóng':'tắt đi|thoát|hủy|huỷ|đóng lại|đóng bảng','dừng':'ngừng|thôi|im lặng|dừng lại|im đi|đừng đọc',
    'đọc trang':'đọc nội dung|đọc cho tôi|đọc màn hình|đọc bài','đọc lại':'nhắc lại|nói lại|lặp lại|nghe lại|đọc lại lần nữa',
    'tăng chữ':'chữ to|chữ lớn hơn|phóng chữ|tăng cỡ chữ','giảm chữ':'chữ nhỏ|chữ bé hơn|giảm cỡ chữ',
    'bật tương phản':'chế độ tối|nền đen','tắt tương phản':'chế độ sáng|nền sáng',
    'trợ giúp':'giúp đỡ|hướng dẫn|có lệnh gì|nói được gì','đang ở đâu':'trang gì|đây là đâu|trang nào',
    'mục tiếp':'mục sau|phần tiếp|phần sau|tiếp theo|mục kế tiếp|mục kế','mục trước':'phần trước',
    'mấy giờ':'xem giờ|bây giờ là mấy giờ','hôm nay ngày mấy':'ngày bao nhiêu|hôm nay thứ mấy|xem ngày',
    'tải lại':'làm mới|tải lại trang','đặt lại':'khôi phục|mặc định',
    'mở trang chủ':'về nhà|về trang chủ|trang chính','mở bản đồ':'xem bản đồ|mở map',
    'mở địa danh':'xem địa danh|mở di tích','mở nhân vật':'xem nhân vật|mở danh nhân',
    'mở trận chiến':'xem trận chiến|mở trận đánh','mở sự kiện':'xem sự kiện|mua vé|đặt vé',
    'nút tiếp':'chọn tiếp|ô tiếp','nút trước':'chọn trước|ô trước','nhấn chọn':'đồng ý|xác nhận|bấm vào đây',
    'tạm dừng':'tạm ngừng|chờ chút','tiếp tục':'đọc tiếp','cuộn tự động':'tự cuộn|tự động cuộn',
    'tắt giọng nói':'ngừng nghe|tắt micro|tắt mic','bật giãn dòng':'giãn dòng lên|tăng khoảng cách dòng|dãn dòng',
    'tắt giãn dòng':'bỏ giãn dòng|bỏ dãn dòng','bật nút to':'phóng nút|nút to lên|nút lớn',
    'tắt nút to':'bỏ nút to|nút bình thường','đọc nhanh hơn':'nói nhanh hơn|đọc nhanh lên|nói nhanh lên',
    'đọc chậm hơn':'nói chậm hơn|đọc chậm lại|nói chậm lại','đọc tiêu đề':'liệt kê tiêu đề|đọc các tiêu đề|đọc đầu đề',
    'xóa ô':'xoá ô|xóa chữ|xoá chữ|xóa nội dung','dừng cuộn':'ngừng cuộn|dừng tự cuộn|thôi cuộn',
'nửa trang xuống':'xuống một chút|xuống chút','nửa trang lên':'lên một chút|lên chút'
  };
  /* Từ đồng nghĩa bổ sung: Bắc, Trung, Nam, khẩu ngữ, gần nghĩa. Gộp vào DICT khi chạy. */
  var DICT_EXTRA={
    'lên':'đi lên trên|lên nữa|lên cao|kéo lên trên|cuộn lên trên|lên đi|nhích lên|nâng lên',
    'xuống':'đi xuống dưới|xuống nữa|xuống thấp|kéo xuống dưới|cuộn xuống dưới|xuống đi|nhích xuống|hạ xuống',
    'sang trái':'bên trái|sang bên trái|qua bên trái|trái nè|sang trái đi',
    'sang phải':'bên phải|sang bên phải|qua bên phải|phải nè|sang phải đi',
    'phóng to':'to ra|to thêm|lớn lên|phóng ra|zoom to|zoom in|phóng đại|làm to|to hơn|rộng ra',
    'thu nhỏ':'nhỏ lại|nhỏ thêm|thu lại|zoom out|thu nhỏ lại|làm nhỏ|nhỏ hơn|bé lại',
    'đầu trang':'trang đầu|đầu tiên của trang|lên tận đầu|về đầu trang|lên cùng|lên tột cùng|đầu bài|đầu nội dung',
    'cuối trang':'trang cuối|xuống tận cuối|về cuối trang|xuống cùng|xuống tột cùng|cuối bài|cuối nội dung',
    'quay lại':'về lại|quay về|quay trở lại|lui lại|lui|back|về trang trước|trở lại trang trước|trước đi|về trước',
    'tiến tới':'tới trang sau|đi tới|tiến lên|tới đây|qua trang sau|forward|tiếp đi',
    'đóng':'đóng nè|đóng giùm|tắt bảng|tắt hộp|đóng hộp|đóng cửa sổ|đóng đi|bỏ qua|thôi đóng|close',
    'dừng':'dừng nè|dẹp|dẹp đi|ngưng|ngừng đọc|đọc dừng|tắt tiếng|im|im đi|câm|đủ rồi|thôi đi|stop',
    'đọc trang':'đọc giùm|đọc dùm|đọc ni|đọc cho nghe|đọc đi|đọc hết|đọc hết trang|đọc hết nội dung|coi nội dung|nghe nội dung|đọc nội dung trang|đọc toàn bộ|đọc toàn trang|read',
    'đọc lại':'đọc lại nè|nghe lại đi|đọc thêm lần nữa|nói lại nữa|nhắc lại đi|đọc lại đi|đọc lần nữa',
    'tăng chữ':'chữ to lên|to chữ|chữ to hơn|tăng cỡ|cỡ chữ to hơn|phóng chữ|tăng size|chữ lớn lên|to chữ lên',
    'giảm chữ':'chữ nhỏ lại|nhỏ chữ|giảm cỡ|cỡ chữ nhỏ hơn|thu chữ|giảm size|chữ bé lại|nhỏ chữ lại',
    'bật tương phản':'bật độ tương phản|tương phản cao|chế độ tương phản|nền tối|tối màu|nền tối lên|bật tối',
    'tắt tương phản':'tắt độ tương phản|tương phản thường|bỏ tương phản|nền sáng lại|sáng lại|bỏ nền tối|tắt chế độ tối',
    'trợ giúp':'giúp với|giúp tui|hướng dẫn tui|có lệnh nào|lệnh gì|biết nói gì|nói gì được|chỉ cách dùng|hướng dẫn|cách dùng|help',
    'đang ở đâu':'đang ở trang nào|trang này là gì|đây là trang gì|mình ở đâu|ở đâu đây|tôi đang ở đâu',
    'mục tiếp':'phần kế|mục kế|mục kế tiếp|phần kế tiếp|cái tiếp|mục tới|phần tới',
    'mục trước':'phần kế trước|mục trước đó|phần trước đó|phần trên|mục trên',
    'mấy giờ':'mấy giờ rồi|giờ mấy rồi|mấy giờ ri|giờ răng rồi|giờ là mấy|bây giờ mấy giờ|xem giờ đi|giờ bây giờ|giờ nào rồi|mấy giờ nè',
    'hôm nay ngày mấy':'hôm nay thứ mấy|hôm nay ngày gì|hôm nay ngày bao nhiêu|ngày hôm nay|hôm nay là ngày mấy|hôm nay mồng mấy',
    'tải lại':'load lại|tải lại đi|reload|làm mới trang|làm mới lại|tải lại nè|refresh',
    'đặt lại':'reset|đặt lại mặc định|về mặc định|trở về mặc định|mặc định lại|làm lại từ đầu',
    'mở trang chủ':'về trang chủ nè|về trang chủ đi|vô trang chủ|vào trang chủ|mở trang đầu|về trang đầu|về nhà|home|trang nhà|về trang nhà',
    'mở bản đồ':'vô bản đồ|vào bản đồ|mở bản đồ đi|xem bản đồ đi|bản đồ|map|mở map|coi bản đồ|xem map',
    'mở địa danh':'vô địa danh|vào địa danh|coi địa danh|xem địa danh đi|địa danh|mở địa điểm|xem địa điểm|vô địa điểm|mở chỗ',
    'mở nhân vật':'vô nhân vật|vào nhân vật|coi nhân vật|xem nhân vật đi|nhân vật|mở danh nhân|xem danh nhân|mở người|vô danh nhân',
    'mở trận chiến':'vô trận chiến|vào trận chiến|coi trận chiến|xem trận chiến đi|trận chiến|trận đánh|mở trận đánh|xem trận đánh|vô trận đánh',
    'mở sự kiện':'vô sự kiện|vào sự kiện|coi sự kiện|xem sự kiện đi|sự kiện|mở biến cố|xem biến cố|vô biến cố|lịch sử|đặt vé|mua vé',
    'nút tiếp':'nút kế|nút kế tiếp|nút tới|nút sau|chọn nút tiếp|nút kế bên|nút bên cạnh',
    'nút trước':'nút trước đó|nút kế trước|nút phía trước|chọn nút trước|nút trước nó',
    'nhấn chọn':'chọn cái này|chọn đi|bấm đi|nhấn đi|xác nhận đi|ok|okay|đồng ý đi|chốt|chốt đi|ấn đi|ấn vào',
    'tạm dừng':'tạm ngưng|dừng tạm|tạm thời dừng|đợi chút|chờ tí|chờ một chút|đợi tí|pause',
    'tiếp tục':'đọc tiếp đi|tiếp đi|nói tiếp|đọc tiếp|làm tiếp|continue|tiếp tục đọc|đọc tiếp nè',
    'cuộn tự động':'tự cuộn|tự động cuộn|cuộn tự đi|cuộn tự động đi|cuộn liên tục|cuộn luôn|cuộn tiếp|auto scroll',
    'tắt giọng nói':'ngừng nghe|tắt micro|tắt mic|tắt nghe|thôi nghe|thôi điều khiển|tắt điều khiển|ngưng nghe|tắt nghe đi',
    'bật giãn dòng':'giãn dòng ra|dãn dòng|giãn dòng đi|dãn dòng ra|tăng khoảng cách chữ|cách dòng rộng hơn|dòng rộng ra|bật dãn dòng',
    'tắt giãn dòng':'bỏ dãn dòng|bỏ giãn dòng|dòng bình thường|tắt dãn dòng|thu dòng lại|dòng bình thường lại',
    'bật nút to':'nút to ra|nút lớn ra|phóng nút|nút to lên|nút lớn lên|bật nút lớn|nút to hơn|phóng to nút',
    'tắt nút to':'bỏ nút to|nút bình thường|nút nhỏ lại|nút nhỏ|tắt nút lớn|bỏ nút lớn|nút lớn lại',
    'đọc nhanh hơn':'nói nhanh hơn|đọc nhanh lên|nói nhanh lên|đọc nhanh nhanh|đọc lẹ hơn|nói lẹ lên|đọc lẹ lên|nhanh lên|nói nhanh xíu|đọc nhanh xíu',
    'đọc chậm hơn':'nói chậm hơn|đọc chậm lại|nói chậm lại|đọc chậm xíu|nói chậm xíu|đọc từ từ|nói từ từ|nói chậm chậm|đọc chậm chậm|chậm lại',
    'đọc tiêu đề':'liệt kê tiêu đề|đọc các tiêu đề|đọc đầu đề|đọc tựa đề|đọc các tựa|đọc các phần|đọc các mục|tiêu đề là gì|có tiêu đề gì',
    'xóa ô':'xoá ô|xóa chữ|xoá chữ|xóa nội dung|xóa trắng ô|xoá trắng ô|xóa hết chữ|xoá hết chữ|xóa sạch|xoá sạch|xóa nội dung ô',
    'dừng cuộn':'ngừng cuộn|dừng tự cuộn|thôi cuộn|dừng cuộn đi|ngưng cuộn|tắt cuộn tự động|tắt tự cuộn|thôi tự cuộn',
    'nửa trang xuống':'xuống nửa trang|xuống vừa vừa|xuống xíu|xuống một tí|xuống một tẹo|xuống tí|nhích xuống|cuộn xuống chút|xuống chút xíu',
    'nửa trang lên':'lên nửa trang|lên vừa vừa|lên xíu|lên một tí|lên một tẹo|lên tí|nhích lên|cuộn lên chút|lên chút xíu',
    'đọc các nút':'liệt kê nút|kể các nút|đọc danh sách nút|nút nào có|có nút gì|đọc các nút đi|đọc các liên kết|đọc các link|liệt kê link',
    'đi đâu':'đi đâu được|dạo quanh|có gì đây|có trang nào|các trang nào|có những trang nào',
    'thêm chữ':'chữ to thêm|tăng thêm chữ|to thêm chữ',
  };
  for(var __k in DICT_EXTRA)DICT[__k]=(DICT[__k]?DICT[__k]+'|':'')+DICT_EXTRA[__k];
  function plain(x){return x.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d')}
  function phon(x){return plain(x).replace(/[^a-z0-9]/g,'').replace(/gi|r/g,'d').replace(/tr/g,'ch').replace(/x/g,'s').replace(/v/g,'d').replace(/[cq]/g,'k').replace(/ui/g,'uy')}
  function dist(a,b){var p=[],i,j;for(j=0;j<=b.length;j++)p[j]=j;for(i=1;i<=a.length;i++){var c=[i];for(j=1;j<=b.length;j++)c[j]=Math.min(c[j-1]+1,p[j]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));p=c}return p[b.length]}
  function normalize(t){
    t=t.toLowerCase().normalize('NFC').replace(/[.,!?]/g,'').replace(/\s+/g,' ').trim();
    if(/^(nhập|tìm) /.test(t))return t;
    t=t.replace(/^((làm ơn|hãy|giúp tôi|cho tôi|tôi muốn|bạn ơi|thử|xin|anh ơi|chị ơi|cô ơi|bác ơi|chú ơi|ông ơi|bà ơi|em ơi|tui|mình|em|con|cháu|dạ|ạ|ơi|với|nha|nghen|nè) )+/,'').replace(/( (đi|nhé|nha|giùm|dùm|giúp tôi|nè|ni|dzô|nghen|hen|ha|với|coi|đi nè|ạ|dạ|ơi|nha))+$/,'');
    var k,all=[];
    for(k in DICT)[k].concat(DICT[k].split('|')).forEach(function(w){all.push([w,k])});
    var hit=all.filter(function(p){return p[0]===t})[0];
    if(!hit)hit=all.filter(function(p){return plain(p[0])===plain(t)})[0];
    if(!hit&&t.length>=3)hit=all.filter(function(p){return phon(p[0])===phon(t)})[0];
    if(!hit&&t.length>=4)hit=all.filter(function(p){return p[0].length>=4&&dist(plain(p[0]),plain(t))<=(p[0].length>=11?2:1)})[0];
    return hit?hit[1]:t;
  }
  function more(t){
    if(t==='tạm dừng')speechSynthesis.pause();
    else if(t==='tiếp tục')speechSynthesis.resume();
    else if(t==='hôm nay ngày mấy')speak('Hôm nay là '+new Date().toLocaleDateString('vi-VN',{weekday:'long',day:'numeric',month:'long',year:'numeric'}));
    else if(t==='nút tiếp'||t==='nút trước'){
      var l=visibleAll('button,a[href],input,select,textarea'),i=l.indexOf(document.activeElement);
      var el=l[(i+(t==='nút tiếp'?1:i<0?0:-1)+l.length)%l.length];
      if(el){el.focus();el.scrollIntoView({block:'center'});speak(describe(el))}
    }
    else if(t==='nhấn chọn'){var a=document.activeElement;if(a&&a!==document.body)a.click();else speak('Chưa chọn nút nào')}
    else if(t==='nửa trang xuống')scrollBy(0,innerHeight*0.35);
    else if(t==='nửa trang lên')scrollBy(0,-innerHeight*0.35);
    else if(t==='giữa trang')scrollTo(0,(document.documentElement.scrollHeight-innerHeight)/2);
    else return false;
    return true;
  }

  /* ===== Cấu hình AI (tùy chọn) =====
     Điền địa chỉ backend của bạn. Backend giữ API key, KHÔNG đặt key trong file này.
     Để trống ('') thì chỉ dùng nhận diện giọng nói của trình duyệt. */
  var AI={intentUrl:'',timeout:2500};
  function askAI(alts,targets,cb){
    if(!AI.intentUrl||!window.fetch){cb(null);return}
    var ctl=window.AbortController?new AbortController():null;
    var tm=setTimeout(function(){if(ctl)ctl.abort();cb(null)},AI.timeout);
    fetch(AI.intentUrl,{method:'POST',headers:{'Content-Type':'application/json'},signal:ctl?ctl.signal:undefined,
      body:JSON.stringify({alternatives:alts,page:document.title,lang:'vi-VN',
        commands:Object.keys(DICT).concat(Object.keys(PAGES)),targets:targets})})
      .then(function(r){return r.ok?r.json():null})
      .then(function(j){clearTimeout(tm);cb(j&&typeof j.command==='string'&&j.command?j.command:null)})
      .catch(function(){clearTimeout(tm);cb(null)});
  }
  function visibleLabels(){
    try{return targets(true,true).slice(0,40).map(function(e,i){return {n:i+1,label:short(e)}})}catch(e){return []}
  }

  /* ===== Điều khiển giọng nói v2: đánh số, chọn theo tên, biểu mẫu, đọc chính tả ===== */
  function fold(x){return plain(clean(x).toLowerCase()).replace(/[^a-z0-9\s]/g,' ').replace(/\s+/g,' ').trim()}
  var NUMW={'không':0,'một':1,'mốt':1,'hai':2,'ba':3,'bốn':4,'tư':4,'năm':5,'lăm':5,'sáu':6,'bảy':7,'bẩy':7,'tám':8,'chín':9};
  function viNum(s){
    s=clean(String(s||'')).toLowerCase();
    s=s.replace(/mưới/g,'mười').replace(/nhứt/g,'nhất').replace(/^nhăm$/,'năm').replace(/ nhăm$/,' năm').replace(/ lẻ /g,' ').replace(/ linh /g,' ');
    if(/^\d{1,3}$/.test(s))return +s;
    if(s==='nhất')return 1;
    if(s==='nhì')return 2;
    var w=s.split(' ');
    if(w.length===1){if(w[0]==='mười')return 10;return (w[0] in NUMW)?NUMW[w[0]]:null}
    if(w[0]==='mười'&&w.length===2&&(w[1] in NUMW))return 10+NUMW[w[1]];
    if(w.length===2&&(w[0] in NUMW)&&(w[1]==='mốt'||w[1]==='lăm'))return NUMW[w[0]]*10+NUMW[w[1]];
    if(w[1]==='mươi'||w[1]==='chục'){
      if(!(w[0] in NUMW))return null;
      var n=NUMW[w[0]]*10;
      if(w.length===2)return n;
      if(w.length===3&&(w[2] in NUMW))return n+NUMW[w[2]];
    }
    return null;
  }
  function reply(m,quiet){
    say(m);
    if(quiet)return;
    var AU=window.dauanAudience;
    if(AU&&typeof AU.feedback==='function'){try{AU.feedback(m);return}catch(e){}}
    speak(m);
  }
  var SEM='a[href],button,summary,input:not([type=hidden]),select,textarea,[role=button],[role=link],[role=tab],[role=menuitem],[role=option],[role=checkbox],[role=radio],[role=switch],[onclick],label,.maplibregl-marker,[data-bs-toggle]';
  var SKIP='#dauanNumLayer,#dauanVoiceMsg,#dauAnAudCaption';
  var BASIC=/^(A|BUTTON|INPUT|SELECT|TEXTAREA|SUMMARY|LABEL)$/;
  function rendered(el){
    if(!el.getClientRects||!el.getClientRects().length)return false;
    var cs=getComputedStyle(el);
    return cs.visibility!=='hidden'&&cs.display!=='none';
  }
  function inView(el){var r=el.getBoundingClientRect();return r.width>1&&r.height>1&&r.bottom>0&&r.top<innerHeight&&r.right>0&&r.left<innerWidth}
  function rootEl(){
    var g=document.getElementById('dauAnWelcomeGate');
    if(g&&rendered(g))return g;
    return document.querySelector('dialog[open],.modal.show,[role=dialog][aria-modal=true]')||document;
  }
  function targets(view,ptr){
    var rt=rootEl(),nodes=Array.prototype.slice.call(rt.querySelectorAll(SEM)),big=innerWidth*innerHeight*0.6;
    nodes=nodes.filter(function(e){
      if(e.disabled||e.closest(SKIP)||!rendered(e))return false;
      if(view&&!inView(e))return false;
      if(!BASIC.test(e.tagName)){var r=e.getBoundingClientRect();if(r.width*r.height>big)return false}
      return true;
    });
    var all=nodes.slice();
    nodes=nodes.filter(function(e){return !(e.tagName==='LABEL'&&e.control&&all.indexOf(e.control)>-1)});
    if(ptr){
      var P=rt.querySelectorAll('div,span,li,img,figure,article,td,h1,h2,h3,h4,h5,p,svg,i,section'),c=0,i,e,r;
      for(i=0;i<P.length&&c<6000;i++){
        e=P[i];c++;
        if(e.closest(SKIP))continue;
        r=e.getBoundingClientRect();
        if(r.width<8||r.height<8||r.width*r.height>big)continue;
        if(view&&!(r.bottom>0&&r.top<innerHeight&&r.right>0&&r.left<innerWidth))continue;
        if(getComputedStyle(e).cursor!=='pointer')continue;
        if(e.parentElement&&getComputedStyle(e.parentElement).cursor==='pointer')continue;
        if(e.closest(SEM)||e.querySelector(SEM))continue;
        nodes.push(e);
      }
    }
    if(view){
      nodes.sort(function(a,b){var ra=a.getBoundingClientRect(),rb=b.getBoundingClientRect(),da=Math.round(ra.top/24),db=Math.round(rb.top/24);return da-db||ra.left-rb.left});
    }else{
      nodes.sort(function(a,b){return a.compareDocumentPosition(b)&4?-1:1});
    }
    return nodes;
  }
  function labelOf(el){
    var a=[],tag=el.tagName;
    function add(v){v=clean(v);if(v&&a.indexOf(v)<0)a.push(v)}
    add(el.getAttribute('aria-label'));
    var lb=el.getAttribute('aria-labelledby');
    if(lb)lb.split(' ').forEach(function(id){var n=document.getElementById(id);if(n)add(n.textContent)});
    if(el.labels&&el.labels[0])add(el.labels[0].textContent);
    if(tag==='INPUT'&&/^(button|submit|reset)$/.test(el.type))add(el.value);
    if(tag!=='INPUT'&&tag!=='SELECT'&&tag!=='TEXTAREA')add((el.innerText||el.textContent||'').slice(0,200));
    add(el.getAttribute('title'));add(el.getAttribute('alt'));add(el.placeholder);
    if(el.querySelectorAll)Array.prototype.slice.call(el.querySelectorAll('img[alt],[aria-label],[title]'),0,5).forEach(function(c){add(c.getAttribute('alt')||c.getAttribute('aria-label')||c.getAttribute('title'))});
    return a;
  }
  function short(el){return clean(labelOf(el)[0]||el.name||'').slice(0,60)||'mục không tên'}
  function scoreNames(sp,names){
    var best=0,ns=names.map(fold).filter(Boolean);
    sp.forEach(function(x){
      var q=fold(x);if(!q)return;
      var qw=q.split(' ');
      ns.forEach(function(n){
        var s=0;
        if(n===q)s=100;
        else if(n.indexOf(q+' ')===0)s=88;
        else if((' '+n+' ').indexOf(' '+q+' ')>-1)s=78;
        else if(q.length>=3&&n.indexOf(q)>-1)s=66;
        else if(n.length>=3&&(' '+q+' ').indexOf(' '+n+' ')>-1)s=62;
        else{
          var nw=' '+n+' ',hit=qw.filter(function(w){return w.length>1&&nw.indexOf(' '+w+' ')>-1}).length;
          if(qw.length>=2&&hit===qw.length)s=58;
          else if(qw.length>=2&&hit/qw.length>=0.67)s=48;
          else if(q.length>=5&&n.length<=q.length+6&&dist(n,q)<=Math.ceil(q.length*0.2))s=52;
        }
        if(s>0)s-=Math.min(12,Math.floor(Math.max(0,n.length-q.length)/25));
        if(s>best)best=s;
      });
    });
    return best;
  }
  function rankList(list,sp){
    return list.map(function(e){var s=scoreNames(sp,labelOf(e));if(s&&inView(e))s+=3;return {e:e,s:s}})
      .filter(function(x){return x.s>=52}).sort(function(a,b){return b.s-a.s});
  }

  /* ----- Đánh số các mục để chọn bằng giọng nói ----- */
  var NUM={list:null,on:false,fixed:false,layer:null,t:0};
  function revealHidden(){
    var n=0;
    try{
      Array.prototype.forEach.call(document.querySelectorAll('.fade:not(.in),[data-reveal]:not(.in),.tl-dot,.tl-lab'),function(e){
        var cs=getComputedStyle(e);
        if(cs.opacity==='0'){e.classList.add('in');e.style.opacity='1';e.style.transform='none';n++}
      });
    }catch(x){}
    return n;
  }
  function showNum(on,els){
    var L=NUM.layer;
    if(!on){NUM.on=false;NUM.fixed=false;try{sessionStorage.removeItem('dauan_voice_num')}catch(e){}if(L)L.style.display='none';return}
    if(!L){L=NUM.layer=document.createElement('div');L.id='dauanNumLayer';L.setAttribute('aria-hidden','true');L.style.cssText='position:fixed;left:0;top:0;right:0;bottom:0;pointer-events:none;z-index:2147483000'}
    (document.querySelector('dialog[open]')||document.body).appendChild(L);
    if(!els)revealHidden();
    if(els){NUM.fixed=true;NUM.list=els}else{NUM.fixed=false;NUM.list=targets(true,true).slice(0,60);if(!NUM.list.length)NUM.list=targets(false,true).slice(0,60)}
    NUM.t=Date.now();NUM.on=true;try{sessionStorage.setItem('dauan_voice_num','1')}catch(e){}L.innerHTML='';L.style.display='block';
    NUM.list.forEach(function(e,i){
      var r=e.getBoundingClientRect(),b=document.createElement('span');
      b.textContent=i+1;
      b.style.cssText='position:fixed;left:'+Math.max(2,Math.min(innerWidth-34,r.left))+'px;top:'+Math.max(2,Math.min(innerHeight-26,r.top))+'px;background:#ffd400;color:#000;border:2px solid #000;border-radius:10px;padding:0 6px;font:700 14px/20px Arial,sans-serif;box-shadow:0 1px 4px rgba(0,0,0,.5)';
      L.appendChild(b);
    });
  }
  var nt=null;
  function onScroll(){clearTimeout(nt);nt=setTimeout(function(){if(NUM.on)showNum(true,NUM.fixed?NUM.list:null);else NUM.list=null},180)}
  addEventListener('scroll',onScroll,{passive:true,capture:true});
  addEventListener('resize',onScroll);
  function numList(){
    if(NUM.list&&NUM.list.length&&(NUM.on||Date.now()-NUM.t<30000))return NUM.list;
    NUM.list=targets(true,true).slice(0,60);NUM.t=Date.now();return NUM.list;
  }
  function readNumbered(){
    var l=targets(true,true).slice(0,40);NUM.list=l;NUM.t=Date.now();
    if(!l.length){reply('Không có nút hoặc liên kết nào trên màn hình');return}
    reply('Có '+l.length+' mục: '+l.map(function(e,i){return (i+1)+'. '+short(e)}).join('. ')+'. Nói chọn số để bấm.');
  }

  /* ----- Thao tác lên một phần tử ----- */
  function flash(el){var o=el.style.outline;el.style.outline='4px solid #ffd400';setTimeout(function(){el.style.outline=o},900)}
  function fire(el){
    if(!BASIC.test(el.tagName)){['pointerdown','mousedown','pointerup','mouseup'].forEach(function(n){try{el.dispatchEvent(new MouseEvent(n,{bubbles:true,cancelable:true,view:window}))}catch(e){}})}
    if(el.click)el.click();else el.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true,view:window}));
  }
  function optionsOf(sel){return Array.prototype.map.call(sel.options,function(x){return clean(x.text)}).filter(Boolean)}
  function activate(el){
    try{el.scrollIntoView({block:'center',behavior:'auto'})}catch(e){}
    flash(el);
    var tag=el.tagName,type=(el.type||'').toLowerCase();
    if(tag==='SELECT'){el.focus();reply('Danh sách chọn '+short(el)+'. Các lựa chọn: '+optionsOf(el).slice(0,15).join(', ')+'. Hãy nói chọn và tên lựa chọn.');return}
    if(tag==='TEXTAREA'||(tag==='INPUT'&&!/^(checkbox|radio|button|submit|reset|file|image|range|color)$/.test(type))){
      el.focus();reply('Đang ở ô '+short(el)+'. Nói nhập và nội dung, hoặc bắt đầu nhập để đọc chính tả.');return;
    }
    if(tag==='INPUT'&&type==='file'){el.focus();reply('Ô chọn tệp. Trình duyệt yêu cầu bạn tự chọn tệp.');return}
    fire(el);
    if(tag==='INPUT'&&(type==='checkbox'||type==='radio'))reply((el.checked?'Đã chọn ':'Đã bỏ chọn ')+short(el));
    else reply('Đã chọn '+short(el));
    if(S.voice)setTimeout(function(){showNum(true)},500);
  }
  function ambiguous(items){
    var els=items.slice(0,9).map(function(x){return x.e});
    showNum(true,els);
    reply('Có '+els.length+' mục khớp: '+els.map(function(e,i){return (i+1)+'. '+short(e)}).join('. ')+'. Hãy nói số.');
  }
  function selectOpt(sp){
    var best=null,bs=0;
    Array.prototype.forEach.call(rootEl().querySelectorAll('select'),function(sel){
      if(!rendered(sel)||sel.disabled)return;
      Array.prototype.forEach.call(sel.options,function(o,i){var s=scoreNames(sp,[o.text]);if(s>bs){bs=s;best={sel:sel,i:i}}});
    });
    if(best&&bs>=60){
      var o=best.sel.options[best.i];
      best.sel.selectedIndex=best.i;
      best.sel.dispatchEvent(new Event('input',{bubbles:true}));
      best.sel.dispatchEvent(new Event('change',{bubbles:true}));
      reply('Đã chọn '+clean(o.text)+' trong '+short(best.sel));return true;
    }
    return false;
  }
  function clickByName(sp,noRetry){
    sp=sp.filter(Boolean);if(!sp.length)return false;
    var a=document.activeElement;
    if(a&&a.tagName==='SELECT'&&selectOpt(sp))return true;
    var res=rankList(targets(false,false),sp);
    if(!res.length||res[0].s<58)res=rankList(targets(false,true),sp);
    if(res.length){
      var top=res[0].s,ties=res.filter(function(x){return x.s>=top-2});
      if(ties.length>1){
        var same=ties.every(function(x){return x.e.href&&x.e.href===ties[0].e.href});
        if(!same){ambiguous(ties);return true}
      }
      activate(res[0].e);return true;
    }
    if(selectOpt(sp))return true;
    if(!noRetry){
      var tg=Array.prototype.filter.call(document.querySelectorAll('.navbar-toggler,[data-bs-toggle=collapse],[aria-label*="menu" i]'),function(e){return rendered(e)&&e.getAttribute('aria-expanded')!=='true'})[0];
      if(tg){fire(tg);setTimeout(function(){if(!clickByName(sp,true))reply('Chưa tìm thấy: '+sp[0])},450);return true}
    }
    return false;
  }
  function pager(dir){
    var q=dir>0?'.carousel-control-next,.swiper-button-next,.slick-next,[rel=next],.page-item.next a,[aria-label*="next" i],[aria-label*="tiếp" i],[aria-label*="sau" i],[title*="tiếp" i],[title*="next" i]'
              :'.carousel-control-prev,.swiper-button-prev,.slick-prev,[rel=prev],.page-item.prev a,[aria-label*="prev" i],[aria-label*="trước" i],[title*="trước" i],[title*="prev" i]';
    var ok=function(e){return rendered(e)&&!e.disabled&&!e.closest(SKIP)&&!e.closest('.disabled')};
    var c=Array.prototype.filter.call(rootEl().querySelectorAll(q),ok)[0];
    if(!c){
      var rx=dir>0?/^[›»→>]+$/:/^[‹«←<]+$/;
      c=targets(false,false).filter(function(e){return rx.test(clean(e.textContent||''))})[0];
    }
    if(!c)return false;
    fire(c);reply(dir>0?'Đã chuyển tiếp':'Đã quay lại mục trước');return true;
  }

  /* ----- Biểu mẫu và đọc chính tả ----- */
  var FQ='input:not([type]),input[type=text],input[type=search],input[type=email],input[type=tel],input[type=number],input[type=url],input[type=password],textarea,select';
  function fields(){return Array.prototype.filter.call(rootEl().querySelectorAll(FQ),function(e){return !e.disabled&&!e.closest(SKIP)&&rendered(e)})}
  function fieldByName(name,min){
    var best=null,bs=0;
    fields().forEach(function(f){var s=scoreNames([name],labelOf(f).concat([f.name||'',f.id||'']));if(s>bs){bs=s;best=f}});
    return bs>=(min||60)?best:null;
  }
  function curField(){
    var a=document.activeElement;
    if(a&&a.matches&&a.matches(FQ)&&a.tagName!=='SELECT'&&rendered(a))return a;
    var l=fields().filter(function(e){return e.tagName!=='SELECT'&&e.type!=='password'});
    return l.filter(function(e){return !e.value})[0]||l[0]||null;
  }
  function searchField(){
    var l=fields().filter(function(e){return e.tagName!=='SELECT'});
    var s=l.filter(function(e){return e.type==='search'||/search|tìm|tim|query|keyword/i.test((e.placeholder||'')+(e.name||'')+(e.id||'')+(e.getAttribute('aria-label')||''))})[0];
    return s||curField();
  }
  function setVal(el,v){
    var proto=el.tagName==='TEXTAREA'?HTMLTextAreaElement.prototype:HTMLInputElement.prototype,d=Object.getOwnPropertyDescriptor(proto,'value');
    try{el.scrollIntoView({block:'center'})}catch(e){}
    el.focus();
    if(d&&d.set)d.set.call(el,v);else el.value=v;
    el.dispatchEvent(new Event('input',{bubbles:true}));
    el.dispatchEvent(new Event('change',{bubbles:true}));
  }
  function pressEnter(f){
    ['keydown','keypress','keyup'].forEach(function(n){f.dispatchEvent(new KeyboardEvent(n,{key:'Enter',code:'Enter',keyCode:13,which:13,bubbles:true,cancelable:true}))});
    var fm=f.form;
    if(fm){var b=fm.querySelector('button[type=submit],input[type=submit],button:not([type])');if(b&&rendered(b))fire(b);else if(fm.requestSubmit)fm.requestSubmit()}
  }
  var dict=null,dictT=0;
  function startDict(){
    var f=curField();
    if(!f){reply('Chưa có ô nhập. Hãy nói tìm kiếm, hoặc chọn ô trước.');return}
    f.focus();dict=f;dictT=Date.now();
    reply('Bắt đầu ghi vào ô '+short(f)+'. Nói xong để kết thúc.');
  }
  function dictInput(t,raw){
    dictT=Date.now();
    if(/^(xong|kết thúc|dừng nhập|hết|hoàn tất|dừng)$/.test(t)){dict=null;reply('Đã kết thúc nhập');return}
    if(/^(xóa hết|xoá hết|xóa ô)$/.test(t)){setVal(dict,'');say('Đã xóa ô');return}
    if(/^(xóa từ cuối|xóa chữ cuối|xoá từ cuối)$/.test(t)){setVal(dict,(dict.value||'').replace(/\s*\S+\s*$/,''));say('Đã xóa từ cuối');return}
    if(/^(ô tiếp|nút tiếp|ô sau|ô kế)$/.test(t)){
      var l=fields().filter(function(e){return e.tagName!=='SELECT'}),i=l.indexOf(dict),n=l[i+1];
      if(n){dict=n;n.focus();reply('Ô tiếp theo: '+short(n))}else{dict=null;reply('Đã hết ô để nhập')}
      return;
    }
    if(/^(gửi|gửi đi|enter|tìm|xác nhận)$/.test(t)){pressEnter(dict);dict=null;reply('Đã gửi');return}
    var add=raw;
    if(/^(xuống dòng|dòng mới)$/.test(t)&&dict.tagName==='TEXTAREA')add='\n';
    else add=raw.replace(/\s*dấu phẩy\s*/gi,', ').replace(/\s*dấu chấm hỏi\s*/gi,'? ').replace(/\s*dấu chấm\s*/gi,'. ').replace(/\s+$/,'');
    var v=dict.value||'';
    setVal(dict,add==='\n'?v+'\n':(v&&!/[\s\n]$/.test(v)?v+' ':v)+add);
    say('Đã ghi: '+add);
  }
  function formCmd(t,raw,low,alts){
    var m,f,val;
    if((m=low.match(/^(?:nhập|gõ|viết|điền|ghi)\s+(?:vào\s+)?(?:ô\s+)?(.+?)\s+(?:là|bằng)\s+(.+)$/))){
      f=fieldByName(m[1]);
      if(f&&f.tagName!=='SELECT'){val=raw.slice(raw.length-m[2].length);setVal(f,val);reply('Đã nhập vào ô '+short(f)+(f.type==='password'?'':': '+val));return true}
      if(f&&f.tagName==='SELECT'){if(selectOpt([m[2]]))return true}
    }
    if((m=low.match(/^(?:ô\s+)?(.+?)\s+là\s+(.+)$/))){
      f=fieldByName(m[1],72);
      if(f&&f.tagName!=='SELECT'){val=raw.slice(raw.length-m[2].length);setVal(f,val);reply('Đã nhập vào ô '+short(f)+(f.type==='password'?'':': '+val));return true}
    }
    if((m=low.match(/^(?:tìm kiếm|tìm|tra cứu)\s+(.+)$/))){
      var q=raw.slice(raw.length-m[1].length);
      f=searchField();
      if(f){setVal(f,q);pressEnter(f);reply('Đang tìm '+q);return true}
      if(clickByName(['tìm kiếm'],true)){
        setTimeout(function(){var g=searchField();if(g){setVal(g,q);pressEnter(g);reply('Đang tìm '+q)}else reply('Không thấy ô tìm kiếm trên trang này')},550);
        return true;
      }
      reply('Không thấy ô tìm kiếm trên trang này');return true;
    }
    if((m=low.match(/^(?:nhập|gõ|viết|điền|ghi)\s+(?:vào\s+)?(.+)$/))){
      f=curField();
      if(!f){reply('Không thấy ô nhập trên trang này');return true}
      val=raw.slice(raw.length-m[1].length);setVal(f,val);reply('Đã nhập vào ô '+short(f)+(f.type==='password'?'':': '+val));return true;
    }
    if(/^(bắt đầu nhập|nhập liên tục|đọc chính tả|chế độ nhập|ghi chính tả)$/.test(low)){startDict();return true}
    if(/^(xóa ô|xoá ô|xóa hết|xóa nội dung|xóa nội dung ô)$/.test(low)){f=curField();if(f){setVal(f,'');reply('Đã xóa nội dung ô',true)}return true}
    if(/^(xóa từ cuối|xóa chữ cuối|xoá từ cuối)$/.test(low)){f=curField();if(f){setVal(f,(f.value||'').replace(/\s*\S+\s*$/,''));reply('Đã xóa từ cuối',true)}return true}
    if(/^(gửi|gửi đi|nhấn enter|enter)$/.test(low)){
      f=document.activeElement;
      if(f&&f.matches&&f.matches(FQ)&&f.tagName!=='SELECT'){pressEnter(f);reply('Đã gửi');return true}
      return false;
    }
    if(/^(đọc ô|nội dung ô|ô này là gì|đọc lựa chọn|các lựa chọn)$/.test(low)){
      f=document.activeElement;
      if(f&&f.matches&&f.matches(FQ)){
        if(f.tagName==='SELECT')reply('Các lựa chọn: '+optionsOf(f).slice(0,20).join(', '));
        else reply(describe(f));
      }else reply('Chưa chọn ô nào');
      return true;
    }
    if((m=low.match(/^(tích|đánh dấu|bỏ tích|bỏ đánh dấu|bỏ chọn)\s+(.+)$/))){
      var want=!/^bỏ/.test(m[1]),
          cb=targets(false,false).filter(function(e){return (e.tagName==='INPUT'&&/checkbox|radio/.test(e.type))||/checkbox|switch|radio/.test(e.getAttribute('role')||'')}),
          rk=rankList(cb,alts.map(function(x){return x.toLowerCase().replace(/^(tích|đánh dấu|bỏ tích|bỏ đánh dấu|bỏ chọn)\s+/,'')}));
      if(!rk.length){reply('Không thấy ô chọn tên '+m[2]);return true}
      var c=rk[0].e,isChecked=c.tagName==='INPUT'?c.checked:c.getAttribute('aria-checked')==='true';
      try{c.scrollIntoView({block:'center'})}catch(e){}
      if(isChecked!==want)fire(c);
      reply((want?'Đã chọn ':'Đã bỏ chọn ')+short(c));return true;
    }
    return false;
  }

  /* ----- Điều hướng, đọc, đánh số ----- */
  var HELP='Chỉ cần nhớ năm lệnh. Một: nói số trên màn hình để chọn, ví dụ hai mươi ba. Hai: lên, xuống để cuộn. Ba: đọc trang để nghe nội dung. Bốn: đóng hoặc quay lại. Năm: dừng để ngừng đọc. Muốn tìm kiếm, nói tìm và từ khóa.';
  function stripV(s){
    s=clean(s).toLowerCase().replace(/[.,!?]/g,'').replace(/^((làm ơn|hãy|giúp tôi|cho tôi|tôi muốn|bạn ơi)\s+)+/,'');
    s=s.replace(/^(chọn vào|bấm vào|nhấn vào|nhấp vào|chọn|bấm|nhấn|nhấp|click|vào|xem|đi tới|tới|chuyển đến|chuyển tới|mở)\s+/,'');
    return s.replace(/(\s+(đi|nhé|nha|giùm))+$/,'');
  }
  function numberCmd(t,alts){
    var m,verb='',w,n,list,el;
    t=t.replace(/^số\s+(?=\d|[^\s]+)/,'');
    if(/^(hiện số|đánh số|hiện các số|hiện số thứ tự|bật số)$/.test(t)){showNum(true);var cnt=NUM.list?NUM.list.length:0;if(!cnt){reply('Chưa thấy nút nào để đánh số. Hãy thử cuộn đến phần có nút, rồi nói hiện số.');return true}reply('Đã hiện '+cnt+' số trên các nút. Nói số để chọn, hoặc nói ẩn số.');return true}
    if(/^(ẩn số|tắt số|ẩn các số|bỏ số)$/.test(t)){showNum(false);reply('Đã ẩn số',true);return true}
    m=t.match(/^(?:(chọn|bấm|nhấn|nhấp|click|mở|vào|xem|đọc|nghe|mô tả)\s+)?(?:(?:vào|ở)\s+)?(?:(?:số|mục|nút|liên kết|link|ô|thứ)\s+)+(.+)$/);
    if(m){verb=m[1]||'';w=m[2]}
    else if((m=t.match(/^(?:(chọn|bấm|nhấn|click)\s+)?(\d{1,3}|[^\s]+(?: [^\s]+){0,2})$/))&&(NUM.on||/\d/.test(m[2]))){verb=m[1]||'';w=m[2]}
    else return false;
    list=numList();
    if(/^(đầu tiên|đầu|nhất)$/.test(w))n=1;
    else if(/^(cuối cùng|cuối)$/.test(w))n=list.length;
    else n=viNum(w);
    if(n===null||n===undefined)return false;
    if(!list.length){reply('Không có mục nào trên màn hình');return true}
    if(n<1||n>list.length){reply('Không có số '+n+'. Hiện có '+list.length+' mục.');return true}
    el=list[n-1];
    if(/^(đọc|nghe|mô tả)$/.test(verb)){try{el.scrollIntoView({block:'center'})}catch(e){}flash(el);reply(describe(el));return true}
    activate(el);return true;
  }
  function navCmd(t,raw,low,alts){
    var m;
    if(t==='trợ giúp'||t==='hướng dẫn'){reply(HELP);return true}
    if(/^(đọc các nút|đọc nút|đọc danh sách|đọc các mục|đọc mục)$/.test(low)||t==='đọc các nút'){readNumbered();return true}
    if((m=low.match(/^(ảnh|hình|slide|trang|bài|tab|thẻ|kết quả)\s+(tiếp theo|tiếp|kế tiếp|kế|sau|trước)$/))){
      var dir=/trước/.test(m[2])?-1:1;
      if(pager(dir))return true;
      if(m[1]==='trang')return false;
      reply('Không thấy nút chuyển');return true;
    }
    if(/^(cuộn nhanh|cuộn nhanh hơn)$/.test(low)){AUTOSTEP=Math.min(12,AUTOSTEP*2);if(auto){stopScroll();auto=setInterval(function(){scrollBy({top:AUTOSTEP,behavior:'instant'})},40)}reply('Cuộn nhanh hơn',true);return true}
    if(/^(cuộn chậm|cuộn chậm hơn)$/.test(low)){AUTOSTEP=Math.max(1,Math.floor(AUTOSTEP/2));if(auto){stopScroll();auto=setInterval(function(){scrollBy({top:AUTOSTEP,behavior:'instant'})},40)}reply('Cuộn chậm hơn',true);return true}
    if((m=low.match(/^(đọc|nghe|mô tả)\s+(.+)$/))){
      if(/^(trang|nội dung|tiêu đề|lại|nhanh hơn|chậm hơn|màn hình|bài|cho tôi|tên nút|lựa chọn|ô|chính tả)$/.test(m[2])||/^(số|mục|nút|liên kết|link|ô|thứ)\s/.test(m[2]))return false;
      var rk=rankList(targets(false,false),alts.map(function(x){return x.toLowerCase().replace(/^(đọc|nghe|mô tả)\s+/,'')}));
      if(rk.length){try{rk[0].e.scrollIntoView({block:'center'})}catch(e){}flash(rk[0].e);reply(describe(rk[0].e));return true}
    }
    return false;
  }

  var EXPL=/^(mở|bật|tắt|chọn|bấm|nhấn|nhấp|click|đi tới|tới|chuyển|nhập|tìm|đọc|số|nút|mục|ô|tích|bỏ|xong|vào|xem|đóng|gửi|xóa|xoá|hiện|ẩn|bắt đầu|cuộn|dừng|lên|xuống|sang|qua|phóng|thu|quay|tiến|đầu|cuối|tăng|giảm|trợ|đang|mấy|tải|đặt|ảnh|hình|slide|trang|bài|tab|hôm nay|nửa|giữa|cỡ)(\s|$)/;
  var VERBRX=/^(chọn|bấm|nhấn|nhấp|click|vào|xem|đi tới|tới|chuyển đến|chuyển tới|mở|bấm vào|nhấn vào|chọn vào|nhấp vào)\s+(.+)$/;
  var PAGENAMES=/^(trợ năng|trang chủ|bản đồ|địa danh|nhân vật|trận chiến|sự kiện|đúp|chọn)$/;


  /* ===== Chế độ đọc màn hình kiểu TalkBack =====
     Bật bằng: "bật talkback". Khi bật, mỗi lần nói "tiếp" máy đưa tiêu điểm sang mục kế
     và đọc: tên mục, loại (nút, liên kết, ô nhập...), trạng thái, và vị trí (mục X trên Y). */
  var TB={on:false,i:-1,list:[]};
  var TB_SEL='a[href],button,input,select,textarea,summary,label,img[alt],h1,h2,h3,h4,p,li,td,th,[role=button],[role=link],[role=heading],[role=checkbox],[role=radio],[role=tab],[role=menuitem],[tabindex]:not([tabindex="-1"])';
  function tbRole(el){
    var r=el.getAttribute('role'),t=el.tagName;
    if(r==='button'||t==='BUTTON'||(t==='INPUT'&&/^(button|submit|reset)$/.test(el.type)))return 'nút';
    if(t==='A'||r==='link')return 'liên kết';
    if(t==='INPUT'&&el.type==='checkbox'||r==='checkbox')return 'ô đánh dấu';
    if(t==='INPUT'&&el.type==='radio'||r==='radio')return 'nút chọn';
    if(t==='SELECT')return 'danh sách chọn';
    if(t==='TEXTAREA'||t==='INPUT')return 'ô nhập';
    if(/^H[1-6]$/.test(t)||r==='heading')return 'tiêu đề '+(t.charAt(1)||'');
    if(t==='IMG')return 'hình ảnh';
    if(r==='tab')return 'thẻ';
    return '';
  }
  function tbName(el){
    var n=el.getAttribute('aria-label')||el.getAttribute('alt')||el.getAttribute('title')||el.getAttribute('placeholder')||'';
    if(!n&&el.tagName==='INPUT'&&el.id){var lb=document.querySelector('label[for="'+el.id+'"]');if(lb)n=lb.innerText}
    if(!n)n=el.innerText||el.value||el.textContent||'';
    return clean(n).slice(0,160);
  }
  function tbState(el){
    var st=[];
    if(el.disabled)st.push('đã khóa');
    if((el.type==='checkbox'||el.type==='radio')&&el.checked)st.push('đã chọn');
    if(el.getAttribute('aria-expanded')==='true')st.push('đang mở');
    if(el.getAttribute('aria-expanded')==='false')st.push('đang đóng');
    if(el.getAttribute('aria-selected')==='true')st.push('đang chọn');
    return st.join(', ');
  }
  function tbCollect(){
    var seen=[],nodes=Array.prototype.slice.call(rootEl().querySelectorAll(TB_SEL));
    return nodes.filter(function(e){
      if(e.closest(SKIP)||!rendered(e))return false;
      if(seen.indexOf(e)>-1)return false;
      if(e.closest('a,button')&&e.closest('a,button')!==e&&!BASIC.test(e.tagName))return false;
      var ok=tbName(e)||/^(INPUT|SELECT|TEXTAREA)$/.test(e.tagName);
      if(!ok)return false;
      seen.push(e);return true;
    });
  }
  function tbFocus(i){
    TB.list=tbCollect();
    if(!TB.list.length){speak('Không có mục nào trên màn hình');return}
    TB.i=Math.max(0,Math.min(TB.list.length-1,i));
    var el=TB.list[TB.i];
    try{el.scrollIntoView({block:'center',behavior:'smooth'})}catch(e){}
    flash(el);
    try{el.focus({preventScroll:true})}catch(e){}
    var parts=[tbName(el),tbRole(el),tbState(el),'mục '+(TB.i+1)+' trên '+TB.list.length];
    speak(parts.filter(Boolean).join(', '));
  }
  function tbCommand(t,raw){
    var low=clean(raw||t).toLowerCase().replace(/[.,!?]/g,'');
    var m;
    if(/^(bật talkback|bật chế độ đọc màn hình|bật trình đọc màn hình|bật đọc màn hình)$/.test(low)){
      TB.on=true;S.voice=true;reply('Đã bật chế độ đọc màn hình. Nói tiếp để sang mục sau, trước để lùi, chọn để bấm, đọc để nghe lại.');return true}
    if(/^(tắt talkback|tắt chế độ đọc màn hình|tắt trình đọc màn hình|tắt đọc màn hình)$/.test(low)){
      TB.on=false;reply('Đã tắt chế độ đọc màn hình');return true}
    if(!TB.on)return false;
    if(/^(tiếp|tiếp theo|kế tiếp|sang|mục tiếp|mục sau|qua mục|tới)$/.test(low)){tbFocus(TB.i+1);return true}
    if(/^(trước|trước đó|lùi|lùi lại|mục trước|quay lại mục)$/.test(low)){tbFocus(TB.i-1);return true}
    if(/^(đọc|đọc lại|đọc mục|nghe|đọc mục này|đọc lại mục)$/.test(low)){
      if(TB.i<0||!TB.list[TB.i])return tbFocus(0),true;
      var el=TB.list[TB.i];speak(tbName(el)+', '+tbRole(el)+', '+tbState(el));return true}
    if(/^(đầu|về đầu|bắt đầu|mục đầu|mục đầu tiên)$/.test(low)){tbFocus(0);return true}
    if(/^(cuối|mục cuối|về cuối|mục cuối cùng)$/.test(low)){TB.list=tbCollect();tbFocus(TB.list.length-1);return true}
    if(/^(chọn|nhấn đúp|bấm đúp|mở ra|bấm|nhấn)$/.test(low)){
      if(TB.i<0||!TB.list[TB.i]){speak('Chưa có mục nào được chọn. Nói tiếp để chọn mục.');return true}
      activate(TB.list[TB.i]);return true}
    if(low==='đọc tất cả'||low==='đọc hết mục'){
      TB.list=tbCollect();speak(TB.list.slice(0,30).map(function(e,i){return (i+1)+'. '+tbName(e)+', '+tbRole(e)}).join('. '));return true}
    return false;
  }

  function command(t0,alts){
    var raw=clean(t0).replace(/[.,!?]+$/,''),low=raw.toLowerCase(),t=normalize(t0);
    alts=(alts&&alts.length)?alts:[t0];
    if(dict&&Date.now()-dictT>90000)dict=null;
    if(dict){dictInput(t,raw);return}
    var spk=window.speechSynthesis&&speechSynthesis.speaking;
    if(spk){
      if(t==='tạm dừng'||t==='tiếp tục'){more(t);return}
      if(has(t,'dừng|im lặng|tắt đọc|bỏ qua|thôi')){speechSynthesis.cancel();return}
      if(!(EXPL.test(t)||/^\d{1,2}$/.test(t)||(t in DICT)))return;
      speechSynthesis.cancel();
    }
    say('Đã nghe: '+t);
    if(tbCommand(t,raw))return;
    if(numberCmd(t,alts)||formCmd(t,raw,low,alts)||navCmd(t,raw,low,alts))return;
    if(more(t)||extra(t))return;
    var vm=t.match(VERBRX);
    if(vm&&!PAGES[vm[2]]&&!PAGENAMES.test(vm[2])){
      if(clickByName(alts.map(stripV)))return;
      if(!/^(mở|xem)$/.test(vm[1])){reply('Chưa tìm thấy: '+vm[2]);return}
    }
    var on=has(t,'mở|bật'),off=has(t,'tắt|đóng');
    if(has(t,'tắt giọng nói|tắt điều khiển')){stopVoice();apply();refreshPanel();say('Đã tắt điều khiển giọng nói')}
    else if(has(t,'nhấn đúp'))setDbl(!off);
    else if(has(t,'dừng|im lặng|tắt đọc')){window.speechSynthesis&&window.speechSynthesis.cancel()}
    else if(has(t,'tương phản')){S.hc=off?false:on?true:!S.hc;apply();refreshPanel()}
    else if(has(t,'tăng chữ|chữ to'))changeSize(1);
    else if(has(t,'giảm chữ|chữ nhỏ'))changeSize(-1);
    else if(has(t,'đọc trang|đọc nội dung'))readPage();
    else if(has(t,'mở trợ năng|bật trợ năng')){if(!dlg.open)btn.click()}
    else if(has(t,'đầu trang'))scrollTo(0,0);
    else if(has(t,'cuối trang'))scrollTo(0,document.documentElement.scrollHeight);
    else if(has(t,'quay lại|trở lại'))history.back();
    else if(has(t,'tiến tới'))history.forward();
    else if(has(t,'sang trái|qua trái|bên trái'))move(-1,0);
    else if(has(t,'sang phải|qua phải|bên phải'))move(1,0);
    else if(has(t,'lên'))move(0,-1);
    else if(has(t,'xuống'))move(0,1);
    else if(has(t,'vào trong|phóng to'))zoomBy(1);
    else if(has(t,'ra ngoài|thu nhỏ'))zoomBy(-1);
    else if(has(t,'cỡ gốc'))zoomBy(0);
    else if(off){if(!close())say('Không có bảng nào đang mở')}
    else{
      var name=t.replace(/^(mở|bật|chọn|bấm|vào)\s+/,'');
      if(PAGES[name])location.href=PAGES[name];
      else if(!clickByName(alts.map(stripV)))reply('Chưa hiểu lệnh: '+t+'. Nói trợ giúp để nghe các lệnh.');
    }
  }

  function startVoice(){
    var R=window.SpeechRecognition||window.webkitSpeechRecognition;
    if(!R){alert('Trình duyệt này chưa hỗ trợ điều khiển bằng giọng nói. Hãy dùng Chrome hoặc Edge.');S.voice=false;apply();return;}
    rec=new R();rec.lang='vi-VN';rec.continuous=true;rec.interimResults=false;rec.maxAlternatives=6;
    rec.onresult=function(ev){
      var res=ev.results[ev.results.length-1];
      var alts=Array.prototype.map.call(res,function(x){return x.transcript}).filter(Boolean);
      /* Ưu tiên cách nghe nào khớp lệnh chuẩn (giảm nghe sai) */
      var pick=-1;for(var q=0;q<alts.length&&pick<0;q++){var nn=normalize(alts[q]);if(DICT.hasOwnProperty(nn)||PAGES.hasOwnProperty(nn))pick=q}
      if(pick<0)for(var q2=0;q2<alts.length&&pick<0;q2++){var sn=clean(alts[q2]).toLowerCase().replace(/[.,!?]/g,'').replace(/^số\s+/,'');if(/^\d{1,3}$/.test(sn)||viNum(sn)!==null)pick=q2}
      if(pick>0)alts.unshift(alts.splice(pick,1)[0]);
      var _t=alts[0]||'';
      /* Khi máy đang đọc: bỏ qua tiếng vọng, chỉ nhận lệnh dừng */
      var busy=(window.speechSynthesis&&speechSynthesis.speaking)||Date.now()<((window.dauanAcc&&window.dauanAcc.quietUntil)||0);
      if(busy&&!/^(dừng|dừng lại|im lặng|im đi|thôi|ngừng)$/.test(clean(_t).toLowerCase().replace(/[.,!?]/g,'')))return;
      if(window.dauanAcc&&window.dauanAcc._audWrappedRun&&window.dauanAcc.run(_t,alts)===true)return;
      var localOk=DICT.hasOwnProperty(normalize(_t))||PAGES.hasOwnProperty(normalize(_t))||viNum(clean(_t).toLowerCase().replace(/^số\s+/,''))!==null||/^\d{1,3}$/.test(clean(_t));
      if(!localOk&&AI.intentUrl){askAI(alts,visibleLabels(),function(c){if(c)command(c,[c]);else command(_t,alts)});return}
      command(_t,alts);
    };
    rec.onerror=function(ev){if(ev.error==='not-allowed'||ev.error==='service-not-allowed'){stopVoice();apply();refreshPanel();say('Chưa được cấp quyền dùng micro')}};
    rec.onend=function(){if(S.voice){try{rec.start()}catch(e){}}};
    try{rec.start()}catch(e){}
    micPill(true);
    setTimeout(function(){if(S.voice&&!document.getElementById('dauAnWelcomeGate'))showNum(true)},800);
  }
  function micPill(on){
    var p=document.getElementById('dauanMic');
    if(!on){if(p)p.remove();return}
    if(p)return;
    p=document.createElement('div');p.id='dauanMic';p.setAttribute('aria-hidden','true');
    p.textContent='🎤 Đang nghe · nói số để chọn · “trợ giúp”';
    p.style.cssText='position:fixed;left:14px;bottom:318px;max-width:80vw;padding:6px 12px;border-radius:999px;background:#7a1616;color:#fff;border:2px solid #ffd400;font:700 13px Arial,sans-serif;z-index:2147483641;pointer-events:none';
    document.body.appendChild(p);
  }
  function stopVoice(){S.voice=false;micPill(false);showNum(false);if(rec){try{rec.onend=null;rec.stop()}catch(e){}rec=null}}

  function changeSize(d){S.size=Math.max(0,Math.min(SIZES.length-1,S.size+d));apply();refreshPanel()}

  /* ----- Bảng điều khiển ----- */
  var btn=document.createElement('button');
  btn.id='dauanAccBtn';btn.type='button';btn.setAttribute('aria-label','Mở bảng trợ năng');btn.title='Trợ năng';
  btn.innerHTML='<svg viewBox="0 0 48 48" width="36" height="36" aria-hidden="true" focusable="false" style="display:block;margin:auto"><circle cx="24" cy="10" r="4.5" fill="#fff"/><path d="M10 18h28M24 18v12M24 30l-7 12M24 30l7 12" stroke="#fff" stroke-width="4" stroke-linecap="round"/></svg>';
  document.body.appendChild(btn);
  var dlg=document.createElement('dialog');dlg.id='dauanAcc';
  dlg.innerHTML='<div style="padding:18px 20px;overflow:auto;max-height:88vh">'+
    '<div style="display:flex;justify-content:space-between;align-items:center"><h2 style="margin:0;font-size:1.3rem;color:#7a1616">Trợ năng</h2><button type="button" data-x aria-label="Đóng" style="min-width:46px">✕</button></div>'+
    '<h3 style="font-size:1.05rem;margin:14px 0 4px">Cỡ chữ</h3><div class="ac-row"><button type="button" data-a="-1" aria-label="Giảm cỡ chữ">A−</button><button type="button" data-a="1" aria-label="Tăng cỡ chữ">A+</button><button type="button" data-a="0" aria-label="Cỡ chữ mặc định">100%</button></div>'+
    '<h3 style="font-size:1.05rem;margin:14px 0 4px">Hiển thị và thao tác</h3>'+
    '<label class="ck"><input type="checkbox" data-k="hc"> Độ tương phản cao (chữ vàng trên nền đen)</label>'+
    '<label class="ck"><input type="checkbox" data-k="sp"> Giãn dòng và chữ rộng hơn</label>'+
    '<label class="ck"><input type="checkbox" data-k="big"> Nút bấm và ô nhập to hơn</label>'+
    '<label class="ck"><input type="checkbox" data-k="rm"> Tắt hiệu ứng chuyển động</label>'+
    '<label class="ck"><input type="checkbox" data-k="read"> Đọc tên nút khi chọn hoặc chạm</label>'+
    '<label class="ck"><input type="checkbox" data-k="dbl"> Nhấn đúp để nghe thông tin (Alt+D)</label>'+
    '<label class="ck"><input type="checkbox" data-k="voice"> Điều khiển bằng giọng nói</label>'+
    '<h3 style="font-size:1.05rem;margin:14px 0 4px">Nghe nội dung</h3>'+
    '<div class="ac-row"><button type="button" id="acRead" aria-label="Đọc nội dung đang hiển thị">🔊 Đọc nội dung đang hiển thị</button><button type="button" id="acStop" aria-label="Dừng đọc">⏹ Dừng</button></div>'+
    '<p style="font-size:.9rem;margin:10px 0 0">Giọng nói cần Chrome hoặc Edge. Khi bật, mỗi nút có một con số màu vàng. <b>Chỉ cần nhớ 5 lệnh:</b> nói <b>số</b> để chọn · <b>lên / xuống</b> · <b>đọc trang</b> · <b>đóng / quay lại</b> · <b>dừng</b>. Quên thì nói <b>“trợ giúp”</b>.</p>'+
    '</div>';
  document.body.appendChild(dlg);
  function refreshPanel(){
    dlg.querySelectorAll('[data-a]').forEach(function(b){b.classList.toggle('on',+b.dataset.a===0&&S.size===0)});
    dlg.querySelectorAll('input[data-k]').forEach(function(i){i.checked=!!S[i.dataset.k]});
  }
  btn.onclick=function(){refreshPanel();dlg.showModal();};
  dlg.querySelector('[data-x]').onclick=function(){dlg.close()};
  dlg.querySelectorAll('[data-a]').forEach(function(b){b.onclick=function(){var d=+b.dataset.a;if(d===0){S.size=0;apply();refreshPanel()}else changeSize(d)}});
  dlg.querySelectorAll('input[data-k]').forEach(function(i){i.onchange=function(){
    var k=i.dataset.k;S[k]=i.checked;
    if(k==='voice'){S.voice=i.checked;if(S.voice)startVoice();else stopVoice()}
    apply();
  }});
  dlg.querySelector('#acRead').onclick=readPage;
  dlg.querySelector('#acStop').onclick=function(){window.speechSynthesis&&window.speechSynthesis.cancel()};

  window.dauanAcc={S:S,apply:apply,save:save,startVoice:startVoice,stopVoice:stopVoice,run:command,lastSpoken:''};
  apply();
  if(S.voice)startVoice();
})();

(function(){
  'use strict';
  var A=window.dauanAcc;
  if(!A)return;
  var PKEY='dauan_audience',SEEN='dauan_aud_seen';
  var DOC=document,S=A.S;
  function $(id){return DOC.getElementById(id)}
  function qsa(q,r){return Array.prototype.slice.call((r||DOC).querySelectorAll(q))}
  function lsGet(k){try{return localStorage.getItem(k)}catch(e){return null}}
  function lsSet(k,v){try{localStorage.setItem(k,v)}catch(e){}}
  function ssGet(k){try{return sessionStorage.getItem(k)}catch(e){return null}}
  function ssSet(k,v){try{sessionStorage.setItem(k,v)}catch(e){}}
  function clean(x){return (x||'').replace(/\s+/g,' ').trim()}

  /* ===== 6 nhóm đối tượng + Hỗ trợ bàn phím ===== */
  var DEF={size:0,hc:false,sp:false,rm:false,big:false,read:false,voice:false,dbl:false};
  function prof(o){var r={},k;for(k in DEF)r[k]=DEF[k];for(k in o)r[k]=o[k];return r}
  var P={
    1:{name:'Người dùng phổ thông',icon:'fa-user',desc:'Giao diện chuẩn. Trợ lý giọng nói ở chế độ chờ.',rate:.92,s:prof({}),
       msg:'Đã chọn giao diện chuẩn. Trợ lý giọng nói đang ở chế độ chờ. Bấm nút Trợ năng ở góc trái bất cứ lúc nào để thay đổi.'},
    2:{name:'Người cao tuổi',icon:'fa-person-cane',desc:'Chữ rõ, giãn dòng rộng, nút to, đọc chậm 0,85×.',rate:.85,s:prof({size:2,sp:true,big:true}),
       msg:'Đã bật chế độ người cao tuổi: chữ lớn và rõ, giãn dòng rộng, nút bấm to, tốc độ đọc chậm hơn.'},
    3:{name:'Người khiếm thị',icon:'fa-eye-low-vision',desc:'Tương phản cao, micro luôn nghe, tự đọc tiêu đề và tên nút.',rate:.92,s:prof({size:1,hc:true,rm:true,read:true,voice:true}),
       msg:'Đã bật chế độ người khiếm thị: tương phản cao, giảm chuyển động, micro đang lắng nghe. Tôi sẽ đọc tiêu đề trang và tên nút khi bạn di chuyển. Nói trợ giúp để nghe các lệnh.'},
    4:{name:'Người khiếm thính',icon:'fa-ear-deaf',desc:'Tắt âm thanh, phụ đề nổi cỡ lớn, rung phản hồi.',rate:.92,s:prof({}),
       msg:'Đã bật chế độ người khiếm thính: âm thanh đã tắt, nội dung hiện thành phụ đề lớn và có rung phản hồi.'},
    5:{name:'Người khiếm thanh',icon:'fa-comment-slash',desc:'Tắt micro, nút to, thao tác một chạm hoặc chọn mẫu có sẵn.',rate:.92,s:prof({big:true}),
       msg:'Đã bật chế độ người khiếm thanh: micro đã tắt, nút bấm to, có sẵn các mẫu chọn nhanh khi nhập liệu.'},
    6:{name:'Khuyết tật vận động',icon:'fa-wheelchair',desc:'Vùng bấm lớn, cuộn tự động, điều khiển rảnh tay hoặc Tab/Enter.',rate:.92,s:prof({size:1,big:true,rm:true,voice:true}),
       msg:'Đã bật chế độ khuyết tật vận động: vùng bấm được phóng lớn, có nút cuộn tự động, điều khiển bằng giọng nói hoặc phím Tab và Enter.'},
    kb:{name:'Điều hướng bàn phím',icon:'fa-keyboard',desc:'',rate:.92,s:null,
       msg:'Đã bật hỗ trợ điều hướng bàn phím. Dùng Tab để di chuyển, Enter để chọn, tên nút sẽ được đọc khi di chuyển.'}
  };
  var cur=null,rate=.92;

  /* ===== Giọng đọc (khử vọng micro & dự phòng phụ đề khi bị chặn tự phát) ===== */
  function speakTTS(text,cb){
    var ss=window.speechSynthesis;
    if(!ss||!window.SpeechSynthesisUtterance){cb&&cb(false,'unsupported');return}
    var done=false,w;
    function finish(ok,reason){
      if(done)return;
      done=true;
      if(w)clearTimeout(w);
      A.quietUntil=Date.now()+700; /* micro vẫn bật, chỉ bỏ qua tiếng vọng */
      cb&&cb(ok,reason);
    }
    try{
      A.quietUntil=Date.now()+60000;
      ss.cancel();
      var u=new SpeechSynthesisUtterance(clean(text));
      u.lang='vi-VN';
      u.rate=rate||.92;
      u.pitch=1;
      u.volume=1;
      var voices=ss.getVoices?ss.getVoices():[];
      for(var i=0;i<voices.length;i++){
        if(voices[i]&&/vi/i.test(voices[i].lang||'')){u.voice=voices[i];break}
      }
      u.onend=function(){finish(true,'ended')};
      u.onerror=function(ev){finish(false,(ev&&ev.error)||'error')};
      w=setTimeout(function(){finish(true,'timeout')},Math.max(2500,Math.min(14000,(text||'').length*80)));
      ss.speak(u);
      setTimeout(function(){
        if(!done&&ss.speaking===false&&ss.pending===false){
          finish(false,'not-started');
        }
      },350);
    }catch(e){
      finish(false,'exception');
    }
  }

  /* ===== Phụ đề trực quan nổi & Rung phản hồi ===== */
  function ensureCaptionBox(){
    var b=$('dauAnAudCaption');
    if(b)return b;
    b=DOC.createElement('div');
    b.id='dauAnAudCaption';
    b.setAttribute('role','status');
    b.setAttribute('aria-live','assertive');
    b.style.cssText='position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:2147483646;'
      +'max-width:min(92vw,780px);padding:16px 24px;border-radius:16px;background:rgba(42,26,20,.96);'
      +'color:#fff;border:3px solid #ffd400;font-size:20px;line-height:1.45;font-weight:600;'
      +'text-align:center;box-shadow:0 12px 36px rgba(0,0,0,.5);display:none;pointer-events:none';
    DOC.body.appendChild(b);
    return b;
  }

  function showCaption(text){
    var b=ensureCaptionBox();
    b.textContent=clean(text);
    b.style.display='block';
    clearTimeout(b._t);
    b._t=setTimeout(function(){b.style.display='none'},6500);
  }

  function vibratePattern(kind){
    try{
      if(!navigator.vibrate)return;
      if(kind==='alert')navigator.vibrate([150,70,150]);
      else if(kind==='success')navigator.vibrate([90]);
      else navigator.vibrate([60,40,60]);
    }catch(e){}
  }

  function feedback(msg,opts){
    opts=opts||{};
    var text=clean(msg);
    if(!text)return;
    A.lastSpoken=text;
    if(cur==='4'){
      showCaption(text);
      vibratePattern(opts.vib||'info');
      if(opts.cb)opts.cb(true,'deaf-caption');
      return;
    }
    if(cur==='2'||cur==='3'||cur==='6'||opts.forceCaption){
      showCaption(text);
    }
    if(cur==='3'||cur==='6'||opts.vib){
      vibratePattern(opts.vib||'info');
    }
    speakTTS(text,function(ok,reason){
      if(!ok&&(reason==='not-allowed'||reason==='not-started'||reason==='error')){
        showCaption(text);
      }
      if(opts.cb)opts.cb(ok,reason);
    });
  }

  /* ===== Thanh công cụ hỗ trợ đặc thù (Người khiếm thanh & Khuyết tật vận động) ===== */
  function removeAssistBar(){
    var bar=$('dauAnAssistBar');
    if(bar&&bar.parentNode)bar.parentNode.removeChild(bar);
  }

  function ensureAssistBar(){
    removeAssistBar();
    if(cur!=='5'&&cur!=='6')return;
    var bar=DOC.createElement('div');
    bar.id='dauAnAssistBar';
    bar.setAttribute('role','region');
    bar.setAttribute('aria-label','Thanh thao tác nhanh trợ năng');
    bar.style.cssText='position:fixed;right:14px;bottom:14px;z-index:2147483639;display:flex;flex-wrap:wrap;'
      +'gap:8px;max-width:min(92vw,460px);padding:10px;border-radius:14px;background:rgba(42,26,20,.95);'
      +'border:2px solid #ffd400;box-shadow:0 8px 24px rgba(0,0,0,.4)';

    if(cur==='5'){
      var presets=[
        'Trang web rất hữu ích và dễ tra cứu lịch sử.',
        'Nội dung di tích sinh động, rõ ràng.',
        'Rất hài lòng với trải nghiệm bản đồ số Dấu Ấn.'
      ];
      presets.forEach(function(txt,idx){
        var b=DOC.createElement('button');
        b.type='button';
        b.textContent='Mẫu '+(idx+1)+': '+txt.slice(0,22)+'…';
        b.title='Điền nhanh: '+txt;
        b.style.cssText='padding:8px 12px;border-radius:10px;border:1px solid #ffd400;background:#7a1616;color:#fff;font-size:13px;cursor:pointer';
        b.onclick=function(){
          var el=DOC.activeElement;
          var q='input:not([type]),input[type=text],input[type=search],textarea';
          if(!el||!el.matches||!el.matches(q)){
            el=qsa(q).filter(function(x){return x.getClientRects().length})[0];
          }
          if(el){
            el.focus();el.value=txt;
            el.dispatchEvent(new Event('input',{bubbles:true}));
            el.dispatchEvent(new Event('change',{bubbles:true}));
            feedback('Đã điền mẫu đánh giá số '+(idx+1));
          }else{
            feedback('Chưa mở ô nhập liệu trên trang này');
          }
        };
        bar.appendChild(b);
      });
    }else if(cur==='6'){
      var scrollTimer=null;
      var btnAuto=DOC.createElement('button');
      btnAuto.type='button';
      btnAuto.textContent='⏬ Cuộn tự động';
      btnAuto.style.cssText='padding:10px 14px;border-radius:10px;border:2px solid #ffd400;background:#7a1616;color:#fff;font-size:14px;font-weight:600;cursor:pointer';
      btnAuto.onclick=function(){
        if(scrollTimer){
          clearInterval(scrollTimer);scrollTimer=null;
          btnAuto.textContent='⏬ Cuộn tự động';
          feedback('Đã dừng cuộn tự động');
        }else{
          scrollTimer=setInterval(function(){window.scrollBy({top:2,behavior:'instant'})},40);
          btnAuto.textContent='⏹ Dừng cuộn';
          feedback('Đang cuộn tự động');
        }
      };
      var btnTop=DOC.createElement('button');
      btnTop.type='button';
      btnTop.textContent='⬆ Đầu trang';
      btnTop.style.cssText='padding:10px 14px;border-radius:10px;border:2px solid #ffd400;background:#2a1a14;color:#fff;font-size:14px;font-weight:600;cursor:pointer';
      btnTop.onclick=function(){window.scrollTo({top:0,behavior:'smooth'});feedback('Đã về đầu trang')};
      bar.appendChild(btnAuto);
      bar.appendChild(btnTop);
    }
    DOC.body.appendChild(bar);
  }

  /* ===== Chuẩn hóa tiếng Việt, phương ngữ & Nhận diện nhóm đối tượng ===== */
  function foldVN(str){
    return clean(str).toLowerCase()
      .replace(/[àáảãạăằắẳẵặâầấẩẫậ]/g,'a')
      .replace(/[đ]/g,'d')
      .replace(/[èéẻẽẹêềếểễệ]/g,'e')
      .replace(/[ìíỉĩị]/g,'i')
      .replace(/[òóỏõọôồốổỗộơờớởỡợ]/g,'o')
      .replace(/[ùúủũụưừứửữự]/g,'u')
      .replace(/[ỳýỷỹỵ]/g,'y')
      .replace(/[^a-z0-9\s]/g,' ')
      .replace(/\s+/g,' ').trim();
  }

  var PROFILE_SYNONYMS=[
    {id:'3',keys:['khiem thi','nguoi khiem thi','mu','nguoi mu','mu loa','khong thay duong','khong nhin thay','mat mu','tui bi mu','toi bi mu','doc man hinh','dui']},
    {id:'4',keys:['khiem thinh','nguoi khiem thinh','diec','nguoi diec','bi diec','nghe kem','nang tai','khong nghe duoc','tai diec']},
    {id:'5',keys:['khiem thanh','nguoi khiem thanh','cam','nguoi cam','cam diec','khong noi duoc','mat tieng','kho noi','khong phat am duoc']},
    {id:'2',keys:['cao tuoi','nguoi cao tuoi','lon tuoi','nguoi lon tuoi','gia','nguoi gia','mat kem','mat mo','kho nhin','chu nho','tui gia']},
    {id:'6',keys:['khuyet tat van dong','van dong','liet tay','run tay','kho bam','khong dung tay','dau tay','tai bien','ranh tay','khuyet tat']},
    {id:'1',keys:['nguoi dung pho thong','pho thong','binh thuong','nguoi binh thuong','mac dinh','chuan','vao trang','bo qua','khong can ho tro']}
  ];

  function detectAudienceFromSpeech(raw){
    var f=foldVN(raw);
    if(!f)return null;
    if(/^(so\s*)?(1|mot|so mot)$/.test(f))return '1';
    if(/^(so\s*)?(2|hai|so hai)$/.test(f))return '2';
    if(/^(so\s*)?(3|ba|so ba)$/.test(f))return '3';
    if(/^(so\s*)?(4|bon|tu|so bon|so tu)$/.test(f))return '4';
    if(/^(so\s*)?(5|nam|so nam)$/.test(f))return '5';
    if(/^(so\s*)?(6|sau|so sau)$/.test(f))return '6';
    for(var i=0;i<PROFILE_SYNONYMS.length;i++){
      var item=PROFILE_SYNONYMS[i];
      for(var j=0;j<item.keys.length;j++){
        var k=item.keys[j];
        if(f===k||f.indexOf(' '+k+' ')>=0||f.indexOf(k+' ')===0||f.slice(-k.length-1)===' '+k){
          return item.id;
        }
      }
    }
    return null;
  }

  /* ===== Áp dụng hồ sơ vào window.dauanAcc ===== */
  function syncPanelCheckboxes(){
    var dlg=$('dauanAcc');
    if(!dlg)return;
    dlg.querySelectorAll('[data-a]').forEach(function(b){b.classList.toggle('on',+b.dataset.a===0&&S.size===0)});
    dlg.querySelectorAll('input[data-k]').forEach(function(i){i.checked=!!S[i.dataset.k]});
  }

  function applyProfile(id,opts){
    opts=opts||{};
    var info=P[id]||P['1'];
    cur=(id==='kb')?(cur||'1'):String(id);
    rate=info.rate||.92;
    if(info.s){
      var k;
      for(k in info.s){
        if(info.s.hasOwnProperty(k))S[k]=info.s[k];
      }
      if(typeof A.apply==='function')A.apply();
      if(typeof A.save==='function')A.save();
    }
    if(id==='kb'){
      S.read=true;
      if(typeof A.apply==='function')A.apply();
      if(typeof A.save==='function')A.save();
    }
    syncPanelCheckboxes();
    if(!opts.skipPersist){
      lsSet(PKEY,cur);
      ssSet(SEEN,'1');
    }
    if(cur==='3'||cur==='6'){
      if(S.voice&&typeof A.startVoice==='function'){
        setTimeout(function(){try{A.startVoice()}catch(e){}},250);
      }
    }else if(cur==='5'){
      S.voice=false;
      if(typeof A.stopVoice==='function'){
        try{A.stopVoice()}catch(e){}
      }
      syncPanelCheckboxes();
    }
    closeGate();
    updateBadge();
    patchAccHost();
    ensureAssistBar();
    if(!opts.silent){
      feedback(info.msg,{vib:cur==='4'?'alert':'success',forceCaption:cur==='2'||cur==='4'});
    }
  }

  /* ===== Màn hình chào hỏi đối tượng sử dụng ===== */
  var welcomePrompt=
    'Chào mừng đến với Dấu Ấn. Hãy nói hoặc bấm số từ một đến sáu. '
    +'Một, phổ thông. Hai, cao tuổi. Ba, khiếm thị. Bốn, khiếm thính. Năm, khiếm thanh. Sáu, vận động. '
    +'Bấm phím bất kỳ để ngừng đọc.';

  var gateRec=null;
  function stopGateRec(){
    if(gateRec){try{gateRec.onend=null;gateRec.stop()}catch(e){}gateRec=null}
  }

  function closeGate(){
    stopGateRec();
    var g=$('dauAnWelcomeGate');
    if(g&&g.parentNode)g.parentNode.removeChild(g);
  }

  function listenOnceForProfile(statusEl){
    var SR=window.SpeechRecognition||window.webkitSpeechRecognition;
    if(!SR){
      if(statusEl)statusEl.textContent='Trình duyệt chưa hỗ trợ nhận diện giọng nói tự động. Hãy chọn phím 1–6 hoặc bấm thẻ.';
      return;
    }
    stopGateRec();
    try{
      gateRec=new SR();
      gateRec.lang='vi-VN';
      gateRec.interimResults=false;
      gateRec.maxAlternatives=3;
      if(statusEl)statusEl.textContent='Đang lắng nghe... Hãy nói đối tượng của bạn (ví dụ: "người cao tuổi", "khiếm thị", "khiếm thính", "không nói được", "khuyết tật vận động").';
      gateRec.continuous=true;
      gateRec.onend=function(){if($('dauAnWelcomeGate')){try{gateRec.start()}catch(e){}}};
      gateRec.onresult=function(ev){
        var res=ev.results[ev.results.length-1];
        if((window.speechSynthesis&&speechSynthesis.speaking)||Date.now()<(A.quietUntil||0))return;
        var txt='',matched=null;
        for(var q=0;res&&q<res.length&&!matched;q++){txt=res[q].transcript;matched=detectAudienceFromSpeech(txt)}
        if(!matched)txt=res&&res[0]?res[0].transcript:'';
        if(matched){
          if(statusEl)statusEl.textContent='Đã nhận diện: '+P[matched].name+' ("'+txt+'")';
          applyProfile(matched);
        }else{
          if(statusEl)statusEl.textContent='Nghe được "'+txt+'". Chưa khớp nhóm đối tượng, hãy thử nói lại hoặc chọn 1–6.';
        }
      };
      gateRec.onerror=function(ev){
        if(ev&&(ev.error==='not-allowed'||ev.error==='service-not-allowed')){
          gateRec.onend=null;
          if(statusEl)statusEl.textContent='Chưa được cấp quyền micro. Hãy bấm phím 1–6 hoặc bấm vào thẻ.';
        }
      };
      gateRec.start();
    }catch(e){}
  }

  function openWelcomeGate(force){
    if(!force&&ssGet(SEEN)==='1'&&lsGet(PKEY))return;
    closeGate();
    var overlay=DOC.createElement('div');
    overlay.id='dauAnWelcomeGate';
    overlay.setAttribute('role','dialog');
    overlay.setAttribute('aria-modal','true');
    overlay.setAttribute('aria-labelledby','dauAnGateTitle');
    overlay.style.cssText='position:fixed;inset:0;z-index:2147483647;background:rgba(42,26,20,.88);'
      +'display:flex;align-items:center;justify-content:center;padding:16px;overflow:auto;font-family:Arial,Helvetica,sans-serif';

    var card=DOC.createElement('div');
    card.style.cssText='width:min(94vw,860px);max-height:92vh;overflow:auto;background:#fffaf0;color:#2a1a14;'
      +'border:3px solid #7a1616;border-radius:20px;padding:24px;box-shadow:0 24px 60px rgba(0,0,0,.55)';

    var h2=DOC.createElement('h2');
    h2.id='dauAnGateTitle';
    h2.textContent='Chào mừng đến với Dấu Ấn — Bạn đang sử dụng ở nhóm đối tượng nào?';
    h2.style.cssText='margin:0 0 8px;font-size:23px;line-height:1.35;color:#7a1616';

    var sub=DOC.createElement('p');
    sub.textContent='Trang web sẽ tự động điều chỉnh cỡ chữ, độ tương phản, giọng đọc, phụ đề và phương thức điều khiển phù hợp nhất cho bạn.';
    sub.style.cssText='margin:0 0 14px;font-size:15px;line-height:1.5;color:#2a1a14';

    var statusBar=DOC.createElement('div');
    statusBar.id='dauAnGateStatus';
    statusBar.setAttribute('role','status');
    statusBar.setAttribute('aria-live','polite');
    statusBar.style.cssText='padding:10px 14px;border-radius:10px;background:#f5ebd6;border-left:4px solid #7a1616;'
      +'font-size:14.5px;color:#2a1a14;margin-bottom:16px;font-weight:600';
    statusBar.textContent='Đang chuẩn bị lời chào... Bạn có thể nói trực tiếp, nhấn phím 1–6 hoặc bấm chọn thẻ bên dưới.';

    var grid=DOC.createElement('div');
    grid.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px;margin-bottom:18px';

    ['1','2','3','4','5','6'].forEach(function(k){
      var item=P[k];
      var btn=DOC.createElement('button');
      btn.type='button';
      btn.setAttribute('data-aud-choice',k);
      btn.setAttribute('aria-label',k+'. '+item.name+'. '+item.desc);
      btn.style.cssText='display:flex;flex-direction:column;align-items:flex-start;gap:6px;padding:15px;'
        +'border-radius:14px;border:2px solid #7a1616;background:#ffffff;color:#2a1a14;cursor:pointer;text-align:left';
      btn.innerHTML='<span style="font-size:17px;font-weight:700;color:#7a1616">'
        +'<i class="fa-solid '+item.icon+'" aria-hidden="true"></i> '+k+'. '+item.name+'</span>'
        +'<span style="font-size:14px;line-height:1.4;color:#2a1a14">'+item.desc+'</span>';
      btn.addEventListener('mouseenter',function(){btn.style.background='#fff3cd'});
      btn.addEventListener('mouseleave',function(){btn.style.background='#ffffff'});
      btn.addEventListener('focus',function(){
        btn.style.background='#fff3cd';
        if(cur==='3'||S.read)speakTTS(k+'. '+item.name+'. '+item.desc);
      });
      btn.addEventListener('blur',function(){btn.style.background='#ffffff'});
      btn.addEventListener('click',function(){applyProfile(k)});
      grid.appendChild(btn);
    });

    var actions=DOC.createElement('div');
    actions.style.cssText='display:flex;flex-wrap:wrap;gap:10px;justify-content:space-between;align-items:center';

    var leftGroup=DOC.createElement('div');
    leftGroup.style.cssText='display:flex;flex-wrap:wrap;gap:10px';

    var voiceBtn=DOC.createElement('button');
    voiceBtn.type='button';
    voiceBtn.innerHTML='<i class="fa-solid fa-microphone" aria-hidden="true"></i> Nói để chọn đối tượng';
    voiceBtn.style.cssText='padding:11px 16px;border-radius:12px;border:2px solid #7a1616;background:#7a1616;color:#fff;font-size:14.5px;font-weight:700;cursor:pointer';
    voiceBtn.addEventListener('click',function(){listenOnceForProfile(statusBar)});

    var speakBtn=DOC.createElement('button');
    speakBtn.type='button';
    speakBtn.innerHTML='<i class="fa-solid fa-volume-high" aria-hidden="true"></i> Nghe lại câu hỏi';
    speakBtn.style.cssText='padding:11px 16px;border-radius:12px;border:2px solid #7a1616;background:#ffffff;color:#7a1616;font-size:14.5px;font-weight:700;cursor:pointer';
    speakBtn.addEventListener('click',function(){
      speakTTS(welcomePrompt,function(ok){
        if(!ok)showCaption(welcomePrompt);
        listenOnceForProfile(statusBar);
      });
    });

    var skipBtn=DOC.createElement('button');
    skipBtn.type='button';
    skipBtn.textContent='Vào trang mặc định (Phím 0)';
    skipBtn.style.cssText='padding:11px 16px;border-radius:12px;border:2px solid #2a1a14;background:#f5ebd6;color:#2a1a14;font-size:14.5px;font-weight:600;cursor:pointer';
    skipBtn.addEventListener('click',function(){applyProfile('1')});

    leftGroup.appendChild(voiceBtn);
    leftGroup.appendChild(speakBtn);
    actions.appendChild(leftGroup);
    actions.appendChild(skipBtn);

    card.appendChild(h2);
    card.appendChild(sub);
    card.appendChild(statusBar);
    card.appendChild(grid);
    card.appendChild(actions);
    overlay.appendChild(card);
    DOC.body.appendChild(overlay);

    setTimeout(function(){
      var firstCard=grid.querySelector('[data-aud-choice]');
      if(firstCard)firstCard.focus();
      speakTTS(welcomePrompt,function(ok){
        if(!ok){
          statusBar.textContent='Trình duyệt đang chờ tương tác đầu tiên để phát âm thanh. Hãy bấm "Nghe lại câu hỏi", nói trực tiếp hoặc chọn 1–6.';
        }
        listenOnceForProfile(statusBar);
      });
    },180);
  }

  /* ===== Nút nổi đổi nhanh đối tượng sử dụng ===== */
  function updateBadge(){
    var b=$('dauAnAudBadge');
    if(!b)return;
    var info=P[cur]||P['1'];
    b.setAttribute('title','Đối tượng hiện tại: '+info.name+' (Bấm để đổi)');
    b.setAttribute('aria-label','Đối tượng hiện tại: '+info.name+'. Bấm để đổi đối tượng sử dụng');
  }

  function ensureQuickSwitcher(){
    if($('dauAnAudBadge'))return;
    var btn=DOC.createElement('button');
    btn.id='dauAnAudBadge';
    btn.type='button';
    btn.innerHTML='<i class="fa-solid fa-users-gear" aria-hidden="true"></i> <span>Đối tượng</span>';
    btn.style.cssText='position:fixed;left:14px;bottom:128px;z-index:2147483640;padding:9px 14px;'
      +'border-radius:999px;border:2px solid #ffd400;background:#7a1616;color:#fff;font-size:13.5px;'
      +'font-weight:700;cursor:pointer;box-shadow:0 6px 20px rgba(0,0,0,.35)';
    btn.addEventListener('click',function(){openWelcomeGate(true)});
    DOC.body.appendChild(btn);
    updateBadge();
  }

  /* ===== Tích hợp vào window.dauanAcc.run & Phím tắt ===== */
  function hookVoiceAndKeys(){
    if(typeof A.run==='function'&&!A._audWrappedRun){
      var origRun=A.run;
      A._audWrappedRun=true;
      A.run=function(cmd,alts){
        var matched=detectAudienceFromSpeech(cmd);
        if(matched&&($('dauAnWelcomeGate')||/^(chon|doi|che do|toi la|tui la|bat che do)/.test(foldVN(cmd)))){
          applyProfile(matched);
          return true;
        }
        if(/^(doi doi tuong|chon lai doi tuong|man hinh chao|hoi doi tuong)$/.test(foldVN(cmd))){
          openWelcomeGate(true);
          return true;
        }
        if(cur==='4'){
          showCaption('Đã nghe: '+clean(cmd));
          vibratePattern('info');
        }
        return origRun.call(this,cmd,alts);
      };
    }

    DOC.addEventListener('keydown',function(e){
      if(e.key==='Tab'){
        if(!cur||!lsGet(PKEY)){
          applyProfile('kb',{skipPersist:true,silent:true});
        }
      }
      if($('dauAnWelcomeGate')){
        try{window.speechSynthesis&&speechSynthesis.cancel()}catch(x){}
        if(['1','2','3','4','5','6'].indexOf(e.key)>=0){
          e.preventDefault();
          applyProfile(e.key);
        }else if(e.key==='0'||e.key==='Escape'){
          e.preventDefault();
          applyProfile('1');
        }
      }
    });
  }

  /* ===== Đồng bộ với bảng Trợ năng (#dauanAccBtn / #dauanAcc) ===== */
  function patchAccHost(){
    var accBtn=$('dauanAccBtn');
    if(accBtn){
      accBtn.style.bottom='184px';
      accBtn.style.zIndex='2147483638';
    }
    var vMsg=$('dauanVoiceMsg');
    if(vMsg){
      vMsg.style.bottom='260px';
      vMsg.style.zIndex='2147483642';
    }
    var accDlg=$('dauanAcc');
    if(accDlg){
      accDlg.style.zIndex='2147483645';
      if(!accDlg.querySelector('[data-aud-reopen]')){
        var wrap=accDlg.querySelector('div');
        if(wrap){
          var row=DOC.createElement('div');
          row.className='ac-row';
          var reBtn=DOC.createElement('button');
          reBtn.type='button';
          reBtn.setAttribute('data-aud-reopen','1');
          reBtn.textContent='👥 Đổi đối tượng sử dụng';
          reBtn.onclick=function(){
            try{if(typeof accDlg.close==='function')accDlg.close()}catch(e){}
            openWelcomeGate(true);
          };
          row.appendChild(reBtn);
          wrap.appendChild(row);
        }
      }
    }
  }

  /* ===== Khởi tạo ===== */
  function init(){
    var saved=lsGet(PKEY);
    if(saved&&P[saved]&&saved!=='kb'){
      cur=saved;
      rate=P[saved].rate||.92;
      ensureAssistBar();
    }else{
      cur='1';
    }
    ensureQuickSwitcher();
    patchAccHost();
    hookVoiceAndKeys();
    openWelcomeGate(false);
  }

  if(DOC.readyState==='loading'){
    DOC.addEventListener('DOMContentLoaded',init);
  }else{
    init();
  }

  window.dauanAudience={
    openGate:function(){openWelcomeGate(true)},
    closeGate:closeGate,
    setProfile:function(id,opts){applyProfile(String(id),opts)},
    detectFromText:detectAudienceFromSpeech,
    feedback:feedback,
    profiles:P
  };
})();
