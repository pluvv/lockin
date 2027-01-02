
/* Reference dashboard widgets: water, mood, forest, breathing, consistency and vision reminder. */
(()=>{
 const key="lockin-reference-widgets-v1";
 const day=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-")};
 const defaults=()=>({days:{},vision:""});
 let state=defaults();
 try{const saved=JSON.parse(localStorage.getItem(key)||"null");if(saved&&typeof saved==="object")state={...defaults(),...saved,days:saved.days&&typeof saved.days==="object"?saved.days:{}}}catch{}
 const todayState=()=>state.days[day()]||(state.days[day()]={water:0,mood:""});
 const persist=()=>{try{localStorage.setItem(key,JSON.stringify(state));return true}catch{toast("Could not save this widget. Browser storage may be full.");return false}};
 const water=$("#water-glasses"),count=$("#water-count"),message=$("#water-message");
 function renderWater(){const n=Math.max(0,Math.min(8,Number(todayState().water)||0));count.textContent=n+" of 8";water.innerHTML=Array.from({length:8},(_,i)=>'<button type="button" class="'+(i<n?"filled":"")+'" data-water="'+(i+1)+'" aria-label="Set water intake to '+(i+1)+' glasses" aria-pressed="'+(i<n)+'">◒</button>').join("");message.textContent=n===8?"Daily water goal reached. Nicely done.":n===0?"One glass at a time. You've got this.":(8-n)+" more "+((8-n)===1?"glass":"glasses")+" to reach your goal."}
 water.addEventListener("click",e=>{const b=e.target.closest("[data-water]");if(!b)return;todayState().water=Number(b.dataset.water);persist();renderWater()});
 const moodNames={great:"Feeling great. Keep that energy.",good:"Glad things feel good today.",okay:"An okay day is still a day.",low:"Take it gently. Small steps count.",rough:"Be kind to yourself. You don't have to solve everything today."};
 function renderMood(){const m=todayState().mood;$("#mood-options").querySelectorAll("button").forEach(b=>{const on=b.dataset.mood===m;b.classList.toggle("selected",on);b.setAttribute("aria-pressed",String(on))});$("#mood-message").textContent=moodNames[m]||"No pressure. Just notice how you feel."}
 $("#mood-options").addEventListener("click",e=>{const b=e.target.closest("[data-mood]");if(!b)return;todayState().mood=b.dataset.mood;persist();renderMood()});
 function renderForest(){let raw={};try{raw=JSON.parse(localStorage.getItem("lockin-v1")||"{}")}catch{}const done=Array.isArray(raw.tasks)?raw.tasks.filter(t=>t&&t.done).length:0;const xp=Math.max(0,Math.min(880,(Number(raw.xp)||0)+done*15));$("#forest-xp").textContent=xp+" XP";$("#forest-level").textContent="Level "+(1+Math.floor(xp/100))+", "+Math.max(0,880-xp)+" XP until Wildwood";$("#forest-progress-fill").style.width=(xp/880*100)+"%";$("#forest-progress-label").textContent=xp+" / 880 XP";$("#forest-today").textContent=todayState().mood?"You checked in today ✿":"Show up today 🌱";const scale=.82+Math.min(.25,xp/880*.25);$("#forest-art svg").style.transform="scale("+scale+")"}
 const grid=$("#consistency-grid");function renderConsistency(){let raw={};try{raw=JSON.parse(localStorage.getItem("lockin-v1")||"{}")}catch{}const done=new Set(Array.isArray(raw.habitDays)?raw.habitDays:[]);const now=new Date();now.setHours(12,0,0,0);now.setDate(now.getDate()-265);grid.innerHTML=Array.from({length:266},(_,i)=>{const d=new Date(now);d.setDate(now.getDate()+i);const k=[d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");return '<i class="'+(done.has(k)?"level-"+(1+(i%4)):"")+'" title="'+k+(done.has(k)?": completed":": no check-in")+'"></i>'}).join("")}
 $("#vision-note").value=state.vision||"";$("#vision-save").addEventListener("click",()=>{state.vision=$("#vision-note").value.trim().slice(0,120);if(persist())$("#vision-status").textContent=state.vision?"Your reminder is saved on this device.":"Keep your direction visible.";});
 let breathingTimer=null,breathingInterval=null,breathingEnd=0,phase=0,selectedDuration=60;
 const orb=$("#breathing-orb"),instruction=$("#breathing-instruction"),start=$("#breathe-start"),status=$("#breathe-status");
 const phases=[{name:"Breathe in",cls:"inhale",ms:4000},{name:"Breathe out",cls:"exhale",ms:6000}];
 function stopBreathing(done=false){clearTimeout(breathingTimer);clearInterval(breathingInterval);breathingTimer=null;breathingInterval=null;orb.classList.remove("inhale","exhale");instruction.textContent="Breathe in";start.textContent="Begin";if(done){status.textContent="Session complete. Take that calm with you.";toast("Breathing session complete.");}else status.textContent="A small pause can change the shape of your day."}
 function tickBreathing(){if(Date.now()>=breathingEnd){stopBreathing(true);return}const p=phases[phase%2];orb.classList.remove("inhale","exhale");orb.classList.add(p.cls);instruction.textContent=p.name;breathingTimer=setTimeout(()=>{phase++;tickBreathing()},p.ms)}
 $(".breathing-actions").addEventListener("click",e=>{const b=e.target.closest("[data-duration]");if(!b)return;selectedDuration=Number(b.dataset.duration);$(".breathing-actions").querySelectorAll("[data-duration]").forEach(x=>x.classList.toggle("active",x===b));});
 start.addEventListener("click",()=>{if(breathingInterval){stopBreathing();return}phase=0;breathingEnd=Date.now()+selectedDuration*1000;start.textContent="Stop";status.textContent="Follow the circle: breathe in as it grows, out as it softens.";tickBreathing();breathingInterval=setInterval(()=>{if(Date.now()>=breathingEnd)stopBreathing(true)},500)});
 renderWater();renderMood();renderForest();renderConsistency();
})();
