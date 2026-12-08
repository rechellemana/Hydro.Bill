// HydroBill - script.js
// All the logic: calculations, validation, saving history, graphs and animation.

// HELPERS: $ finds an element by id; peso formats money
const $=id=>document.getElementById(id);
const peso=n=>"₱"+n.toLocaleString("en-PH",{minimumFractionDigits:2,maximumFractionDigits:2});
// NAVIGATION: show the chosen tab and hide the others
function show(t){document.querySelectorAll("section").forEach(s=>s.classList.toggle("show",s.id===t));
document.querySelectorAll("#nav button").forEach(b=>b.classList.toggle("on",b.dataset.t===t));
if(t==="hist")renderHist();window.scrollTo(0,0)}
document.querySelectorAll("[data-t]").forEach(b=>b.onclick=()=>show(b.dataset.t));
$("month").value=new Date().toISOString().slice(0,7);

// living scene: bubbles and fish
const life=$("life");
for(let i=0;i<18;i++){const b=document.createElement("span"),s=8+Math.random()*26;b.className="bub";
b.style.cssText="left:"+Math.random()*100+"%;width:"+s+"px;height:"+s+"px;animation-duration:"+(10+Math.random()*12)+"s;animation-delay:-"+Math.random()*20+"s";life.appendChild(b)}
for(let i=0;i<5;i++){const f=document.createElement("div"),s=34+Math.random()*34;f.className="fish"+(i%2?" rl":"");
f.style.cssText="top:"+(18+Math.random()*50)+"%;animation-duration:"+(32+Math.random()*30)+"s;animation-delay:-"+Math.random()*40+"s";
f.innerHTML='<svg width="'+s+'" viewBox="0 0 40 20"><path d="M2 10C10 0 24 0 30 10C24 20 10 20 2 10ZM29 10L40 2V18Z" fill="rgba(255,175,145,.6)"/><circle cx="9" cy="8.5" r="1.4" fill="#08334d"/></svg>';life.appendChild(f)}
// ripples on every tap
document.addEventListener("pointerdown",e=>{[0,180].forEach(d=>{const r=document.createElement("span");r.className="rip";r.style.left=e.clientX+"px";r.style.top=e.clientY+"px";r.style.animationDelay=d+"ms";document.body.appendChild(r);setTimeout(()=>r.remove(),1500)})});
// water level rises with usage
function setLevel(pct,text){$("level").style.setProperty("--lvl",Math.min(9+pct,60)+"%");$("gauge").textContent=text}
function countUp(el,to,fmt){const t0=performance.now();(function f(t){const k=Math.min((t-t0)/800,1);el.textContent=fmt(to*(1-Math.pow(1-k,3)));if(k<1)requestAnimationFrame(f)})(t0)}

// STATE AND GRAPH: last saved result, last estimate, and the usage-versus-bill graph
let last=null,prevEst=null;
// Read the rate fields
function rates(){const g=k=>parseFloat($(k).value)||0;return{rmin:g("rmin"),r1:g("r1"),r2:g("r2"),r3:g("r3"),env:g("env"),tax:g("tax")}}
// Bill for any usage: minimum charge, tiered rates, environmental fee, then tax
function billFor(u,R){const t1=Math.min(Math.max(u-10,0),10),t2=Math.min(Math.max(u-20,0),10),t3=Math.max(u-30,0),s=R.rmin+t1*R.r1+t2*R.r2+t3*R.r3;return(s+s*R.env/100)*(1+R.tax/100)}
// Draw the usage-versus-bill line graph (SVG) and update it as you type
function drawCurve(){
 const el=$("curve"),R=rates(),p=parseFloat($("prev").value),c=parseFloat($("curr").value),
 use=isFinite(p)&&isFinite(c)&&p>=0&&c>=p?c-p:null,
 xm=Math.max(50,Math.ceil((use||0)*1.25/10)*10),
 G=prevEst&&JSON.stringify(prevEst.R)!==JSON.stringify(R)?prevEst.R:null,
 ym=(Math.max(billFor(xm,R),G?billFor(xm,G):0)*1.1)||1,
 W=640,H=300,l=64,r=16,t=26,b=44,
 X=u=>l+u/xm*(W-l-r),Y=v=>H-b-v/ym*(H-t-b),
 path=f=>{let s="";for(let u=0;u<=xm;u+=.5)s+=(u?"L":"M")+X(u).toFixed(1)+" "+Y(f(u)).toFixed(1);return s},
 tx="style='fill:var(--mute);font-size:11px'";
 let s='<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Line graph of the estimated bill against water used" style="width:100%;min-width:440px;height:auto;display:block">';
 [[0,10,"Minimum"],[10,20,"11–20 m³"],[20,30,"21–30 m³"],[30,xm,"Above 30"]].forEach((q,i)=>{if(q[0]>=xm)return;const e=Math.min(q[1],xm);
  s+='<rect x="'+X(q[0])+'" y="'+t+'" width="'+(X(e)-X(q[0]))+'" height="'+(H-t-b)+'" fill="rgba(110,200,240,'+(i%2?.14:.05)+')"/><text x="'+(X(q[0])+X(e))/2+'" y="'+(t-9)+'" text-anchor="middle" '+tx+'>'+q[2]+'</text>'});
 for(let i=0;i<=4;i++){const v=ym*i/4;s+='<line x1="'+l+'" x2="'+(W-r)+'" y1="'+Y(v)+'" y2="'+Y(v)+'" style="stroke:var(--line)"/><text x="'+(l-8)+'" y="'+(Y(v)+4)+'" text-anchor="end" '+tx+'>₱'+Math.round(v).toLocaleString()+'</text>'}
 for(let u=0;u<=xm;u+=10)s+='<text x="'+X(u)+'" y="'+(H-b+16)+'" text-anchor="middle" '+tx+'>'+u+'</text>';
 s+='<text x="'+(l+(W-l-r)/2)+'" y="'+(H-6)+'" text-anchor="middle" '+tx+'>Water used (m³)</text>';
 if(G)s+='<path d="'+path(u=>billFor(u,G))+'" fill="none" stroke-dasharray="6 5" stroke-width="2.5" style="stroke:var(--mute)"/>';
 s+='<path d="'+path(u=>billFor(u,R))+'" fill="none" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" style="stroke:var(--hi)"/>';
 if(use!==null&&use<=xm){const bv=billFor(use,R),x=X(use),y=Y(bv),end=x>W-190;
  s+='<line x1="'+x+'" x2="'+x+'" y1="'+y+'" y2="'+(H-b)+'" stroke="#ff9b85" stroke-dasharray="3 4"/><circle cx="'+x+'" cy="'+y+'" r="7" fill="#ff9b85" stroke="#fff" stroke-width="2"/><text x="'+(end?x-12:x+12)+'" y="'+(y-10)+'" text-anchor="'+(end?"end":"start")+'" style="fill:var(--ink);font-size:12px;font-weight:600">'+(+use.toFixed(2))+' m³ → '+peso(bv)+'</text>'}
 el.innerHTML=s+'</svg>';
 $("curvenote").textContent=(use===null?"Enter your readings to see where you land on the curve. ":"The line shows how the bill climbs as usage moves into higher tiers. Your reading is the coral dot. ")+(G?"The dashed line is the rates from your last estimate. ":"")+"Edit any rate above and watch the line change.";
}
["prev","curr","rmin","r1","r2","r3","env","tax"].forEach(k=>$(k).addEventListener("input",drawCurve));
$("resetb").addEventListener("click",()=>setTimeout(drawCurve));
drawCurve();
// HISTORY STORAGE: saved in the browser (localStorage), never on a server
function loadH(){try{return JSON.parse(localStorage.getItem("aquatrack-history")||"[]")}catch(e){return[]}}
function saveH(a){try{localStorage.setItem("aquatrack-history",JSON.stringify(a));return true}catch(e){return false}}

// FUNCTION 1 - calculate the bill: validate readings, apply tiers, compare with the last estimate, offer to save
function calcBill(){
 const err=$("err"),out=$("out");err.style.display="none";out.style.display="none";
 const p=parseFloat($("prev").value),c=parseFloat($("curr").value);
 if(!isFinite(p)||!isFinite(c)||p<0||c<0||c<p||!$("month").value){
  err.textContent="Check your readings: enter a billing month, and make sure the current reading is not lower than the previous reading.";
  err.style.display="block";$("curr").focus();return}
 const g=k=>parseFloat($(k).value)||0;
 const use=+(c-p).toFixed(2);
 const t1=Math.min(Math.max(use-10,0),10),t2=Math.min(Math.max(use-20,0),10),t3=Math.max(use-30,0);
 const rows=[["Minimum charge (first 10 m³)",g("rmin")],["11–20 m³: "+t1.toFixed(2)+" m³ × "+peso(g("r1")),t1*g("r1")],["21–30 m³: "+t2.toFixed(2)+" m³ × "+peso(g("r2")),t2*g("r2")],["Above 30 m³: "+t3.toFixed(2)+" m³ × "+peso(g("r3")),t3*g("r3")]];
 const sub=rows.reduce((s,r)=>s+r[1],0),env=sub*g("env")/100,tax=(sub+env)*g("tax")/100,total=sub+env+tax;
 rows.push(["Water charge subtotal",sub],["Environmental fee ("+g("env")+"%)",env],["Tax ("+g("tax")+"%)",tax]);
 last={month:$("month").value,type:$("ctype").value,usage:use,bill:+total.toFixed(2)};
 const R=rates(),marg=(use<20?R.r1:use<30?R.r2:R.r3)*(1+R.env/100)*(1+R.tax/100);
 let cmp;
 if(!prevEst){cmp='This is your first estimate. Change the readings or a rate and estimate again to see exactly what changed.'}
 else{const dt=total-prevEst.total,du=+(use-prevEst.use).toFixed(2),why=[],nm={rmin:'minimum charge',r1:'11–20 m³ rate',r2:'21–30 m³ rate',r3:'above-30 m³ rate',env:'environmental fee',tax:'tax'};
  if(du)why.push('usage '+(du>0?'rose':'fell')+' by '+Math.abs(du)+' m³');
  Object.keys(nm).forEach(k=>{if(R[k]!==prevEst.R[k])why.push(nm[k]+' changed from '+prevEst.R[k]+' to '+R[k])});
  cmp=Math.abs(dt)<.005?'Same as your last estimate'+(why.length?', even though '+why.join('; '):'')+'.':'<b class="'+(dt>0?'up':'dn')+'">'+peso(Math.abs(dt))+(dt>0?' higher':' lower')+'</b> than your last estimate ('+peso(prevEst.total)+')'+(why.length?', because '+why.join('; '):'')+'.'}
 cmp+=use<10?' Usage up to 10 m³ is covered by the minimum charge, so extra water adds nothing until you pass 10 m³.':' Each extra m³ you use now adds about '+peso(marg)+' to the bill.';
 const cmpHTML='<div class="cmp">'+cmp+'</div>';
 prevEst={use:use,total:total,R:R};drawCurve();
 out.innerHTML='<div>Estimated total</div><div class="big">'+peso(0)+'</div><p>Consumption: <b>'+use+' m³</b> ('+$("ctype").value+', '+$("month").value+')</p><div class="wrap"><table>'+rows.map(r=>"<tr><td>"+r[0]+"</td><td>"+peso(r[1])+"</td></tr>").join("")+'</table></div>'+cmpHTML+'<div class="row"><button class="pri" id="sv">Save to history</button><button id="nosv">Don’t save</button></div><p class="note" id="svmsg"></p>';
 out.style.display="block";countUp(out.querySelector(".big"),total,peso);
 setLevel(use*1.4,"Water level: "+use+" m³ this month");
 $("sv").onclick=()=>{const h=loadH();h.push(Object.assign({},last,{at:Date.now()}));h.sort((a,b)=>(b.at||0)-(a.at||0));
  $("svmsg").textContent=saveH(h.slice(0,12))?"Saved to your browser history.":"Couldn’t save in this browser.";$("sv").disabled=true};
 $("nosv").onclick=()=>{$("svmsg").textContent="Not saved."};
}
$("calc").onclick=calcBill;
$("resetb").onclick=()=>{$("prev").value="";$("curr").value="";$("err").style.display="none";$("out").style.display="none";setLevel(0,"Water level follows your usage")};

// FUNCTION 2 - daily usage in liters, with the option to send it to Hydro Bill
$("dcalc").onclick=()=>{
 const v=[1,2,3,4,5].map(i=>parseFloat($("d"+i).value));const e=$("derr"),o=$("dout");e.style.display="none";
 if(v.some(x=>!isFinite(x)||x<0)){e.textContent="Enter zero or a positive number in every field.";e.style.display="block";o.style.display="none";return}
 const L=v[0]*9+v[1]*6+v[2]*6+v[3]*50+v[4]*12,m3=+(L*30/1000).toFixed(2);
 o.innerHTML='<div>Estimated daily use</div><div class="big"><span id="ln">0</span> liters per day</div><p>About '+m3+' m³ over 30 days.</p><div class="row"><button class="pri" id="usebill">Use in Hydro Bill</button><button id="nouse">Not now</button></div>';
 o.style.display="block";countUp($("ln"),L,n=>Math.round(n).toLocaleString());
 setLevel(L/12,"Water level: "+Math.round(L)+" L today");
 $("usebill").onclick=()=>{$("prev").value=0;$("curr").value=m3;show("bill");calcBill()};
 $("nouse").onclick=()=>{o.style.display="none"};
};

// FUNCTION 3 - bar graph and table of saved history; clearing asks for confirmation
let metric="usage";
function drawChart(h){
 const el=$("chart");
 if(!h.length){el.innerHTML='<p class="note">Your bar graph will appear here once you save a month.</p>';return}
 const d=h.slice().reverse(),max=Math.max(...d.map(x=>x[metric]))||1;
 el.innerHTML='<div class="bars">'+d.map((x,i)=>{const v=x[metric],lab=metric==="usage"?v+" m³":peso(v),mo0=new Date(x.month+"-01").toLocaleDateString("en",{month:"short",year:"2-digit",timeZone:"UTC"});const k=d.slice(0,i+1).filter(y=>y.month===x.month).length,mo=d.filter(y=>y.month===x.month).length>1?mo0+" #"+k:mo0;
  return '<div class="col" title="'+x.month+": "+lab+'"><span class="val">'+lab+'</span><div class="bar'+(i===d.length-1?" cur":"")+'" style="--h:'+Math.max(v/max,.03).toFixed(3)+';animation-delay:'+i*70+'ms"></div><span class="mo">'+mo+'</span></div>'}).join("")+'</div>';
}
function pick(m){metric=m;$("mu").classList.toggle("pri",m==="usage");$("mb").classList.toggle("pri",m==="bill");drawChart(loadH().slice(0,12))}
$("mu").onclick=()=>pick("usage");$("mb").onclick=()=>pick("bill");
function renderHist(){
 const h=loadH().slice(0,12),el=$("htable");$("hconf").style.display="none";drawChart(h);
 el.innerHTML=h.length?'<table><tr><th>Month</th><th>Usage</th><th>Estimated bill</th></tr>'+h.map(x=>"<tr><td>"+x.month+" ("+x.type+")</td><td>"+x.usage+" m³</td><td>"+peso(x.bill)+"</td></tr>").join("")+"</table>":'<p>No saved months yet. Estimate a bill and choose Save to history.</p>';
}
$("hclear").onclick=()=>{$("hconf").style.display="block"};
$("hno").onclick=()=>{$("hconf").style.display="none"};
$("hyes").onclick=()=>{try{localStorage.removeItem("aquatrack-history")}catch(e){}renderHist()};
