/* Slideshow logic */
const slides = document.querySelectorAll('.slide');
const dotsWrap = document.getElementById('dots');
let current = 0;
let autoTimer = null;
const AUTO_DELAY = 6000;

// interval IDs so we can pause/resume decoration spawns
let lillyIntervalId = null; // continuous lilies
let fortIntervalId = null;  // continuous forts
let haloIntervalId = null;  // continuous halo hearts


function createDots(){
  slides.forEach((s,i)=>{
    const d = document.createElement('button'); d.className='dot'; d.setAttribute('aria-label',`Slide ${i+1}`);
    d.addEventListener('click', ()=>{goTo(i); resetAuto();});
    dotsWrap.appendChild(d);
  });
  updateDots();
}
function updateDots(){
  const dots = dotsWrap.querySelectorAll('.dot');
  dots.forEach((d,i)=> d.classList.toggle('active', i===current));
}
function goTo(i){
  if(i<0) i=slides.length-1; if(i>=slides.length) i=0;
  slides[current].classList.remove('active'); slides[current].setAttribute('aria-hidden','true');
  current=i;
  slides[current].classList.add('active'); slides[current].setAttribute('aria-hidden','false');
  updateDots();
  checkFinalSlide();
}
function next(){ goTo(current+1); }
function prev(){ goTo(current-1); }
function startAuto(){ stopAuto(); autoTimer = setInterval(next, AUTO_DELAY); }
function stopAuto(){ if(autoTimer) clearInterval(autoTimer); autoTimer = null; }
function resetAuto(){ stopAuto(); startAuto(); }

document.getElementById('next').addEventListener('click', ()=>{ next(); resetAuto(); });
document.getElementById('prev').addEventListener('click', ()=>{ prev(); resetAuto(); });
createDots(); startAuto();

// keyboard
window.addEventListener('keydown', (e)=>{
  if(e.key==='ArrowRight') { next(); resetAuto(); }
  if(e.key==='ArrowLeft') { prev(); resetAuto(); }
});

/* Photo upload for slide 2 */
const photoFile = document.getElementById('photoFile');
const photoPlaceholder = document.getElementById('photoPlaceholder');
if(photoFile){
  photoFile.addEventListener('change', e=>{
    const f = e.target.files[0]; if(!f) return;
    const img = document.createElement('img'); img.className='photo'; img.src = URL.createObjectURL(f); img.onload = ()=> URL.revokeObjectURL(img.src);
    photoPlaceholder.innerHTML=''; photoPlaceholder.appendChild(img);
  });
}

/* Audio autoplay and persistent state */
const audioEl = document.getElementById('bgAudio');

const STORAGE_KEY = 'bgMusicPlaying';
const VOL_KEY = 'bgMusicVolume';

// default volume (persisted)
audioEl.volume = parseFloat(localStorage.getItem(VOL_KEY) || '0.6');

// Ensure the audio element uses the autoplay attribute
audioEl.autoplay = true; audioEl.setAttribute('autoplay','');

// Try to autoplay on load. If blocked, attempt muted autoplay as a fallback.
(async function tryAutoplay(){
  try{
    audioEl.muted = false;
    await audioEl.play();
    localStorage.setItem(STORAGE_KEY, 'true');
  }catch(err){
    try{
      audioEl.muted = true;
      await audioEl.play();
      localStorage.setItem(STORAGE_KEY, 'true');
      document.body.classList.add('audio-muted-autoplay');
      console.warn('Autoplay succeeded in muted mode; audio is muted until user interaction allows sound.');
    }catch(e){
      console.warn('Autoplay blocked by browser; audio did not start.');
    }
  } finally {
    // If audio is paused or still muted, show a small enable-sound prompt so the user can allow audible playback
    setTimeout(()=>{
      const enableSoundEl = document.getElementById('enableSound');
      if(enableSoundEl && (audioEl.paused || audioEl.muted)){
        enableSoundEl.hidden = false;
      }
    }, 300);
  }
})();

// 'Enable sound' prompt handlers
const enableSoundEl = document.getElementById('enableSound');
const enableSoundBtn = document.getElementById('enableSoundBtn');
if(enableSoundBtn){
  enableSoundBtn.addEventListener('click', async ()=>{
    try{
      audioEl.muted = false;
      audioEl.volume = parseFloat(localStorage.getItem(VOL_KEY) || '0.6');
      await audioEl.play();
      localStorage.setItem(STORAGE_KEY, 'true');
      if(enableSoundEl) enableSoundEl.hidden = true;
      document.body.classList.remove('audio-muted-autoplay');
    } catch(e){
      console.warn('Enable sound failed', e);
    }
  });
  audioEl.addEventListener('playing', ()=>{ if(enableSoundEl) enableSoundEl.hidden = true; });
}

// small fallback chime when browser blocks autoplay
function playChime(){ try{
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const o = ctx.createOscillator(); const g = ctx.createGain();
  o.type = 'sine'; o.frequency.value = 440; g.gain.value = 0.001;
  o.connect(g); g.connect(ctx.destination);
  const now = ctx.currentTime; o.start(now); g.gain.exponentialRampToValueAtTime(0.08, now+0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, now+1.2); o.stop(now+1.3);
} catch(e){}
}

/* Surprise: hearts/confetti on final slide */
const surpriseBtn = document.getElementById('surpriseBtn');
surpriseBtn && surpriseBtn.addEventListener('click', ()=>{ burstHearts(36); });
function burstHearts(n=20){
  const stage = document.getElementById('stage');
  for(let i=0;i<n;i++){ const h = document.createElement('div'); h.className='heart'; h.style.left = (30 + Math.random()*40) + '%'; h.style.top = (60 + Math.random()*30) + '%';
    h.innerHTML = '❤️'; stage.appendChild(h);
    setTimeout(()=> h.remove(), 1600);
  }
}

/* Final-slide falling hearts + big message */
function dropHearts(n=20, duration=2000){
  const stage = document.getElementById('stage');
  for(let i=0;i<n;i++){
    const h = document.createElement('div');
    h.className = 'falling-heart';
    h.style.left = (5 + Math.random()*90) + '%';
    const delay = Math.random() * (duration * 0.4);
    const dur = (duration/1000) + (Math.random()*0.8 - 0.4);
    h.style.animationDuration = dur + 's';
    h.style.animationDelay = (delay/1000) + 's';
    h.innerHTML = '💖';
    stage.appendChild(h);
    h.addEventListener('animationend', ()=> { if(h.parentNode) h.remove(); });
  }
}

function showFinalMessage(){
  const stage = document.getElementById('stage');
  let el = document.querySelector('.final-message');
  if(!el){
    el = document.createElement('div'); el.className = 'final-message';
    el.innerHTML = '<div class="final-inner">I love you <span class="kiss">💋</span><div class="final-actions"><button class="replay-btn" aria-label="Go to last slide">Go to last slide ❤️</button></div></div>';
    stage.appendChild(el);
    // clicking outside the inner box hides the message
    el.addEventListener('click', hideFinalMessage);
    // prevent clicks inside the inner box from closing it
    const inner = el.querySelector('.final-inner');
    inner.addEventListener('click', e=> e.stopPropagation());

    // wire up replay button — navigate to the last slide so hearts show there
    const replayBtn = el.querySelector('.replay-btn');
    if(replayBtn){
      replayBtn.addEventListener('click', (e)=>{ e.stopPropagation(); goTo(slides.length - 1); resetAuto(); try{ playChime(); }catch(e){} });
    }

    requestAnimationFrame(()=> el.classList.add('show'));
  } else {
    el.classList.add('show');
    // ensure the replay button still works if message was re-created earlier
    const replayBtn = el.querySelector('.replay-btn');
    if(replayBtn){
      replayBtn.addEventListener('click', (e)=>{ e.stopPropagation(); goTo(slides.length - 1); resetAuto(); try{ playChime(); }catch(e){} });
    }
  }
}

function hideFinalMessage(){
  const el = document.querySelector('.final-message'); if(!el) return; el.classList.remove('show'); setTimeout(()=> { if(el && !el.classList.contains('show')) el.remove(); }, 600);
}

// Called after slide change to decide whether to trigger the final surprise and quiet mode
function checkFinalSlide(){
  const isFinal = (current === slides.length - 1);
  const isBeforeFinal = (current === slides.length - 2);

  if(isBeforeFinal){
    // On the slide before last: show the big message (no hearts here)
    document.querySelectorAll('.falling-heart').forEach(el=> el.remove());
    hideFinalMessage();
    setTimeout(()=> showFinalMessage(), 2400);
    exitQuietMode();
  } else if(isFinal){
    // Last slide: show falling hearts (no big message). Ensure decorations aren't suppressed so hearts are visible.
    document.querySelectorAll('.falling-heart').forEach(el=> el.remove());
    hideFinalMessage();
    exitQuietMode();
    dropHearts(36, 3000);
    try{ playChime(); }catch(e){}
  } else {
    // normal slides: ensure message hidden and decorations running
    hideFinalMessage();
    exitQuietMode();
  }
}

/* Petals */
function createPetal(){ const stage = document.getElementById('stage'); const el = document.createElement('div'); el.className='petal'; const size = 18 + Math.random()*60; const left = Math.random()*100; const duration = 8 + Math.random()*12; const delay = Math.random()*-20; el.style.left = left + '%'; el.style.width = size + 'px'; el.style.height = (size*0.7)+'px'; el.style.animation = `fall ${duration}s linear ${delay}s infinite`; el.innerHTML = `<svg viewBox="0 0 24 16" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:100%"><path d="M2 7c4-6 14-6 20 0c-6 8-16 8-20 0z" fill="#f7c6d0"/></svg>`; stage.appendChild(el); setTimeout(()=> { if(el.parentNode) el.remove() }, 1000*60*3); }
for(let i=0;i<40;i++){ setTimeout(createPetal, i*180); }

/* Lilies (floating flowers) */
function createLilly(){
  const stage = document.getElementById('stage');
  const el = document.createElement('div'); el.className = 'lilly';
  const size = 28 + Math.random()*56;
  const left = Math.random()*100;
  const duration = 6 + Math.random()*10;
  const delay = Math.random()*-8;
  el.style.left = left + '%';
  el.style.width = size + 'px';
  el.style.height = size + 'px';
  el.style.animationDuration = duration + 's';
  el.style.animationDelay = (delay/1000) + 's';
  // simple lily SVG (stylized)
  el.innerHTML = `
    <svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <g transform="translate(50,50)">
        <path d="M0,-6 C10,-24 26,-28 34,-18 C40,-10 36,-2 28,4 C20,10 8,14 -2,10 C-14,6 -14,-2 -10,-10 C-6,-18 -2,-8 0,-6" fill="#ffdce6" opacity="0.98" />
        <path d="M0,-6 C-10,-24 -26,-28 -34,-18 C-40,-10 -36,-2 -28,4 C-20,10 -8,14 2,10 C14,6 14,-2 10,-10 C6,-18 2,-8 0,-6" fill="#fff1f4" opacity="0.98" />
        <circle cx="0" cy="4" r="3" fill="#ffb6c4" opacity="0.95" />
      </g>
    </svg>`;
  stage.appendChild(el);
  // Remove after some time to keep DOM clean
  setTimeout(()=> { if(el.parentNode) el.remove() }, 1000*60*3);
}
// initial lilies
for(let i=0;i<9;i++){ setTimeout(createLilly, i*420); }
// continuous spawn
setInterval(()=> createLilly(), 4200);

/* Floating forts, rings and halo hearts */
function createFort(){
  const stage = document.getElementById('stage');
  const el = document.createElement('div'); el.className = 'floating-fort';
  const size = 28 + Math.random()*56;
  const left = Math.random()*100;
  const duration = 14 + Math.random()*18;
  const delay = Math.random()*-10;
  el.style.left = left + '%';
  el.style.width = size + 'px';
  el.style.height = (size*0.7) + 'px';
  el.style.animationDuration = duration + 's';
  el.style.animationDelay = (delay/1000) + 's';
  el.innerHTML = `
    <svg viewBox="0 0 64 48" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <rect x="2" y="20" width="60" height="22" rx="4" fill="#fff5f6" stroke="#ffd6de" />
      <rect x="8" y="10" width="10" height="14" rx="2" fill="#fff" stroke="#ffd6de" />
      <rect x="26" y="8" width="12" height="16" rx="2" fill="#fff" stroke="#ffd6de" />
      <rect x="46" y="12" width="10" height="12" rx="2" fill="#fff" stroke="#ffd6de" />
      <path d="M6 20 v-6 l6 4 l6 -4 v6" fill="#ffdce6" opacity="0.9"/>
      <circle cx="10" cy="26" r="1.2" fill="#ffb6c4"/>
    </svg>`;
  stage.appendChild(el);
  setTimeout(()=> { if(el.parentNode) el.remove() }, 1000*60*4);
}
/* rings removed */
function createHaloHeart(){
  const stage = document.getElementById('stage');
  const el = document.createElement('div'); el.className = 'halo-heart';
  const left = Math.random()*100;
  const top = Math.random()*80 + 6;
  const dur = 9 + Math.random()*12;
  const delay = Math.random()*-8;
  el.style.left = left + '%';
  el.style.top = top + '%';
  el.style.animationDuration = dur + 's';
  el.style.animationDelay = (delay/1000) + 's';
  el.innerHTML = '❤️';
  stage.appendChild(el);
  setTimeout(()=> { if(el.parentNode) el.remove() }, 1000*60*5);
}
// initial decorative spawns
for(let i=0;i<6;i++){ setTimeout(createFort, i*1400); }
for(let i=0;i<10;i++){ setTimeout(createHaloHeart, i*900); }
// recurring spawn (store IDs so we can pause/resume)
fortIntervalId = setInterval(()=> createFort(), 12000);
haloIntervalId = setInterval(()=> createHaloHeart(), 7200);
// continuous lilies
lillyIntervalId = setInterval(()=> createLilly(), 4200);

/* Persistent decorations: place a set of lilies, forts, rings and halo hearts around the stage and keep them */
function createPersistentDecorations({lillies=12, forts=6, rings=6, hearts=8}={}){
  const stage = document.getElementById('stage');
  if(!stage) return;
  // helper to pick random percent within stage area
  const rand = (min,max)=> (min + Math.random()*(max-min));

  for(let i=0;i<lillies;i++){
    const el = document.createElement('div'); el.className='lilly persistent';
    const size = 30 + Math.random()*64; el.style.width = size + 'px'; el.style.height = size + 'px';
    el.style.left = rand(2,92) + '%'; el.style.top = rand(4,86) + '%';
    el.style.animationDuration = (10 + Math.random()*22) + 's';
    el.style.animationDelay = (Math.random()*-10) + 's';
    el.innerHTML = `
      <svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <g transform="translate(50,50)">
          <path d="M0,-6 C10,-24 26,-28 34,-18 C40,-10 36,-2 28,4 C20,10 8,14 -2,10 C-14,6 -14,-2 -10,-10 C-6,-18 -2,-8 0,-6" fill="#ffdce6" opacity="0.98" />
          <path d="M0,-6 C-10,-24 -26,-28 -34,-18 C-40,-10 -36,-2 -28,4 C-20,10 -8,14 2,10 C14,6 14,-2 10,-10 C6,-18 2,-8 0,-6" fill="#fff1f4" opacity="0.98" />
          <circle cx="0" cy="4" r="3" fill="#ffb6c4" opacity="0.95" />
        </g>
      </svg>`;
    el.setAttribute('aria-hidden','true');
    stage.appendChild(el);
  }

  for(let i=0;i<forts;i++){
    const el = document.createElement('div'); el.className='floating-fort persistent';
    const size = 32 + Math.random()*76; el.style.width = size + 'px'; el.style.height = (size*0.7) + 'px';
    el.style.left = rand(2,90) + '%'; el.style.top = rand(18,78) + '%';
    el.style.animationDuration = (18 + Math.random()*18) + 's';
    el.style.animationDelay = (Math.random()*-12) + 's';
    el.innerHTML = `
      <svg viewBox="0 0 64 48" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <rect x="2" y="20" width="60" height="22" rx="4" fill="#fff5f6" stroke="#ffd6de" />
        <rect x="8" y="10" width="10" height="14" rx="2" fill="#fff" stroke="#ffd6de" />
        <rect x="26" y="8" width="12" height="16" rx="2" fill="#fff" stroke="#ffd6de" />
        <rect x="46" y="12" width="10" height="12" rx="2" fill="#fff" stroke="#ffd6de" />
        <path d="M6 20 v-6 l6 4 l6 -4 v6" fill="#ffdce6" opacity="0.9"/>
        <circle cx="10" cy="26" r="1.2" fill="#ffb6c4"/>
      </svg>`;
    el.setAttribute('aria-hidden','true');
    stage.appendChild(el);
  }

  /* rings removed from persistent decorations */

  for(let i=0;i<hearts;i++){
    const el = document.createElement('div'); el.className='halo-heart persistent';
    const left = rand(2,92); const top = rand(6,86);
    el.style.left = left + '%'; el.style.top = top + '%';
    el.style.animationDuration = (14 + Math.random()*20) + 's';
    el.style.animationDelay = (Math.random()*-10) + 's';
    el.innerHTML = '❤️';
    el.setAttribute('aria-hidden','true');
    stage.appendChild(el);
  }
}

// create persistent decorations once on load
createPersistentDecorations();

/* Pause / resume decorative spawns and hide decorations when on the Batman slide */
function enterQuietMode(){
  const stage = document.getElementById('stage'); if(!stage) return;
  stage.classList.add('quiet');
  // prevent page scrolling while in full-screen final slide
  try{ document.body.style.overflow = 'hidden'; }catch(e){}
  // clear spawn intervals to avoid new decorations
  if(lillyIntervalId){ clearInterval(lillyIntervalId); lillyIntervalId = null; }
  if(fortIntervalId){ clearInterval(fortIntervalId); fortIntervalId = null; }
  if(haloIntervalId){ clearInterval(haloIntervalId); haloIntervalId = null; }
  // remove non-persistent decorations so only persistent ones (and scene) remain hidden via CSS
  document.querySelectorAll('.lilly:not(.persistent), .petal, .floating-fort:not(.persistent), .halo-heart:not(.persistent)').forEach(el=> el.remove());
} 

function exitQuietMode(){
  const stage = document.getElementById('stage'); if(!stage) return;
  if(stage.classList.contains('quiet')) stage.classList.remove('quiet');
  // restore scroll
  try{ document.body.style.overflow = ''; }catch(e){}
  // restart intervals if they are not running
  if(!lillyIntervalId) lillyIntervalId = setInterval(()=> createLilly(), 4200);
  if(!fortIntervalId) fortIntervalId = setInterval(()=> createFort(), 12000);
  if(!haloIntervalId) haloIntervalId = setInterval(()=> createHaloHeart(), 7200);
  // create a few petals back so the stage isn't completely empty
  for(let i=0;i<6;i++){ setTimeout(createPetal, i*140); }
}

function exitQuietMode(){
  const stage = document.getElementById('stage'); if(!stage) return;
  if(stage.classList.contains('quiet')) stage.classList.remove('quiet');
  // restart intervals if they are not running
  if(!lillyIntervalId) lillyIntervalId = setInterval(()=> createLilly(), 4200);
  if(!fortIntervalId) fortIntervalId = setInterval(()=> createFort(), 12000);
  if(!haloIntervalId) haloIntervalId = setInterval(()=> createHaloHeart(), 7200);
  // create a few petals back so the stage isn't completely empty
  for(let i=0;i<6;i++){ setTimeout(createPetal, i*140); }
}


/* Accessibility: announce first slide's friendly message */
slides[0].setAttribute('aria-hidden','false');