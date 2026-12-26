const L=[["en","English"],["as","অসমীয়া"],["bn","বাংলা"],["brx","बड़ो"],["doi","डोगरी"],["gu","ગુજરાતી"],["hi","हिन्दी"],["kn","ಕನ್ನಡ"],["ks","کٲشُر"],["kok","कोंकणी"],["mai","मैथिली"],["ml","മലയാളം"],["mni","ꯃꯩꯇꯩꯂꯣꯟ"],["mr","मराठी"],["ne","नेपाली"],["or","ଓଡ଼ିଆ"],["pa","ਪੰਜਾਬੀ"],["sa","संस्कृतम्"],["sat","ᱥᱟᱱᱛᱟᱲᱤ"],["sd","سنڌي"],["ta","தமிழ்"],["te","తెలుగు"],["ur","اردو"]];
// Browser speech recognition/synthesis codes. Languages not listed have no browser voice support: typing only.
const VOICE={en:"en-IN",hi:"hi-IN",bn:"bn-IN",ta:"ta-IN",te:"te-IN",mr:"mr-IN",gu:"gu-IN",kn:"kn-IN",ml:"ml-IN",pa:"pa-IN",ur:"ur-IN",ne:"ne-NP",as:"as-IN",or:"or-IN"};
const T={en:{
demo_banner:"Concept prototype. Sample prescription only. Not medical advice.",
tagline:"Understand your prescription in your own language",
select_language:"Select your language",
mode_text:"Text mode",mode_voice:"Voice mode",
mode_prompt:"How would you like to use Arcadian?",
mode_help:"Choose voice mode to hear and speak, or text mode to read and type. You can change this later.",
upload:"Upload a prescription",
options:"Hear about all the options",options_title:"Your options",
options_intro:"Here are the ways you can use Arcadian.",
option_language_title:"Language and mode",
option_language:"Choose a language, then use text mode to read and type or voice mode to hear and speak.",
option_upload_title:"Upload a prescription",
option_upload:"Take a photo of a prescription or choose an image from your device.",
option_sample_title:"Try the sample",
option_sample:"Use the sample prescription to explore the prototype without uploading a photo.",
option_text_title:"Text mode",
option_text:"Read the information and type questions. Text mode does not use your microphone.",
option_voice_title:"Voice mode",
option_voice:"Hear screen narration and speak when prompted. Your browser may ask permission to use the microphone.",
option_logs_title:"Call logs",
option_logs:"Review summaries of completed calls.",
option_reminders_title:"Reminders",
option_reminders:"Set sample medicine reminder times.",
narrate_start:"Start narration",narrate_stop:"Stop narration",
consent_text_required:"Select “I agree and continue” if you want to proceed.",
consent_agree:"I agree and continue",
logs:"Call logs",reminders:"Reminders",
disclaimer:"This translation may be imperfect. Please confirm with your doctor or pharmacist.",
camera_hint:"Fit the whole prescription inside the frame",
hint_ok:"Looks good. Hold steady.",hint_dark:"Too dark. Move to better light.",hint_blur:"Too blurry. Hold steady.",
cam_off:"Camera unavailable. Choose a photo or use the sample.",
take_photo:"Take photo",choose_photo:"Choose a photo",use_sample:"Use a sample prescription",
use_photo:"Use this photo",retake:"Retake",
confirm_title:"Please check these details",
confirm_note:"Make sure the numbers are correct before continuing.",
sim_note:"Demo: in the real version, these details would be read from your photo.",
medicine:"Medicine",dose:"Dose",often:"How often",food:"With food",days:"For how long",
dose_val:"1 tablet",often_val:"Twice a day",food_val:"After food",days_val:"5 days",
confirm_ok:"Yes, this is correct",
consent_title:"Before we start",
consent_body:"Taking part is voluntary. The AI can make mistakes. Always confirm with your doctor or pharmacist.",
consent_voice_required:"Say “I agree” or “I accept” aloud to continue.",
consent_voice_retry:"I didn’t hear “I agree” or “I accept”. Please tap the microphone and try again.",
tap_speak:"Tap to speak",listening:"Listening…",send:"Send",type_q:"Type your question",
voice_na:"Voice isn’t available for this language here. Please type.",working:"Working…",
greet:"Hello. Ask me about your prescription.",
call_stop_hint:"You can say “stop” in your language to end this call.",
call_buttons_prompt:"You can also say:",
navigation_prompt:"What would you like to do? Say the name of one of these buttons:",
navigation_retry:"I didn’t catch that. Please say one of the button names.",
end_call:"End call",
ans_dose:"Your prescription says to take 1 tablet each time.",
ans_timing:"Your prescription says to take it twice a day.",
ans_food:"Your prescription says to take it after food.",
ans_days:"Your prescription says to take it for 5 days.",
ans_none:"That isn’t on your prescription. Please ask your pharmacist.",
ans_urgent:"This may be urgent. Call emergency services on 112 or go to the nearest hospital now.",
topic_dose:"how much to take",topic_timing:"how often",topic_food:"food",topic_days:"how long",topic_none:"something not on your prescription",topic_urgent:"an urgent concern",
sum_asked:"You asked about:",sum_rx:"Your prescription says:",sum_pharm:"For anything not on it, ask your pharmacist.",
summary_title:"Call summary",transcript:"Transcript",
saved:"Saved to call logs",set_reminder:"Set reminder",no_logs:"No calls yet",back:"Back"
}};
const $=i=>document.getElementById(i),Q=s=>document.querySelectorAll(s);
const esc=s=>s.replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
let lang="",mode="text",stream,chk,hk="camera_hint",tick,secs=0,logs=[],rems=[],turns=[],topics=[],consents=[],callActive=false,callBusy=false,callRecognizer=null,activeRecognizer=null,stopActiveRecognizer=null,callListenPending=false,callVoiceBlocked=false,callListenTimer,langLoads={},speechGeneration=0,speechActive=false,screenReadTimer;
const t=k=>(T[lang]&&T[lang][k])||T.en[k];
const RX=[["urgent",/overdose|too much|double dose|swell|breath|rash|faint|vomit|allerg|chest|emergency|unconscious|bleed/i],["days",/how long|how many days|until when|for how|duration|course|finish/i],["dose",/how much|how many (tablets?|pills?)|dose|dosage|quantity/i],["food",/food|meal|eat|stomach|breakfast|lunch|dinner/i],["timing",/when|how often|how many times|\btimes?\b|twice|daily|morning|night|evening|schedule/i]];
function intent(en){const m=RX.find(([,r])=>r.test(en));return m?m[0]:"none"}
function normalizeCommand(s){return s.toLocaleLowerCase().normalize("NFKC").replace(/[\p{P}\p{S}]/gu," ").replace(/\s+/g," ").trim()}
function isStopCommand(text){
 const normalized=normalizeCommand(text);
 if(/^(?:(?:please|kindly)\s+)?(?:stop(?:\s+(?:the\s+)?call)?|end(?:\s+the)?\s+call|hang\s+up|bye|goodbye|good-bye|good\s+bye)$/.test(normalized))return true;
 const prompt=T[lang]?.call_stop_hint||T.en.call_stop_hint;
 const quoted=prompt.match(/[“"‘]([^”"’']+)[”"’']/);
 return !!quoted&&normalizeCommand(quoted[1])===normalized;
}
const bub=([w,x,en])=>`<div class="msg ${w==="me"?"me":"ai"}">${esc(x)}${en&&lang!=="en"?`<div style="opacity:.75;font-size:13px">English: ${esc(en)}</div>`:""}</div>`;
const summaryFor=tp=>`<p>${t("sum_asked")} ${tp.length?tp.map(x=>t("topic_"+x)).join(", "):"—"}</p><p>${t("sum_rx")} ${["dose_val","often_val","food_val","days_val"].map(k=>t(k)).join(", ")}</p><p>${t("sum_pharm")}</p>`;
const summarySpeech=tp=>[tp.length?`${t("sum_asked")} ${tp.map(x=>t("topic_"+x)).join(", ")}`:"",`${t("sum_rx")} ${["dose_val","often_val","food_val","days_val"].map(k=>t(k)).join(", ")}`,t("sum_pharm")].filter(Boolean).join(". ");
const setSt=(el,s)=>{el.textContent=s};
$("lang").innerHTML='<option value="" disabled selected>Choose…</option>'+L.map(([c,n])=>`<option value="${c}">${n}</option>`).join("");
function render(){
 Q("[data-t]").forEach(e=>e.textContent=t(e.dataset.t));
 const h=document.documentElement;h.dir=["ks","sd","ur"].includes(lang)?"rtl":"ltr";h.lang=lang||"en";
 $("pend").hidden=!lang||lang==="en"||!!T[lang];
 $("upload").disabled=$("optionsBtn").disabled=!lang;
 $("mt").disabled=$("mv").disabled=!lang;
 $("narrate").disabled=!lang;
 $("narrate").textContent=t(speechActive?"narrate_stop":"narrate_start");
 $("narrate").setAttribute("aria-pressed",String(speechActive));
 $("mic").hidden=$("micc").hidden=mode!=="voice";
 $("agreeText").hidden=mode!=="text";
 $("consentPrompt").textContent=t(mode==="voice"?"consent_voice_required":"consent_text_required");
 $("mt").classList.toggle("sel",mode==="text");$("mv").classList.toggle("sel",mode==="voice");
 $("hint").textContent=t(hk);$("q").placeholder=t("type_q");
 $("rows").innerHTML=[["💊","medicine"],["🔢","dose","dose_val"],["🕗","often","often_val"],["🍚","food","food_val"],["📅","days","days_val"]].map(([p,l,v])=>`<div class="row"><span><span class="pic">${p}</span> <b>${t(l)}</b></span><span>${v?t(v):"Sample Medicine A 500 mg"}</span></div>`).join("");
 Q(".pic").forEach(e=>e.hidden=mode!=="voice");
 $("ring").hidden=mode!=="voice";
 $("tr").innerHTML=turns.map(bub).join("");
 $("sumtxt").innerHTML=logs[0]?summaryFor(logs[0].topics):"";
 $("loglist").innerHTML=logs.length?logs.map(l=>`<div class="card"><b>${esc(l.time)}</b>${summaryFor(l.topics)}</div>`).join(""):`<p class="mut">${t("no_logs")}</p>`;
 $("remlist").innerHTML=rems.map(r=>`<div class="card">💊 ${esc(r)}</div>`).join("");
}
const API=()=>window.CONFIG&&CONFIG.API_URL;
async function post(path,body){
 let r;
 try{
  r=await fetch(CONFIG.API_URL+path,{method:"POST",headers:{"Content-Type":"application/json","X-Key":CONFIG.API_KEY||""},body:JSON.stringify(body)});
 }catch(e){
  throw new Error("Cannot reach the translation server. Check that Colab is running and config.js has its current Cloudflare tunnel URL.");
 }
 if(!r.ok){
  let detail="";
  try{detail=(await r.json()).detail||""}catch(e){detail=(await r.text()).trim()}
  throw new Error(detail||`Translation server returned HTTP ${r.status}`);
 }
 return r.json();
}
async function toEnglish(text){if(lang==="en")return text;if(!API())throw new Error("No translation server is configured. Add the current Colab tunnel URL to config.js.");return (await post("/to_english",{lang,text})).english}
async function loadLang(c){
 if(c==="en")return true;
 const missing=Object.keys(T.en).filter(k=>!T[c]?.[k]);
 if(!missing.length)return true;
 if(!API())return false;
 if(!langLoads[c]){
  const p=$("pend");p.textContent="Translating with the model. This can take a minute…";p.hidden=false;
  const texts=Object.fromEntries(missing.map(k=>[k,T.en[k]]));
  langLoads[c]=post("/translate",{lang:c,texts}).then(j=>{T[c]={...(T[c]||{}),...j};return true}).catch(e=>{
   if(lang===c){p.textContent=`Translation unavailable: ${e.message} Showing English.`;p.hidden=false}
   return false;
  }).finally(()=>{delete langLoads[c];if(lang===c)render()});
 }
 return langLoads[c];
}
function speak(s,done,force=false){
 const generation=++speechGeneration,finish=()=>{if(generation===speechGeneration){speechActive=false;renderNarrationButton();if(done)done()}};
 if((mode!=="voice"&&!force)||!("speechSynthesis" in window)||!VOICE[lang]){finish();return false}
 const p=VOICE[lang].slice(0,2).toLowerCase();
 if(!speechSynthesis.getVoices().some(v=>v.lang.toLowerCase().startsWith(p))){finish();return false}
 const parts=s.match(/[^.!?।॥؟]+[.!?।॥؟]+|[^.!?।॥؟]+$/g)||[s],chunks=[];let chunk="";
 parts.forEach(part=>{
  if(chunk&&chunk.length+part.length>180){chunks.push(chunk.trim());chunk=""}
  if(part.length>180)part.split(/\s+/).forEach(word=>{
   if(chunk&&chunk.length+word.length+1>180){chunks.push(chunk.trim());chunk=""}
   chunk+=(chunk?" ":"")+word;
  });
  else chunk+=part;
 });
 if(chunk.trim())chunks.push(chunk.trim());
 speechActive=true;renderNarrationButton();
 let index=0;
 const next=()=>{
  if(generation!==speechGeneration)return;
  if(index===chunks.length){finish();return}
  const u=new SpeechSynthesisUtterance(chunks[index++]);u.lang=VOICE[lang];u.onend=next;u.onerror=next;speechSynthesis.speak(u);
 };
 speechSynthesis.resume();next();return true;
}
function renderNarrationButton(){
 const button=$("narrate");if(!button)return;
 button.textContent=t(speechActive?"narrate_stop":"narrate_start");
 button.setAttribute("aria-pressed",String(speechActive));
}
function cancelSpeech(){speechGeneration++;speechActive=false;if("speechSynthesis" in window)speechSynthesis.cancel();renderNarrationButton()}
function readScreen(id,includeBody=true,manual=false,done){
 if((mode!=="voice"&&!manual)||!lang||!$(id))return false;
 const root=$(id),walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),parts=[];
 let node;
 while((node=walker.nextNode())){
  const text=node.nodeValue.trim(),parent=node.parentElement;
  if(!text||parent.closest("button,.btn,input,textarea,select,[hidden],script,style,.pic,.ring,details,[aria-hidden='true']"))continue;
  parts.push(text);
 }
 if(id==="home"){
  const banner=document.querySelector(".banner");
  if(banner&&banner.textContent.trim())parts.unshift(banner.textContent.trim());
 }
 const buttons=visibleButtons(id),labels=buttons.map(buttonLabel);
 const body=includeBody?parts.join(" ").replace(/\s+/g," ").trim():"";
 const text=[body,labels.length?`${t("navigation_prompt")} ${labels.join(", ")}`:""].filter(Boolean).join(". ");
 if(!text)return false;
 return speak(text,manual?done:labels.length?()=>listenForNavigation(id):done,manual);
}
function scheduleScreenRead(id){clearTimeout(screenReadTimer);screenReadTimer=setTimeout(()=>{if($(id).classList.contains("on"))readScreen(id)},120)}
function buttonLabel(button){return (button.innerText||button.textContent||"").replace(/\s+/g," ").trim()}
function visibleButtons(id){
 const root=$(id);
 return Array.from(root.querySelectorAll("button:not(:disabled),.btn:not(:disabled)")).filter(button=>{
  for(let parent=button;parent&&parent!==root;parent=parent.parentElement)if(parent.hidden||parent.getAttribute("aria-hidden")==="true")return false;
  return !!buttonLabel(button);
 });
}
function findButtonBySpeech(text,id){
 const target=normalizeCommand(text);
 return visibleButtons(id).find(button=>{
  const key=button.dataset.t||button.querySelector("[data-t]")?.dataset.t;
  return normalizeCommand(buttonLabel(button))===target||(key&&normalizeCommand(T.en[key]||"")===target);
 });
}
function isVerbalAgreement(text){return /^(?:(?:yes|okay|ok) )?i (?:do )?(?:agree|accept|consent)\b/.test(normalizeCommand(text))}
function listenForNavigation(id){
 if(mode!=="voice"||!lang||!$(id).classList.contains("on"))return;
 const status=$("navst");status.hidden=false;
 listen(async spoken=>{
  if(id==="cs"&&isVerbalAgreement(spoken)){status.hidden=true;consentOk();return}
  let button=findButtonBySpeech(spoken,id);
   if(button){status.hidden=true;button.click();return}
   let english=lang==="en"?spoken:"",translationError;
   if(lang!=="en"){
   try{
     english=await toEnglish(spoken);
   }catch(e){translationError=e}
  }
   if(id==="cs"&&english&&isVerbalAgreement(english)){status.hidden=true;consentOk();return}
   if(!translationError&&lang!=="en")button=visibleButtons(id).find(candidate=>{
    const key=candidate.dataset.t||candidate.querySelector("[data-t]")?.dataset.t;
    return key&&normalizeCommand(T.en[key]||"")===normalizeCommand(english);
   });
  if(button){status.hidden=true;button.click();return}
  setSt(status,translationError?`Could not translate that choice: ${translationError.message}`:t("navigation_retry"));
  const choices=visibleButtons(id).map(buttonLabel).join(", ");
  speak(`${t("navigation_retry")} ${choices}`,()=>listenForNavigation(id));
 },status,false,()=>scheduleScreenRead(id));
}
function listen(done,el,forCall=false,onEmpty){
 if(mode!=="voice"){setSt(el,t("voice_na"));return}
 const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!SR||!VOICE[lang]){setSt(el,t("voice_na"));return}
 const r=new SR();r.lang=VOICE[lang];r.continuous=true;r.interimResults=true;
 let transcript="",heard=false,submitted=false,blocked=false,silenceTimer;
 activeRecognizer=r;
 stopActiveRecognizer=()=>{blocked=true;r.stop()};
 if(forCall)callRecognizer=r;
 r.onstart=()=>setSt(el,t("listening"));
 r.onresult=e=>{
  transcript=Array.from(e.results,result=>result[0].transcript.trim()).filter(Boolean).join(" ");
  setSt(el,transcript||t("listening"));
  clearTimeout(silenceTimer);
  if(transcript)silenceTimer=setTimeout(()=>r.stop(),2000);
 };
 r.onerror=e=>{
  if(e.error==="not-allowed"||e.error==="service-not-allowed"){setSt(el,"Microphone permission denied.");blocked=true;if(forCall)callVoiceBlocked=true}
  else if(e.error==="no-speech")setSt(el,"Didn't hear anything. Listening again…");
  else setSt(el,t("voice_na"));
 };
 r.onend=()=>{
  clearTimeout(silenceTimer);
  if(transcript&&!submitted){submitted=true;heard=true;done(transcript)}
  if(forCall){
   if(callRecognizer===r)callRecognizer=null;
   if(callActive&&!callBusy&&!callVoiceBlocked&&(callListenPending||!heard)){callListenPending=false;scheduleCallListen()}
  }else{
   if(!heard&&!blocked&&onEmpty)onEmpty();
   if(el.textContent===t("listening"))setSt(el,"");
  }
  if(activeRecognizer===r){activeRecognizer=null;stopActiveRecognizer=null}
 };
 try{r.start()}catch(e){
  if(forCall)callRecognizer=null;
  if(activeRecognizer===r){activeRecognizer=null;stopActiveRecognizer=null}
  setSt(el,`Could not start voice input: ${e.message}`);
 }
}
function scheduleCallListen(delay=350){clearTimeout(callListenTimer);callListenTimer=setTimeout(()=>listenForCall(),delay)}
function listenForCall(manual=false){
 if(!callActive||mode!=="voice"||callBusy)return;
 if(callVoiceBlocked&&!manual)return;
 if(callRecognizer){callListenPending=true;return}
 if(manual)callVoiceBlocked=false;
 callListenPending=false;
 listen(ask,$("st2"),true);
}
function addMsg(w,x,en){const m=[w,x,en];turns.push(m);$("cb").insertAdjacentHTML("beforeend",bub(m));$("cb").lastChild.scrollIntoView({block:"nearest"})}
async function ask(text){
 text=(text||"").trim();if(!text)return;
 const inCall=callActive;
 if(inCall&&mode==="voice"){
  const button=findButtonBySpeech(text,"call");
  if(button){button.click();return}
 }
 if(inCall&&isStopCommand(text)){addMsg("me",text);endCall();return}
 if(inCall)callBusy=true;
 $("q").value="";setSt($("st2"),t("working"));
 let en;try{en=await toEnglish(text)}catch(e){
  addMsg("me",text);setSt($("st2"),`Translation unavailable: ${e.message}`);
  if(inCall){callBusy=false;if(mode==="voice")scheduleCallListen(800)}
  return;
 }
 addMsg("me",text,en);
 if(isStopCommand(en)){endCall();return}
 const i=intent(en);if(!topics.includes(i))topics.push(i);
 const key="ans_"+i,a=lang==="en"?T.en[key]:T[lang]&&T[lang][key];
 if(!a){
  setSt($("st2"),`No ${L.find(([c])=>c===lang)?.[1]||lang} translation is available for this reply.`);
  if(inCall){callBusy=false;if(mode==="voice")scheduleCallListen(800)}
  return;
 }
 setSt($("st2"),"");addMsg("ai",a);
 if(inCall&&mode==="voice")speak(a,()=>{callBusy=false;listenForCall()});
 else{if(inCall)callBusy=false}
}
function stopCam(){clearInterval(chk);stream&&stream.getTracks().forEach(x=>x.stop());stream=null;$("vid").hidden=$("fr").hidden=$("snap").hidden=true}
function show(id){
 Q(".screen").forEach(s=>s.classList.toggle("on",s.id===id));
 if(id!=="up")stopCam();
 $("navst").hidden=true;
 clearTimeout(screenReadTimer);
 if(id!=="call"&&id!=="cs")cancelSpeech();
 scrollTo(0,0);
 if(!["call","cs","sum"].includes(id))scheduleScreenRead(id);
}
function check(){const v=$("vid"),c=$("cv");if(!v.videoWidth)return;c.width=96;c.height=72;const x=c.getContext("2d");x.drawImage(v,0,0,96,72);const d=x.getImageData(0,0,96,72).data,g=[];let s=0,e=0;for(let i=0;i<d.length;i+=4){const y=.3*d[i]+.59*d[i+1]+.11*d[i+2];g.push(y);s+=y}const m=s/g.length;for(let i=1;i<g.length;i++)e+=Math.abs(g[i]-g[i-1]);e/=g.length;hk=m<60?"hint_dark":e<4?"hint_blur":"hint_ok";$("hint").textContent=t(hk)}
async function openUp(){show("up");$("shot").hidden=$("usep").hidden=$("retake").hidden=true;hk="camera_hint";render();
 try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:"environment"}});const v=$("vid");v.srcObject=stream;await v.play();v.hidden=$("fr").hidden=$("snap").hidden=false;chk=setInterval(check,700)}
 catch(e){hk="cam_off";$("hint").textContent=t(hk)}}
function preview(src){stopCam();$("shot").src=src;$("shot").hidden=$("usep").hidden=$("retake").hidden=false}
function openConsent(){
 show("cs");render();setSt($("cst"),"");cancelSpeech();
 const prompt=`${t("consent_body")} ${t(mode==="voice"?"consent_voice_required":"consent_text_required")}`;
 const buttons=visibleButtons("cs").map(buttonLabel);
 const narration=mode==="voice"?`${prompt} ${t("navigation_prompt")} ${buttons.join(", ")}`:prompt;
 speak(narration,mode==="voice"?()=>listenForNavigation("cs"):undefined);
}
function consentOk(){consents.push({granted:true,time:new Date().toISOString(),lang});startCall()}
function startCall(){show("call");$("cb").innerHTML="";turns=[];topics=[];secs=0;$("clock").textContent="0:00";setSt($("st2"),"");
 callActive=true;callBusy=mode==="voice";callVoiceBlocked=false;callListenPending=false;
 cancelSpeech();
 tick=setInterval(()=>{secs++;$("clock").textContent=Math.floor(secs/60)+":"+String(secs%60).padStart(2,"0")},1000);
 const callButtons=visibleButtons("call").map(buttonLabel);
 const greeting=`${t("greet")} ${t("call_stop_hint")} ${callButtons.length?`${t("call_buttons_prompt")} ${callButtons.join(", ")}`:""}`;
 addMsg("ai",greeting);
 if(mode==="voice")speak(greeting,()=>{callBusy=false;listenForCall()});
 else callBusy=false;
}
function chooseMode(next){
 const wasChoosing=!$("modeDialog").hidden;
 mode=next;
 cancelSpeech();
 if(stopActiveRecognizer)stopActiveRecognizer();
 $("navst").hidden=true;
 $("modeDialog").hidden=true;
 $("appContent").inert=false;
 render();
 if(wasChoosing)$("lang").focus();
 if(mode==="voice"&&lang)scheduleScreenRead(document.querySelector(".screen.on").id);
}
function toggleNarration(){
 if(speechActive){
  cancelSpeech();
  const current=document.querySelector(".screen.on");
  if(callActive&&mode==="voice"){callBusy=false;listenForCall()}
  else if(mode==="voice"&&lang&&current)listenForNavigation(current.id);
  return;
 }
 const current=document.querySelector(".screen.on"),voiceCall=callActive&&mode==="voice";
 if(!lang||!current)return;
 if(voiceCall)callBusy=true;
 if(stopActiveRecognizer)stopActiveRecognizer();
 const started=readScreen(current.id,true,true,()=>{
  if(voiceCall&&callActive){callBusy=false;listenForCall()}
  else if(mode==="voice")listenForNavigation(current.id);
 });
 if(!started){
  if(voiceCall&&callActive){callBusy=false;listenForCall()}
  setSt($("navst"),t("voice_na"));$("navst").hidden=false;
 }
}
$("modeText").onclick=()=>chooseMode("text");
$("modeVoice").onclick=()=>chooseMode("voice");
$("modeClose").onclick=()=>chooseMode("text");
$("modeDialog").onclick=e=>{if(e.target===$("modeDialog"))chooseMode("text")};
document.onkeydown=e=>{if(e.key==="Escape"&&!$("modeDialog").hidden)chooseMode("text")};
$("lang").onchange=async e=>{lang=e.target.value;render();const ready=await loadLang(lang);if(mode==="voice"&&ready)scheduleScreenRead("home")};
$("mt").onclick=()=>chooseMode("text");$("mv").onclick=()=>chooseMode("voice");
$("narrate").onclick=toggleNarration;
$("upload").onclick=openUp;$("optionsBtn").onclick=()=>{show("options");if(mode==="text")toggleNarration()};$("ok").onclick=openConsent;
$("snap").onclick=()=>{const v=$("vid"),c=$("cv");c.width=v.videoWidth;c.height=v.videoHeight;c.getContext("2d").drawImage(v,0,0);preview(c.toDataURL("image/jpeg",.85))};
$("file").onchange=e=>{const f=e.target.files[0];if(f){const r=new FileReader();r.onload=()=>preview(r.result);r.readAsDataURL(f)}};
$("usep").onclick=$("sample").onclick=()=>show("cf");
$("retake").onclick=openUp;
$("agreeText").onclick=consentOk;
$("micc").onclick=()=>{if(mode!=="voice")return;cancelSpeech();listen(async x=>{try{
 if(isVerbalAgreement(x)){consentOk();return}
 const en=await toEnglish(x);
 isVerbalAgreement(en)?consentOk():setSt($("cst"),t("consent_voice_retry"));
}catch(e){setSt($("cst"),`Translation unavailable: ${e.message}`)}},$("cst"))};
$("mic").onclick=()=>listenForCall(true);
$("send").onclick=()=>ask($("q").value);
$("q").onkeydown=e=>{if(e.key==="Enter")$("send").click()};
function endCall(){
 if(!callActive)return;
 const completedTopics=[...topics];
 callActive=false;callBusy=false;callListenPending=false;clearTimeout(callListenTimer);
 if(callRecognizer){callRecognizer.stop();callRecognizer=null}
 clearInterval(tick);
 logs.unshift({time:new Date().toLocaleString()+" · "+$("clock").textContent,topics:completedTopics});
 render();show("sum");
 if(mode==="voice")speak(summarySpeech(completedTopics),()=>readScreen("sum",false));
}
$("end").onclick=endCall;
$("toRem").onclick=$("remb").onclick=()=>show("rm");
$("logsb").onclick=()=>show("lg");
$("setrem").onclick=()=>{rems.push($("t1").value+" · "+$("t2").value+" — Sample Medicine A 500 mg");render()};
Q(".back").forEach(b=>b.onclick=()=>show("home"));
$("en").value=JSON.stringify(T.en,null,1);
$("apply").onclick=()=>{try{Object.assign(T,JSON.parse($("imp").value));$("st").textContent="Loaded "+Object.keys(T).length+" languages";render()}catch(e){$("st").textContent="That isn’t valid JSON."}};
render();
 $("modeText").focus();
fetch("translations.json").then(r=>r.ok?r.json():{}).then(j=>{delete j.en;Object.assign(T,j);render()}).catch(()=>{});
