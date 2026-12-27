'use strict';
const $ = (s) => document.querySelector(s);
const $$ = (s) => Array.from(document.querySelectorAll(s));
const feature = $('.feature'),
  trailer = $('#trailer video'),
  theatre = $('#theatre');
const preview = $('#preview'),
  motion = $('.motion'),
  cover = $('#cover');
const art = $('.visual'),
  reduced = matchMedia('(prefers-reduced-motion: reduce)');
const number = (n) => String(n).padStart(2, '0');
const count = collection.length;
const seconds = collection.reduce((sum, work) => sum + work.duration, 0);
const stamp = (t) => number(Math.floor(t / 60)) + ':' + number(t % 60);
$('.count').textContent = count + ' 部 · ' + stamp(seconds);
$('.position').lastChild.textContent = number(count);
let current = -1,
  visible = true,
  stopped = reduced.matches || !!navigator.connection?.saveData;
const isOpen = () => !!$('dialog[open]');
const indexFor = (n) => (n + count) % count;
const titleAt = (n) => number(n + 1) + '　' + collection[n].title;
const poster = (n) => 'scenes/liuyang/covers/' + collection[n].id + '.jpg';
const icon = (id, cls = '') =>
  '<svg aria-hidden="true" class="' + cls + '"><use href="#' + id + '"/></svg>';
const grid = $('.tiles');
const links = collection.map((item, i) => {
  const li = document.createElement('li'),
    a = document.createElement('a');
  a.href = item.path;
  a.className = 'tile';
  a.setAttribute('aria-label', item.title + '，进入互动场景');
  a.innerHTML =
    '<span class="poster"><img alt="" width="480" height="270" decoding="async" fetchpriority="low" src="' +
    poster(i) +
    '">' +
    '<span class="cue">' +
    icon('play') +
    '</span><time class="time">' +
    stamp(item.duration) +
    '</time></span>' +
    '<span class="label"><span class="number">' +
    number(i + 1) +
    '</span>' +
    item.title +
    '</span>' +
    '<span class="detail">' +
    item.moment +
    '</span>' +
    icon('external', 'open-icon');
  li.append(a);
  grid.append(li);
  a.addEventListener('click', (event) => openScene(event, i));
  return a;
});
for (const btn of $$('[data-layout]')) {
  btn.onclick = () => {
    grid.classList.toggle('list', btn.dataset.layout === 'list');
    for (const el of $$('[data-layout]')) el.setAttribute('aria-pressed', el === btn);
  };
}

// Only the selected preview is loaded. Blend the ends of the short video
// with the still to avoid an abrupt jump when the preview loops.
function moving() {
  return !stopped && !document.hidden && visible && !isOpen();
}
function toggleMotion() {
  stopped = !stopped;
  updateMotion();
}
function updateMotion() {
  const label = stopped ? '播放动态预览' : '暂停动态预览';
  motion.title = label;
  motion.setAttribute('aria-label', label);
  motion.innerHTML = icon(stopped ? 'play' : 'pause');
  if (!moving()) {
    preview.pause();
    return;
  }
  if (!preview.hasAttribute('src')) preview.src = 'gallery/film/' + collection[current].id + '.mp4';
  preview.muted = true;
  preview.play().catch((e) => {
    if (e.name === 'NotAllowedError') {
      stopped = true;
      updateMotion();
    }
  });
}
preview.ontimeupdate = () => {
  if (!Number.isFinite(preview.duration)) return;
  preview.classList.toggle(
    'visible',
    preview.currentTime > 0.03 && preview.duration - preview.currentTime > 0.62,
  );
};
preview.onended = () => {
  preview.classList.remove('visible');
  if (moving()) updateMotion();
};
preview.onerror = () => {
  motion.hidden = true;
  preview.classList.remove('visible');
};
motion.onclick = toggleMotion;
reduced.addEventListener('change', () => {
  stopped = reduced.matches;
  updateMotion();
});
document.addEventListener('visibilitychange', updateMotion);
new IntersectionObserver((entries) => {
  visible = entries[0].isIntersecting;
  updateMotion();
}).observe(feature);
function select(n) {
  const i = indexFor(n);
  if (i === current) return;
  const first = current < 0;
  if (!first) links[current].removeAttribute('aria-current');
  current = i;
  links[i].setAttribute('aria-current', 'true');
  const work = collection[i];
  $('#title').textContent = work.title;
  $('#title').classList.toggle('long', work.title.length > 5);
  $('#caption').replaceChildren(work.lines[0], document.createElement('br'), work.lines[1]);
  $('.enter').href = work.path;
  $('.position b').textContent = number(i + 1);
  $('.position i').style.width = ((i + 1) / count) * 100 + '%';
  cover.src = poster(i);
  preview.classList.remove('visible');
  preview.pause();
  preview.removeAttribute('src');
  preview.load();
  motion.hidden = false;
  if (!first)
    for (const part of [art, $('.story')]) {
      part.classList.remove('changed');
      void part.offsetWidth;
      part.classList.add('changed');
    }
  updateMotion();
}
function step(dir) {
  const n = indexFor(current + dir);
  if (theatre.open) {
    history.replaceState(history.state, '', '#scene-' + collection[n].id);
    showScene(n);
  } else select(n);
}
for (const btn of $$('[data-step]')) btn.onclick = () => step(+btn.dataset.step);
let touch;
feature.addEventListener(
  'touchstart',
  (e) => {
    touch = e.touches.length === 1 ? e.touches[0] : null;
  },
  { passive: true },
);
feature.addEventListener(
  'touchend',
  (e) => {
    if (!touch) return;
    let t = e.changedTouches[0],
      dx = touch.clientX - t.clientX;
    if (Math.abs(dx) > 55 && Math.abs(dx) > 1.7 * Math.abs(touch.clientY - t.clientY))
      step(Math.sign(dx));
    touch = null;
  },
  { passive: true },
);
document.addEventListener('keydown', (e) => {
  if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || (isOpen() && !theatre.open)) return;
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
    e.preventDefault();
    step(e.key === 'ArrowLeft' ? -1 : 1);
  }
});

// The full WebGL context exists only while a work is open.
function showScene(i) {
  if (!theatre.open) theatre.showModal();
  select(i);
  updateMotion();
  const item = collection[i];
  $('.now').textContent = titleAt(i);
  $('#standalone').href = item.path;
  const frame = document.createElement('iframe');
  frame.title = item.title;
  frame.allowFullscreen = true;
  frame.allow = 'fullscreen';
  frame.src = item.path;
  $('.stage').style.backgroundImage = 'url("' + poster(i) + '")';
  $('.stage').replaceChildren(frame);
  document.title = item.title + ' · 粒子光影集';
}
function openScene(e, i) {
  if (e.button || e.ctrlKey || e.shiftKey || e.metaKey || e.altKey) return;
  e.preventDefault();
  history.pushState({ fromGallery: true }, '', '#scene-' + collection[i].id);
  showScene(i);
}
$('.enter').onclick = (e) => openScene(e, current);
for (const btn of $$('[data-dialog]')) {
  btn.onclick = () => {
    const d = document.getElementById(btn.dataset.dialog);
    d.showModal();
    updateMotion();
    if (d.id === 'trailer') {
      trailer.currentTime = 0;
      trailer.play().catch(() => {});
    }
  };
}
for (const d of $$('dialog')) {
  d.querySelector('.dismiss').onclick = () => d.close();
  d.addEventListener('click', (e) => {
    const r = d.getBoundingClientRect();
    if (
      e.target === d &&
      (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
    )
      d.close();
  });
  d.addEventListener('close', () => {
    if (d === theatre) {
      $('.stage').replaceChildren();
      document.title = '粒子光影集 · 浏阳烟花十景';
      if (sceneFromUrl() !== null) {
        if (history.state?.fromGallery) history.back();
        else history.replaceState(null, '', location.href.split('#')[0]);
      }
    }
    if (d.id === 'trailer') trailer.pause();
    updateMotion();
  });
}
function sceneFromUrl() {
  const index = collection.findIndex((work) => '#scene-' + work.id === location.hash);
  return index < 0 ? null : index;
}
function route() {
  const target = sceneFromUrl();
  if (target !== null) showScene(target);
  else if (theatre.open) theatre.close();
  else if (current === -1) select(0);
}
window.addEventListener('hashchange', route);
route();

// Small, slow drifting points in the margins, with a fixed random seed.
const dust = $('#dust'),
  ctx = dust.getContext('2d');
let seed = 1711,
  dots = [],
  previous = -1000;
const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
function sizeDust() {
  const w = (dust.width = dust.clientWidth),
    h = (dust.height = dust.clientHeight);
  seed = 1711;
  dots = Array.from({ length: Math.min(640, (w * h) / 1800) }, () => [
    rand() * w,
    rand() * h,
    0.3 + rand() ** 3 * 1.26,
    rand(),
    rand(),
  ]);
  drawDust(0);
}
function drawDust(time) {
  const w = dust.width,
    h = dust.height;
  ctx.clearRect(0, 0, w, h);
  for (const [x, y, r, velocity, hue] of dots) {
    const py = (((y - time * (0.001 + 0.004 * velocity)) % h) + h) % h;
    const light =
      (0.57 + 0.43 * Math.sin(time * 0.001 + velocity * 157)) * (0.28 + 0.37 * velocity);
    ctx.fillStyle = hue < 0.57 ? '#accfff' : '#ffcd7f';
    ctx.globalAlpha = light * (x / w > 0.4 && x / w < 0.94 ? 0.38 : 1);
    ctx.beginPath();
    ctx.arc(x + Math.sin(py * 0.01) * 4, py, r, 0, Math.PI * 2);
    ctx.fill();
  }
}
function loop(t) {
  if (moving() && t - previous > 49) {
    drawDust(t);
    previous = t;
  }
  requestAnimationFrame(loop);
}
window.addEventListener('resize', sizeDust);
sizeDust();
requestAnimationFrame(loop);
