// Shared by the homepage, Stats and the site header.
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const enabled = () => !reduced.matches || document.documentElement.hasAttribute('data-motion-enabled');
const spring = 'cubic-bezier(.18,.95,.28,1.28)';
const active = new Set();
function play(el, frames, duration, delay = 0, easing = spring, id = 'feedback') {
  const a = el.animate(frames, { duration, delay, easing, fill: 'backwards', id: 'llz-' + id });
  active.add(a);
  a.oncancel = a.onfinish = () => active.delete(a);
  return a;
}

const chart = '.sev2-chart-panel svg, #hobby-time svg, #correlations svg';
const targets = chart + ', .lifetime-track i, [data-lifetime-number]';
function reveal(el) {
  if (!enabled()) return;
  if (el.matches('svg')) {
    const marks = el.querySelectorAll('circle[fill], rect[fill], path[stroke], polyline[stroke]');
    // Keep large heatmaps and scatterplots to one animation.
    if (!marks.length || marks.length > 180) {
      play(el, {clipPath:['inset(0 100% 0 0)','inset(0 0% 0 0)']}, 920, 0, 'ease-in-out', 'plot');
      return;
    }
    marks.forEach((mark, i) => {
      if (mark.closest('defs, clipPath') || mark.getAttribute('fill') === 'transparent') return;
      const delay = 390 * i / marks.length;
      if (mark.matches('path, polyline')) {
        if (mark.hasAttribute('stroke-dasharray')) return;
        const length = mark.getTotalLength();
        if (length) play(mark, {strokeDasharray:[length+'px '+length+'px',length+'px '+length+'px'],
          strokeDashoffset:[length+'px','0px']}, 950, delay, 'ease-in-out', 'trace');
      } else {
        const bar = mark.matches('rect');
        play(mark, {transformBox:['fill-box','fill-box'], transformOrigin:[bar?'center bottom':'center',bar?'center bottom':'center'],
          scale:[bar?'1 0':'0.15','1 1'], translate:[bar?'0px':((i%7-3)*8)+'px 32px','0px'],
          opacity:[0,1]}, 610, delay, spring, 'plot');
      }
    });
  } else if (el.matches('i')) {
    play(el, {transformOrigin:['left','left'],scale:['0 1','1 1']}, 900, 0, 'ease-out', 'progress');
  } else if (el.matches('[data-lifetime-number]')) {
    if (!/\d/.test(el.textContent)) return;
    // Roll the real total into view without rewriting text or announcing intermediate values.
    play(el, {translate:['0 85%','0 -14%','0 0'], opacity:[0,.95,1],filter:['blur(5px)','blur(0px)','blur(0px)']},
      620, (Array.from(el.parentElement.parentElement.children).indexOf(el.parentElement)%6)*65, 'ease-out', 'total');
  } else {
    const card = el.closest('.snapshot-card');
    card.querySelectorAll('[data-record-day],[data-record-month],[data-record-year]').forEach((value,i) =>
      play(value, {scale:[.68,1],opacity:[0,1]},500,90*i));
    play(card, {boxShadow:['0 0 0 0 #f3b832aa','0 0 0 14px #f3b83200']},740,0,'ease-out');
  }
}

const seen = new WeakSet();
const arrivals = new IntersectionObserver(entries => {
  for (const entry of entries) {
    const el = entry.target;
    if (!entry.isIntersecting && el.isConnected) continue;
    arrivals.unobserve(el);
    if (el.isConnected) reveal(el);
  }
}, {rootMargin:'0px 0px -6% 0px'});
function scan(root) {
  const nodes = Array.from(root.querySelectorAll(targets));
  if (root.matches(targets)) nodes.push(root);
  nodes.forEach(el => {
    if (seen.has(el) || (el.matches('[data-lifetime-number]') && !/\d/.test(el.textContent))) return;
    seen.add(el);
    arrivals.observe(el);
  });
}
const main = document.querySelector('main');
if (main) {
  scan(main);
  new MutationObserver(changes => {
    for (const {target, addedNodes, removedNodes} of changes) {
      if (target.matches('[data-lifetime-number]')) scan(target);
      for (const node of addedNodes) if (node.nodeType === 1 && node.isConnected) scan(node);
      for (const node of removedNodes) {
        if (node.nodeType !== 1 || node.isConnected) continue;
        arrivals.unobserve(node);
        node.querySelectorAll('svg,i,[data-lifetime-number]').forEach(el => arrivals.unobserve(el));
      }
    }
  }).observe(main, {subtree:true,childList:true});
}
function motionChanged() {
  if (enabled()) {
    if (main) main.querySelectorAll(targets).forEach(el => arrivals.observe(el));
  } else { active.forEach(a => a.cancel()); highlight(null); resetTilt(); }
}
reduced.addEventListener('change', motionChanged);
new MutationObserver(motionChanged).observe(document.documentElement,{attributes:true,attributeFilter:['data-motion-enabled']});

const nav = document.querySelector('.desktop-links');
if (nav) {
  const selector = '.nav-tooltip-wrapper > a, .desktop-dropdown > summary';
  const line = document.createElement('span');
  line.className = 'motion-indicator';
  nav.append(line);
  function move(item) {
    const current = item || nav.querySelector('.desktop-dropdown[open] > summary, a.active, .section-active > summary');
    line.hidden = !current;
    const parent = line.offsetParent;
    if (!current || !parent) { line.hidden = true; line.style.display = ''; return; }
    const box = current.getBoundingClientRect(), base = parent.getBoundingClientRect();
    const before = line.getBoundingClientRect();
    line.hidden = false;
    line.style.left = box.left - base.left + 7 + 'px';
    line.style.top = box.bottom - base.top - 4 + 'px';
    line.style.width = Math.max(0,box.width-14) + 'px';
    line.getAnimations().forEach(a => a.cancel());
    if (enabled() && before.width) play(line,{translate:[before.left-box.left-7+'px','0px'], width:[before.width+'px',line.style.width]},380);
  }
  for (const type of ['pointerover','focusin']) nav.addEventListener(type, e => {
    const item = e.target.closest(selector);
    if (item && !item.contains(e.relatedTarget)) move(item);
    else if (!item && e.target.closest('.desktop-dropdown')) move(e.target.closest('.desktop-dropdown').querySelector('summary'));
  });
  nav.addEventListener('pointerleave', () => move(nav.querySelector('a:focus-visible,summary:focus-visible')));
  nav.addEventListener('focusout', e => { if (!nav.contains(e.relatedTarget)) move(); });
  nav.addEventListener('toggle', () => move(nav.querySelector('.nav-tooltip-wrapper > a:hover,.desktop-dropdown > summary:hover,.nav-tooltip-wrapper > a:focus-visible,.desktop-dropdown > summary:focus-visible')), true);
  new ResizeObserver(() => move()).observe(nav);
  move();
}

document.addEventListener('toggle', e => {
  const panel = e.target;
  if (!enabled() || !panel.matches('details[open]')) return;
  // Animate only visible first-level mobile items. Nested groups animate on their own toggle.
  const items = panel.matches('.desktop-dropdown,.nav-toggle,.menu-group')
    ? Array.from(panel.querySelectorAll('a, details > summary')).filter(el => !el.closest('details:not([open]) .menu-links')) : panel.querySelectorAll(':scope > :not(summary,script,style)');
  Array.from(items).slice(0,14).forEach((item,i) =>
    play(item,{opacity:[0,1],translate:['0 -10px','0 0']},330,i*32));
},true);

// Custom disclosures use aria-controls instead of native details.
new MutationObserver(changes => {
  if (!enabled()) return;
  for (const {target} of changes) {
    if (!target.matches('[aria-expanded="true"][aria-controls]:not(summary,details,[data-lifetime-key])')) continue;
    const region = document.getElementById(target.getAttribute('aria-controls'));
    if (region && !region.closest('details:not([open])') && region.getClientRects().length) {
      play(region,{opacity:[.35,1], translate:['0 -6px','0 0']},260,0,'ease-out','expand');
    }
  }
}).observe(document.body,{attributes:true,attributeFilter:['aria-expanded'],subtree:true});

document.addEventListener('click', e => {
  const button = e.target.closest('button,summary,a[href],[role=button],input[type=submit],input[type=button],input[type=checkbox],input[type=radio]');
  if (!button || !enabled() || button.matches(':disabled,[aria-disabled=true]')) return;
  if (button.matches('a[href]:not([download])')) {
    play(button,{opacity:[.65,1]},220,0,'ease-out','link');
    return;
  }
  play(button,{scale:[.91,1.055,1]},370,0,'ease-out');
  if (button.matches('[data-lifetime-key]')) requestAnimationFrame(() => {
    const card = document.getElementById(button.getAttribute('aria-controls'));
    const record = card?.querySelector('[data-record-day]');
    if (record && button.getAttribute('aria-expanded') === 'true') reveal(record);
  });
  if (button.matches('a[download],[data-copy],[data-copy-link], [aria-label*="copy" i]')) {
    play(button,{boxShadow:['0 0 0 0 #4169ff99','0 0 0 12px #4169ff00']},540,0,'ease-out');
  }
},true);

const legend = '#hobby-time [data-hobby-mobile-toggle], #hobby-time [data-hobby-legend] > span';
const highlights = [];
function highlight(item) {
  highlights.splice(0).forEach(a => a.cancel());
  if (!item || !enabled()) return;
  const color = item.style.getPropertyValue('--hue') || item.querySelector('i')?.style.getPropertyValue('--legend-color');
  if (!color) return;
  const marks = Array.from(document.querySelectorAll('#hobby-time svg :is(path,rect,circle,polyline)'))
    .filter(m => [m.getAttribute('stroke'),m.getAttribute('fill')].some(c => c?.startsWith('#')));
  const match = m => [m.getAttribute('stroke'),m.getAttribute('fill')].includes(color.trim());
  if (!marks.some(match) || marks.length > 500) return;
  for (const m of marks) if (!match(m)) {
    const a = play(m,{opacity:[1,.16]},190,0,'ease-out');
    a.effect.updateTiming({fill:'forwards'});
    highlights.push(a);
  }
}
for (const type of ['pointerover','focusin','pointerout','focusout']) document.addEventListener(type,e => {
  const item = e.target.closest(legend);
  if (item && !item.contains(e.relatedTarget)) highlight(type.endsWith('out') ? null : item);
});
reduced.addEventListener('change', () => highlight(null));

const tiles = '[data-lifetime-key], [data-sev2-metric], [data-goal-record], [data-archive-preview]';
let tilted;
function resetTilt() {
  if (!tilted) return;
  const tile = tilted;
  tilted = null;
  const angle = tile.style.rotate;
  tile.style.removeProperty('rotate');
  if (enabled() && angle) play(tile,{rotate:[angle,'0deg']},400);
}
document.addEventListener('pointermove', e => {
  const tile = e.target.closest(tiles);
  if (tile !== tilted) resetTilt();
  if (!tile || e.pointerType !== 'mouse' || !enabled()) return;
  const box = tile.getBoundingClientRect();
  const x = (e.clientX-box.left)/box.width-.5, y = (e.clientY-box.top)/box.height-.5;
  tile.style.rotate = (-y)+' '+x+' 0 '+Math.hypot(x,y)*11+'deg';
  tilted = tile;
});
document.addEventListener('pointerleave',resetTilt);
reduced.addEventListener('change',resetTilt);
