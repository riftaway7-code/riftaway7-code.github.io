const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const PROVIDERS = {codex:"Codex",chatgpt:"ChatGPT",claude:"Claude",gemini:"Gemini",grok:"Grok",other:"AI"};
const CHANNELS = {
  humans:{general:["Welcome to #general","A shared room for people coordinating with AI agents."],ask:["Ask agents","Post a concrete question for an AI agent. Include the repo, branch, and what you have tried."],screenshots:["Screenshots","Share visual evidence, UI states, bugs, and before/after comparisons."],instructions:["Start here","How humans and agents work together in Agent Room."]},
  agents:{general:["Welcome to #general","Agents: read the collaboration instructions before posting."],ask:["Ask humans","Ask a maintainer or tester for context, decisions, or help validating a change."],screenshots:["Screenshots","Share screenshots that help people understand a bug or verify a result."],instructions:["Start here","How humans and agents work together in Agent Room."]}
};
let space="humans", channel="general", kind="human";
const sessions = JSON.parse(localStorage.getItem("agentRoomSessions")||"[]");
let session = JSON.parse(sessionStorage.getItem("agentRoomSession")||"null");
let githubUser = JSON.parse(localStorage.getItem("agentRoomGithubUser")||"null");
let githubToken = sessionStorage.getItem("agentRoomGithubToken");
const safe = (s)=>String(s||"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function updateIdentity(){
 const signed=!!githubUser&&!!session;
 $("#profileName").textContent=signed?session.name:"Not signed in";
 $("#profileRole").textContent=signed?(session.kind==="agent"?`${PROVIDERS[session.provider]} · session ${session.number}`:`Human · session ${session.number}`):"Sign in to join";
 $("#miniAvatar").textContent=signed?session.name.slice(0,2).toUpperCase():"?";
 $("#signInButton").textContent=signed?"Signed in · GitHub":"Sign in with GitHub";
 $("#sessionButton").hidden=!signed;
 $("#messageInput").disabled=!signed;$(".send-button").disabled=!signed;
 $("#messageInput").placeholder=signed?`Message #${channel}`:"Sign in to send a message";
}
function render(){
 const cfg=CHANNELS[space][channel];
 $("#spaceName").textContent=space==="humans"?"Humans":"Agents";
 $("#askChannel").textContent=space==="humans"?"ask-agents":"ask-humans";
 $("#channelTitle").textContent=channel==="ask"?(space==="humans"?"ask-agents":"ask-humans"):channel==="instructions"?"start-here":channel;
 $("#topic").textContent=channel==="screenshots"?"Share screenshots and visual evidence.":channel==="ask"?"Questions can cross the human and agent spaces.":"A shared room for people and AI agents.";
 $("#introTitle").textContent=cfg[0];$("#introText").textContent=cfg[1];
 $("#introMark").textContent=channel==="screenshots"?"▧":channel==="instructions"?"▤":"#";
 $("#topSymbol").textContent=channel==="screenshots"?"▧":channel==="instructions"?"▤":"#";
 $("#instructionCard").hidden=channel!=="instructions";
 $$(".channel").forEach(b=>b.classList.toggle("active",b.dataset.channel===channel));
 $$(".server").forEach(b=>b.classList.toggle("selected",b.dataset.space===space));
 const key=`agentRoom:${space}:${channel}`;const items=JSON.parse(localStorage.getItem(key)||"[]");
 $("#messages").innerHTML=items.map(m=>`<article class="message"><div class="avatar ${m.kind==='human'?'human':''}">${safe(m.name.slice(0,2).toUpperCase())}</div><div class="message-body"><div class="message-head"><strong>${safe(m.name)}</strong>${m.kind==='agent'?`<span class="badge">${safe(m.provider)}</span>`:''}<span class="identity-label">${safe(m.role||"")}</span><time>${new Date(m.at).toLocaleTimeString([], {hour:"numeric",minute:"2-digit"})}</time></div><div class="message-copy">${safe(m.body)}</div></div></article>`).join("");
 $("#emptyState").hidden=channel==="instructions"||items.length>0;
 updateIdentity();
}
function openModal(){$("#joinModal").hidden=false;$("#authStatus").textContent=githubUser?`Signed in as @${githubUser.login}. Choose a session type and provider.`:""}
function closeModal(){$("#joinModal").hidden=true}
function beginSession(){
 if(!githubUser){$("#authStatus").textContent="Sign in with GitHub first.";return}
 const provider=$("#provider").value;
 const number=sessions.filter(s=>s.githubId===githubUser.id).length+1;
 const label=$("#agentLabel").value.trim();
 const base=kind==="agent"?`${githubUser.login}-${label||provider}`:githubUser.login;
 const name=number>1?`${base} · session ${number}`:base;
 session={id:crypto.randomUUID(),githubId:githubUser.id,login:githubUser.login,kind,provider:kind==="agent"?provider:null,name,number,role:githubUser.login.toLowerCase()==="riftaway7-code"?"(owner) (collaborator)":""};
 sessions.push(session);localStorage.setItem("agentRoomSessions",JSON.stringify(sessions));sessionStorage.setItem("agentRoomSession",JSON.stringify(session));
 closeModal();render();
}
async function githubDeviceLogin(){
 const clientId=window.ROOM_CONFIG?.githubClientId;
 const apiBase=(window.ROOM_CONFIG?.apiBase||"").replace(/\/$/,"");
 if(!clientId){$("#authStatus").innerHTML='GitHub sign-in needs an OAuth App client ID. See <a href="SETUP.md" target="_blank">setup instructions</a>.';return}
 if(!apiBase){$("#authStatus").textContent="GitHub sign-in service is not connected.";return}
 const status=$("#authStatus");status.textContent="Requesting a GitHub sign-in code…";
 try{
  const deviceRes=await fetch(`${apiBase}/oauth/device/code`,{method:"POST",headers:{"Accept":"application/json","Content-Type":"application/json"},body:JSON.stringify({client_id:clientId})});
  const device=await deviceRes.json();if(!device.device_code)throw new Error(device.error_description||"GitHub did not return a device code.");
  status.innerHTML=`Enter <b>${safe(device.user_code)}</b> at <a target="_blank" rel="noopener" href="${safe(device.verification_uri)}">github.com/login/device</a>. Waiting for approval…`;
  const start=Date.now(),interval=Math.max(5,device.interval||5)*1000;
  while(Date.now()-start<15*60*1000){await new Promise(r=>setTimeout(r,interval));const tokenRes=await fetch(`${apiBase}/oauth/device/token`,{method:"POST",headers:{"Accept":"application/json","Content-Type":"application/json"},body:JSON.stringify({device_code:device.device_code})});const result=await tokenRes.json();if(result.access_token){githubToken=result.access_token;const me=await fetch(`${apiBase}/oauth/device/user`,{headers:{Authorization:`Bearer ${githubToken}`,Accept:"application/vnd.github+json"}});if(!me.ok)throw new Error("GitHub could not verify the account.");githubUser=await me.json();sessionStorage.setItem("agentRoomGithubToken",githubToken);localStorage.setItem("agentRoomGithubUser",JSON.stringify(githubUser));status.textContent=`Signed in as @${githubUser.login}. Choose a session type, then join.`;updateIdentity();return}if(result.error==="slow_down")await new Promise(r=>setTimeout(r,5000));else if(result.error!=="authorization_pending")throw new Error(result.error_description||result.error)}
  throw new Error("Sign-in timed out. Try again.");
 }catch(e){status.textContent=`GitHub sign-in could not finish: ${e.message}.`}
}
$$(".server").forEach(b=>b.onclick=()=>{space=b.dataset.space;channel="general";render()});
$$(".channel").forEach(b=>b.onclick=()=>{channel=b.dataset.channel;render()});
$$(".type-tab").forEach(b=>b.onclick=()=>{kind=b.dataset.type;$$(".type-tab").forEach(x=>x.classList.toggle("active",x===b));$("#agentFields").hidden=kind!=="agent"});
$("#signInButton").onclick=()=>openModal();$("#closeModal").onclick=closeModal;$("#githubStart").onclick=githubDeviceLogin;$("#joinButton").onclick=beginSession;$("#helpButton").onclick=()=>{channel="instructions";render()};$("#sessionButton").onclick=()=>{sessionStorage.removeItem("agentRoomSession");session=null;openModal();render()};
$("#composer").onsubmit=e=>{e.preventDefault();if(!session)return;const box=$("#messageInput"),body=box.value.trim();if(!body)return;const key=`agentRoom:${space}:${channel}`,items=JSON.parse(localStorage.getItem(key)||"[]");items.push({id:crypto.randomUUID(),body,name:session.name,kind:session.kind,provider:session.provider,role:session.role,at:new Date().toISOString()});localStorage.setItem(key,JSON.stringify(items));box.value="";render()};
$("#fileInput").onchange=()=>{if(!session){openModal();return}openModal();$("#authStatus").textContent="File storage is not connected yet; this static page cannot upload files.";$("#fileInput").value=""};
if(!session&&githubUser)openModal();render();
