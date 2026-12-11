(function(){
'use strict';
/*PURE-START*/
var R_EARTH=6371008.8;
function hav(a,b){var t=Math.PI/180,dl=(b[0]-a[0])*t,dp=(b[1]-a[1])*t;var q=Math.sin(dp/2)*Math.sin(dp/2)+Math.cos(a[1]*t)*Math.cos(b[1]*t)*Math.sin(dl/2)*Math.sin(dl/2);return 2*R_EARTH*Math.asin(Math.min(1,Math.sqrt(q)))}
function fmtD(m){if(!isFinite(m))return '—';if(m<30)return Math.round(m)+' m';if(m<950)return (Math.round(m/10)*10)+' m';return (m/1000).toFixed(1).replace('.',',')+' km'}
function fmtT(s){if(!isFinite(s))return '—';var m=Math.round(s/60);if(m<1)return '< 1 phút';if(m<60)return m+' phút';var h=Math.floor(m/60),r=m%60;return h+' giờ'+(r?' '+r+' phút':'')}
function norm(s){return String(s==null?'':s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D').toLowerCase().trim()}
function esc(t){return String(t==null?'':t).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}

/* Phương tiện. k = hệ số nhân thời gian so với thời gian "đường thoáng" của OSRM (đã gồm tắc đường nội đô trung bình). */
var MODES={
  walk:{label:'Đi bộ',icon:'fa-person-walking',gm:'walking',prof:'foot',color:'#2e9d4f'},
  moto:{label:'Xe máy',icon:'fa-motorcycle',gm:'two-wheeler',prof:'car',k:1.5,color:'#d9822b'},
  car:{label:'Ô tô',icon:'fa-car',gm:'driving',prof:'car',k:1.9,color:'#2563eb'},
  bus:{label:'Xe buýt',icon:'fa-bus',gm:'transit',prof:'car',k:2.4,wait:480,color:'#7c3aed'}
};
function legTime(m,dist,dur){var M=MODES[m];if(m==='walk')return Math.max(dur||0,dist/1.35);return (dur||dist/8)*M.k+(M.wait||0)}

function buildPoly(coords){var cum=[0];for(var i=1;i<coords.length;i++)cum[i]=cum[i-1]+hav(coords[i-1],coords[i]);return{c:coords,cum:cum,len:cum[cum.length-1]}}
function snap(poly,p,from,to){
  var best={off:Infinity,s:0,i:0},c=poly.c,k=Math.cos(p[1]*Math.PI/180),M=111320;
  for(var i=from;i<to&&i<c.length-1;i++){
    var ax=(c[i][0]-p[0])*k*M,ay=(c[i][1]-p[1])*M,bx=(c[i+1][0]-p[0])*k*M,by=(c[i+1][1]-p[1])*M;
    var dx=bx-ax,dy=by-ay,l2=dx*dx+dy*dy,t=l2?Math.max(0,Math.min(1,-(ax*dx+ay*dy)/l2)):0;
    var px=ax+t*dx,py=ay+t*dy,d=Math.sqrt(px*px+py*py);
    if(d<best.off)best={off:d,s:poly.cum[i]+t*Math.sqrt(l2),i:i};
  }
  return best;
}
function turnWord(md){
  return {'left':'Rẽ trái','right':'Rẽ phải','slight left':'Chếch sang trái','slight right':'Chếch sang phải','sharp left':'Rẽ gắt sang trái','sharp right':'Rẽ gắt sang phải','uturn':'Quay đầu','straight':'Đi thẳng'}[md]||'Tiếp tục đi thẳng';
}
function viText(st,dest){
  var m=st.maneuver||{},t=m.type,md=m.modifier,nm=st.name?(' vào '+st.name):'',on=st.name?(' trên '+st.name):'';
  switch(t){
    case 'depart':return 'Xuất phát'+on;
    case 'arrive':return dest?('Đã đến '+dest):'Đã đến nơi';
    case 'turn':return turnWord(md)+nm;
    case 'end of road':return 'Cuối đường, '+turnWord(md).replace(/^./,function(c){return c.toLowerCase()})+nm;
    case 'new name':case 'continue':return (md&&md!=='straight'?turnWord(md):'Tiếp tục đi thẳng')+on;
    case 'merge':return 'Nhập làn'+nm;
    case 'fork':return 'Ở ngã ba, giữ '+((md||'').indexOf('left')>=0?'bên trái':'bên phải')+nm;
    case 'on ramp':return 'Đi theo lối lên'+nm;
    case 'off ramp':return 'Đi theo lối xuống'+nm;
    case 'roundabout':case 'rotary':case 'roundabout turn':return 'Vào vòng xuyến'+(m.exit?', ra ở lối thứ '+m.exit:'')+nm;
    case 'exit roundabout':case 'exit rotary':return 'Ra khỏi vòng xuyến'+nm;
    default:return 'Tiếp tục'+on;
  }
}
function arrowOf(t,md){
  if(t==='arrive')return '⚑';
  if(/roundabout|rotary/.test(t||''))return '⟳';
  return {'left':'↰','sharp left':'↰','right':'↱','sharp right':'↱','slight left':'↖','slight right':'↗','uturn':'↶'}[md]||'↑';
}
function pathCost(order,cost,round){var c=0,prev=0;for(var i=0;i<order.length;i++){c+=cost[prev][order[i]];prev=order[i]}if(round)c+=cost[prev][0];return c}
/* Sắp xếp thứ tự ghé thăm: xuất phát cố định ở chỉ số 0; tối đa 9 điểm dùng vét cạn có cắt tỉa (tối ưu tuyệt đối), nhiều hơn dùng láng giềng gần nhất + 2-opt. */
function solveOrder(cost,n,round){
  var idx=[],i;for(i=1;i<=n;i++)idx.push(i);
  if(n<=1)return idx;
  if(n<=9){
    var best=Infinity,bo=idx.slice(),used=[],cur=[];for(i=0;i<=n;i++)used.push(false);
    (function dfs(prev,c){
      if(c>=best)return;
      if(cur.length===n){var t=c+(round?cost[prev][0]:0);if(t<best){best=t;bo=cur.slice()}return}
      for(var j=1;j<=n;j++){if(used[j])continue;used[j]=true;cur.push(j);dfs(j,c+cost[prev][j]);cur.pop();used[j]=false}
    })(0,0);
    return bo;
  }
  var left=idx.slice(),ord=[],p=0;
  while(left.length){var bi=0,bd=Infinity;for(var k=0;k<left.length;k++){if(cost[p][left[k]]<bd){bd=cost[p][left[k]];bi=k}}p=left.splice(bi,1)[0];ord.push(p)}
  var imp=true,guard=0;
  while(imp&&guard++<200){imp=false;
    for(var a=0;a<n-1;a++)for(var b=a+1;b<n;b++){
      var cand=ord.slice(0,a).concat(ord.slice(a,b+1).reverse(),ord.slice(b+1));
      if(pathCost(cand,cost,round)+1e-9<pathCost(ord,cost,round)){ord=cand;imp=true}
    }
  }
  return ord;
}
/* Chia hành trình thành các bước có vị trí "at" (mét tính từ đầu tuyến) để theo dõi tiến độ khi điều hướng. */
function buildNav(route,names){
  var poly=buildPoly(route.geometry.coordinates),steps=[],lastI=0;
  route.legs.forEach(function(leg,li){
    (leg.steps||[]).forEach(function(st,si){
      var loc=st.maneuver.location;
      var sn=snap(poly,loc,lastI,Math.min(poly.c.length-1,lastI+800));
      if(sn.off>150)sn=snap(poly,loc,0,poly.c.length-1);
      lastI=Math.max(lastI,sn.i);
      var txt=(si===0&&li>0&&st.maneuver.type==='depart')?('Tiếp tục tới '+(names[li]||'điểm kế tiếp')):viText(st,names[li]);
      steps.push({t:txt,at:sn.s,d:st.distance,type:st.maneuver.type,mod:st.maneuver.modifier,leg:li,arrive:st.maneuver.type==='arrive'});
    });
  });
  return{poly:poly,steps:steps,idx:0,s:0};
}
function navUpdate(NS,pos){
  var n=NS.poly.c.length-1,sn=snap(NS.poly,pos,Math.max(0,NS.idx-5),Math.min(n,NS.idx+400));
  if(sn.off>80){var full=snap(NS.poly,pos,0,n);if(full.off<sn.off)sn=full}
  NS.idx=sn.i;NS.s=sn.s;
  var nx=-1;for(var i=0;i<NS.steps.length;i++){if(NS.steps[i].at>sn.s+8&&NS.steps[i].type!=='depart'){nx=i;break}}
  if(nx<0)nx=NS.steps.length-1;
  return{s:sn.s,off:sn.off,next:nx,dNext:Math.max(0,NS.steps[nx].at-sn.s),rem:Math.max(0,NS.poly.len-sn.s)};
}
/*PURE-END*/

if(typeof module!=='undefined'&&module.exports){module.exports={hav:hav,fmtD:fmtD,fmtT:fmtT,norm:norm,buildPoly:buildPoly,snap:snap,viText:viText,solveOrder:solveOrder,pathCost:pathCost,buildNav:buildNav,navUpdate:navUpdate,legTime:legTime,MODES:MODES};return}
if(typeof map==='undefined'||typeof PLACES==='undefined'||typeof maplibregl==='undefined')return;
var wrap=document.querySelector('.mapwrap');if(!wrap)return;

var S={origin:null,dests:[],mode:'moto',opt:'short',round:false,pick:null,route:null,nav:null};
var SERVERS={foot:'https://routing.openstreetmap.de/routed-foot',car:'https://routing.openstreetmap.de/routed-car',carAlt:'https://router.project-osrm.org'};
var EMPTY={type:'FeatureCollection',features:[]};
var MAXD=12,mk=[],meMk=null;

function $(s,r){return (r||document).querySelector(s)}
function el(t,c,h){var e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e}
function ic(n){return '<i class="fas '+n+'" aria-hidden="true"></i>'}

/* ---------- Giao diện ---------- */
var fab=el('button','nv-fab',ic('fa-route')+' <span>Chỉ đường</span>');fab.type='button';fab.id='nvFab';fab.setAttribute('aria-expanded','false');
var panel=el('section','nv-panel');panel.id='nvPanel';panel.hidden=true;panel.setAttribute('aria-label','Chỉ đường và lộ trình');
panel.innerHTML=
'<div class="nv-hd"><b>'+ic('fa-route')+' Chỉ đường và lộ trình</b><button type="button" class="nv-x" id="nvClose" aria-label="Đóng">'+ic('fa-xmark')+'</button></div>'+
'<div class="nv-body">'+
 '<div class="nv-sec"><div class="nv-lb">1. Vị trí xuất phát</div>'+
  '<div class="nv-row"><button type="button" class="nv-b" id="nvGps">'+ic('fa-location-crosshairs')+' Vị trí của tôi (GPS)</button><button type="button" class="nv-b" id="nvPickO">'+ic('fa-map-pin')+' Chọn trên bản đồ</button></div>'+
  '<div class="nv-row"><input class="nv-in" id="nvAddr" type="search" placeholder="Nhập địa chỉ hoặc tên địa điểm" autocomplete="off" aria-label="Nhập địa chỉ xuất phát"><button type="button" class="nv-b" id="nvFind">Tìm</button></div>'+
  '<div class="nv-res" id="nvAddrRes"></div><div class="nv-cur" id="nvOrg">Chưa chọn vị trí xuất phát</div></div>'+
 '<div class="nv-sec"><div class="nv-lb">2. Nơi muốn đến <small>(chọn nhiều)</small></div>'+
  '<div class="nv-row"><input class="nv-in" id="nvQ" type="search" placeholder="Lọc địa điểm trong danh sách" autocomplete="off" aria-label="Lọc địa điểm"><button type="button" class="nv-b" id="nvPickD">'+ic('fa-map-pin')+' Chọn trên bản đồ</button></div>'+
  '<div class="nv-list" id="nvList" role="group" aria-label="Danh sách địa điểm"></div>'+
  '<div class="nv-sel" id="nvSel"></div></div>'+
 '<div class="nv-sec"><div class="nv-lb">3. Phương tiện và cách sắp xếp</div>'+
  '<div class="nv-modes" id="nvModes" role="radiogroup" aria-label="Phương tiện"></div>'+
  '<label class="nv-fl">Sắp xếp thứ tự điểm đến<select class="nv-in" id="nvOpt"><option value="short">Ngắn nhất (ít km nhất)</option><option value="fast">Nhanh nhất (ít thời gian nhất)</option><option value="order">Giữ nguyên thứ tự tôi chọn</option></select></label>'+
  '<label class="nv-ck"><input type="checkbox" id="nvRound"> Quay lại điểm xuất phát sau cùng</label></div>'+
 '<button type="button" class="nv-go" id="nvGo">'+ic('fa-route')+' Tính lộ trình</button>'+
 '<div class="nv-msg" id="nvMsg" role="status" aria-live="polite"></div>'+
 '<div id="nvOut"></div>'+
 '<p class="nv-note">Tọa độ xuất phát và điểm đến được gửi tới máy chủ định tuyến OpenStreetMap để tính đường. Vị trí GPS chỉ dùng trong trình duyệt của bạn.</p>'+
'</div>';
var banner=el('div','nv-banner');banner.id='nvBanner';banner.hidden=true;
banner.innerHTML='<div class="nv-bn-main"><span class="nv-arrow" id="nvArrow" aria-hidden="true">↑</span><div><div class="nv-bn-d" id="nvBd"></div><div class="nv-bn-t" id="nvBt"></div></div></div>'+
 '<div class="nv-bn-f"><span id="nvRem"></span><span class="nv-bn-btns"><button type="button" class="nv-sm" id="nvVoice" aria-pressed="true" title="Bật/tắt giọng nói">'+ic('fa-volume-high')+'</button><button type="button" class="nv-sm" id="nvFollow" aria-pressed="true" title="Bám theo vị trí">'+ic('fa-crosshairs')+'</button><button type="button" class="nv-sm nv-stop" id="nvStop">Dừng</button></span></div>';
var pickBar=el('div','nv-pick');pickBar.id='nvPickBar';pickBar.hidden=true;
pickBar.innerHTML='<span id="nvPickTxt">Chạm vào bản đồ để chọn vị trí</span><button type="button" class="nv-sm" id="nvPickCancel">Hủy</button>';
wrap.appendChild(fab);wrap.appendChild(panel);wrap.appendChild(banner);wrap.appendChild(pickBar);

/* ---------- Hàm dùng chung ---------- */
function setMsg(t,err){var m=$('#nvMsg');m.textContent=t||'';m.className='nv-msg'+(err?' err':'')}
function openPanel(){panel.hidden=false;fab.hidden=true;fab.setAttribute('aria-expanded','true');renderList()}
function closePanel(){panel.hidden=true;if(!S.nav)fab.hidden=false;fab.setAttribute('aria-expanded','false')}
fab.onclick=openPanel;$('#nvClose').onclick=closePanel;
function placeList(){
  var out=[];
  PLACES.forEach(function(p){var m=window.markers&&markers[p.id];if(!m)return;var l=m.getLngLat();out.push({id:p.id,name:p.short||p.name,full:p.name,type:p.type,icon:p.icon,lng:l.lng,lat:l.lat})});
  return out;
}
function whenReady(fn){try{if(map.isStyleLoaded()){fn();return}}catch(e){}map.once('idle',function(){try{fn()}catch(e){}})}
function ensureLayers(){
  if(!map.getSource('nv-route'))map.addSource('nv-route',{type:'geojson',data:EMPTY});
  if(!map.getLayer('nv-casing'))map.addLayer({id:'nv-casing',type:'line',source:'nv-route',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#ffffff','line-width':9,'line-opacity':.95}});
  if(!map.getLayer('nv-line'))map.addLayer({id:'nv-line',type:'line',source:'nv-route',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':['get','color'],'line-width':5.5}});
}
function drawLine(coords,color){whenReady(function(){ensureLayers();map.getSource('nv-route').setData({type:'FeatureCollection',features:coords?[{type:'Feature',properties:{color:color},geometry:{type:'LineString',coordinates:coords}}]:[]})})}
function clearMarkers(){mk.forEach(function(m){m.remove()});mk=[]}
function addMk(cls,txt,ll,title){var e=el('div',cls);e.textContent=txt;if(title)e.title=title;mk.push(new maplibregl.Marker({element:e,anchor:'center'}).setLngLat(ll).addTo(map))}
function drawPoints(){
  clearMarkers();
  if(S.origin)addMk('nv-mk nv-mk-o','A',[S.origin.lng,S.origin.lat],S.origin.label);
  S.dests.forEach(function(d,i){addMk('nv-mk nv-mk-d',String(i+1),[d.lng,d.lat],d.name)});
}
function fetchJSON(url,ms){
  var ctl=typeof AbortController!=='undefined'?new AbortController():null,tm=setTimeout(function(){if(ctl)ctl.abort()},ms||15000);
  return fetch(url,{signal:ctl?ctl.signal:undefined,headers:{'Accept':'application/json'}}).then(function(r){clearTimeout(tm);if(!r.ok)throw new Error('HTTP '+r.status);return r.json()},function(e){clearTimeout(tm);throw e});
}
function coordStr(pts){return pts.map(function(p){return p.lng.toFixed(6)+','+p.lat.toFixed(6)}).join(';')}

/* ---------- Xuất phát: GPS / tìm địa chỉ / chọn trên bản đồ ---------- */
function setOrigin(o,fly){
  S.origin=o;$('#nvOrg').innerHTML=ic('fa-circle-dot')+' <b>Xuất phát:</b> '+esc(o.label);
  drawPoints();renderList();
  if(fly)map.flyTo({center:[o.lng,o.lat],zoom:Math.max(map.getZoom(),15.5),duration:900});
}
function gpsErr(e){
  if(!window.isSecureContext)return 'Trình duyệt chỉ cho phép định vị khi trang chạy qua https. Hãy nhập địa chỉ hoặc chọn trên bản đồ.';
  if(e&&e.code===1)return 'Bạn chưa cho phép truy cập vị trí. Hãy cấp quyền định vị cho trang này, hoặc nhập địa chỉ.';
  if(e&&e.code===3)return 'Lấy vị trí quá lâu. Hãy thử lại ở nơi thoáng hơn hoặc nhập địa chỉ.';
  return 'Chưa xác định được vị trí. Hãy nhập địa chỉ hoặc chọn trên bản đồ.';
}
$('#nvGps').onclick=function(){
  if(!navigator.geolocation){setMsg('Thiết bị này không hỗ trợ định vị GPS.',true);return}
  setMsg('Đang xác định vị trí của bạn…');
  navigator.geolocation.getCurrentPosition(function(p){
    setMsg('');setOrigin({lng:p.coords.longitude,lat:p.coords.latitude,label:'Vị trí của tôi (GPS, sai số ~'+Math.round(p.coords.accuracy||0)+' m)',src:'gps'},true);
  },function(e){setMsg(gpsErr(e),true)},{enableHighAccuracy:true,timeout:12000,maximumAge:5000});
};
function reverseLabel(ll,cb){
  fetchJSON('https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=18&accept-language=vi&lat='+ll.lat+'&lon='+ll.lng,8000).then(function(j){if(j&&j.display_name)cb(String(j.display_name).split(', ').slice(0,3).join(', '))}).catch(function(){});
}
function startPick(kind){
  S.pick=kind;panel.hidden=true;pickBar.hidden=false;
  $('#nvPickTxt').textContent=kind==='origin'?'Chạm vào bản đồ để chọn điểm xuất phát':'Chạm vào bản đồ để thêm điểm đến';
  map.getCanvas().style.cursor='crosshair';
  map.once('click',onPick);
}
function endPick(){S.pick=null;pickBar.hidden=true;map.getCanvas().style.cursor='';map.off('click',onPick);panel.hidden=false}
function onPick(e){
  var kind=S.pick;if(!kind)return;
  var ll={lng:e.lngLat.lng,lat:e.lngLat.lat},lab='Điểm đã chọn ('+ll.lat.toFixed(5)+', '+ll.lng.toFixed(5)+')';
  endPick();
  if(kind==='origin'){
    setOrigin({lng:ll.lng,lat:ll.lat,label:lab,src:'map'});
    reverseLabel(ll,function(t){if(S.origin&&S.origin.lng===ll.lng){S.origin.label=t;$('#nvOrg').innerHTML=ic('fa-circle-dot')+' <b>Xuất phát:</b> '+esc(t)}});
  }else{
    if(S.dests.length>=MAXD){setMsg('Tối đa '+MAXD+' điểm đến.',true);return}
    var d={id:'c'+Date.now(),name:lab,lng:ll.lng,lat:ll.lat,custom:true};S.dests.push(d);renderSel();drawPoints();
    reverseLabel(ll,function(t){d.name=t;renderSel();drawPoints()});
  }
}
$('#nvPickO').onclick=function(){startPick('origin')};
$('#nvPickD').onclick=function(){startPick('dest')};
$('#nvPickCancel').onclick=endPick;
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&S.pick)endPick()});

function doFind(){
  var q=$('#nvAddr').value.trim(),box=$('#nvAddrRes');
  if(!q){box.innerHTML='';return}
  var nq=norm(q),local=placeList().filter(function(p){return norm(p.full).indexOf(nq)>=0||norm(p.name).indexOf(nq)>=0}).slice(0,3);
  function show(rem){
    var h='';
    local.forEach(function(p){h+='<button type="button" class="nv-opt" data-lng="'+p.lng+'" data-lat="'+p.lat+'" data-l="'+esc(p.full)+'">'+ic(p.icon||'fa-location-dot')+' '+esc(p.full)+'</button>'});
    rem.forEach(function(r){h+='<button type="button" class="nv-opt" data-lng="'+r.lon+'" data-lat="'+r.lat+'" data-l="'+esc(String(r.display_name).split(', ').slice(0,4).join(', '))+'">'+ic('fa-location-dot')+' '+esc(r.display_name)+'</button>'});
    box.innerHTML=h||'<div class="nv-empty">Không tìm thấy. Hãy thử thêm tên đường, phường hoặc chọn trên bản đồ.</div>';
  }
  box.innerHTML='<div class="nv-empty">Đang tìm…</div>';
  fetchJSON('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&countrycodes=vn&accept-language=vi&viewbox=106.35,11.25,107.15,10.3&q='+encodeURIComponent(q),10000).then(show).catch(function(){show([])});
}
$('#nvFind').onclick=doFind;
$('#nvAddr').addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();doFind()}});
$('#nvAddrRes').addEventListener('click',function(e){
  var b=e.target.closest('.nv-opt');if(!b)return;
  setOrigin({lng:+b.dataset.lng,lat:+b.dataset.lat,label:b.dataset.l,src:'addr'},true);$('#nvAddrRes').innerHTML='';
});

/* ---------- Điểm đến (chọn nhiều) ---------- */
function isSel(id){return S.dests.some(function(d){return d.id===id})}
function renderList(){
  var box=$('#nvList');if(panel.hidden&&!S.nav)return;
  var q=norm($('#nvQ').value),items=placeList().filter(function(p){return !q||norm(p.full).indexOf(q)>=0||norm(p.type).indexOf(q)>=0});
  if(S.origin)items.forEach(function(p){p.km=hav([S.origin.lng,S.origin.lat],[p.lng,p.lat])});
  if(S.origin)items.sort(function(a,b){return a.km-b.km});
  if(!items.length){box.innerHTML='<div class="nv-empty">'+(placeList().length?'Không có địa điểm phù hợp.':'Đang tải địa điểm trên bản đồ…')+'</div>';return}
  box.innerHTML=items.map(function(p){
    return '<label class="nv-it"><input type="checkbox" data-id="'+esc(p.id)+'"'+(isSel(p.id)?' checked':'')+'> '+ic(p.icon||'fa-location-dot')+'<span class="nv-it-t"><b>'+esc(p.name)+'</b><small>'+esc(p.type||'')+(p.km!=null?' · cách ~'+fmtD(p.km)+' (đường chim bay)':'')+'</small></span></label>';
  }).join('');
}
$('#nvQ').addEventListener('input',renderList);
$('#nvList').addEventListener('change',function(e){
  var c=e.target.closest('input[data-id]');if(!c)return;var id=c.dataset.id;
  if(c.checked){
    if(S.dests.length>=MAXD){c.checked=false;setMsg('Tối đa '+MAXD+' điểm đến.',true);return}
    var p=placeList().filter(function(x){return x.id===id})[0];if(p)S.dests.push({id:p.id,name:p.name,lng:p.lng,lat:p.lat});
  }else S.dests=S.dests.filter(function(d){return d.id!==id});
  setMsg('');renderSel();drawPoints();
});
function renderSel(){
  var b=$('#nvSel');
  if(!S.dests.length){b.innerHTML='<div class="nv-empty">Chưa chọn điểm đến nào.</div>';return}
  b.innerHTML='<ol class="nv-chips">'+S.dests.map(function(d,i){
    return '<li><span class="nv-n">'+(i+1)+'</span><span class="nv-ct">'+esc(d.name)+'</span>'+
     '<button type="button" class="nv-ib" data-up="'+i+'" aria-label="Đưa lên">'+ic('fa-chevron-up')+'</button>'+
     '<button type="button" class="nv-ib" data-dn="'+i+'" aria-label="Đưa xuống">'+ic('fa-chevron-down')+'</button>'+
     '<button type="button" class="nv-ib" data-rm="'+i+'" aria-label="Bỏ điểm này">'+ic('fa-xmark')+'</button></li>';
  }).join('')+'</ol>';
}
$('#nvSel').addEventListener('click',function(e){
  var u=e.target.closest('[data-up]'),d=e.target.closest('[data-dn]'),r=e.target.closest('[data-rm]'),i;
  if(u){i=+u.dataset.up;if(i>0){var t=S.dests[i];S.dests[i]=S.dests[i-1];S.dests[i-1]=t}}
  else if(d){i=+d.dataset.dn;if(i<S.dests.length-1){var t2=S.dests[i];S.dests[i]=S.dests[i+1];S.dests[i+1]=t2}}
  else if(r){S.dests.splice(+r.dataset.rm,1)}
  else return;
  renderSel();renderList();drawPoints();
});

/* ---------- Phương tiện ---------- */
function renderModes(){
  $('#nvModes').innerHTML=Object.keys(MODES).map(function(k){
    var M=MODES[k];return '<button type="button" class="nv-md'+(S.mode===k?' on':'')+'" role="radio" aria-checked="'+(S.mode===k)+'" data-m="'+k+'">'+ic(M.icon)+'<span>'+M.label+'</span></button>';
  }).join('');
}
$('#nvModes').addEventListener('click',function(e){
  var b=e.target.closest('[data-m]');if(!b)return;S.mode=b.dataset.m;renderModes();
  if(S.route)showResult();
});
$('#nvOpt').onchange=function(){S.opt=this.value};
$('#nvRound').onchange=function(){S.round=this.checked};
$('#nvOpt').value=S.opt;

/* ---------- Định tuyến (OSRM) ---------- */
function osrmRoute(base,pts){
  return fetchJSON(base+'/route/v1/driving/'+coordStr(pts)+'?overview=full&geometries=geojson&steps=true',18000).then(function(j){
    if(j.code!=='Ok'||!j.routes||!j.routes[0])throw new Error(j.code||'route');return j.routes[0];
  });
}
function approxRoute(pts,prof){
  var coords=pts.map(function(p){return[p.lng,p.lat]}),legs=[],tot=0,spd=prof==='foot'?1.35:8.3;
  for(var i=0;i<coords.length-1;i++){
    var d=hav(coords[i],coords[i+1])*1.35;tot+=d;
    legs.push({distance:d,duration:d/spd,steps:[{maneuver:{type:'depart',location:coords[i]},name:'',distance:d,duration:d/spd},{maneuver:{type:'arrive',location:coords[i+1]},name:'',distance:0,duration:0}]});
  }
  return{distance:tot,duration:tot/spd,geometry:{type:'LineString',coordinates:coords},legs:legs,approx:true};
}
function getRoute(prof,pts){
  var bases=prof==='foot'?[SERVERS.foot]:[SERVERS.car,SERVERS.carAlt],i=0;
  function next(){
    if(i>=bases.length)return Promise.resolve(approxRoute(pts,prof));
    return osrmRoute(bases[i++],pts).catch(next);
  }
  return next();
}
function getMatrix(prof,pts){
  var bases=prof==='foot'?[SERVERS.foot]:[SERVERS.car,SERVERS.carAlt],i=0;
  function fallback(){
    var n=pts.length,d=[],t=[],a,b;
    for(a=0;a<n;a++){d.push([]);t.push([]);for(b=0;b<n;b++){var h=a===b?0:hav([pts[a].lng,pts[a].lat],[pts[b].lng,pts[b].lat])*1.35;d[a].push(h);t[a].push(h/(prof==='foot'?1.35:8.3))}}
    return{dist:d,dur:t,approx:true};
  }
  function next(){
    if(i>=bases.length)return Promise.resolve(fallback());
    var base=bases[i++];
    return fetchJSON(base+'/table/v1/driving/'+coordStr(pts)+'?annotations=duration,distance',18000).then(function(j){
      if(j.code!=='Ok'||!j.durations||!j.distances)throw new Error('table');
      var fb=fallback();
      for(var a=0;a<pts.length;a++)for(var b=0;b<pts.length;b++){if(j.durations[a][b]==null)j.durations[a][b]=fb.dur[a][b];if(j.distances[a][b]==null)j.distances[a][b]=fb.dist[a][b]}
      return{dist:j.distances,dur:j.durations,approx:false};
    }).catch(next);
  }
  return next();
}

$('#nvGo').onclick=function(){
  if(!S.origin){setMsg('Hãy chọn vị trí xuất phát (GPS, nhập địa chỉ hoặc chọn trên bản đồ).',true);return}
  if(!S.dests.length){setMsg('Hãy chọn ít nhất một điểm đến.',true);return}
  compute();
};
async function compute(){
  var btn=$('#nvGo');btn.classList.add('busy');setMsg('Đang tính lộ trình…');$('#nvOut').innerHTML='';
  try{
    var M=MODES[S.mode],pts=[S.origin].concat(S.dests),n=S.dests.length,approx=false;
    if(S.opt!=='order'&&n>1){
      var mt=await getMatrix(M.prof,pts);approx=approx||mt.approx;
      var cost=[],a,b;
      for(a=0;a<=n;a++){cost.push([]);for(b=0;b<=n;b++)cost[a].push(a===b?0:(S.opt==='short'?mt.dist[a][b]:legTime(S.mode,mt.dist[a][b],mt.dur[a][b])))}
      var ord=solveOrder(cost,n,S.round);
      S.dests=ord.map(function(i){return S.dests[i-1]});renderSel();
    }
    var seq=[S.origin].concat(S.dests);if(S.round)seq.push(S.origin);
    var rs=await Promise.all([getRoute('foot',seq),getRoute('car',seq)]);
    S.route={seq:seq,foot:rs[0],car:rs[1],approx:approx||rs[0].approx||rs[1].approx};
    drawPoints();showResult();fitRoute();
    setMsg(S.route.approx?'Không kết nối được máy chủ định tuyến nên số liệu là ước tính theo đường chim bay.':'',S.route.approx);
  }catch(e){setMsg('Không tính được lộ trình. Hãy kiểm tra kết nối mạng rồi thử lại.',true)}
  btn.classList.remove('busy');
}
function activeRoute(){return S.mode==='walk'?S.route.foot:S.route.car}
function summary(mode){
  var src=mode==='walk'?S.route.foot:S.route.car,d=0,t=0;
  src.legs.forEach(function(l){d+=l.distance;t+=legTime(mode,l.distance,l.duration)});
  return{d:d,t:t};
}
function legNames(){return S.route.seq.slice(1).map(function(p,i){return(S.round&&i===S.route.seq.length-2)?'điểm xuất phát':(p.name||p.label)})}
function showResult(){
  var R=S.route,src=activeRoute(),names=legNames(),o='';
  o+='<div class="nv-lb">Kết quả '+(R.approx?'<small>(ước tính)</small>':'')+'</div>';
  o+='<table class="nv-tb"><thead><tr><th>Phương tiện</th><th>Quãng đường</th><th>Thời gian</th></tr></thead><tbody>';
  Object.keys(MODES).forEach(function(k){var s=summary(k);o+='<tr data-m="'+k+'" class="'+(k===S.mode?'on':'')+'"><td>'+ic(MODES[k].icon)+' '+MODES[k].label+'</td><td>'+fmtD(s.d)+'</td><td>'+fmtT(s.t)+'</td></tr>'});
  o+='</tbody></table>';
  o+='<ol class="nv-legs">';
  src.legs.forEach(function(l,i){
    var from=i===0?S.origin.label:(R.seq[i].name||R.seq[i].label);
    o+='<li><div class="nv-lg"><b>'+esc(i===0?'Từ vị trí xuất phát':'Từ '+from)+' → '+esc(names[i])+'</b><span>'+fmtD(l.distance)+' · '+fmtT(legTime(S.mode,l.distance,l.duration))+'</span></div>';
    o+='<details><summary>Xem các bước đi</summary><ol class="nv-st">'+(l.steps||[]).filter(function(s,si){return !(si===0&&i>0&&s.maneuver.type==='depart')}).map(function(s){return '<li><span class="nv-ar" aria-hidden="true">'+arrowOf(s.maneuver.type,s.maneuver.modifier)+'</span><span>'+esc(viText(s,names[i]))+(s.distance>0?' <small>('+fmtD(s.distance)+')</small>':'')+'</span></li>'}).join('')+'</ol></details></li>';
  });
  o+='</ol>';
  o+='<div class="nv-acts"><button type="button" class="nv-go" id="nvNav">'+ic('fa-location-arrow')+' Bắt đầu điều hướng</button><button type="button" class="nv-b" id="nvSim">'+ic('fa-play')+' Xem thử (mô phỏng)</button><a class="nv-b" id="nvGm" target="_blank" rel="noopener" href="'+gmUrl()+'">'+ic('fa-up-right-from-square')+' Mở Google Maps</a><button type="button" class="nv-b" id="nvClear">'+ic('fa-trash')+' Xóa lộ trình</button></div>';
  var notes='Thời gian ước tính theo tốc độ trung bình nội đô, chưa tính tắc đường theo giờ thực.';
  if(S.mode==='bus')notes+=' Xe buýt: đã cộng thời gian đi bộ ra trạm và chờ xe; tuyến buýt thật xem qua Google Maps.';
  o+='<p class="nv-note">'+notes+'</p>';
  $('#nvOut').innerHTML=o;
  drawLine(src.geometry.coordinates,MODES[S.mode].color);
  $('#nvNav').onclick=function(){startNav(false)};$('#nvSim').onclick=function(){startNav(true)};
  $('#nvClear').onclick=clearAll;
}
$('#nvOut').addEventListener('click',function(e){var r=e.target.closest('tr[data-m]');if(!r)return;S.mode=r.dataset.m;renderModes();showResult()});
function fitRoute(){
  var c=activeRoute().geometry.coordinates,b=new maplibregl.LngLatBounds();c.forEach(function(p){b.extend(p)});
  var narrow=window.innerWidth<=860;
  map.fitBounds(b,{padding:narrow?{top:60,bottom:Math.round(window.innerHeight*.45),left:30,right:30}:{top:70,bottom:70,left:430,right:70},maxZoom:17,duration:900});
}
function gmUrl(){
  var R=S.route;if(!R)return '#';
  var o=S.origin.lat+','+S.origin.lng,seq=R.seq,dest,wp;
  if(S.mode==='bus'){dest=seq[1];wp=[]}
  else{dest=seq[seq.length-1];wp=seq.slice(1,seq.length-1).slice(0,9)}
  var u='https://www.google.com/maps/dir/?api=1&origin='+encodeURIComponent(o)+'&destination='+encodeURIComponent(dest.lat+','+dest.lng)+'&travelmode='+MODES[S.mode].gm;
  if(wp.length)u+='&waypoints='+encodeURIComponent(wp.map(function(p){return p.lat+','+p.lng}).join('|'));
  return u;
}
function clearAll(){
  stopNav(true);S.route=null;drawLine(null);$('#nvOut').innerHTML='';setMsg('');drawPoints();
}

/* ---------- Điều hướng ---------- */
var NAV=null;
function speak(t){
  if(!NAV||!NAV.voice||!window.speechSynthesis)return;
  try{speechSynthesis.cancel();var u=new SpeechSynthesisUtterance(t);u.lang='vi-VN';u.rate=1;speechSynthesis.speak(u)}catch(e){}
}
function meEl(){var e=el('div','nv-me','<i></i>');return e}
function startNav(sim){
  if(!S.route)return;
  var route=activeRoute(),names=legNames();
  NAV={ns:buildNav(route,names),names:names,seq:S.route.seq,leg:0,sim:!!sim,voice:true,follow:true,said:{},off:0,lastRe:0,watch:null,timer:null,total:summary(S.mode),mode:S.mode,wl:null,done:false};
  panel.hidden=true;fab.hidden=true;banner.hidden=false;S.nav=true;
  $('#nvVoice').setAttribute('aria-pressed','true');$('#nvVoice').innerHTML=ic('fa-volume-high');
  $('#nvFollow').setAttribute('aria-pressed','true');
  if(!meMk){meMk=new maplibregl.Marker({element:meEl(),anchor:'center'})}
  if(sim){simulate()}
  else{
    if(!navigator.geolocation){banner.hidden=true;S.nav=null;NAV=null;panel.hidden=false;setMsg('Thiết bị này không hỗ trợ GPS. Hãy dùng "Mở Google Maps" hoặc "Xem thử".',true);return}
    NAV.watch=navigator.geolocation.watchPosition(function(p){onFix({lng:p.coords.longitude,lat:p.coords.latitude,acc:p.coords.accuracy,hd:(typeof p.coords.heading==='number'&&!isNaN(p.coords.heading)&&p.coords.speed>1)?p.coords.heading:null})},function(e){$('#nvBd').textContent='';$('#nvBt').textContent=gpsErr(e)},{enableHighAccuracy:true,maximumAge:1000,timeout:20000});
  }
  try{if(navigator.wakeLock)navigator.wakeLock.request('screen').then(function(l){if(NAV)NAV.wl=l;else l.release()}).catch(function(){})}catch(e){}
  $('#nvBd').textContent='Đang chờ tín hiệu GPS…';$('#nvBt').textContent='';$('#nvArrow').textContent='↑';
  speak('Bắt đầu điều hướng');
}
function stopNav(silent){
  if(!NAV){banner.hidden=true;return}
  if(NAV.watch!=null&&navigator.geolocation)navigator.geolocation.clearWatch(NAV.watch);
  if(NAV.timer)clearInterval(NAV.timer);
  try{if(NAV.wl)NAV.wl.release()}catch(e){}
  try{if(window.speechSynthesis)speechSynthesis.cancel()}catch(e){}
  if(meMk)meMk.remove();
  NAV=null;S.nav=null;banner.hidden=true;
  if(!silent){panel.hidden=false;renderList()}else fab.hidden=false;
}
function onFix(pos){
  if(!NAV||NAV.done)return;
  if(meMk){meMk.setLngLat([pos.lng,pos.lat]);if(!meMk._map)meMk.addTo(map)}
  var u=navUpdate(NAV.ns,[pos.lng,pos.lat]),st=NAV.ns.steps[u.next];
  if(NAV.follow){map.easeTo({center:[pos.lng,pos.lat],zoom:Math.max(map.getZoom(),16.5),bearing:pos.hd!=null?pos.hd:map.getBearing(),duration:700})}
  /* đến điểm đích của chặng hiện tại */
  var tgt=NAV.seq[NAV.ns.steps[u.next].leg+1]||NAV.seq[NAV.seq.length-1];
  var lastLeg=NAV.ns.steps[NAV.ns.steps.length-1].leg;
  if(u.rem<35||(tgt&&hav([pos.lng,pos.lat],[tgt.lng,tgt.lat])<30&&st.leg===lastLeg&&u.rem<60)){
    NAV.done=true;$('#nvArrow').textContent='⚑';$('#nvBd').textContent='Bạn đã đến nơi';$('#nvBt').textContent=NAV.names[lastLeg]||'';$('#nvRem').textContent='';
    speak('Bạn đã đến '+(NAV.names[lastLeg]||'đích'));setTimeout(function(){if(NAV&&NAV.done)stopNav(false)},6000);return;
  }
  /* lạc tuyến -> tính lại */
  if(u.off>70&&pos.acc!=null&&pos.acc<80)NAV.off++;else NAV.off=0;
  if(NAV.off>=3&&Date.now()-NAV.lastRe>15000&&!NAV.sim){NAV.lastRe=Date.now();NAV.off=0;reroute(pos,st.leg);return}
  var cur=st.leg,ahead=u.dNext;
  $('#nvArrow').textContent=arrowOf(st.type,st.mod);
  $('#nvBd').textContent=(st.arrive?'Còn ':'Sau ')+fmtD(ahead);
  $('#nvBt').textContent=st.t;
  var ratio=NAV.ns.poly.len?u.rem/NAV.ns.poly.len:0;
  $('#nvRem').textContent='Còn '+fmtD(u.rem)+' · '+fmtT(NAV.total.t*ratio);
  var k=u.next;
  if(ahead<=150&&!NAV.said['a'+k]){NAV.said['a'+k]=1;speak('Sau '+(Math.round(ahead/10)*10)+' mét, '+st.t)}
  if(ahead<=30&&!NAV.said['b'+k]){NAV.said['b'+k]=1;speak(st.t)}
}
function reroute(pos,legIdx){
  var rest=NAV.seq.slice(legIdx+1);if(!rest.length)return;
  var pts=[{lng:pos.lng,lat:pos.lat}].concat(rest),prof=MODES[NAV.mode].prof;
  $('#nvBd').textContent='Đang tính lại đường…';$('#nvBt').textContent='';
  getRoute(prof,pts).then(function(r){
    if(!NAV)return;
    var names=NAV.names.slice(legIdx);
    NAV.ns=buildNav(r,names);NAV.seq=[{lng:pos.lng,lat:pos.lat}].concat(rest);NAV.names=names;NAV.said={};
    drawLine(r.geometry.coordinates,MODES[NAV.mode].color);speak('Đã tính lại đường');
  }).catch(function(){$('#nvBt').textContent='Không tính lại được đường, hãy kiểm tra mạng.'});
}
function simulate(){
  var poly=NAV.ns.poly,s=0,c=poly.c,i=0,speed=45;
  NAV.timer=setInterval(function(){
    if(!NAV){return}
    s+=speed;if(s>poly.len)s=poly.len;
    while(i<c.length-2&&poly.cum[i+1]<s)i++;
    var seg=poly.cum[i+1]-poly.cum[i],t=seg?(s-poly.cum[i])/seg:0,a=c[i],b=c[i+1]||c[i];
    var p=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],hd=Math.atan2((b[0]-a[0])*Math.cos(a[1]*Math.PI/180),b[1]-a[1])*180/Math.PI;
    onFix({lng:p[0],lat:p[1],acc:5,hd:(hd+360)%360});
    if(s>=poly.len){clearInterval(NAV&&NAV.timer)}
  },900);
}
$('#nvStop').onclick=function(){stopNav(false)};
$('#nvVoice').onclick=function(){if(!NAV)return;NAV.voice=!NAV.voice;this.setAttribute('aria-pressed',String(NAV.voice));this.innerHTML=ic(NAV.voice?'fa-volume-high':'fa-volume-xmark');if(!NAV.voice&&window.speechSynthesis)speechSynthesis.cancel()};
$('#nvFollow').onclick=function(){if(!NAV)return;NAV.follow=!NAV.follow;this.setAttribute('aria-pressed',String(NAV.follow))};
map.on('dragstart',function(e){if(NAV&&NAV.follow&&e.originalEvent){NAV.follow=false;$('#nvFollow').setAttribute('aria-pressed','false')}});

/* khởi tạo */
renderModes();renderSel();
var tries=0,lastN=0,pt=setInterval(function(){var n=placeList().length;if(n!==lastN){lastN=n;if(!panel.hidden)renderList()}if(++tries>60)clearInterval(pt)},1500);
})();
