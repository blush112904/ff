// main.js - frontend behavior for static demo + linking to backend OAuth
const CLIENT_ID = ''; // optional: put your bot client id to enable Add-to-Discord invite
const BACKEND_AUTH = ''; // optional: https://your-backend.example.com/auth/discord

const mockServers = [
  { id: '111111111111111111', name: 'ViruX Studios', permissions: '2147483647' },
  { id: '222222222222222222', name: 'Toxic Devs', permissions: '2147483647' },
  { id: '333333333333333333', name: 'Test Server', permissions: '104324673' }
];

function hasManageGuild(perms){ try { return (BigInt(perms) & BigInt(0x20)) !== BigInt(0); } catch(e){ return false; } }

function $(s){ return document.querySelector(s) }
function $all(s){ return Array.from(document.querySelectorAll(s)) }

function setView(name){
  $all('.view').forEach(v=>v.style.display='none');
  const el = document.getElementById('view-'+name);
  if(el) el.style.display='block';
  history.replaceState(null,'','#!'+name);
}

// nav clicks
document.querySelector('.nav').addEventListener('click', e=>{
  const a = e.target.closest('a');
  if(!a) return;
  e.preventDefault();
  const view = a.getAttribute('data-view');
  setView(view);
});

// render servers
function renderServers(){
  const list = $('#serverList');
  const grid = document.querySelector('.embed-grid');
  list.innerHTML = ''; grid.innerHTML = '';
  const filtered = mockServers.filter(s=>hasManageGuild(s.permissions));
  $('#serverCount').textContent = filtered.length;
  filtered.forEach(s=>{
    const div = document.createElement('div');
    div.className = 'server-item';
    div.innerHTML = `<div><strong>${s.name}</strong><div style="font-size:12px;color:var(--muted)">${s.id}</div></div><div><button onclick="openServer('${s.id}')">Open</button></div>`;
    list.appendChild(div);

    // embed sample cards in admin as server cards
    const card = document.createElement('div');
    card.className = 'embed';
    card.innerHTML = `<div class="meta"><div style="width:36px;height:36;border-radius:8px;background:linear-gradient(90deg,var(--accent),var(--accent2));display:flex;align-items:center;justify-content:center;font-weight:700">${s.name[0]}</div><div><strong>${s.name}</strong><div style="font-size:12px;color:var(--muted)">Server ID: ${s.id}</div></div></div>`;
    grid.appendChild(card);
  });
}

window.openServer = function(id){ alert('Open server '+id+' (demo)') }

// embeds storage
const EMBEDS_KEY = 'cypher_embeds_v1';
function defaultEmbeds(){ return new Array(9).fill(0).map((_,i)=>({ id:'e'+i, title: i<4?['Moderation','Utility','AutoMod','Music'][i]:'Embed '+(i+1), content:`!cmd${i+1} — example usage` })); }
function loadEmbeds(){ try{ const r = localStorage.getItem(EMBEDS_KEY); return r?JSON.parse(r):defaultEmbeds(); }catch(e){ return defaultEmbeds(); } }
function saveEmbeds(e){ localStorage.setItem(EMBEDS_KEY, JSON.stringify(e)) }

function renderEmbeds(){
  const grid = document.getElementById('embedGrid');
  const embs = loadEmbeds();
  grid.innerHTML = '';
  embs.forEach(e=>{
    const el = document.createElement('div');
    el.className = 'embed';
    el.innerHTML = `<div class="meta"><div style="width:36px;height:36;border-radius:8px;background:rgba(255,255,255,0.04);display:flex;align-items:center;justify-content:center;font-weight:700">${e.title[0]||'E'}</div><div><strong>${escapeHtml(e.title)}</strong><div style="font-size:12px;color:var(--muted)">Embed preview</div></div><div style="margin-left:auto;display:flex;gap:8px"><button onclick="editEmbed('${e.id}')">Edit</button><button onclick="deleteEmbed('${e.id}')">Delete</button></div></div><pre>${escapeHtml(e.content)}</pre>`;
    grid.appendChild(el);
  });
}

function editEmbed(id){
  const embs = loadEmbeds();
  const idx = embs.findIndex(x=>x.id===id);
  if(idx===-1) return;
  const t = prompt('Title', embs[idx].title);
  const c = prompt('Content', embs[idx].content);
  if(t==null||c==null) return;
  embs[idx].title = t; embs[idx].content = c; saveEmbeds(embs); renderEmbeds();
}
function deleteEmbed(id){ if(!confirm('Delete?')) return; const embs = loadEmbeds().filter(x=>x.id!==id); saveEmbeds(embs); renderEmbeds(); }
document.getElementById('addEmbed').addEventListener('click', ()=>{ const embs = loadEmbeds(); embs.push({id:'e'+Date.now().toString(36), title:'Embed '+(embs.length+1), content:'!newcmd — new'}); saveEmbeds(embs); renderEmbeds(); })

function escapeHtml(s){ return (s||'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;') }

// settings save/load
const SETTINGS_KEY = 'cypher_settings_v1';
function loadSettings(){ try{ const r = localStorage.getItem(SETTINGS_KEY); return r?JSON.parse(r):{prefix:'!',automod:true,blacklist:[]}; }catch(e){ return {prefix:'!',automod:true,blacklist:[]}; } }
function saveSettings(s){ localStorage.setItem(SETTINGS_KEY, JSON.stringify(s)) }

document.getElementById('saveSettings').addEventListener('click', ()=>{
  const s = { prefix: $('#prefix').value||'!', automod: $('#automod').checked, blacklist: ($('#blacklist').value||'').split(',').map(x=>x.trim()).filter(Boolean) };
  saveSettings(s); $('#saved').style.display='inline';
  setTimeout(()=>$('#saved').style.display='none',2000);
});

function setupLinks(){
  const login = document.getElementById('loginLink');
  const invite = document.getElementById('inviteLink');
  if(BACKEND_AUTH && BACKEND_AUTH.length>3){ login.href = BACKEND_AUTH; } else if(CLIENT_ID && CLIENT_ID.length>3){ login.href = `https://discord.com/oauth2/authorize?client_id=${CLIENT_ID}&scope=identify%20guilds`; } else { login.href='#' }
  if(CLIENT_ID && CLIENT_ID.length>3){ invite.href = `https://discord.com/oauth2/authorize?client_id=${CLIENT_ID}&permissions=8&scope=bot%20applications.commands`; } else { invite.href='#' }
  [login, invite].forEach(el=> el.addEventListener('click', ev=>{ if((!BACKEND_AUTH || BACKEND_AUTH.length<4) && (!CLIENT_ID || CLIENT_ID.length<4)){ ev.preventDefault(); alert('Set CLIENT_ID in main.js or set BACKEND_AUTH to your backend auth URL to enable real login/invite.'); } }))
}

// init
(function init(){
  renderServers(); renderEmbeds(); setupLinks();
  const s = loadSettings();
  $('#prefix').value = s.prefix || '!'; $('#automod').checked = !!s.automod; $('#blacklist').value = (s.blacklist||[]).join(', ');
  const hv = location.hash.replace('#!','') || 'admin'; setView(hv);
})();
