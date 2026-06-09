/* ═══════════════════════════════════════════
   CYBER DEFENDER ADVENTURE – Game Engine
   ═══════════════════════════════════════════ */

// ─── State ───
const state = {
  hearts: 3,
  score: 0,
  currentLevel: 0,
  levels: [
    { id:1, name:'Firewall Forest', img:'bg-level1.png', completed:false, stars:0, unlocked:true },
    { id:2, name:'Phishing Playground', img:'bg-level2.png', completed:false, stars:0, unlocked:false },
    { id:3, name:'Packet Sniffer Cave', img:'bg-level3.png', completed:false, stars:0, unlocked:false },
    { id:4, name:'DoS Defense Dam', img:'bg-level4.png', completed:false, stars:0, unlocked:false },
    { id:5, name:'Safe Wi-Fi Island', img:'bg-level5.png', completed:false, stars:0, unlocked:false },
  ],
  dosInterval: null,
};

// ─── DOM refs ───
const $  = id => document.getElementById(id);
const screens = { splash:$('splash'), map:$('map-screen'), game:$('game-screen'), win:$('win-screen') };

// ─── Particles ───
(function initParticles(){
  const c = $('particles');
  for(let i=0;i<30;i++){
    const p = document.createElement('div');
    p.className='particle';
    p.style.left = Math.random()*100+'%';
    p.style.animationDelay = Math.random()*6+'s';
    p.style.animationDuration = (4+Math.random()*4)+'s';
    p.style.width = p.style.height = (2+Math.random()*4)+'px';
    c.appendChild(p);
  }
})();

// ─── Screen transitions ───
function showScreen(name){
  Object.values(screens).forEach(s=>s.classList.remove('active'));
  screens[name].classList.add('active');
}
function showMap(){
  renderMap();
  showScreen('map');
}
// ─── Fullscreen ───
function goFullscreen(){
  const el = document.documentElement;
  if(el.requestFullscreen) el.requestFullscreen();
  else if(el.webkitRequestFullscreen) el.webkitRequestFullscreen();
  else if(el.msRequestFullscreen) el.msRequestFullscreen();
  showMap();
}


// ─── Map ───
function renderMap(){
  const grid = $('level-grid');
  grid.innerHTML = '';
  state.levels.forEach((lv,i)=>{
    const card = document.createElement('div');
    card.className = 'level-card' + (lv.completed?' completed':'') + (!lv.unlocked?' locked':'');
    card.innerHTML = `
      <img class="level-img" src="${lv.img}" alt="${lv.name}">
      <div class="level-info">
        <div class="level-num">LEVEL ${lv.id}</div>
        <div class="level-name">${lv.name}</div>
        <div class="level-stars">${'⭐'.repeat(lv.stars)}${'☆'.repeat(3-lv.stars)}</div>
      </div>
      ${!lv.unlocked?'<div class="lock-icon">🔒</div>':''}
    `;
    if(lv.unlocked) card.onclick = ()=> startLevel(i);
    grid.appendChild(card);
  });
  $('total-stars').textContent = state.levels.reduce((s,l)=>s+l.stars,0);
  $('total-hearts').textContent = state.hearts;
  $('levels-done').textContent = state.levels.filter(l=>l.completed).length;
}

// ─── HUD ───
function updateHUD(){
  const h = $('hearts');
  h.innerHTML = '';
  for(let i=0;i<3;i++){
    const span = document.createElement('span');
    span.className = 'heart' + (i>=state.hearts?' lost':'');
    span.textContent = '❤️';
    h.appendChild(span);
  }
  $('hud-score').textContent = state.score;
  $('hud-level-title').textContent = state.levels[state.currentLevel].name;
}

// ─── Star burst effect ───
function burstStar(x,y){
  const el = document.createElement('div');
  el.className='star-burst'; el.textContent='⭐';
  el.style.left=x+'px'; el.style.top=y+'px';
  document.body.appendChild(el);
  setTimeout(()=>el.remove(),1000);
}

// ─── Lose a heart ───
function loseHeart(){
  if(state.hearts>0) state.hearts--;
  updateHUD();
  if(state.hearts<=0){
    // Stop any running DoS interval
    if(state.dosInterval){ clearInterval(state.dosInterval); state.dosInterval=null; }
    const lvName = state.levels[state.currentLevel].name;
    showModal('Game Over!','💔💔💔',`You ran out of hearts! Let's retry "${lvName}".`,'🔄 Retry Level',()=>{
      state.hearts = 3;
      closeModal();
      startLevel(state.currentLevel);
    });
  }
}

// ─── Add Score ───
function addScore(pts, e){
  state.score += pts;
  updateHUD();
  if(e){ const r=e.getBoundingClientRect(); burstStar(r.left, r.top); }
}

// ─── Modal ───
function showModal(title, stars, msg, btnText, cb){
  $('modal-title').textContent=title;
  $('modal-stars').textContent=stars;
  $('modal-msg').textContent=msg;
  const btn=$('modal-btn');
  btn.textContent=btnText||'Continue';
  btn.onclick = cb || closeModal;
  $('modal-overlay').classList.add('active');
}
function closeModal(){ $('modal-overlay').classList.remove('active'); }

// ─── Pause / back ───
function pauseGame(){
  if(state.dosInterval){ clearInterval(state.dosInterval); state.dosInterval=null; }
  showMap();
}

// ═══════════════════════════════════════
//   LEVEL ENGINE
// ═══════════════════════════════════════

function startLevel(idx){
  state.currentLevel = idx;
  const lv = state.levels[idx];
  $('game-bg').src = lv.img;
  updateHUD();
  showScreen('game');

  switch(lv.id){
    case 1: loadLevel1(); break;
    case 2: loadLevel2(); break;
    case 3: loadLevel3(); break;
    case 4: loadLevel4(); break;
    case 5: loadLevel5(); break;
  }
}

function completeLevel(earnedStars){
  const lv = state.levels[state.currentLevel];
  lv.completed = true;
  lv.stars = Math.max(lv.stars, earnedStars);
  // unlock next
  if(state.currentLevel < state.levels.length-1){
    state.levels[state.currentLevel+1].unlocked = true;
  }
  addScore(earnedStars * 50);

  if(state.levels.every(l=>l.completed)){
    // WIN!
    setTimeout(()=>{
      closeModal();
      $('final-score').textContent = state.score;
      showScreen('win');
    }, 1500);
  }
  const starStr = '⭐'.repeat(earnedStars) + '☆'.repeat(3-earnedStars);
  showModal('Level Complete!', starStr,
    `You earned ${earnedStars} stars! Great job, hero!`,
    state.levels.every(l=>l.completed)?'🏆 See Results':'Next Level ▶',
    ()=>{
      closeModal();
      if(state.levels.every(l=>l.completed)){
        $('final-score').textContent = state.score;
        showScreen('win');
      } else showMap();
    });
}

// ═══════════════════════════════════════
//  LEVEL 1 – FIREWALL FOREST
//  Block the suspicious IPs
// ═══════════════════════════════════════

function loadLevel1(){
  const ips = [
    { addr:'192.168.1.10',  label:'iSchool Admin', safe:true },
    { addr:'45.33.32.156',  label:'Unknown – Scanning ports', safe:false },
    { addr:'192.168.1.25',  label:'Student Laptop', safe:true },
    { addr:'103.77.12.89',  label:'Suspicious – Brute force attempt', safe:false },
    { addr:'192.168.1.5',   label:'School Printer', safe:true },
    { addr:'198.51.100.23', label:'Malware C&C server', safe:false },
  ];
  let blocked=0, mistakes=0, target=ips.filter(i=>!i.safe).length;

  $('game-content').innerHTML = `
    <div class="ibot-area">
      <img src="ibot.png" class="ibot-sprite" alt="iBot">
      <div class="speech-bubble">🚨 Suspicious IPs detected! Block the bad ones, but don't block our friends!</div>
    </div>
    <div class="ip-list" id="ip-list"></div>
  `;
  const list=$('ip-list');
  ips.forEach((ip,i)=>{
    const el=document.createElement('div');
    el.className='ip-item'+(ip.safe?'':' suspicious');
    el.style.animationDelay = i*0.1+'s';
    el.innerHTML=`
      <div><div class="ip-addr">${ip.addr}</div><div class="ip-label">${ip.label}</div></div>
      <button class="block-btn" data-idx="${i}">🛑 Block</button>
    `;
    el.querySelector('.block-btn').onclick = function(e){
      if(ip.safe){
        el.classList.add('wrongblock');
        mistakes++;
        loseHeart();
        setTimeout(()=>el.classList.remove('wrongblock'),600);
      } else {
        el.classList.add('blocked');
        this.textContent='✅ Blocked';
        blocked++;
        addScore(30, e.target);
        if(blocked>=target){
          const stars = mistakes===0?3:mistakes===1?2:1;
          setTimeout(()=>completeLevel(stars),600);
        }
      }
    };
    list.appendChild(el);
  });

  renderToolbar(['🔥 Firewall','🛑 Block IP','❓ Help'], (tool)=>{
    const bubble = document.querySelector('.speech-bubble');
    if(tool==='🔥 Firewall') bubble.textContent='The firewall is active! Now block the bad IPs below.';
    else if(tool==='🛑 Block IP') bubble.textContent='Click "Block" next to suspicious IPs to stop them!';
    else bubble.textContent='Look for IPs with warning labels – those are the attackers!';
  });
}

// ═══════════════════════════════════════
//  LEVEL 2 – PHISHING PLAYGROUND
//  Spot the fake emails
// ═══════════════════════════════════════

function loadLevel2(){
  const emails = [
    { from:'admin@ischool.edu', subject:'Welcome Back to School!', preview:'Your class schedule is ready. Log in to the portal.', phishing:false },
    { from:'supp0rt@isch00l-security.com', subject:'URGENT: Your account will be deleted!!!', preview:'Click here NOW to verify your password or lose access forever!', phishing:true },
    { from:'library@ischool.edu', subject:'Book Return Reminder', preview:'Please return "Intro to Networks" by Friday.', phishing:false },
    { from:'prizes@free-winner.net', subject:'You Won a FREE iPad!!! 🎉', preview:'Claim your prize by entering your password and credit card.', phishing:true },
    { from:'teacher@ischool.edu', subject:'Homework Submission', preview:'Please submit your assignment via the portal by 5 PM.', phishing:false },
  ];
  let found=0, mistakes=0, target=emails.filter(e=>e.phishing).length;

  $('game-content').innerHTML = `
    <div class="ibot-area">
      <img src="ibot.png" class="ibot-sprite" alt="iBot">
      <div class="speech-bubble">🎣 Phishing alert! Some emails are fake. Tap the suspicious ones to flag them!</div>
    </div>
    <div class="email-cards" id="email-cards"></div>
  `;
  const container=$('email-cards');
  emails.forEach((em,i)=>{
    const card=document.createElement('div');
    card.className='email-card';
    card.innerHTML=`
      <div class="email-from">📧 From: ${em.from}</div>
      <div class="email-subject">${em.subject}</div>
      <div class="email-preview">${em.preview}</div>
    `;
    card.onclick = function(e){
      if(card.classList.contains('phishing-found')||card.classList.contains('safe-found')) return;
      if(em.phishing){
        card.classList.add('phishing-found');
        card.querySelector('.email-from').textContent += ' ⚠️ PHISHING!';
        found++;
        addScore(40, e.target);
        if(found>=target){
          const stars = mistakes===0?3:mistakes===1?2:1;
          setTimeout(()=>completeLevel(stars),600);
        }
      } else {
        card.classList.add('safe-found');
        card.querySelector('.email-from').textContent += ' ✅ Safe';
        mistakes++;
        loseHeart();
      }
    };
    container.appendChild(card);
  });

  renderToolbar(['🔍 Scan','🛑 Block IP','❓ Help'], (tool)=>{
    const bubble = document.querySelector('.speech-bubble');
    if(tool==='🔍 Scan') bubble.textContent='Scan tip: Look for misspelled domains and urgent language!';
    else if(tool==='🛑 Block IP') bubble.textContent='After finding phishing, we\'ll block the sender!';
    else bubble.textContent='Phishing emails use fake addresses and scare tactics. Look carefully!';
  });
}

// ═══════════════════════════════════════
//  LEVEL 3 – PACKET SNIFFER CAVE
//  Find the hidden password in packets
// ═══════════════════════════════════════

function loadLevel3(){
  const password = 'S3CUR3';
  const chars = password.split('');
  const decoys = ['X','#','0','$','?','Z','!','@','1','7'];
  const allItems = [];
  chars.forEach(c => allItems.push({ char:c, isPassword:true }));
  for(let i=0; i<6; i++) allItems.push({ char: decoys[i], isPassword:false });
  // shuffle
  for(let i=allItems.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1));[allItems[i],allItems[j]]=[allItems[j],allItems[i]]; }

  let foundChars=[], mistakes=0;

  $('game-content').innerHTML = `
    <div class="ibot-area">
      <img src="ibot.png" class="ibot-sprite" alt="iBot">
      <div class="speech-bubble">🔎 A password is hidden in these data packets! Find the letters: <strong>${password.split('').join(' ')}</strong></div>
    </div>
    <div style="text-align:center;margin-bottom:12px;">
      <span style="font-family:'Press Start 2P';font-size:12px;color:var(--accent);">Found: </span>
      <span id="found-display" style="font-family:'Press Start 2P';font-size:14px;color:var(--success);">_ _ _ _ _ _</span>
    </div>
    <div class="packet-grid" id="packet-grid"></div>
  `;
  const grid=$('packet-grid');
  allItems.forEach((item,i)=>{
    const el=document.createElement('div');
    el.className='packet';
    el.textContent='📦';
    el.onclick=function(e){
      if(el.classList.contains('revealed')||el.classList.contains('found')) return;
      el.textContent=item.char;
      if(item.isPassword){
        el.classList.add('found');
        foundChars.push(item.char);
        addScore(25, e.target);
        // update display
        const display = password.split('').map(c=>foundChars.includes(c)?c:'_').join(' ');
        $('found-display').textContent = display;
        if(foundChars.length >= chars.length){
          const stars = mistakes===0?3:mistakes<=2?2:1;
          setTimeout(()=>completeLevel(stars),600);
        }
      } else {
        el.classList.add('wrong-reveal');
        mistakes++;
        if(mistakes>=3) loseHeart();
        setTimeout(()=>{ el.textContent='📦'; el.classList.remove('wrong-reveal'); },800);
      }
    };
    grid.appendChild(el);
  });

  renderToolbar(['🔍 Scan','🔐 Encrypt','❓ Help'], (tool)=>{
    const bubble = document.querySelector('.speech-bubble');
    if(tool==='🔍 Scan') bubble.textContent='Scanning packets... Look for letters that spell the password!';
    else if(tool==='🔐 Encrypt') bubble.textContent='Once found, we\'ll encrypt the password to keep it safe!';
    else bubble.textContent='Click packets to reveal them. Find all password letters!';
  });
}

// ═══════════════════════════════════════
//  LEVEL 4 – DoS DEFENSE DAM
//  Click bad requests before they hit server
// ═══════════════════════════════════════

function loadLevel4(){
  let serverHP=100, badBlocked=0, goodMissed=0, badTarget=10, spawned=0;
  if(state.dosInterval) clearInterval(state.dosInterval);

  $('game-content').innerHTML = `
    <div class="ibot-area">
      <img src="ibot.png" class="ibot-sprite" alt="iBot">
      <div class="speech-bubble">🌊 A flood of requests is coming! Click the RED ones to block them. Don't block green (real users)!</div>
    </div>
    <div class="dos-area" id="dos-area">
      <div class="dos-server">🖥️</div>
      <div class="dos-health-bar"><div class="dos-health-fill" id="dos-hp"></div></div>
    </div>
  `;

  const area=$('dos-area');

  function spawnBall(){
    if(spawned >= 20) { clearInterval(state.dosInterval); state.dosInterval=null; return; }
    const bad = Math.random() < 0.6;
    const ball = document.createElement('div');
    ball.className = 'request-ball ' + (bad?'bad':'good');
    ball.textContent = bad?'💀':'👤';
    ball.style.top = (30 + Math.random()*200) + 'px';
    ball.style.animationDuration = (4 + Math.random()*3)+'s';
    spawned++;

    ball.onclick = function(e){
      if(bad){
        ball.classList.add('blocked');
        badBlocked++;
        addScore(15, e.target);
        setTimeout(()=>ball.remove(),300);
        if(badBlocked >= badTarget){
          clearInterval(state.dosInterval); state.dosInterval=null;
          const stars = serverHP>70?3:serverHP>40?2:1;
          setTimeout(()=>completeLevel(stars),500);
        }
      } else {
        ball.classList.add('blocked');
        goodMissed++;
        serverHP -= 10;
        $('dos-hp').style.width = serverHP+'%';
        if(serverHP<=30) $('dos-hp').style.background='var(--danger)';
        if(serverHP<=0){
          clearInterval(state.dosInterval); state.dosInterval=null;
          loseHeart();
          showModal('Server Down!','💥','The server crashed! Try again.','Retry',()=>{closeModal(); startLevel(3);});
        }
        setTimeout(()=>ball.remove(),300);
      }
    };

    // auto-remove & damage if bad reaches server
    ball.addEventListener('animationend', ()=>{
      if(bad && !ball.classList.contains('blocked')){
        serverHP -= 8;
        $('dos-hp').style.width = serverHP+'%';
        if(serverHP<=30) $('dos-hp').style.background='var(--danger)';
        if(serverHP<=0){
          clearInterval(state.dosInterval); state.dosInterval=null;
          loseHeart();
          showModal('Server Down!','💥','The server crashed from too many attacks!','Retry',()=>{closeModal(); startLevel(3);});
        }
      }
      ball.remove();
    });

    area.appendChild(ball);
  }

  state.dosInterval = setInterval(spawnBall, 1400);

  renderToolbar(['🔥 Firewall','🛑 Block IP','❓ Help'], (tool)=>{
    const bubble = document.querySelector('.speech-bubble');
    if(tool==='🔥 Firewall') bubble.textContent='Firewall active! Click red skulls to block attack traffic!';
    else if(tool==='🛑 Block IP') bubble.textContent='Block the attackers! Don\'t hit the green user requests!';
    else bubble.textContent='Red = bad traffic (block it!), Green = real users (let them through!)';
  });
}

// ═══════════════════════════════════════
//  LEVEL 5 – SAFE WI-FI ISLAND
//  Secure or avoid unsafe networks
// ═══════════════════════════════════════

function loadLevel5(){
  const networks = [
    { name:'iSchool-Secure', enc:'WPA3', signal:4, safe:true, action:'secure' },
    { name:'FREE_WIFI_NO_PASS', enc:'None', signal:5, safe:false, action:'avoid' },
    { name:'CoffeeShop_Guest', enc:'WPA2', signal:3, safe:true, action:'secure' },
    { name:'HackerTrap_Free', enc:'None', signal:5, safe:false, action:'avoid' },
    { name:'Library-Network', enc:'WPA2', signal:2, safe:true, action:'secure' },
    { name:'T0tally_Leg1t_WiFi', enc:'None', signal:4, safe:false, action:'avoid' },
  ];
  let handled=0, mistakes=0;

  $('game-content').innerHTML = `
    <div class="ibot-area">
      <img src="ibot.png" class="ibot-sprite" alt="iBot">
      <div class="speech-bubble">📡 Wi-Fi networks detected! Connect to safe ones and avoid dangerous ones!</div>
    </div>
    <div class="wifi-networks" id="wifi-list"></div>
  `;
  const list=$('wifi-list');
  networks.forEach((net,i)=>{
    const el=document.createElement('div');
    el.className='wifi-item';
    el.innerHTML=`
      <div>
        <div class="wifi-name">${net.safe?'🔒':'⚠️'} ${net.name}</div>
        <div class="wifi-details">Encryption: ${net.enc} | Signal: ${'📶'.repeat(Math.min(net.signal,4))}</div>
      </div>
      <div class="wifi-action">
        <button class="secure-btn" data-act="secure">✅ Connect</button>
        <button class="avoid-btn" data-act="avoid">🚫 Avoid</button>
      </div>
    `;
    el.querySelectorAll('button').forEach(btn=>{
      btn.onclick = function(e){
        const act = btn.dataset.act;
        const correct = (net.safe && act==='secure') || (!net.safe && act==='avoid');
        if(correct){
          el.classList.add(act==='secure'?'secured':'avoided');
          el.style.pointerEvents='none';
          handled++;
          addScore(30, e.target);
          if(handled >= networks.length){
            const stars = mistakes===0?3:mistakes===1?2:1;
            setTimeout(()=>completeLevel(stars),600);
          }
        } else {
          mistakes++;
          loseHeart();
          el.style.animation='shake 0.5s';
          setTimeout(()=>el.style.animation='',500);
          const bubble = document.querySelector('.speech-bubble');
          if(net.safe && act==='avoid') bubble.textContent=`Oops! ${net.name} is safe – it has ${net.enc} encryption!`;
          else bubble.textContent=`Careful! ${net.name} has no encryption – it's dangerous!`;
        }
      };
    });
    list.appendChild(el);
  });

  renderToolbar(['🔐 Encrypt','🔍 Scan','❓ Help'], (tool)=>{
    const bubble = document.querySelector('.speech-bubble');
    if(tool==='🔐 Encrypt') bubble.textContent='Encryption protects data. Look for WPA2/WPA3 networks!';
    else if(tool==='🔍 Scan') bubble.textContent='Scan tip: No encryption = danger! Avoid "Free" networks with no password.';
    else bubble.textContent='Safe networks have encryption (WPA2/WPA3). Avoid open/no-pass networks!';
  });
}

// ─── Toolbar Renderer ───
function renderToolbar(tools, onUse){
  const bar=$('toolbar');
  bar.innerHTML='';
  const icons = {'🔥 Firewall':'🔥','🛑 Block IP':'🛑','🔍 Scan':'🔍','🔐 Encrypt':'🔐','❓ Help':'❓'};
  tools.forEach(t=>{
    const btn=document.createElement('button');
    btn.className='tool-btn';
    const name = t.replace(/^[^\s]+\s/,'');
    btn.innerHTML=`<span class="tool-icon">${icons[t]||'🔧'}</span>${name}`;
    btn.onclick=()=>{ onUse(t); btn.classList.add('correct'); setTimeout(()=>btn.classList.remove('correct'),500); };
    bar.appendChild(btn);
  });
}

// ─── Daily Challenge ───
function startDailyChallenge(){
  const challenges = [
    { q:'What does a firewall do?', a:'Blocks unauthorized access', opts:['Blocks unauthorized access','Makes coffee','Plays music'] },
    { q:'Which is a strong password?', a:'X#9kL!2m', opts:['password123','X#9kL!2m','abc'] },
    { q:'What is phishing?', a:'Fake emails to steal info', opts:['A fishing game','Fake emails to steal info','A type of virus'] },
  ];
  const ch = challenges[Math.floor(Math.random()*challenges.length)];
  const shuffled = [...ch.opts].sort(()=>Math.random()-0.5);

  showModal('🎯 Daily Challenge', '❓', ch.q, '', null);
  const modal = $('modal');
  const btnArea = $('modal-btn');
  btnArea.style.display='none';

  const optDiv = document.createElement('div');
  optDiv.style.cssText='display:flex;flex-direction:column;gap:8px;margin-top:12px;';
  shuffled.forEach(opt=>{
    const b = document.createElement('button');
    b.className = 'btn btn-small btn-secondary';
    b.textContent = opt;
    b.style.width='100%';
    b.onclick = ()=>{
      if(opt===ch.a){
        addScore(100);
        showModal('Correct! 🎉','⭐⭐⭐','You earned 100 bonus points!','Back to Map',()=>{closeModal();showMap();});
      } else {
        showModal('Wrong! 😢','💔','The correct answer was: '+ch.a,'Back to Map',()=>{closeModal();showMap();});
      }
      btnArea.style.display='';
    };
    optDiv.appendChild(b);
  });
  modal.appendChild(optDiv);
}

// ─── Reset ───
function resetGame(){
  state.hearts=3; state.score=0;
  state.levels.forEach(l=>{l.completed=false;l.stars=0;l.unlocked=l.id===1;});
  showMap();
}
