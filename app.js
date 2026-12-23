const DB_KEY="frdors-prototype-v1";
const fresh=()=>({incidents:[],radio:[],units:[]});
let state=load();
function load(){try{return {...fresh(),...JSON.parse(localStorage.getItem(DB_KEY)||"{}")}}catch{return fresh()}}
function save(){try{localStorage.setItem(DB_KEY,JSON.stringify(state));render();return true}catch(e){toast("บันทึกไม่สำเร็จ พื้นที่จัดเก็บอาจเต็ม");return false}}
function uid(){return "LOCAL-"+Date.now().toString(36).toUpperCase()+"-"+Math.random().toString(36).slice(2,6).toUpperCase()}
function stamp(){return new Date().toLocaleString("th-TH",{dateStyle:"medium",timeStyle:"short"})}
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function toast(s){const t=document.querySelector("#toast");t.textContent=s;t.classList.add("show");clearTimeout(toast.timer);toast.timer=setTimeout(()=>t.classList.remove("show"),2600)}
function show(view){document.querySelectorAll(".view").forEach(e=>e.classList.toggle("hidden",e.id!==view));document.querySelectorAll(".tab").forEach(e=>e.classList.toggle("active",e.dataset.view===view));window.scrollTo({top:0,behavior:"smooth"})}
document.querySelectorAll(".tab").forEach(b=>b.addEventListener("click",()=>show(b.dataset.view)));
document.querySelectorAll("[data-goto]").forEach(b=>b.addEventListener("click",()=>show(b.dataset.goto)));
document.querySelector("#incidentForm").addEventListener("submit",e=>{e.preventDefault();const f=new FormData(e.currentTarget);state.incidents.unshift({id:uid(),type:f.get("type"),location:f.get("location").trim(),details:f.get("details").trim(),reporter:f.get("reporter").trim(),createdAt:new Date().toISOString(),displayTime:stamp(),syncStatus:"LOCAL ONLY"});if(save()){e.currentTarget.reset();toast("บันทึกในเครื่องแล้ว — ยังไม่ซิงก์");}});
document.querySelector("#radioForm").addEventListener("submit",e=>{e.preventDefault();const f=new FormData(e.currentTarget);state.radio.unshift({id:uid(),channel:f.get("channel").trim(),sender:f.get("sender").trim(),recipient:f.get("recipient").trim(),message:f.get("message").trim(),createdAt:new Date().toISOString(),displayTime:stamp(),syncStatus:"LOCAL ONLY"});if(save()){e.currentTarget.reset();toast("บันทึกวิทยุในเครื่องแล้ว");}});
document.querySelector("#unitForm").addEventListener("submit",e=>{e.preventDefault();const f=new FormData(e.currentTarget);const name=f.get("name").trim();const existing=state.units.find(x=>x.name.toLowerCase()===name.toLowerCase());if(existing){existing.status=f.get("status");existing.note=f.get("note").trim();existing.displayTime=stamp();existing.createdAt=new Date().toISOString()}else state.units.unshift({id:uid(),name,status:f.get("status"),note:f.get("note").trim(),createdAt:new Date().toISOString(),displayTime:stamp()});if(save()){e.currentTarget.reset();toast("ปรับปรุงสถานะหน่วยแล้ว");}});
function listRecords(items,kind){if(!items.length)return '<div class="empty">ยังไม่มีรายการ</div>';return items.map(x=>{let title="",body="",sub="";if(kind==="incident"){title=x.type;sub=x.id;body=`<b>สถานที่:</b> ${esc(x.location)}${x.details?`<br><b>รายละเอียด:</b> ${esc(x.details)}`:""}${x.reporter?`<br><b>ผู้บันทึก:</b> ${esc(x.reporter)}`:""}`}if(kind==="radio"){title=`${x.channel} · ${x.sender}`;sub=x.id;body=`<b>ผู้รับ:</b> ${esc(x.recipient||"ไม่ระบุ")}<br>${esc(x.message)}`}if(kind==="unit"){title=x.name;sub=x.id;body=`<b>สถานะ:</b> ${esc(x.status)}${x.note?`<br>${esc(x.note)}`:""}`}return `<article class="record"><div class="recordtop"><b>${esc(title)}</b><span class="tag">${kind==="unit"?esc(x.status):"LOCAL"}</span></div><small>${esc(x.displayTime||"เวลาไม่ระบุ")} · ${esc(sub)}</small><p>${body}</p></article>`}).join("")}
function render(){document.querySelector("#incidentCount").textContent=state.incidents.length;document.querySelector("#radioCount").textContent=state.radio.length;document.querySelector("#unitCount").textContent=state.units.length;document.querySelector("#incidentList").innerHTML=listRecords(state.incidents,"incident");document.querySelector("#radioList").innerHTML=listRecords(state.radio,"radio");document.querySelector("#unitList").innerHTML=listRecords(state.units,"unit");document.querySelector("#recentIncidents").innerHTML=state.incidents.length?listRecords(state.incidents.slice(0,3),"incident"):'<div class="empty">ยังไม่มีรายการ — สร้างเหตุทดสอบได้จากเมนูรับแจ้งเหตุ</div>';document.querySelector("#storageStatus").textContent=`จัดเก็บในเบราว์เซอร์เครื่องนี้ · ${state.incidents.length+state.radio.length+state.units.length} รายการ · ยังไม่ซิงก์`;}
document.querySelector("#exportBtn").addEventListener("click",()=>{const payload={app:"FR-DORS",formatVersion:1,exportedAt:new Date().toISOString(),warning:"PROTOTYPE DATA ONLY — NOT FOR REAL INCIDENTS",...state};const blob=new Blob([JSON.stringify(payload,null,2)],{type:"application/json"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=`fr-dors-test-backup-${new Date().toISOString().slice(0,10)}.json`;document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(url);toast("สร้างไฟล์สำรองแล้ว ตรวจสอบตำแหน่งดาวน์โหลด")});

document.querySelector("#importBtn").addEventListener("click",()=>{
  document.querySelector("#importFile").click();
});

document.querySelector("#importFile").addEventListener("change",async e=>{
  const input=e.currentTarget;
  const file=input.files?.[0];
  if(!file)return;

  try{
    if(file.size===0||file.size>10*1024*1024){
      throw new Error("ไฟล์ว่างหรือมีขนาดเกิน 10 MB");
    }

    const payload=JSON.parse(await file.text());

    if(!payload||typeof payload!=="object"||Array.isArray(payload)){
      throw new Error("รูปแบบ JSON ไม่ถูกต้อง");
    }

    if(payload.app!=="FR-DORS"||payload.formatVersion!==1){
      throw new Error("ไม่ใช่ไฟล์สำรอง FR-DORS เวอร์ชัน 1");
    }

    const groups=["incidents","radio","units"];
    for(const key of groups){
      if(!Array.isArray(payload[key])){
        throw new Error("ข้อมูลกลุ่ม "+key+" ไม่ถูกต้อง");
      }
    }

    const valid=(x,fields)=>
      x!==null&&typeof x==="object"&&!Array.isArray(x)&&
      typeof x.id==="string"&&x.id.length>0&&
      typeof x.createdAt==="string"&&
      fields.every(k=>typeof x[k]==="string");

    if(!payload.incidents.every(x=>valid(x,[
      "type","location","details","reporter"
    ])))throw new Error("รายการรับแจ้งเหตุไม่ถูกต้อง");

    if(!payload.radio.every(x=>valid(x,[
      "channel","sender","recipient","message"
    ])))throw new Error("รายการบันทึกวิทยุไม่ถูกต้อง");

    if(!payload.units.every(x=>valid(x,[
      "name","status","note"
    ])))throw new Error("รายการสถานะหน่วยไม่ถูกต้อง");

    const incoming={
      incidents:payload.incidents,
      radio:payload.radio,
      units:payload.units
    };

    const count=x=>x.incidents.length+x.radio.length+x.units.length;
    const currentTotal=count(state);
    const incomingTotal=count(incoming);

    if(!confirm(
      "ไฟล์ผ่านการตรวจสอบเบื้องต้น\n\n"+
      "รับแจ้งเหตุ: "+incoming.incidents.length+"\n"+
      "บันทึกวิทยุ: "+incoming.radio.length+"\n"+
      "สถานะหน่วย: "+incoming.units.length+"\n"+
      "รวม: "+incomingTotal+" รายการ\n\n"+
      "ข้อมูลปัจจุบัน: "+currentTotal+" รายการ\n\n"+
      "การดำเนินการนี้จะแทนที่ข้อมูลปัจจุบันทั้งหมด\n"+
      "โปรดส่งออกข้อมูลปัจจุบันเก็บไว้ก่อน\n\n"+
      "ยืนยันดำเนินการต่อหรือไม่?"
    ))return;

    const serialized=JSON.stringify(incoming);
    const oldValue=localStorage.getItem(DB_KEY);


    try {
      localStorage.setItem(DB_KEY, serialized);

      const check = JSON.parse(
        localStorage.getItem(DB_KEY) || "null"
      );

      if (
        !check ||
        !Array.isArray(check.incidents) ||
        !Array.isArray(check.radio) ||
        !Array.isArray(check.units)
      ) {
        throw new Error("ตรวจสอบข้อมูลหลังบันทึกไม่ผ่าน");
      }
    } catch (err) {
      try {
        if (oldValue === null) {
          localStorage.removeItem(DB_KEY);
        } else {
          localStorage.setItem(DB_KEY, oldValue);
        }
      } catch (rollbackError) {
        console.error("Restore rollback failed", rollbackError);
        alert(
          "คำเตือน: คืนข้อมูลเดิมอัตโนมัติไม่สำเร็จ " +
          "กรุณาอย่าปิดหรือรีเฟรชหน้านี้ และเก็บไฟล์สำรองไว้"
        );
      }

      throw new Error(
        "บันทึกไม่สำเร็จ โปรดตรวจข้อมูลและไฟล์สำรอง"
      );
    }

    state = incoming;
    render();
    toast("นำเข้าข้อมูลสำรองแล้ว");

  }catch(err){
    toast("นำเข้าไม่สำเร็จ: "+(err.message||"ไฟล์ไม่ถูกต้อง"));
  }finally{
    input.value="";
  }
});

document.querySelector("#clearBtn").addEventListener("click",()=>{if(confirm("ยืนยันลบข้อมูลทดสอบทั้งหมดที่บันทึกในเบราว์เซอร์นี้หรือไม่? การลบนี้ย้อนกลับไม่ได้")){state=fresh();save();toast("ล้างข้อมูลทดสอบแล้ว")}});
const net=document.querySelector("#net");function network(){net.textContent=navigator.onLine?"ออนไลน์ · LOCAL ONLY":"ออฟไลน์";net.style.color=navigator.onLine?"var(--green)":"var(--accent)"}window.addEventListener("online",network);window.addEventListener("offline",network);
if("serviceWorker" in navigator && location.protocol.startsWith("http"))navigator.serviceWorker.register("./sw.js").catch(()=>{});
render();network();
