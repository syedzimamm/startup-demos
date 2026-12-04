import { createCorridorScene } from './corridor-scene.js';
import React from 'react';
import { createRoot } from 'react-dom/client';
import gsap from 'gsap';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import CountUp from './CountUp.jsx';

// Progressive enhancement: the planner and accessible values remain in index.html.
const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
let lenis;
let previous;
let latest;
let manuallyReduced = false;
let corridorScene;
const reduced = () => preference.matches || manuallyReduced;
const motionToggle = document.createElement('button');
motionToggle.className = 'motion-toggle';
motionToggle.setAttribute('aria-label', 'Reduce motion and use native scrolling');
document.querySelector('.header-meta').append(motionToggle);
const counters = ['below', 'coverage'].map(id => {
  const fallback = document.getElementById(id);
  const initial = parseInt(fallback.textContent, 10) || 0;
  const visual = document.createElement('strong');
  visual.setAttribute('aria-hidden', 'true');
  visual.className = 'animated-metric';
  fallback.after(visual);
  fallback.classList.add('sr-only');
  return { id, initial, root: createRoot(visual) };
});

function updateNumbers(values) {
  counters.forEach(({ id, initial, root }) => {
    const value = values?.[id] ?? initial;
    const suffix = id === 'coverage' ? '%' : '';
    root.render(reduced()
      ? <span>{value}{suffix}</span>
      : <CountUp from={initial} to={value} duration={0.32} decimals={0}
          mode="count" easing="easeOut" trigger="load" suffix={suffix} />);
  });
}

function configureScroll() {
  lenis?.destroy();
  lenis = undefined;
  if (!reduced()) {
    lenis = new Lenis({
      autoRaf: true,
      duration: 0.7,
      smoothWheel: true,
      syncTouch: false,
      anchors: true,
      allowNestedScroll: true
    });
  }
  document.documentElement.dataset.motion = reduced() ? 'reduced' : 'enabled';
  motionToggle.textContent = reduced() ? 'Motion off' : 'Motion on';
  motionToggle.setAttribute('aria-pressed', String(reduced()));
  motionToggle.disabled = preference.matches;
  motionToggle.title = preference.matches ? 'Reduced motion is enabled in your system settings' : 'Toggle animation and smooth scrolling';
  updateNumbers(latest);
}

function updateMotion(event) {
  const next = event.detail;
  latest = next;
  updateNumbers(next);
  if (!reduced() && previous) {
    if (previous.selected !== next.selected) {
      gsap.fromTo('#detail', { opacity: 0.65, y: 4 }, {
        opacity: 1, y: 0, duration: 0.2, ease: 'power2.out', overwrite: true,
        clearProps: 'opacity,transform'
      });
    }
    if (previous.target !== next.target) {
      gsap.fromTo('#clearance-threshold', {
        attr: { y1: 40 + previous.target * 20, y2: 40 + previous.target * 20 }
      }, {
        attr: { y1: 40 + next.target * 20, y2: 40 + next.target * 20 },
        duration: 0.24, ease: 'power2.out', overwrite: true
      });
    }
    if (previous.plan !== next.plan) {
      gsap.fromTo('#planList', { opacity: 0.6 }, {
        opacity: 1, duration: 0.18, ease: 'power2.out', overwrite: true,
        clearProps: 'opacity'
      });
    }
  }
  previous = next;
}

document.addEventListener('kanopy:render', updateMotion);
function syncPreference() {
  gsap.killTweensOf(['#map', '#detail', '#planList', '#clearance-threshold']);
  gsap.set(['#map', '#detail', '#planList'], { clearProps: 'opacity,transform' });
  if (latest) gsap.set('#clearance-threshold', {
    attr: { y1: 40 + latest.target * 20, y2: 40 + latest.target * 20 }
  });
  configureScroll();
  corridorScene?.refresh();
}
preference.addEventListener('change', syncPreference);
motionToggle.addEventListener('click', () => { manuallyReduced = !manuallyReduced; syncPreference(); });
configureScroll();
if (!reduced()) gsap.fromTo('#map', { opacity: 0.6, y: 8 }, {
  opacity: 1, y: 0, duration: 0.4, ease: 'power2.out', clearProps: 'opacity,transform'
});
previous = {
  selected: document.querySelector('.map-node[aria-pressed="true"]')?.dataset.select,
  target: Number(document.getElementById('target').value),
  plan: [...document.querySelectorAll('#planList [data-select]')].map(el => el.dataset.select).join(',')
};
window.addEventListener('pagehide', () => lenis?.destroy());
window.addEventListener('pageshow', event => { if (event.persisted) configureScroll(); });

corridorScene = createCorridorScene(reduced);
