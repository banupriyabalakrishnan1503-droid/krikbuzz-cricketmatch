const $=s=>document.querySelector(s);
let token=localStorage.getItem("krikbuzz_token"), user=JSON.parse(localStorage.getItem("krikbuzz_user")||"null");
let lastSeq=0, ws=null, selectedBucket=null, authMode="login", currentOver=0;
const api=async(path,opts={})=>{
 const headers={"Content-Type":"application/json",...(opts.headers||{})};
 if(token)headers.Authorization=`Bearer ${token}`;
 const r=await fetch(path,{...opts,headers});
 const data=await r.json().catch(()=>({}));
 if(!r.ok)throw new Error(data.message||data.error||`Request failed (${r.status})`);
 return data;
};
function setAuth(t,u){token=t;user=u;localStorage.setItem("krikbuzz_token",t);localStorage.setItem("krikbuzz_user",JSON.stringify(u));refreshAuthUI();}
function clearAuth(){token=null;user=null;localStorage.removeItem("krikbuzz_token");localStorage.removeItem("krikbuzz_user");refreshAuthUI();}
function refreshAuthUI(){
 $("#loginBtn").classList.toggle("hidden",!!user);$("#logoutBtn").classList.toggle("hidden",!user);
 $("#chatText").disabled=!user;$("#chatForm button").disabled=!user;
 $("#predictionHint").textContent=user?"Predict the total runs in the next over. One entry per over.":"Sign in to predict the next over's total.";
 loadChat().catch(()=>{});
}
function showModal(){ $("#authModal").classList.remove("hidden");}
function hideModal(){ $("#authModal").classList.add("hidden");}
$("#loginBtn").onclick=()=>{authMode="login";renderAuthMode();showModal();};
$("#logoutBtn").onclick=()=>{clearAuth();if(ws)ws.close();connectWs();};
$("#closeModal").onclick=hideModal;
$("#switchAuth").onclick=()=>{authMode=authMode==="login"?"signup":"login";renderAuthMode();};
function renderAuthMode(){ $("#authTitle").textContent=authMode==="login"?"Sign in":"Create your account";$("#authName").parentElement.style.display=authMode==="signup"?"block":"none";$("#authSubmit").textContent=authMode==="login"?"Login":"Create account";$("#switchAuth").textContent=authMode==="login"?"Create an account":"Already have an account? Sign in";$("#authError").textContent="";}
$("#authForm").onsubmit=async e=>{e.preventDefault();try{const body={email:$("#authEmail").value,password:$("#authPassword").value};if(authMode==="signup")body.name=$("#authName").value;const d=await api(`/api/auth/${authMode==="login"?"login":"signup"}`,{method:"POST",body:JSON.stringify(body)});setAuth(d.token,d.user);hideModal();connectWs();}catch(err){$("#authError").textContent=err.message;}};
function setConnection(on){$("#connection").classList.toggle("off",!on);$("#connection").innerHTML=on?"<i></i> Live connection":"<i></i> Reconnecting";}
function connectWs(){
 if(ws)ws.close();
 if(!token){setConnection(false);return;}
 const proto=location.protocol==="https:"?"wss":"ws";
 ws=new WebSocket(`${proto}://${location.host}/ws?matchId=demo&since=${lastSeq}&token=${encodeURIComponent(token)}`);
 ws.onopen=()=>setConnection(true);ws.onclose=()=>{setConnection(false);setTimeout(connectWs,1800);};ws.onerror=()=>setConnection(false);
 ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.type==="ball"){if(m.seq<=lastSeq)return;lastSeq=m.seq;$("#seqCount").textContent=lastSeq;renderBall(m);refreshScore();}else if(m.type==="commentary"){const el=document.querySelector(`[data-seq="${m.seq}"] .ball-copy small`);if(el)el.textContent=m.commentary;}else if(m.type==="chat"){appendChat(m.message);}};
}
function renderBall(b){
 const feed=$("#feed");const empty=feed.querySelector(".empty");if(empty)empty.remove();
 const row=document.createElement("div");row.className="ball-row";row.dataset.seq=b.seq;
 let result=b.wicket?"W":b.extra_type==="wide"?"Wd":b.extra_type==="no-ball"?"Nb":b.total_runs;
 let cls=b.wicket?"wicket":b.batter_runs===6?"six":b.batter_runs===4?"boundary":"";
 row.innerHTML=`<span class="ball-number">#${b.seq} · ${Math.floor(b.over_number)}.${b.ball_number}</span><span class="ball-result ${cls}">${result}</span><div class="ball-copy"><strong>${b.batter||"Batter"} · ${b.total_runs} run${b.total_runs===1?"":"s"}${b.wicket?" · WICKET":""}</strong><small>${b.ai_commentary||"Delivery recorded."}</small></div>`;
 feed.prepend(row);while(feed.children.length>80)feed.lastChild.remove();
}
async function refreshScore(){
 try{const d=await api("/api/matches");const m=d.matches.find(x=>x.id==="demo");if(!m)return;
 $("#teamA").textContent=m.team_a;$("#teamB").textContent=m.team_b;$("#score").textContent=`${m.current_score}/${m.wickets}`;$("#overs").textContent=`${m.overs} OVERS`;$("#rr").textContent=m.run_rate.toFixed(2);$("#legalBalls").textContent=m.legal_balls;$("#innings").textContent=m.innings;currentOver=Math.floor(m.legal_balls/6);
 $("#lastBall").textContent=lastSeq?`#${lastSeq}`:"—";
 }catch(e){console.error(e);}
}
async function loadHistory(){try{const d=await api(`/api/matches/demo/balls?since=0`);$("#feed").innerHTML="";for(const b of d.balls){lastSeq=Math.max(lastSeq,b.seq);renderBall(b);}$("#seqCount").textContent=lastSeq||0;refreshScore();}catch(e){console.error(e);}}
document.querySelectorAll("[data-bucket]").forEach(b=>b.onclick=()=>{selectedBucket=b.dataset.bucket;document.querySelectorAll("[data-bucket]").forEach(x=>x.classList.toggle("selected",x===b));$("#predictBtn").disabled=!user;});
$("#predictBtn").onclick=async()=>{if(!user)return showModal();if(!selectedBucket)return;try{await api("/api/matches/demo/predictions",{method:"POST",body:JSON.stringify({innings:Number($("#innings").textContent),over:currentOver,bucket:selectedBucket})});$("#predictionStatus").textContent=`Prediction locked: ${selectedBucket}`;$("#predictBtn").disabled=true;}catch(e){$("#predictionStatus").textContent=e.message;}};
async function loadLeaderboard(){try{const d=await api("/api/matches/demo/leaderboard");$("#leaderboard").innerHTML=d.leaderboard.length?d.leaderboard.slice(0,8).map(x=>`<div class="leader-row"><span>${x.rank}.</span><span>${escapeHtml(x.name)}</span><b>${x.total_points} pts</b></div>`).join(""):'<p class="muted small">No predictions scored yet.</p>';}catch(e){}}
$("#askForm").onsubmit=async e=>{e.preventDefault();const q=$("#question").value.trim();if(!q)return;$("#answer").textContent="Checking match data…";try{const d=await api("/api/matches/demo/ask",{method:"POST",body:JSON.stringify({question:q})});$("#answer").textContent=d.answer;}catch(err){$("#answer").textContent=err.message;}};
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function appendChat(m){const el=$("#chatMessages");if(el.querySelector(".muted"))el.innerHTML="";const p=document.createElement("div");p.className="chat-line";p.innerHTML=`<b>${escapeHtml(m.name||"Fan")}</b>${escapeHtml(m.message)}`;el.append(p);el.scrollTop=el.scrollHeight;}
async function loadChat(){if(!user){$("#chatMessages").innerHTML='<p class="muted small">Sign in to join the conversation.</p>';return;}try{const d=await api("/api/matches/demo/chat");$("#chatMessages").innerHTML="";d.messages.forEach(appendChat);}catch(e){}}
$("#chatForm").onsubmit=async e=>{e.preventDefault();const text=$("#chatText").value.trim();if(!text)return;try{await api("/api/matches/demo/chat",{method:"POST",body:JSON.stringify({text})});$("#chatText").value="";}catch(err){alert(err.message);}};
refreshAuthUI();renderAuthMode();loadHistory().then(connectWs);loadLeaderboard();setInterval(()=>{refreshScore();loadLeaderboard();},5000);
