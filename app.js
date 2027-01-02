const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const today=()=>{const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};

const blank=()=>({profile:{name:"Player one",friend:"Your friend",focus:"",intention:""},tasks:[],schedule:[],rating:70,note:"",reviews:{},habit:"",why:"",habitDays:[],xp:0,streak:0,lastDone:"",friend:null,friendDailyRatings:{},partnerReview:null,assessmentTarget:null,chessLevel:1,chessCompleted:[]});
function normalizeData(raw){const base=blank(),src=raw&&typeof raw==="object"&&!Array.isArray(raw)?raw:{};const clean={...base,...src};clean.profile={...base.profile,...(src.profile&&typeof src.profile==="object"?src.profile:{})};for(const k of ["name","friend","focus","intention"])clean.profile[k]=String(clean.profile[k]??base.profile[k]).slice(0,120);clean.schedule=Array.isArray(src.schedule)?src.schedule.filter(x=>x&&typeof x==="object"&&/^([01]?\\d|2[0-3]):[0-5]\\d$/.test(String(x.start||""))&&/^([01]?\\d|2[0-3]):[0-5]\\d$/.test(String(x.end||""))).slice(0,80).map((x,i)=>({id:Number(x.id)||Date.now()+i,start:String(x.start),end:String(x.end),title:String(x.title||"Activity").slice(0,140),done:!!x.done})):[];clean.tasks=Array.isArray(src.tasks)?src.tasks.filter(t=>t&&typeof t==="object"&&!Array.isArray(t)&&String(t.title||"").trim()).slice(0,500).map((t,i)=>({id:Number.isFinite(Number(t.id))?Number(t.id):Date.now()+i,title:String(t.title).slice(0,180),category:String(t.category||"General").slice(0,40),time:String(t.time||"").slice(0,40),priority:["Important","Normal","Flexible"].includes(t.priority)?t.priority:"Normal",done:!!t.done,...(typeof t.photo==="string"&&t.photo.startsWith("data:image/")&&t.photo.length<450000?{photo:t.photo}:{})})):[];clean.rating=Math.max(0,Math.min(100,Number.isFinite(Number(src.rating))?Number(src.rating):70));clean.note=String(src.note||"").slice(0,5000);clean.reviews=src.reviews&&typeof src.reviews==="object"&&!Array.isArray(src.reviews)?src.reviews:{};clean.habit=String(src.habit||"").slice(0,180);clean.why=String(src.why||"").slice(0,1000);clean.habitDays=Array.isArray(src.habitDays)?[...new Set(src.habitDays.filter(d=>typeof d==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(d)))].slice(-2000):[];clean.xp=Math.max(0,Math.floor(Number(src.xp)||0));clean.streak=Math.max(0,Math.floor(Number(src.streak)||0));clean.lastDone=typeof src.lastDone==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(src.lastDone)?src.lastDone:"";clean.chessLevel=Math.max(1,Math.min(100,Math.floor(Number(src.chessLevel)||1)));clean.chessCompleted=Array.isArray(src.chessCompleted)?[...new Set(src.chessCompleted.map(Number).filter(n=>Number.isInteger(n)&&n>=1&&n<=100))].sort((a,b)=>a-b):[];clean.friendDailyRatings=src.friendDailyRatings&&typeof src.friendDailyRatings==="object"?src.friendDailyRatings:{};return clean}
let battlePlayers=[];let data=load();function load(){try{return normalizeData(JSON.parse(localStorage.getItem("lockin-v1")||"{}"))}catch{return blank()}}function save(){try{localStorage.setItem("lockin-v1",JSON.stringify(data));window.LockinCloud?.markLocal();render();window.LockinCloud?.schedule();return true}catch(err){console.error("Lockin could not save local data",err);toast(err?.name==="QuotaExceededError"?"Browser storage is full. Remove a photo or export your data, then try again.":"Could not save your changes. Check browser storage settings.");return false}}
function esc(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function score(){let t=data.tasks,done=t.filter(x=>x.done).length;return t.length?Math.round(done/t.length*85+Math.min(15,data.habitDays.includes(today())?15:0)):data.habitDays.includes(today())?15:0}
function toast(s){let e=$("#toast");e.textContent=s;e.classList.add("show");setTimeout(()=>e.classList.remove("show"),1900)}
function renderTasks(target){let list=data.tasks;$(target).innerHTML=list.length?list.map(t=>'<div class="task-item '+(t.done?'done':'')+'"><input class="task-check" type="checkbox" data-task="'+t.id+'" '+(t.done?'checked':'')+'><div class="task-info"><b>'+esc(t.title)+'</b><small>'+esc(t.category)+' · '+esc(t.priority)+' priority</small>'+(t.photo?'<div class="task-photo-wrap"><img class="task-photo-thumb" src="'+esc(t.photo)+'" alt="Photo attached to '+esc(t.title)+'"><button class="text-button remove-task-photo" data-remove-photo="'+t.id+'">Remove photo</button></div>':'')+'</div><span class="tag">'+esc(t.category.toUpperCase())+'</span><span class="task-time">'+(t.time||"Anytime")+'</span><button class="delete-task" data-delete="'+t.id+'" aria-label="Delete task">×</button></div>').join(""):'<div class="empty-state">Nothing planned yet. Add one small win to get started.</div>'}
window.LockinApplyCloudData=cloudData=>{data=normalizeData(cloudData);render()};
function render(){let n=data.profile.name||"Player one",sc=score(),done=data.tasks.filter(t=>t.done).length;renderBattle();$("#side-name").textContent=n;$("#side-avatar").textContent=n[0].toUpperCase();$("#side-xp").textContent=data.xp;$("#side-level").textContent=1+Math.floor(data.xp/150);$("#greeting").textContent="2026 can rest now. 2027, nice and slow.";$("#date-label").textContent=new Date().toLocaleDateString(undefined,{weekday:"long",month:"long",day:"numeric"}).toUpperCase();$("#score-number").textContent=sc;$("#ring-number").textContent=sc;$("#score-ring").style.background="conic-gradient(var(--green) "+sc*3.6+"deg,#304034 0deg)";$("#score-bar").style.width=sc+"%";$("#score-caption").textContent=sc>=80?"Strong work. Keep your standards kind and consistent.":sc>=40?"Momentum is building. Finish one more thing.":"A fresh page. Start with one task.";$("#done-count").textContent=done;$("#total-count").textContent=data.tasks.length;$("#streak-count").textContent=data.streak;$("#habit-title").textContent=data.habit||"Learn something new, every day.";$("#habit-desc").textContent=data.why||"Explore a new idea, skill, experiment or perspective each day.";const habitWindow=Array.from({length:30},(_,i)=>{const d=new Date();d.setHours(12,0,0,0);d.setDate(d.getDate()-(29-i));return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")});const habitDone30=habitWindow.filter(day=>data.habitDays.includes(day)).length;const yearStart=new Date();yearStart.setHours(12,0,0,0);yearStart.setDate(yearStart.getDate()-364);const yearStartKey=yearStart.getFullYear()+"-"+String(yearStart.getMonth()+1).padStart(2,"0")+"-"+String(yearStart.getDate()).padStart(2,"0");const habitDone365=data.habitDays.filter(day=>day>=yearStartKey&&day<=today()).length;$("#challenge-day").textContent=habitDone30;$("#challenge-dots").innerHTML=habitWindow.map(day=>'<i class="'+(data.habitDays.includes(day)?"done":"")+'" title="'+day+'" aria-label="'+day+(data.habitDays.includes(day)?" completed":" not completed")+'"></i>').join("");renderTasks("#overview-tasks");renderTasks("#planner-tasks");renderSchedule();$("#planner-count").textContent=data.tasks.length+" tasks";$("#self-rating").value=data.rating;$("#rating-value").textContent=data.rating;$("#daily-note").value=data.note;$("#duel-you-name").textContent=n;$("#duel-you-avatar").textContent=n[0].toUpperCase();$("#duel-you-score").textContent=sc;$("#duel-you-bar").style.width=sc+"%";$("#duel-you-tasks").textContent=done+" of "+data.tasks.length+" tasks completed";let f=data.friend;if(f){$("#friend-name").textContent=f.name;$("#friend-score").textContent=f.score;$("#friend-bar").style.width=f.score+"%";$("#friend-tasks").textContent=f.done+" of "+f.total+" tasks completed";$("#friend-detail").textContent=f.name+" · "+f.done+"/"+f.total+" tasks · self-rating "+f.rating+"/100 · snapshot from "+new Date(f.exportedAt).toLocaleString()}else{$("#friend-name").textContent=data.profile.friend||"Your friend";$("#friend-score").textContent="—";$("#friend-bar").style.width="0%";$("#friend-tasks").textContent="Import their latest snapshot to compare."}$("#partner-review-status").textContent=data.partnerReview?data.partnerReview.name+" gave you "+data.partnerReview.marks+"/100 · "+data.partnerReview.feedback:"Your friend assessment will appear here after you import their marked file.";$("#friend-rating-date").textContent=new Date().toLocaleDateString(undefined,{weekday:"short",month:"short",day:"numeric"}).toUpperCase();$("#friend-day-rating-value").textContent=$("#friend-day-rating").value;$("#friend-day-rating-status").textContent="Connect to your live Duel room to load shared ratings.";$("#habit-input").value=data.habit;$("#habit-why").value=data.why;$("#challenge-big").textContent=habitDone365;$("#challenge-left").textContent=Math.max(0,365-habitDone365);$("#challenge-rate").textContent=Math.round(habitDone365/365*100)+"%";const yearWindow=Array.from({length:365},(_,i)=>{const d=new Date();d.setHours(12,0,0,0);d.setDate(d.getDate()-(364-i));return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")});const yearOffset=new Date(yearWindow[0]+"T12:00:00").getDay();$("#habit-calendar").innerHTML=Array.from({length:yearOffset},()=>'<span class="calendar-empty" aria-hidden="true"></span>').join("")+yearWindow.map(day=>'<span class="'+(data.habitDays.includes(day)?"done":"")+(day===today()?" today":"") +'" title="'+day+'" aria-label="'+day+(data.habitDays.includes(day)?" completed":" not completed")+'"></span>').join("");$("#profile-name").value=data.profile.name;$("#profile-friend").value=data.profile.friend;$("#profile-focus").value=data.profile.focus;$("#profile-intention").value=data.profile.intention;$("#profile-avatar").textContent=n[0].toUpperCase()}
function exportData(){let payload={app:"Lockin",kind:"snapshot",version:1,name:data.profile.name,score:score(),done:data.tasks.filter(t=>t.done).length,total:data.tasks.length,rating:data.rating,habit:data.habit,streak:data.streak,tasks:data.tasks.map(t=>({title:t.title,category:t.category,done:t.done})),exportedAt:new Date().toISOString()};let a=document.createElement("a"),url=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:"application/json"}));a.href=url;a.download="lockin-"+data.profile.name.toLowerCase().replace(/[^a-z0-9]+/g,"-")+"-"+today()+".json";a.click();URL.revokeObjectURL(url);toast("Snapshot exported. Send it to your friend.")}
function downloadJson(payload,filename){let a=document.createElement("a"),url=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:"application/json"}));a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function importFriend(file){if(!file)return;let r=new FileReader();r.onload=()=>{try{let f=JSON.parse(r.result);if(f.app!=="Lockin")throw Error();if(f.kind==="partner-review"&&typeof f.marks==="number"){data.partnerReview={name:f.reviewer||"Your friend",marks:Math.max(0,Math.min(100,f.marks)),feedback:String(f.feedback||""),createdAt:f.createdAt||new Date().toISOString()};save();toast("Your friend marks were saved.");return}if(typeof f.score!=="number"||!Array.isArray(f.tasks))throw Error();data.friend={name:f.name||"Friend",score:Math.max(0,Math.min(100,f.score)),done:f.done||0,total:f.total||f.tasks.length,rating:f.rating||0,exportedAt:f.exportedAt||new Date().toISOString()};save();toast("Friend snapshot imported.")}catch{toast("That file is not a valid Lockin file.")}};r.readAsText(file)}
function exportAssessment(){if(!data.assessmentTarget){toast("Load your friend snapshot first.");return}let payload={app:"Lockin",kind:"partner-review",reviewer:data.profile.name||"Your friend",marks:Number($("#partner-rating").value),feedback:$("#partner-feedback").value.trim(),createdAt:new Date().toISOString()};downloadJson(payload,"lockin-marks.json");toast("Marks exported — send the file back.")}
function renderBattle(){let players=[{name:data.profile.name||"You",score:score(),done:data.tasks.filter(t=>t.done).length,total:data.tasks.length,own:true},...battlePlayers];players.sort((a,b)=>b.score-a.score);let board=$("#battle-leaderboard");if(!board)return;board.innerHTML=players.map((p,i)=>'<div class="battle-row"><span class="battle-rank">#'+(i+1)+'</span><div class="battle-player"><b>'+esc(p.name)+(p.own?' · YOU':'')+'</b><small>'+p.done+'/'+p.total+' tasks completed</small></div><div class="battle-score">'+p.score+'<small>/100</small></div></div>').join("");$("#battle-count").textContent=players.length+" PLAYER"+(players.length===1?"":"S")}
function switchView(name){$$(".view").forEach(v=>v.classList.toggle("active",v.id==="view-"+name));$$(".nav-link").forEach(b=>b.classList.toggle("active",b.dataset.view===name));window.scrollTo({top:0,behavior:"smooth"})}
document.addEventListener("click",e=>{let nav=e.target.closest("[data-view]");if(nav)switchView(nav.dataset.view);let go=e.target.closest("[data-go]");if(go)switchView(go.dataset.go);let check=e.target.closest("[data-task]");if(check){let t=data.tasks.find(x=>x.id===Number(check.dataset.task));if(t){const before={done:t.done,xp:data.xp,streak:data.streak,lastDone:data.lastDone};const wasDone=t.done;t.done=check.checked;if(t.done&&!wasDone){data.xp+=10;if(data.lastDone!==today()){data.streak++;data.lastDone=today()}}if(!save()){t.done=before.done;data.xp=before.xp;data.streak=before.streak;data.lastDone=before.lastDone;render()}}}let removePhoto=e.target.closest("[data-remove-photo]");if(removePhoto){let task=data.tasks.find(t=>t.id===Number(removePhoto.dataset.removePhoto));if(task){delete task.photo;save();toast("Photo removed.")}}let del=e.target.closest("[data-delete]");if(del){data.tasks=data.tasks.filter(t=>t.id!==Number(del.dataset.delete));save()}});
async function compressTaskPhoto(file){if(!file)return "";if(!file.type.startsWith("image/"))throw Error("Choose an image file.");if(file.size>8*1024*1024)throw Error("Choose an image under 8 MB.");const bitmap=await createImageBitmap(file);const scale=Math.min(1,720/Math.max(bitmap.width,bitmap.height));const canvas=document.createElement("canvas");canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));canvas.getContext("2d").drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();const url=canvas.toDataURL("image/jpeg",0.58);if(url.length>420000)throw Error("That image is still too large. Choose a smaller photo.");return url}$("#task-photo").onchange=e=>{$("#task-photo-name").textContent=e.target.files[0]?.name||"Add a photo as proof or a reference."};$("#add-task").onclick=async()=>{let title=$("#task-title").value.trim();if(!title){toast("Add a task name first.");return}const button=$("#add-task"),file=$("#task-photo").files[0];button.disabled=true;try{const photo=await compressTaskPhoto(file);data.tasks.push({id:Date.now(),title,category:$("#task-category").value,time:$("#task-time").value,priority:$("#task-priority").value,done:false,photo});if(save()){$("#task-title").value="";$("#task-time").value="";$("#task-photo").value="";$("#task-photo-name").textContent="Add a photo as proof or a reference.";toast(photo?"Task and photo added.":"Task added to your plan.")}else{data.tasks.pop()}}catch(err){toast(err.message||"Could not attach that photo.")}finally{button.disabled=false}};

function renderSchedule(){const host=$("#schedule-list");if(!host)return;host.innerHTML=data.schedule.length?data.schedule.slice().sort((a,b)=>a.start.localeCompare(b.start)).map(x=>'<label class="schedule-row '+(x.done?'done':'')+'"><input type="checkbox" data-schedule="'+x.id+'" '+(x.done?'checked':'')+'><span class="schedule-time">'+esc(x.start)+'–'+esc(x.end)+'</span><span class="schedule-title">'+esc(x.title)+'</span></label>').join(""):'<p class="muted schedule-empty">No timetable yet. Upload a screenshot to build your day.</p>';$("#schedule-count").textContent=data.schedule.length+" time blocks"}
function parseScheduleText(raw){const text=String(raw||"").replace(/[‐‑‒–—]/g,"-").replace(/\r/g,"\n").replace(/[|]/g," ");const re=/(\d{1,2})\s*:\s*(\d{2})\s*-\s*(\d{1,2})\s*:\s*(\d{2})/g;let hits=[],m;while((m=re.exec(text))){const start=String(m[1]).padStart(2,"0")+":"+m[2],end=String(m[3]).padStart(2,"0")+":"+m[4],next=re.lastIndex;const following=re.exec(text);const stop=following?following.index:text.length;re.lastIndex=next;let title=text.slice(next,stop).replace(/[\n\t]+/g," ").replace(/\s+/g," ").replace(/^[-: ]+|[-: ]+$/g,"").trim();if(title&&start!==end)hits.push({id:Date.now()+hits.length,start,end,title,done:false})}return hits}
$("#schedule-image")?.addEventListener("change",e=>{$("#schedule-file-name").textContent=e.target.files[0]?.name||"Choose a timetable screenshot.";$("#schedule-status").textContent="Ready to read the image.";$("#schedule-preview").hidden=true});
$("#schedule-read")?.addEventListener("click",async()=>{const file=$("#schedule-image").files[0];if(!file){toast("Choose a timetable image first.");return}if(!file.type.startsWith("image/")||file.size>12*1024*1024){toast("Choose an image under 12 MB.");return}const button=$("#schedule-read");button.disabled=true;$("#schedule-status").textContent="Reading the timetable in your browser. This may take a moment…";try{if(!window.Tesseract)throw Error("The image reader could not load. Refresh and try again.");const result=await Tesseract.recognize(file,"eng",{logger:m=>{if(m.status==="recognizing text")$("#schedule-status").textContent="Reading image: "+Math.round((m.progress||0)*100)+"%…"}});const entries=parseScheduleText(result.data.text);if(!entries.length)throw Error("I couldn't detect time ranges. Try a clearer, straight-on screenshot with times like 05:00–05:15.");window.pendingSchedule=entries;$("#schedule-preview-list").innerHTML=entries.map(x=>'<div><b>'+esc(x.start)+'–'+esc(x.end)+'</b><span>'+esc(x.title)+'</span></div>').join("");$("#schedule-preview").hidden=false;$("#schedule-status").textContent="Found "+entries.length+" time blocks. Review them before adding to your planner."}catch(err){$("#schedule-status").textContent=err.message||"Could not read this image.";toast(err.message||"Could not read timetable.")}finally{button.disabled=false}});
$("#schedule-apply")?.addEventListener("click",()=>{const entries=window.pendingSchedule;if(!Array.isArray(entries)||!entries.length)return;data.schedule=entries.map((x,i)=>({...x,id:Date.now()+i,done:false}));if(save()){toast("Your daily schedule has been saved.");$("#schedule-preview").hidden=true;$("#schedule-image").value="";$("#schedule-file-name").textContent="Choose a timetable screenshot."} });
document.addEventListener("change",e=>{const input=e.target.closest("[data-schedule]");if(!input)return;const item=data.schedule.find(x=>x.id===Number(input.dataset.schedule));if(item){item.done=input.checked;save()}});
async function refreshSharedDailyRatings(){const api=window.LockinLiveDuel;if(!api?.isConnected())return;try{const rows=await api.readRatings();const mine=rows.find(x=>x.is_mine),theirs=rows.find(x=>!x.is_mine);$("#friend-day-rating-status").textContent=(mine?"You rated "+mine.target_name+": "+mine.rating+"/10. ":"No rating from you yet. ")+(theirs?"Your friend rated you: "+theirs.rating+"/10. "+(theirs.feedback||""):"Waiting for your friend’s rating.")}catch(e){$("#friend-day-rating-status").textContent=e.message||"Could not load shared ratings."}}window.addEventListener("lockin:duel-sync",refreshSharedDailyRatings);$("#friend-day-rating").oninput=e=>$("#friend-day-rating-value").textContent=e.target.value;$("#save-friend-day-rating").onclick=async()=>{const api=window.LockinLiveDuel;if(!api?.isConnected()){toast("Connect to a live Friend Duel first.");return}const button=$("#save-friend-day-rating");button.disabled=true;$("#friend-day-rating-status").textContent="Saving shared rating…";try{const rows=await api.rateFriend(Number($("#friend-day-rating").value),$("#friend-day-feedback").value.trim());const mine=rows.find(x=>x.is_mine),theirs=rows.find(x=>!x.is_mine);$("#friend-day-rating-status").textContent=(mine?"You rated "+mine.target_name+": "+mine.rating+"/10. ":"Rating saved. ")+(theirs?"Your friend rated you: "+theirs.rating+"/10. "+(theirs.feedback||""):"Waiting for your friend to rate you.");toast("Shared daily rating saved.")}catch(err){$("#friend-day-rating-status").textContent=err.message||"Could not save rating.";toast(err.message||"Could not save rating.")}finally{button.disabled=false}};$("#self-rating").oninput=e=>$("#rating-value").textContent=e.target.value;$("#save-review").onclick=()=>{data.rating=Number($("#self-rating").value);data.note=$("#daily-note").value;data.reviews[today()]={rating:data.rating,note:data.note};if(save()){$("#review-saved").textContent="Review saved for today.";toast("Daily review saved.")}};
$("#save-habit").onclick=()=>{data.habit=$("#habit-input").value.trim();data.why=$("#habit-why").value.trim();if(save())toast("Your commitment is saved.")};$("#mark-habit").onclick=()=>{if(!data.habit){toast("Choose a learning goal first.");return}if(!data.habitDays.includes(today())){data.habitDays.push(today());data.xp+=15;if(save())toast("Today’s discovery logged · +15 XP");else{data.habitDays.pop();data.xp-=15;render()}}else toast("Already checked in today.")};
$("#save-profile").onclick=()=>{const previousProfile=data.profile;data.profile={name:$("#profile-name").value.trim()||"Player one",friend:$("#profile-friend").value.trim()||"Your friend",focus:$("#profile-focus").value,intention:$("#profile-intention").value};if(save())toast("Profile updated.");else data.profile=previousProfile};
$("#export-btn").onclick=exportData;$("#share-export").onclick=exportData;$("#import-file").onchange=e=>importFriend(e.target.files[0]);$("#friend-import").onchange=e=>importFriend(e.target.files[0]);$("#assessment-import").onchange=e=>{let file=e.target.files[0];if(!file)return;let reader=new FileReader();reader.onload=()=>{try{let f=JSON.parse(reader.result);if(f.app!=="Lockin"||!Array.isArray(f.tasks)||typeof f.score!=="number")throw Error();data.assessmentTarget={name:f.name||"Friend"};$("#assessment-target-label").textContent="Ready to mark: "+data.assessmentTarget.name;$("#assessment-controls").hidden=false;toast("Snapshot ready for assessment.")}catch{toast("Choose a valid Lockin snapshot.")}};reader.readAsText(file)};$("#partner-review-import").onchange=e=>importFriend(e.target.files[0]);$("#partner-rating").oninput=e=>$("#partner-rating-value").textContent=e.target.value;$("#export-assessment").onclick=exportAssessment;$("#battle-import").onchange=async e=>{let files=Array.from(e.target.files||[]);let added=0;for(const file of files){try{let f=JSON.parse(await file.text());if(f.app!=="Lockin"||typeof f.score!=="number"||!Array.isArray(f.tasks))continue;let name=String(f.name||file.name.replace(/\.json$/i,"Friend")).slice(0,32);battlePlayers=battlePlayers.filter(p=>p.name.toLowerCase()!==name.toLowerCase());battlePlayers.push({name,score:Math.max(0,Math.min(100,Math.round(f.score))),done:Number(f.done)||0,total:Number(f.total)||f.tasks.length,source:file.name});added++}catch{}}renderBattle();$("#battle-status").textContent=added?added+" player snapshot(s) added. Share more files to grow the arena.":"No valid Lockin snapshots found. Ask players to export their progress first.";e.target.value=""};$("#battle-clear").onclick=()=>{battlePlayers=[];renderBattle();$("#battle-status").textContent="Round cleared. Add player snapshots to start again."};
let chessLevels=[],chessLevelNumber=1,chessGame=null,chessSelected=null,chessSolved=false,chessHintUsed=false,chessPracticeMode=false,chessReplayMode=false,chessReplayPly=0,chessAcademyLesson=-1,chessAcademySolved=false;
const chessGlyph={wk:"♔",wq:"♕",wr:"♖",wb:"♗",wn:"♘",wp:"♙",bk:"♚",bq:"♛",br:"♜",bb:"♝",bn:"♞",bp:"♟"};
const chessBands=[{min:1,max:20,label:"Levels 1–20 · Opening ideas"},{min:21,max:40,label:"Levels 21–40 · Development"},{min:41,max:60,label:"Levels 41–60 · Tactics"},{min:61,max:80,label:"Levels 61–80 · Combinations"},{min:81,max:100,label:"Levels 81–100 · Master positions"}];

const chessAcademyLessons=[
 {title:"Move a pawn",stage:"Absolute beginner",fen:"rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",from:"e2",to:"e4",hint:"Select the white pawn on e2. Pawns move straight forward, but capture diagonally.",why:"A pawn may move two squares from its starting rank if both squares are clear. e4 also fights for the centre."},
 {title:"Develop a knight",stage:"Beginner foundations",fen:"rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2",from:"g1",to:"f3",hint:"Find the knight on g1. Knights move in an L-shape and can jump over pieces.",why:"Nf3 develops a piece, attacks the e5 pawn and helps control central squares."},
 {title:"Develop a bishop",stage:"Opening understanding",fen:"r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3",from:"f1",to:"c4",hint:"The bishop travels diagonally. The e2 pawn has moved, opening the diagonal to c4.",why:"Bc4 develops the bishop and points toward the sensitive f7 square."},
 {title:"Castle for king safety",stage:"King safety",fen:"r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4",from:"e1",to:"g1",hint:"Move the king two squares toward the rook. This is kingside castling.",why:"Castling moves the king toward safety and brings the rook toward the centre. The squares between king and rook are clear, and the king is not in check."},
 {title:"Spot the knight fork",stage:"Club-player tactics",fen:"4k3/7q/8/3N4/8/8/8/4K3 w - - 0 1",from:"d5",to:"f6",hint:"Look for a knight move that checks the black king and attacks the queen at the same time.",why:"Nf6+ is a fork: the knight checks the king on e8 and attacks the queen on h7. The opponent must answer the check first."},
 {title:"Activate your king",stage:"Endgame technique",fen:"8/8/4k3/8/4K3/8/8/8 w - - 0 1",from:"e4",to:"d4",hint:"In an endgame, the king becomes an active piece. Move it toward the centre.",why:"Centralising the king improves its influence over key squares. In real endings, calculate opposition and pawn races before choosing a route."},
 {title:"Rook activity",stage:"Advanced strategy",fen:"4k3/p7/8/8/8/8/8/R3K3 w - - 0 1",from:"a1",to:"a7",hint:"Rooks are strongest on open files and active ranks. Can the rook reach the seventh rank and take the pawn?",why:"Rxa7 wins the undefended pawn and activates the rook on the seventh rank. Always check for tactical replies before taking a pawn."},
 {title:"Calculate a forcing move",stage:"Advanced calculation",fen:"4k3/8/8/3n4/4Q3/8/8/4K3 w - - 0 1",from:"e4",to:"d5",hint:"Start with forcing moves: checks and captures. The black knight on d5 is loose.",why:"Qxd5 wins the unprotected knight. Before every capture, calculate whether the opponent can recapture or create a stronger threat."}
];
function loadChessAcademyLesson(index){
 const lesson=chessAcademyLessons[index];if(!lesson)return;
 chessAcademyLesson=index;chessAcademySolved=false;chessPracticeMode=false;chessReplayMode=false;chessSolved=false;chessSelected=null;
 chessGame=new Chess(lesson.fen);
 $("#chess-academy-stage").textContent="LESSON "+(index+1)+" OF "+chessAcademyLessons.length+" · "+lesson.stage.toUpperCase();
 $("#chess-academy-title").textContent=lesson.title;
 $("#chess-academy-instruction").textContent="Your task: move "+lesson.from.toUpperCase()+" to "+lesson.to.toUpperCase()+". Select a piece to see its legal destinations.";
 $("#chess-academy-why").textContent="After your move, the lesson will explain the idea.";
 $("#chess-academy-hint").textContent=lesson.hint;
 $("#chess-academy-next").disabled=true;
 $("#chess-academy-next").textContent=index===chessAcademyLessons.length-1?"Finish lessons":"Next lesson →";
 $("#chess-academy-next").hidden=false;
 $("#chess-game-title").textContent=lesson.title+" · interactive lesson";
 $("#chess-level-label").textContent="GUIDED BOARD LESSON";
 $("#chess-focus").textContent=lesson.title;
 $("#chess-explanation").textContent=lesson.hint;
 $("#chess-why").textContent=lesson.why;
 setChessMessage("Guided lesson: select "+lesson.from.toUpperCase()+", then choose "+lesson.to.toUpperCase()+".");
 drawChessBoard();
 $("#chessboard").scrollIntoView({behavior:"smooth",block:"center"});
}
function completeChessAcademyMove(move){
 const lesson=chessAcademyLessons[chessAcademyLesson];
 if(move.from!==lesson.from||move.to!==lesson.to){setChessMessage("That move is legal, but it doesn't complete this lesson. Read the hint and try the highlighted destination.");return true;}
 chessGame.move({from:move.from,to:move.to});
 chessAcademySolved=true;chessSelected=null;
 $("#chess-academy-instruction").textContent="Correct! "+lesson.why;
 $("#chess-academy-why").textContent=lesson.why;
 $("#chess-academy-next").disabled=false;
 setChessMessage("Lesson complete. You made the teaching move correctly.");
 drawChessBoard();return true;
}

function pgnTag(chunk,name){const m=chunk.match(new RegExp('^\\['+name+'\\s+"([^"]*)"\\]','m'));return m?m[1]:""}
function buildChessLevels(pgn){
 const chunks=pgn.trim().split(/(?=^\[Event )/m),candidates=[];
 for(const chunk of chunks){
  if(!chunk.trim())continue;
  const game=new Chess();
  try{if(!game.load_pgn(chunk,{sloppy:true}))continue}catch{continue}
  const moves=game.history({verbose:true});
  if(moves.length<12)continue;
  const startFen=pgnTag(chunk,"FEN");
  const replay=new Chess();
  if(startFen&&!replay.load(startFen))continue;
  const white=pgnTag(chunk,"White")||"White",black=pgnTag(chunk,"Black")||"Black";
  const year=(pgnTag(chunk,"Date")||"").slice(0,4);
  const nickname=pgnTag(chunk,"Nickname");
  const event=pgnTag(chunk,"Event")||"Classic game";
  for(let ply=0;ply<moves.length-1;ply++){
   const move=moves[ply],fen=replay.fen();
   if(ply>=8)candidates.push({fen,from:move.from,to:move.to,promotion:move.promotion||"",san:move.san,color:move.color,ply,moveNumber:Math.floor(ply/2)+1,white,black,year,title:nickname||event,event,gameStartFen:startFen||"",gameMoves:moves.map(m=>m.san)});
   try{replay.move({from:move.from,to:move.to,...(move.promotion?{promotion:move.promotion}:{})})}catch{break}
  }
 }
 if(candidates.length<100)throw Error("The classic-game library did not provide 100 legal positions.");
 const ranges=[[8,16],[17,26],[27,40],[41,60],[61,1000]],selected=[];
 for(const [min,max] of ranges){
  const group=candidates.filter(x=>x.ply>=min&&x.ply<=max);
  if(!group.length)throw Error("Not enough positions for all five difficulty bands.");
  for(let i=0;i<20;i++)selected.push(group[Math.floor(i*(group.length-1)/19)]);
 }
 return selected;
}
function completedChessLevels(){return Array.isArray(data.chessCompleted)?data.chessCompleted:[]}
function renderChessProgress(){
 const done=completedChessLevels().length;
 $("#chess-progress").textContent=done+" / 100 solved";
 $("#chess-progress-fill").style.width=(done)+"%";
 $("#chess-level-grid").innerHTML=chessLevels.map((level,i)=>{const n=i+1,complete=completedChessLevels().includes(n);return '<button type="button" class="chess-level-button '+(complete?"completed ":"")+(n===chessLevelNumber?"current":"")+'" data-chess-level="'+n+'" aria-label="Level '+n+(complete?", completed":"")+'">'+n+'</button>'}).join("");
}
function setChessMessage(message){const el=$("#chess-message");if(el)el.textContent=message}
function drawChessBoard(){
 if(!chessGame)return;
 const squares=chessGame.board(),moves=chessSelected?chessGame.moves({square:chessSelected,verbose:true}):[],targets=new Set(moves.map(m=>m.to));
 const html=[];
 for(let r=0;r<8;r++)for(let file=0;file<8;file++){
  const piece=squares[r][file],name="abcdefgh"[file]+(8-r),dark=(r+file)%2===1;
  const glyph=piece?chessGlyph[piece.color+piece.type]:"";
  const classes=["square",dark?"dark":"light",chessSelected===name?"selected":"",targets.has(name)?"legal-target":""].filter(Boolean).join(" ");
  html.push('<div class="'+classes+'" data-square="'+name+'" role="button" tabindex="0" aria-label="'+name+(piece?", "+(piece.color==="w"?"White ":"Black ")+piece.type:"")+'"><span class="square-coordinate">'+name+'</span>'+glyph+'</div>');
 }
 $("#chessboard").innerHTML=html.join("");
 $("#chess-turn").textContent=chessGame.turn()==="w"?"WHITE TO MOVE":"BLACK TO MOVE";
 if($("#chess-practice-history")){const history=chessGame.history();$("#chess-practice-history").textContent=history.length?history.reduce((out,san,i)=>out+(i%2===0?Math.floor(i/2)+1+". ":" ")+san+" ","").trim():"No moves played yet.";}
}
function explainChessMove(level){
 const game=new Chess(level.fen);
 const move=game.moves({verbose:true}).find(m=>m.from===level.from&&m.to===level.to&&(m.promotion||"")===level.promotion);
 if(!move)return "The recorded move is legal in the source game, but its tactical explanation is not available for this position.";
 const pieceNames={p:"pawn",n:"knight",b:"bishop",r:"rook",q:"queen",k:"king"};
 const parts=[];
 if(move.san.includes("#"))parts.push("It delivers checkmate, ending the game immediately.");
 else if(move.san.includes("+"))parts.push("It gives check, forcing the opponent to respond to the king threat.");
 if(move.captured)parts.push("It captures the opponent’s "+pieceNames[move.captured]+", winning material.");
 if(move.flags.includes("k")||move.flags.includes("q"))parts.push("It castles, moving the king toward safety while bringing the rook into play.");
 if(move.promotion)parts.push("It promotes the pawn to a "+pieceNames[move.promotion]+", creating a much stronger piece.");
 if(move.piece!=="p"&&((move.color==="w"&&Number(move.from[1])===1)||(move.color==="b"&&Number(move.from[1])===8)))parts.push("It develops the "+pieceNames[move.piece]+" from its starting square and activates a piece that was not yet participating.");
 if(["d4","e4","d5","e5"].includes(move.to))parts.push("It occupies a central square, helping control key routes for the other pieces.");
 if(!parts.length)parts.push("The move improves the piece’s placement and supports the plan visible in this position.");
 const after=new Chess(level.fen);after.move({from:move.from,to:move.to,...(move.promotion?{promotion:move.promotion}:{})});
 const replies=after.moves().length;
 if(!after.in_check()&&replies===0)parts.push("The opponent has no legal reply; the position is terminal.");
 return parts.join(" ");
}
const chessOpenings={
 start:{title:"Starting position",moves:[]},
 italian:{title:"Italian Game",moves:["e4","e5","Nf3","Nc6","Bc4","Bc5"]},
 ruy:{title:"Ruy Lopez",moves:["e4","e5","Nf3","Nc6","Bb5"]},
 sicilian:{title:"Sicilian Defence",moves:["e4","c5"]},
 queens:{title:"Queen’s Gambit",moves:["d4","d5","c4"]},
 french:{title:"French Defence",moves:["e4","e6"]}
};
function startChessPractice(openingKey="start"){
 const opening=chessOpenings[openingKey]||chessOpenings.start,game=new Chess();
 for(const san of opening.moves){if(!game.move(san))throw Error("The opening line contains an illegal move: "+san);}
 chessGame=game;chessSelected=null;chessSolved=false;chessPracticeMode=true;chessReplayMode=false;
 $("#chess-game-title").textContent=opening.title+" · free practice";
 $("#chess-level-label").textContent="OPENING PRACTICE";
 $("#chess-focus").textContent="Explore the position";
 $("#chess-explanation").textContent="Play any legal move. Green highlights show legal destinations. Try to develop your pieces and control the centre.";
 $("#chess-players").textContent="Free practice";$("#chess-year").textContent="—";$("#chess-move-number").textContent=game.history().length;
 $("#chess-why").textContent="There is no single forced best move in an opening position. Compare candidate moves by king safety, development, centre control and immediate tactics.";
 $("#chess-next").disabled=true;$("#chess-practice-exit").disabled=false;
 $("#chess-replay-prev").disabled=true;$("#chess-replay-next").disabled=true;$("#chess-replay-exit").disabled=true;
 $("#chess-practice-history").textContent=opening.moves.length?"Opening line: "+opening.moves.join(" "):"No moves played yet.";
 setChessMessage("Free practice: choose any piece and play any legal move. Promotion defaults to a queen.");
 drawChessBoard();
}
function startChessReplay(){
 const level=chessLevels[chessLevelNumber-1];if(!level?.gameMoves?.length)return;
 chessGame=new Chess(level.gameStartFen||undefined);chessSelected=null;chessSolved=false;chessPracticeMode=false;chessReplayMode=true;chessReplayPly=0;
 $("#chess-game-title").textContent=level.title+" · full game replay";
 $("#chess-level-label").textContent="FAMOUS GAME REPLAY";
 $("#chess-focus").textContent=level.white+" vs "+level.black;
 $("#chess-explanation").textContent="Replay the complete recorded game. Step forward or backward through the original score.";
 $("#chess-players").textContent=level.white+" vs "+level.black;$("#chess-year").textContent=level.year||"Unknown";$("#chess-move-number").textContent="0 / "+level.gameMoves.length;
 $("#chess-why").textContent="This replay shows the historical game score. Return to the lesson to solve the selected position.";
 $("#chess-next").disabled=true;$("#chess-practice-exit").disabled=true;$("#chess-replay-prev").disabled=true;$("#chess-replay-next").disabled=false;$("#chess-replay-exit").disabled=false;
 $("#chess-replay-status").textContent="Replay starts from the initial position. "+level.gameMoves.length+" plies in this game.";
 setChessMessage("Game replay: use Next to step through the complete game.");
 drawChessBoard();
}
function stepChessReplay(delta){
 if(!chessReplayMode)return;
 const level=chessLevels[chessLevelNumber-1],target=Math.max(0,Math.min(level.gameMoves.length,chessReplayPly+delta));
 const game=new Chess(level.gameStartFen||undefined);
 for(let i=0;i<target;i++){if(!game.move(level.gameMoves[i])){setChessMessage("The source game replay stopped at an invalid recorded move.");return}}
 chessGame=game;chessReplayPly=target;chessSelected=null;
 $("#chess-move-number").textContent=target+" / "+level.gameMoves.length;
 $("#chess-replay-prev").disabled=target===0;$("#chess-replay-next").disabled=target===level.gameMoves.length;
 $("#chess-replay-status").textContent=target===level.gameMoves.length?"End of recorded game.":target===0?"Initial position.":"After "+target+" half-moves · "+(target%2===0?"Black":"White")+" to move.";
 setChessMessage(target===level.gameMoves.length?"End of game reached.":target===0?"Initial position.":"Replay position "+target+" of "+level.gameMoves.length+".");
 drawChessBoard();
}
function loadChessLevel(number){
 if(!chessLevels.length)return;
 chessPracticeMode=false;chessReplayMode=false;
 const previousLevel=Number(data.chessLevel)||1;
 chessLevelNumber=Math.max(1,Math.min(100,Math.round(Number(number)||1)));
 const level=chessLevels[chessLevelNumber-1];
 data.chessLevel=chessLevelNumber;
 if(previousLevel!==chessLevelNumber)save();
 chessGame=new Chess(level.fen);chessSelected=null;chessSolved=false;chessHintUsed=false;
 $("#chess-level-input").value=chessLevelNumber;
 $("#chess-level-label").textContent="LEVEL "+chessLevelNumber+" / 100";
 $("#chess-game-title").textContent=level.title;
 $("#chess-players").textContent=level.white+" vs "+level.black;
 $("#chess-year").textContent=level.year||"Unknown";
 $("#chess-move-number").textContent=level.moveNumber;
 $("#chess-level-band").textContent=chessBands.find(x=>chessLevelNumber>=x.min&&chessLevelNumber<=x.max).label;
 $("#chess-focus").textContent="Find the historical move";
 $("#chess-explanation").textContent="This is a real position from "+level.event+". Play the move recorded in the original game. Look for checks, captures and threats before moving.";$("#chess-why").textContent=explainChessMove(level);
 $("#chess-next").disabled=true;$("#chess-next").textContent=chessLevelNumber===100?"Course complete":"Next level →";$("#chess-practice-exit").disabled=true;$("#chess-replay-prev").disabled=true;$("#chess-replay-next").disabled=true;$("#chess-replay-exit").disabled=true;$("#chess-replay-status").textContent="Step through the complete source game for this historical position.";
 const wasDone=completedChessLevels().includes(chessLevelNumber);
 setChessMessage(wasDone?"Previously solved. Replay the historical move, or choose another level.":"Your move: find the continuation played in the original game.");
 drawChessBoard();renderChessProgress();
}
function finishChessMove(move){
 const level=chessLevels[chessLevelNumber-1];
 const correct=move.from===level.from&&move.to===level.to&&(move.promotion||"")===level.promotion;
 if(!correct){setChessMessage("That move is legal, but it is not the move played in the original game. Try again, or use Hint.");return}
 chessGame.move({from:move.from,to:move.to,promotion:move.promotion||"q"});
 chessSolved=true;chessSelected=null;
 if(!completedChessLevels().includes(chessLevelNumber))data.chessCompleted=[...completedChessLevels(),chessLevelNumber].sort((a,b)=>a-b);
 data.chessLevel=chessLevelNumber;
 const saved=save();
 if(!saved){chessGame.undo();chessSolved=false;setChessMessage("Your browser could not save this result. Free some storage and try again.");drawChessBoard();return}
 $("#chess-focus").textContent="Correct — "+level.san;
 $("#chess-explanation").textContent="That was the historical move in "+level.title+". The position comes from move "+level.moveNumber+" of "+level.white+" vs "+level.black+".";$("#chess-why").textContent=explainChessMove(level);
 setChessMessage("Excellent. You found the move from the original game.");
 $("#chess-next").disabled=chessLevelNumber===100;
 drawChessBoard();renderChessProgress();
}
function handleChessSquare(square){
 if(!chessGame||chessSolved||chessReplayMode)return;
 if(chessAcademyLesson>=0){if(chessAcademySolved)return;const guidedPiece=chessGame.get(square);if(chessSelected){const guidedMove=chessGame.moves({square:chessSelected,verbose:true}).find(m=>m.to===square);if(guidedMove){completeChessAcademyMove(guidedMove);return}}if(guidedPiece&&guidedPiece.color===chessGame.turn()){chessSelected=square;drawChessBoard();setChessMessage("Selected "+square.toUpperCase()+". Choose the lesson destination "+chessAcademyLessons[chessAcademyLesson].to.toUpperCase()+".");return}chessSelected=null;drawChessBoard();setChessMessage("Select the piece named in the lesson hint.");return;}
 const piece=chessGame.get(square);
 if(chessSelected){
  const move=chessGame.moves({square:chessSelected,verbose:true}).find(m=>m.to===square);
  if(move){if(chessPracticeMode){chessGame.move({from:move.from,to:move.to,...(move.promotion?{promotion:move.promotion}:{})});chessSelected=null;drawChessBoard();const end=chessGame.in_checkmate()?"Checkmate.":chessGame.in_stalemate()?"Stalemate.":chessGame.in_check()?"Check.":"Legal move played.";setChessMessage(end+" Continue with any legal move.");$("#chess-move-number").textContent=chessGame.history().length;return}finishChessMove(move);return}
 }
 if(piece&&piece.color===chessGame.turn()){chessSelected=square;drawChessBoard();setChessMessage("Selected "+square.toUpperCase()+". Choose a highlighted legal destination.");return}
 chessSelected=null;drawChessBoard();setChessMessage("Choose a piece belonging to the side to move, then a highlighted destination.");
}
async function initChessCourse(){
 $("#chessboard").onclick=e=>{const sq=e.target.closest("[data-square]");if(sq)handleChessSquare(sq.dataset.square)};
 $("#chessboard").onkeydown=e=>{if((e.key==="Enter"||e.key===" ")&&e.target.matches("[data-square]")){e.preventDefault();handleChessSquare(e.target.dataset.square)}};
 $("#chess-level-grid").onclick=e=>{const btn=e.target.closest("[data-chess-level]");if(btn)loadChessLevel(Number(btn.dataset.chessLevel))};
 $("#chess-level-go").onclick=()=>loadChessLevel(Number($("#chess-level-input").value));
 $("#chess-level-input").onkeydown=e=>{if(e.key==="Enter")loadChessLevel(Number(e.target.value))};
 $("#chess-hint").onclick=()=>{if(!chessLevels.length||chessSolved)return;const l=chessLevels[chessLevelNumber-1];chessHintUsed=true;chessSelected=l.from;drawChessBoard();setChessMessage("Hint: the correct piece is on "+l.from.toUpperCase()+". Its legal destination is highlighted.");};
 $("#chess-show-solution").onclick=()=>{if(!chessLevels.length||chessSolved)return;const l=chessLevels[chessLevelNumber-1];const move=chessGame.moves({verbose:true}).find(m=>m.from===l.from&&m.to===l.to&&(m.promotion||"")===l.promotion);if(!move){setChessMessage("The recorded move is not legal in this loaded position. Reset this level and try again.");return}finishChessMove(move);setChessMessage("Solution: "+l.san+". The correct move is now shown on the board.");};
 $("#chess-restart").onclick=()=>loadChessLevel(chessLevelNumber);
 $("#chess-next").onclick=()=>{if(chessSolved&&chessLevelNumber<100)loadChessLevel(chessLevelNumber+1)};
 $("#chess-practice-start").onclick=()=>startChessPractice("start");
 $("#chess-opening-load").onclick=()=>startChessPractice($("#chess-opening-select").value);
 $("#chess-practice-exit").onclick=()=>loadChessLevel(chessLevelNumber);
 $("#chess-replay-start").onclick=startChessReplay;
 $("#chess-replay-prev").onclick=()=>stepChessReplay(-1);
 $("#chess-replay-next").onclick=()=>stepChessReplay(1);
 $("#chess-replay-exit").onclick=()=>loadChessLevel(chessLevelNumber);
 $("#chess-academy-start").onclick=()=>loadChessAcademyLesson(0);
 $("#chess-academy-hint-btn").onclick=()=>{if(chessAcademyLesson<0)return;$("#chess-academy-hint").hidden=false;setChessMessage(chessAcademyLessons[chessAcademyLesson].hint);};
 $("#chess-academy-next").onclick=()=>{if(chessAcademyLesson<0)return;if(chessAcademyLesson<chessAcademyLessons.length-1)loadChessAcademyLesson(chessAcademyLesson+1);else{chessAcademyLesson=-1;loadChessLevel(chessLevelNumber);$("#chess-academy-instruction").textContent="Guided lessons completed. Revisit any stage or continue with the 100 historical positions.";}};
 try{
  if(typeof Chess!=="function")throw Error("The chess rules engine did not load. Refresh the page and try again.");
  const response=await fetch("chess-games.pgn?v=1");
  if(!response.ok)throw Error("The famous-game library could not be downloaded.");
  chessLevels=buildChessLevels(await response.text());
  const requested=Number(data.chessLevel)||1;
  loadChessLevel(requested);
 }catch(error){setChessMessage(error.message||"Chess levels could not be loaded.");$("#chess-game-title").textContent="Chess course unavailable";}
}
render();initChessCourse();

// PDF Book Lab: private IndexedDB storage, a daily reading routine and a local reading history.
let bookState={title:"",pages:[],sections:[],index:0};
let readingPlan={target:4,nextPage:1,completed:[],sessions:[],lastReminder:""};
const BOOK_DB="lockin-book-library",BOOK_STORE="books",BOOK_KEY="current",bookEsc=esc;
function openBookDB(){return new Promise((resolve,reject)=>{const r=indexedDB.open(BOOK_DB,1);r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains(BOOK_STORE))r.result.createObjectStore(BOOK_STORE)};r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}
async function putSavedBook(file,plan=readingPlan){const db=await openBookDB();try{await new Promise((resolve,reject)=>{const t=db.transaction(BOOK_STORE,"readwrite");t.objectStore(BOOK_STORE).put({file,name:file.name,lastModified:file.lastModified,plan},BOOK_KEY);t.oncomplete=resolve;t.onerror=()=>reject(t.error);t.onabort=()=>reject(t.error)})}finally{db.close()}}
async function readSavedBook(){const db=await openBookDB();try{return await new Promise((resolve,reject)=>{const r=db.transaction(BOOK_STORE).objectStore(BOOK_STORE).get(BOOK_KEY);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}finally{db.close()}}
async function deleteSavedBook(){const db=await openBookDB();try{await new Promise((resolve,reject)=>{const t=db.transaction(BOOK_STORE,"readwrite");t.objectStore(BOOK_STORE).delete(BOOK_KEY);t.oncomplete=resolve;t.onerror=()=>reject(t.error);t.onabort=()=>reject(t.error)})}finally{db.close()}}
function bookToday(date=new Date()){return [date.getFullYear(),String(date.getMonth()+1).padStart(2,"0"),String(date.getDate()).padStart(2,"0")].join("-")}
function bookStreak(completed){let days=new Set(completed),cursor=new Date(),today=bookToday();if(!days.has(today))cursor.setDate(cursor.getDate()-1);let streak=0;while(days.has(bookToday(cursor))){streak++;cursor.setDate(cursor.getDate()-1)}return streak}
function bookSentences(text){return text.replace(/\s+/g," ").split(/(?<=[.!?])\s+(?=[A-Z0-9“"'])/).map(s=>s.trim()).filter(s=>s.length>55&&s.length<420)}
function bookRank(sentence){let words=sentence.toLowerCase(),score=0;["therefore","because","important","principle","key","result","conclusion","means","defined as","in other words","significant","first","finally","however","discover","theory","method"].forEach(k=>{if(words.includes(k))score+=2});if(/\d/.test(sentence))score++;if(sentence.length>100&&sentence.length<260)score++;return score}
function makeBookFacts(pages){let candidates=[];pages.forEach(p=>bookSentences(p.text).forEach(s=>candidates.push({text:s,page:p.number,score:bookRank(s)})));candidates.sort((a,b)=>b.score-a.score);let chosen=[];for(let item of candidates){if(chosen.length>=6)break;if(!chosen.some(x=>x.text.slice(0,65)===item.text.slice(0,65)))chosen.push(item)}return chosen}
function renderBook(){if(!bookState.pages.length)return;let total=bookState.pages.length,today=bookToday(),doneToday=readingPlan.completed.includes(today),start=readingPlan.nextPage,end=Math.min(total,start+readingPlan.target-1),pages=bookState.pages.slice(Math.max(0,start-1),end),finished=Math.min(total,Math.max(0,start-1)),pct=Math.round(finished/total*100),streak=bookStreak(readingPlan.completed);$("#book-workspace").hidden=false;$("#book-title").textContent=bookState.title;$("#book-meta").textContent=total+" pages · stored privately in this browser";$("#book-progress-number").textContent=pct+"%";$("#book-progress-bar").style.width=pct+"%";$("#book-daily-target").value=String(readingPlan.target);$("#book-daily-streak").textContent=streak+" day"+(streak===1?"":"s");$("#book-days-done").textContent=readingPlan.completed.length+" sessions";$("#book-pages-done").textContent=finished+" / "+total+" pages";$("#book-daily-range").textContent=pages.length?"Pages "+start+"–"+end:"All pages completed";$("#book-daily-state").textContent=doneToday?"Today's reading is complete. Your next pages are ready for tomorrow.":pages.length?"Your "+readingPlan.target+"-page session is ready. Read the pages below, then mark today's session complete.":"You have finished this book. Brilliant work.";$("#book-daily-complete").disabled=doneToday||!pages.length;$("#book-daily-complete").textContent=doneToday?"Today's reading completed ✓":pages.length?"Mark today's reading complete":"Book completed ✓";$("#book-section-title").textContent=doneToday?"Next session preview":"Today's guided reading";$("#book-page-range").textContent=pages.length?"Pages "+start+"–"+end:"Finished";$("#book-reading").innerHTML=pages.length?pages.map(p=>'<p><b class="book-page-label">PAGE '+p.number+'</b><br>'+bookEsc(p.text)+'</p>').join(""):'<p class="book-empty">You have reached the end of this book.</p>';let facts=makeBookFacts(pages);$("#book-facts").innerHTML=facts.length?facts.map(f=>'<div class="book-fact">'+bookEsc(f.text)+'<small>SOURCE · PDF PAGE '+f.page+'</small></div>').join(""):'<div class="book-empty">No clear text passages found in this session. Scanned pages may need OCR.</div>';let history=[...(readingPlan.sessions||[])].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,10);$("#book-history").innerHTML=history.length?history.map(s=>'<li><span><b>'+bookEsc(s.date)+'</b><small>Pages '+s.start+'–'+s.end+'</small></span><strong>'+s.pages+' pages</strong></li>').join(""):readingPlan.completed.length?readingPlan.completed.slice().reverse().slice(0,10).map(d=>'<li><span><b>'+bookEsc(d)+'</b><small>Completed session (older history)</small></span></li>').join(""):'<li class="book-history-empty">Your completed reading sessions will appear here.</li>';$("#book-reminder-status").textContent=doneToday?"You have completed today's goal. Come back tomorrow for the next pages.":"Today's reading is waiting. Your next "+Math.min(readingPlan.target,Math.max(0,total-start+1))+" pages are ready.";$("#book-answer").textContent="Answers are grounded in matching passages from the PDF, not generated expert commentary."}
async function processBook(file,plan=readingPlan){if(file.size>25*1024*1024)throw Error("This PDF is larger than the 25 MB browser-processing limit.");if(!window.pdfjsLib)throw Error("PDF reader could not load. Check your connection and refresh.");$("#book-file-name").textContent=file.name;$("#book-status").textContent="Opening PDF and checking its page count…";$("#book-workspace").hidden=true;let pdf=null;try{pdfjsLib.GlobalWorkerOptions.workerSrc="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";pdf=await pdfjsLib.getDocument({data:await file.arrayBuffer()}).promise;if(pdf.numPages>1200)throw Error("This PDF has "+pdf.numPages+" pages. Book Lab supports up to 1,200 pages per book.");let pages=[];for(let i=1;i<=pdf.numPages;i++){let page=await pdf.getPage(i),content=await page.getTextContent(),text=content.items.map(x=>x.str).join(" ").replace(/\s+/g," ").trim();pages.push({number:i,text});page.cleanup();if(i===1||i%20===0||i===pdf.numPages){$("#book-status").textContent="Extracting text: page "+i+" of "+pdf.numPages+"…";await new Promise(resolve=>setTimeout(resolve,0))}}await pdf.destroy();pdf=null;if(!pages.some(p=>p.text.length>25))throw Error("No selectable text was found. This PDF may be scanned images.");bookState={title:file.name.replace(/\.pdf$/i,""),pages,sections:[],index:0};readingPlan={target:[4,5].includes(Number(plan.target))?Number(plan.target):4,nextPage:Math.max(1,Number(plan.nextPage)||1),completed:Array.isArray(plan.completed)?[...new Set(plan.completed)]:[],sessions:Array.isArray(plan.sessions)?plan.sessions:[],lastReminder:typeof plan.lastReminder==="string"?plan.lastReminder:""};renderBook();$("#book-status").textContent="Book loaded. Saving the PDF and your reading plan in this browser…"}catch(err){if(pdf){try{await pdf.destroy()}catch(cleanupError){}}throw err}}
async function saveReadingPlan(nextPlan=readingPlan){const saved=await readSavedBook();if(!saved?.file)throw Error("Your PDF is not saved in this browser. Upload it again.");await putSavedBook(saved.file,nextPlan)}
$("#book-file").addEventListener("change",async e=>{const file=e.target.files[0];if(!file)return;if(file.type!=="application/pdf"&&!file.name.toLowerCase().endsWith(".pdf")){toast("Please choose a PDF file.");e.target.value="";return}try{const plan={target:4,nextPage:1,completed:[],sessions:[],lastReminder:""};await processBook(file,plan);await putSavedBook(file,readingPlan);try{await navigator.storage?.persist?.()}catch{}const verified=await readSavedBook();if(!verified?.file||verified.file.size!==file.size)throw Error("Browser storage did not verify the saved PDF. Check available storage and try again.");$("#book-clear-saved").hidden=false;$("#book-status").textContent="Saved on this device. Your book and daily progress will be restored when you return.";toast("Book saved. Your daily 4-page routine is ready.")}catch(err){$("#book-status").textContent=err.message||"Could not save this PDF in the browser.";$("#book-workspace").hidden=true}});
$("#book-daily-target").addEventListener("change",async e=>{const previous=readingPlan.target;readingPlan.target=Number(e.target.value)===5?5:4;renderBook();try{await saveReadingPlan();toast("Daily reading target saved.")}catch(err){readingPlan.target=previous;renderBook();$("#book-status").textContent="Could not save your daily target. "+(err.message||"")}});
$("#book-daily-complete").onclick=async()=>{const today=bookToday();if(readingPlan.completed.includes(today)||readingPlan.nextPage>bookState.pages.length)return;const start=readingPlan.nextPage,end=Math.min(bookState.pages.length,start+readingPlan.target-1),session={date:today,start,end,pages:end-start+1},next={...readingPlan,completed:[...readingPlan.completed,today],sessions:[...(readingPlan.sessions||[]),session],nextPage:end+1};try{await saveReadingPlan(next);readingPlan=next;renderBook();toast("Daily reading complete. See you tomorrow.")}catch(err){$("#book-status").textContent="Could not save today's progress. "+(err.message||"");toast("Reading progress was not saved. Please try again.")}};
$("#book-reminder-enable").onclick=async()=>{if(!("Notification"in window)){ $("#book-reminder-status").textContent="This browser does not support desktop notifications. Your in-app daily reminder still works.";return}try{const permission=await Notification.requestPermission();$("#book-reminder-status").textContent=permission==="granted"?"Browser reminders enabled. Lockin can notify you when you open the app and today's reading is still due.": "Notifications are blocked. Your in-app daily reminder remains visible in Book Lab."}catch{$("#book-reminder-status").textContent="Could not enable notifications. Your in-app daily reminder remains visible."}};
async function notifyReadingDue(){if(!bookState.pages.length||readingPlan.completed.includes(bookToday())||!("Notification"in window)||Notification.permission!=="granted"||document.visibilityState!=="visible"||readingPlan.lastReminder===bookToday())return;try{new Notification("Your Lockin reading session is ready",{body:"Read "+readingPlan.target+" pages today. Open Book Lab to continue.",tag:"lockin-daily-reading"});readingPlan.lastReminder=bookToday();await saveReadingPlan()}catch(err){console.warn("Could not send the reading reminder",err)}}
document.addEventListener("visibilitychange",notifyReadingDue);window.addEventListener("focus",notifyReadingDue);
$("#book-clear-saved").onclick=async()=>{try{await deleteSavedBook();bookState={title:"",pages:[],sections:[],index:0};readingPlan={target:4,nextPage:1,completed:[],sessions:[],lastReminder:""};$("#book-workspace").hidden=true;$("#book-clear-saved").hidden=true;$("#book-file-name").textContent="No book selected";$("#book-status").textContent="Saved book and reading progress removed from this browser.";$("#book-file").value="";toast("Saved book removed.")}catch(err){toast("Could not remove saved book.")}};
$("#book-ask").onclick=()=>{let q=$("#book-question").value.trim().toLowerCase();if(!q){toast("Enter a question first.");return}let terms=q.split(/[^a-z0-9]+/).filter(w=>w.length>2&&!["what","when","where","which","does","this","that","from","with","about","book","author"].includes(w)),hits=[];bookState.pages.forEach(p=>bookSentences(p.text).forEach(sentence=>{let low=sentence.toLowerCase(),score=terms.reduce((n,w)=>n+(low.includes(w)?1:0),0);if(score>0)hits.push({text:sentence,page:p.number,score})}));hits.sort((a,b)=>b.score-a.score);let top=hits.slice(0,4);$("#book-answer").innerHTML=top.length?"<b>Relevant passages from your PDF</b>"+top.map(item=>'<p>'+bookEsc(item.text)+'<br><small>SOURCE · PAGE '+item.page+'</small></p>').join(""):"I couldn't find a passage matching those terms. Try wording the question with key words used in the book."};
(async()=>{try{const saved=await readSavedBook();if(saved?.file){$("#book-clear-saved").hidden=false;$("#book-status").textContent="Restoring saved book and daily progress…";await processBook(new File([saved.file],saved.name||"Saved book.pdf",{type:"application/pdf",lastModified:saved.lastModified||Date.now()}),saved.plan||readingPlan);$("#book-status").textContent="Saved book restored. Your daily reading plan is ready.";notifyReadingDue()}}catch(err){$("#book-status").textContent="Could not restore saved book. Choose the PDF again. "+(err.message||"")}})();
