if (capture) {
  document.body.classList.add('capture');
} else {
  const $ = (id) => document.getElementById(id);
  const icon = (s) => '<svg viewBox="0 0 24 24">' + s + '</svg>';
  const volume = icon('<path d="M4 9h4l5-4v14l-5-4H4z M16 9q3 3 0 6 M19 6q5 6 0 12"/>');
  const mute = icon('<path d="M3 9h4l5-4v14l-5-4H3z M16 10l5 5m0-5-5 5"/>');
  const pause = icon('<path stroke-width="3" d="M8 5v14M16 5v14"/>');
  const play = icon('<path fill="currentColor" d="M6 4L20 12L6 20Z"/>');
  const music = new Audio('data:audio/mpeg;base64,/*score*/');
  music.loop = true;
  music.preload = 'auto';
  let playing = true,
    audible = false,
    position = modeId === 2 ? 22.42 : 0,
    stamp = performance.now(),
    rate = 1;
  let dirty = true,
    dragging = false,
    lastDisplay = -1,
    hideId,
    pausedByTab = false;
  const controls = $('controls'),
    scrub = $('scrub'),
    canvas = $('scene');
  const normal = (s) => (s + 32) % 32;
  const timecode = (s) => '00:' + String(Math.floor(s)).padStart(2, '0');
  function reveal() {
    document.body.classList.remove('clean');
    clearTimeout(hideId);
    if (playing)
      hideId = setTimeout(() => {
        if (
          !dragging &&
          !fingers.size &&
          !document.querySelector('button:focus-visible,input:focus-visible')
        )
          document.body.classList.add('clean');
      }, 2700);
  }
  function refresh() {
    $('play').innerHTML = playing ? pause : play;
    $('play').title = (playing ? '暂停' : '播放') + ' (Space)';
    $('play').setAttribute('aria-label', playing ? '暂停' : '播放');
    $('music').innerHTML = audible ? volume : mute;
    const msg = audible ? '静音' : '开启声音';
    $('music').title = msg + ' (M)';
    $('music').setAttribute('aria-label', msg);
    $('flight').setAttribute('aria-pressed', !wide);
    $('far').setAttribute('aria-pressed', modeId === 1);
    $('gold').setAttribute('aria-pressed', modeId === 2);
    $('home').hidden = !orbit && !pitch && zoom === 1;
    $('hint').hidden = !$('home').hidden;
    $('speed').textContent = rate + '×';
    reveal();
    dirty = true;
  }
  function sync() {
    if (audible && playing && !dragging && !document.hidden) {
      music.currentTime = position;
      music.playbackRate = rate;
      music.play().catch((e) => {
        if (e.name !== 'AbortError') {
          audible = false;
          refresh();
        }
      });
    } else music.pause();
    stamp = performance.now();
  }
  function seek(v) {
    position = normal(v);
    dirty = true;
    sync();
    reveal();
  }
  function toggle() {
    playing = !playing;
    sync();
    refresh();
  }
  function sound() {
    audible = !audible;
    sync();
    refresh();
  }
  function reset() {
    orbit = pitch = 0;
    zoom = 1;
    refresh();
  }
  function mode(id) {
    modeId = id;
    wide = id > 0;
    reset();
    if (id === 2 && (position < 21.8 || position >= 31.2)) seek(22.42);
    if (id === 1 && position < 4) seek(6.8);
  }
  function again() {
    playing = true;
    reset();
    seek(0);
  }
  async function fullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      $('full').hidden = true;
    }
  }
  $('play').onclick = toggle;
  $('music').onclick = sound;
  $('again').onclick = again;
  $('full').onclick = fullscreen;
  $('full').hidden = !document.fullscreenEnabled;
  $('speed').onclick = () => {
    rate = rate === 1 ? 0.5 : rate === 0.5 ? 0.25 : 1;
    sync();
    refresh();
  };
  $('far').onclick = () => mode(1);
  $('flight').onclick = () => mode(0);
  $('gold').onclick = () => mode(2);
  $('home').onclick = reset;
  scrub.onpointerdown = () => {
    dragging = true;
    sync();
  };
  scrub.oninput = () => seek(+scrub.value);
  function release() {
    if (dragging) {
      dragging = false;
      sync();
      reveal();
    }
  }
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);
  window.addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.target === scrub && e.key.startsWith('Arrow')) return;
    if (e.key === ' ' && e.target.tagName === 'BUTTON' && e.target.matches(':focus-visible'))
      return;
    const actions = {
      ' ': toggle,
      k: toggle,
      r: again,
      f: fullscreen,
      m: sound,
      v: () => mode((modeId + 1) % 3),
      arrowleft: () => seek(position - 2),
      arrowright: () => seek(position + 2),
      0: reset,
      h: () => document.body.classList.toggle('clean'),
    };
    let action = actions[e.key.toLowerCase()];
    if (action) {
      e.preventDefault();
      action();
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      pausedByTab = playing;
      music.pause();
    } else if (pausedByTab) {
      pausedByTab = false;
      sync();
    }
  });
  const fingers = new Map();
  function gap() {
    const [p, q] = fingers.values();
    return q ? Math.max(1, Math.hypot(p.x - q.x, p.y - q.y)) : 1;
  }
  function dolly(factor) {
    zoom = clamp(zoom * factor, 0.33, 2.4);
    refresh();
  }
  canvas.onpointerdown = (e) => {
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    canvas.setPointerCapture(e.pointerId);
    reveal();
  };
  canvas.onpointermove = (e) => {
    const last = fingers.get(e.pointerId);
    if (last) {
      let d = gap();
      fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (fingers.size > 1) dolly(d / gap());
      else {
        orbit -= ((e.clientX - last.x) / Math.max(innerWidth, 480)) * 5;
        pitch = clamp(pitch + ((e.clientY - last.y) * 1.6) / innerHeight, -0.86, 1.36);
        refresh();
      }
    } else if (e.pointerType === 'mouse') reveal();
  };
  canvas.onlostpointercapture = (e) => {
    fingers.delete(e.pointerId);
    reveal();
  };
  canvas.ondblclick = reset;
  canvas.onwheel = (e) => {
    e.preventDefault();
    dolly(Math.exp(clamp(e.deltaY * 0.001, -0.23, 0.23)));
  };
  controls.addEventListener('pointermove', reveal);
  controls.addEventListener('focusin', reveal);
  window.addEventListener('resize', () => {
    resize();
    dirty = true;
  });
  function loop(now) {
    if (playing && !dragging && !document.hidden) {
      if (audible && !music.paused && music.readyState > 1) position = normal(music.currentTime);
      else position = normal(position + (Math.max(0, now - stamp) * rate) / 1000);
      dirty = true;
    }
    stamp = now;
    if (dirty) {
      render(position);
      dirty = false;
      if (!dragging) scrub.value = position;
      scrub.style.setProperty('--at', (position * 100) / 32 + '%');
      if (Math.floor(position) !== lastDisplay) {
        lastDisplay = Math.floor(position);
        $('clock').firstChild.textContent = timecode(position);
      }
    }
    requestAnimationFrame(loop);
  }
  // Start the auto-hide countdown after the first draw, even on a cold GPU.
  render(position);
  requestAnimationFrame(() => {
    refresh();
    stamp = performance.now();
    requestAnimationFrame(loop);
  });
}
