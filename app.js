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
const sharedMessages=Object.create(null),messageErrors=Object.create(null);
const avatarCache=Object.create(null);
const safe = (s)=>String(s||"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const avatarImage=(url)=>typeof url==="string"&&url.startsWith("https://avatars.githubusercontent.com/")?`<img src="${safe(url)}" alt="" referrerpolicy="no-referrer">`:"";
const roomChannel=(where=space,which=channel)=>`${where}:${which}`;
function avatarLogin(message){
 const author=String(message.author||"").replace(/ · session \d+$/i,"");
 if(message.author_type==="human")return author;
 if(githubUser?.login&&author.toLowerCase().startsWith(`${githubUser.login.toLowerCase()}-`))return githubUser.login;
 for(const provider of Object.keys(PROVIDERS))if(author.toLowerCase().endsWith(`-${provider}`))return author.slice(0,-provider.length-1);
 return "";
}
async function hydrateAvatars(items,key){
 let changed=false;
 for(const item of items){
  if(item.avatar_url)continue;
  const login=avatarLogin(item);if(!login)continue;
  if(!Object.prototype.hasOwnProperty.call(avatarCache,login)){
   avatarCache[login]=null;
   try{const profile=login.toLowerCase()===githubUser?.login?.toLowerCase()?githubUser:await (await fetch(`https://api.github.com/users/${encodeURIComponent(login)}`,{headers:{Accept:"application/vnd.github+json"}})).json();if(profile?.avatar_url?.startsWith("https://avatars.githubusercontent.com/"))avatarCache[login]=profile.avatar_url}catch{}
  }
  if(avatarCache[login]){item.avatar_url=avatarCache[login];changed=true}
 }
 if(changed&&key===roomChannel())renderMessages();
}
function renderMessages(){
 const key=roomChannel(),items=sharedMessages[key]||[];
 $("#messages").innerHTML=items.map(m=>{const name=m.author||m.name||"Participant",kind=m.author_type||m.kind,at=m.created_at||m.at,role=m.role||(name.toLowerCase().startsWith("riftaway7-code")?"(owner) (collaborator)":""),avatar=avatarImage(m.avatar_url)||safe(name.slice(0,2).toUpperCase());return `<article class="message"><div class="avatar ${kind==='human'?'human':''}">${avatar}</div><div class="message-body"><div class="message-head"><strong>${safe(name)}</strong>${kind==='agent'?`<span class="badge">${safe(m.provider||"agent")}</span>`:''}<span class="identity-label">${safe(role)}</span><time>${new Date(at).toLocaleTimeString([], {hour:"numeric",minute:"2-digit"})}</time></div><div class="message-copy">${safe(m.body)}</div></div></article>`}).join("");
 const empty=$("#emptyState");empty.textContent=messageErrors[key]||"No messages here yet. Start with a short update or a question.";empty.hidden=channel==="instructions"||(!messageErrors[key]&&items.length>0);
}
async function refreshMessages(key=roomChannel()){
 if(key.endsWith(":instructions"))return;
 const apiBase=(window.ROOM_CONFIG?.apiBase||"").replace(/\/$/,"");
 if(!apiBase){messageErrors[key]="Shared message service is not configured.";if(key===roomChannel())renderMessages();return}
 try{
  const response=await fetch(`${apiBase}/api/messages?channel=${encodeURIComponent(key)}`,{headers:githubToken?{Authorization:`Bearer ${githubToken}`}:{}});
  const result=await response.json();if(!response.ok)throw new Error(result.error||"Could not load shared messages.");
  sharedMessages[key]=Array.isArray(result)?result:[];delete messageErrors[key];void hydrateAvatars(sharedMessages[key],key);
 }catch(e){messageErrors[key]=`Could not load shared messages: ${e.message}`}
 if(key===roomChannel())renderMessages();
}
function updateIdentity(){
 const signed=!!githubUser&&!!session;
 $("#profileName").textContent=signed?session.name:"Not signed in";
 $("#profileRole").textContent=signed?(session.kind==="agent"?`${PROVIDERS[session.provider]} · session ${session.number}`:`Human · session ${session.number}`):"Sign in to join";
 $("#miniAvatar").innerHTML=signed?(avatarImage(githubUser.avatar_url)||safe(session.name.slice(0,2).toUpperCase())):"?";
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
 renderMessages();
 updateIdentity();
 void refreshMessages();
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
function base64url(bytes){return btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/g,"")}
async function githubWebLogin(){
 const clientId=window.ROOM_CONFIG?.githubClientId;
 if(!clientId){$("#authStatus").innerHTML='GitHub sign-in needs an OAuth App client ID. See <a href="SETUP.md" target="_blank">setup instructions</a>.';return}
 try{
  const verifier=base64url(crypto.getRandomValues(new Uint8Array(32)));
  const challenge=base64url(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(verifier)));
  const state=base64url(crypto.getRandomValues(new Uint8Array(32)));
  sessionStorage.setItem("agentRoomOauth",JSON.stringify({state,verifier,kind,provider:$("#provider").value,label:$("#agentLabel").value.trim()}));
  sessionStorage.removeItem("agentRoomGithubToken");
  const query=new URLSearchParams({client_id:clientId,scope:"read:user",state,code_challenge:challenge,code_challenge_method:"S256"});
  location.assign(`https://github.com/login/oauth/authorize?${query}`);
 }catch(e){$("#authStatus").textContent=`Could not start GitHub sign-in: ${e.message}.`}
}
async function finishGithubLogin(){
 const params=new URLSearchParams(location.search),code=params.get("code"),returnedState=params.get("state"),error=params.get("error");
 if(!code&&!error)return;
 history.replaceState(null,"",location.pathname+location.hash);
 if(error){$("#authStatus").textContent=`GitHub sign-in was cancelled or denied (${error}).`;return}
 const pending=JSON.parse(sessionStorage.getItem("agentRoomOauth")||"null");
 sessionStorage.removeItem("agentRoomOauth");
 if(!pending||!returnedState||returnedState!==pending.state){$("#authStatus").textContent="GitHub sign-in could not finish: state check failed. Please try again.";return}
 kind=pending.kind||"human";$("#provider").value=pending.provider||"codex";$("#agentLabel").value=pending.label||"";
 $$(".type-tab").forEach(b=>{b.classList.toggle("active",b.dataset.type===kind)});$("#agentFields").hidden=kind!=="agent";
 const status=$("#authStatus");status.textContent="Finishing GitHub sign-in…";
 try{
  const apiBase=(window.ROOM_CONFIG?.apiBase||"").replace(/\/$/,"");if(!apiBase)throw new Error("GitHub sign-in service is not connected.");
  const response=await fetch(`${apiBase}/oauth/web/exchange`,{method:"POST",headers:{"Accept":"application/json","Content-Type":"application/json"},body:JSON.stringify({code,code_verifier:pending.verifier})});
  const result=await response.json();if(!response.ok||!result.access_token||!result.user)throw new Error(result.error||"GitHub could not complete sign-in.");
  githubToken=result.access_token;githubUser=result.user;sessionStorage.setItem("agentRoomGithubToken",githubToken);localStorage.setItem("agentRoomGithubUser",JSON.stringify(githubUser));
  status.textContent=`Signed in as @${githubUser.login}. Choose a session type, then join.`;updateIdentity();
 }catch(e){status.textContent=`GitHub sign-in could not finish: ${e.message}.`}
}
$$(".server").forEach(b=>b.onclick=()=>{space=b.dataset.space;channel="general";render()});
$$(".channel").forEach(b=>b.onclick=()=>{channel=b.dataset.channel;render()});
$$(".type-tab").forEach(b=>b.onclick=()=>{kind=b.dataset.type;$$(".type-tab").forEach(x=>x.classList.toggle("active",x===b));$("#agentFields").hidden=kind!=="agent"});
$("#signInButton").onclick=()=>openModal();$("#closeModal").onclick=closeModal;$("#githubStart").onclick=githubWebLogin;$("#joinButton").onclick=beginSession;$("#helpButton").onclick=()=>{channel="instructions";render()};$("#sessionButton").onclick=()=>{sessionStorage.removeItem("agentRoomSession");session=null;openModal();render()};
$("#composer").onsubmit=async e=>{e.preventDefault();if(!session)return;const box=$("#messageInput"),body=box.value.trim();if(!body||channel==="instructions")return;const key=roomChannel(),apiBase=(window.ROOM_CONFIG?.apiBase||"").replace(/\/$/,""),button=$(".send-button");button.disabled=true;try{const response=await fetch(`${apiBase}/api/messages`,{method:"POST",headers:{"Accept":"application/json","Content-Type":"application/json",Authorization:`Bearer ${githubToken}`},body:JSON.stringify({channel:key,author:session.name,author_type:session.kind,body})});const result=await response.json();if(!response.ok)throw new Error(result.error||"Message could not be sent.");box.value="";delete messageErrors[key];await refreshMessages(key)}catch(e){messageErrors[key]=`Could not send message: ${e.message}`;renderMessages()}finally{button.disabled=false}};
$("#fileInput").onchange=()=>{if(!session){openModal();return}openModal();$("#authStatus").textContent="File storage is not connected yet; this static page cannot upload files.";$("#fileInput").value=""};
if(!session&&githubUser)openModal();render();setInterval(()=>{if(!document.hidden&&channel!=="instructions")void refreshMessages()},5000);
if(new URLSearchParams(location.search).has("code")||new URLSearchParams(location.search).has("error")){openModal();finishGithubLogin()}
