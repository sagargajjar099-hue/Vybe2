const API="https://discoveryprovider.audius.co/v1";
const APP="VYBE-Music-Player";
const FALLBACK="https://placehold.co/500x500/9ac8ae/111?text=VYBE";
const $=id=>document.getElementById(id);
const audio=$("audio");
let tracks=[],queue=[],current=-1,shuffle=false,repeat=false,recTimer=null,autoTimer=null,toastTimer=null;
const moodTerms={workout:["workout","gym","energy","rock","hip hop"],relax:["chill","lofi","ambient","jazz","relax"],party:["dance","house","party","edm","pop"],energetic:["electronic","rock","trap","techno","energy"]};
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const cover=t=>typeof t?.artwork==="string"?t.artwork:(t?.artwork?.["480x480"]||t?.artwork?.["150x150"]||t?.artwork?.["1000x1000"]||FALLBACK);
const artist=t=>t?.user?.name||"Unknown artist";
const time=s=>Number.isFinite(s)?`${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,"0")}`:"0:00";
function toast(s){$("toast").textContent=s;$("toast").classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>$("toast").classList.remove("show"),2100)}
async function get(path){const u=new URL(API+path);u.searchParams.set("app_name",APP);const r=await fetch(u);if(!r.ok)throw Error("Music service unavailable");const j=await r.json();return j.data||[]}
async function init(){
 $("heroBars").innerHTML=Array.from({length:25},(_,i)=>`<i style="--h:${15+(i*19)%58}px"></i>`).join("");
 bind();
 try{tracks=await get("/tracks/trending?time=week&limit=36");if(!tracks.length)throw Error("No tracks");
 queue=[...tracks];renderPlaylists();renderRecommendations();renderQueue();startAuto();$("searchMessage").textContent="Trending tracks loaded. Search for more music.";
 }catch(e){$("playlistGrid").innerHTML='<div class="loading">Could not load music. Check your internet and refresh.</div>';$("searchMessage").textContent="Music service could not be reached. Please try again.";toast("Music could not load.");console.error(e)}
}
function groupsFor(list=tracks){const sets=[["WORKOUT","Power up"],["RELAX","Slow down"],["PARTY","Make it loud"],["ENERGETIC","Keep moving"]];return sets.map(([name,sub],i)=>{let words=moodTerms[name.toLowerCase()];let found=list.filter(t=>words.some(w=>`${t.genre||""} ${t.title||""} ${artist(t)}`.toLowerCase().includes(w)));return{name,sub,tracks:(found.length?found:list).slice(i*2,i*2+6).length?(found.length?found:list).slice(i*2,i*2+6):(list.slice(0,6))}})}
function renderPlaylists(){
 const groups=groupsFor();
 $("playlistGrid").innerHTML=groups.map((g,i)=>`<article class="playlist-card" data-group="${i}" tabindex="0"><div class="playlist-art"><img src="${esc(cover(g.tracks[0]))}" alt="${g.name} cover"><span class="count">${g.tracks.length} TRACKS</span></div><div class="playlist-bottom"><div><b>${g.name}</b><small>${g.sub}</small></div><button class="circle-play" data-playgroup="${i}" aria-label="Play ${g.name}">▶</button></div><div class="playlist-preview"><p class="preview-label">TRACKS IN THIS PLAYLIST</p>${g.tracks.slice(0,5).map((t,j)=>`<div class="preview-row" data-track="${esc(t.id)}"><img src="${esc(cover(t))}" alt=""><span>${esc(t.title)}</span></div>`).join("")}</div></article>`).join("");
 $("playlistGrid").querySelectorAll(".playlist-card").forEach(card=>{card.addEventListener("click",e=>{if(e.target.closest("button")||e.target.closest(".preview-row"))return;card.classList.toggle("open")});card.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();card.classList.toggle("open")}})});
 $("playlistGrid").querySelectorAll("[data-playgroup]").forEach(b=>b.onclick=e=>{e.stopPropagation();playCollection(groups[+b.dataset.playgroup].tracks)});
 $("playlistGrid").querySelectorAll(".preview-row").forEach(row=>row.onclick=e=>{e.stopPropagation();let t=tracks.find(x=>String(x.id)===row.dataset.track);if(t)playTrack(t,groups[+row.closest(".playlist-card").dataset.group].tracks)});
}
let recList=[];
function renderRecommendations(list=tracks){recList=list.slice(0,24);$("recTrack").innerHTML=recList.map(t=>`<article class="rec-card" data-id="${esc(t.id)}" tabindex="0"><div class="rec-art"><img src="${esc(cover(t))}" alt="${esc(t.title)} cover" loading="lazy"></div><b>${esc(t.title)}</b><small>${esc(artist(t))}</small></article>`).join("");$("recTrack").querySelectorAll(".rec-card").forEach(c=>{const go=()=>{let t=recList.find(x=>String(x.id)===c.dataset.id);if(t)playTrack(t,recList)};c.onclick=go;c.onkeydown=e=>{if(e.key==="Enter")go()}});$("recTrack").style.transform="translateX(0)"}
function slide(dir=1){const track=$("recTrack"),card=track.querySelector(".rec-card");if(!card)return;const step=card.getBoundingClientRect().width+14;const max=Math.max(0,track.scrollWidth-track.parentElement.clientWidth);let x=Math.abs(parseFloat(track.dataset.x||"0"));x=dir>0?(x+step>max?0:x+step):Math.max(0,x-step);track.dataset.x=x;$("recTrack").style.transform=`translateX(-${x}px)`}
function startAuto(){clearInterval(recTimer);clearInterval(autoTimer);recTimer=setInterval(()=>slide(1),5000);let elapsed=0;autoTimer=setInterval(()=>{elapsed=(elapsed+100)%5000;$("timerFill").style.width=(elapsed/50)+"%"},100)}
function playCollection(list){if(!list?.length)return;queue=[...list];renderQueue();playTrack(queue[0],queue)}
function playTrack(t,list){if(!t)return;if(list?.length)queue=[...list];let idx=queue.findIndex(x=>String(x.id)===String(t.id));if(idx<0){queue.unshift(t);idx=0}current=idx;
 const stream=`${API}/tracks/${encodeURIComponent(t.id)}/stream?app_name=${encodeURIComponent(APP)}`;
 audio.src=stream;$("miniCover").src=cover(t);$("bigCover").src=cover(t);$("miniTitle").textContent=t.title||"Unknown track";$("bigTitle").textContent=t.title||"Unknown track";$("miniArtist").textContent=artist(t);$("bigArtist").textContent=artist(t);
 accentFromCover(cover(t));renderQueue();audio.play().then(()=>icons(true)).catch(()=>{icons(false);toast("Tap play to start this track")})}
function icons(playing){$("miniPlay").textContent=playing?"Ⅱ":"▶";$("fullPlay").textContent=playing?"Ⅱ":"▶"}
function next(){if(!queue.length)return;if(shuffle&&queue.length>1){let n=current;while(n===current)n=Math.floor(Math.random()*queue.length);current=n}else current=(current+1)%queue.length;playTrack(queue[current],queue)}
function prev(){if(audio.currentTime>3){audio.currentTime=0;return}if(!queue.length)return;current=(current-1+queue.length)%queue.length;playTrack(queue[current],queue)}
function openFull(){ $("fullPlayer").classList.add("open");$("fullPlayer").setAttribute("aria-hidden","false");document.body.style.overflow="hidden" }
function closeFull(){ $("fullPlayer").classList.remove("open");$("fullPlayer").setAttribute("aria-hidden","true");document.body.style.overflow="" }
function togglePlay(){if(!audio.src){if(queue.length)playTrack(queue[0],queue);else toast("Choose a song first");return}if(audio.paused)audio.play().then(()=>icons(true)).catch(()=>toast("Playback could not start"));else audio.pause()}
function accentFromCover(src){const img=new Image();img.crossOrigin="anonymous";img.onload=()=>{try{const c=document.createElement("canvas");c.width=c.height=20;const x=c.getContext("2d",{willReadFrequently:true});x.drawImage(img,0,0,20,20);const d=x.getImageData(0,0,20,20).data;let r=0,g=0,b=0,n=0;for(let i=0;i<d.length;i+=20){r+=d[i];g+=d[i+1];b+=d[i+2];n++}const color=`rgb(${r/n|0},${g/n|0},${b/n|0})`;document.documentElement.style.setProperty("--accent",color)}catch{fallback(src)}};img.onerror=()=>fallback(src);img.src=src}
function fallback(s){let h=0;for(let c of s)h=(h*31+c.charCodeAt(0))>>>0;const p=["#6688ff","#ff5b9b","#16a58c","#ff9c36","#a879ed"];document.documentElement.style.setProperty("--accent",p[h%p.length])}
function renderQueue(){$("queueList").innerHTML=queue.slice(0,35).map((t,i)=>`<div class="queue-row" data-i="${i}"><img src="${esc(cover(t))}" alt=""><span>${esc(t.title)} — ${esc(artist(t))}</span></div>`).join("")||"<p>No tracks in queue.</p>";$("queueList").querySelectorAll(".queue-row").forEach(r=>r.onclick=()=>playTrack(queue[+r.dataset.i],queue))}
async function search(q){if(!q.trim())return;$("searchMessage").textContent="Searching…";$("results").innerHTML="";try{const found=await get(`/tracks/search?query=${encodeURIComponent(q)}&limit=20`);if(!found.length){$("searchMessage").textContent="No tracks found. Try a different search.";return}$("searchMessage").textContent=`${found.length} results for “${q}”.`;$("results").innerHTML=found.map((t,i)=>`<div class="song-row"><img src="${esc(cover(t))}" alt=""><div><b>${esc(t.title)}</b><small>${esc(artist(t))}</small></div><button data-result="${i}" aria-label="Play">▶</button></div>`).join("");$("results").querySelectorAll("button").forEach(b=>b.onclick=()=>playTrack(found[+b.dataset.result],found))}catch(e){$("searchMessage").textContent="Search failed. Check your internet.";console.error(e)}}
function bind(){
 $("refreshBtn").onclick=()=>location.reload();
 $("expandPlayer").onclick=openFull;$("miniPlayer").addEventListener("click",e=>{if(!e.target.closest("button"))openFull()});$("recPlay").onclick=()=>{if(recList.length)playTrack(recList[0],recList);else if(tracks.length)playTrack(tracks[0],tracks)};$("closeFull").onclick=closeFull;
 $("miniPlay").onclick=togglePlay;$("fullPlay").onclick=togglePlay;
 $("miniNext").onclick=$("fullNext").onclick=next;$("miniPrev").onclick=$("fullPrev").onclick=prev;
 $("fullShuffle").onclick=()=>{shuffle=!shuffle;$("fullShuffle").style.color=shuffle?"var(--accent)":"";toast(shuffle?"Shuffle on":"Shuffle off")};
 $("fullRepeat").onclick=()=>{repeat=!repeat;$("fullRepeat").style.color=repeat?"var(--accent)":"";toast(repeat?"Repeat one on":"Repeat off")};
 $("fullLike").onclick=()=>{if(!audio.src){toast("Play a song first");return}$("fullLike").textContent=$("fullLike").textContent==="♥"?"♡":"♥";$("fullLike").style.color=$("fullLike").textContent==="♥"?"#ff5b9b":"white";toast("Like marked for this session")};
 $("fullQueue").onclick=()=>$("queuePanel").classList.toggle("open");$("closeQueue").onclick=()=>$("queuePanel").classList.remove("open");
 $("recBack").onclick=()=>slide(-1);$("recForward").onclick=()=>slide(1);
 $("shuffleAll").onclick=()=>{let a=[...tracks].sort(()=>Math.random()-.5);playCollection(a)};
 $("searchForm").onsubmit=e=>{e.preventDefault();search($("searchInput").value)};
 document.querySelectorAll(".mood").forEach(b=>b.onclick=()=>{document.querySelectorAll(".mood").forEach(x=>x.classList.toggle("active",x===b));const m=b.dataset.mood;const words=moodTerms[m]||[];const filtered=m==="all"?tracks:tracks.filter(t=>words.some(w=>`${t.genre||""} ${t.title||""} ${artist(t)}`.toLowerCase().includes(w)));renderRecommendations(filtered.length?filtered:tracks);toast(`${b.textContent} selected`)});
 $("fullSeek").oninput=()=>{if(audio.duration)audio.currentTime=audio.duration*Number($("fullSeek").value)/100};
 $("fullVolume").oninput=()=>audio.volume=Number($("fullVolume").value);audio.volume=.8;
 audio.onplay=()=>icons(true);audio.onpause=()=>icons(false);audio.onended=()=>{if(repeat){audio.currentTime=0;audio.play()}else next()};
 audio.ontimeupdate=()=>{const p=audio.duration?audio.currentTime/audio.duration*100:0;$("fullSeek").value=p;$("miniProgress").style.width=p+"%";$("fullCurrent").textContent=time(audio.currentTime);$("fullDuration").textContent=time(audio.duration)};
 audio.onerror=()=>{if(audio.src)toast("This track is unavailable. Try another.")};
 document.addEventListener("keydown",e=>{if(e.key==="Escape")closeFull()});
}
init();
