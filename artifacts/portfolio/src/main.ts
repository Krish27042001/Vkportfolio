import './styles/main.css';
import { initNav } from './nav';
import { initWork } from './work';
import { initScene3D } from './three/scene';

const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function initLoader() {
  const loader = document.getElementById('app-loader');
  window.addEventListener('load', () => {
    window.setTimeout(() => loader?.classList.add('hidden'), 450);
  });
  // fallback
  window.setTimeout(() => loader?.classList.add('hidden'), 2200);
}

function initProgress() {
  const fill = document.getElementById('scroll-progress-fill');
  const onScroll = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const p = max > 0 ? (window.scrollY / max) * 100 : 0;
    if (fill) fill.style.width = `${p}%`;
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}

function initReveal() {
  if (prefersReduced) return;
  const targets = document.querySelectorAll(
    '.service-card, .tool-tile, .project-card, .funnel-step, .channel, .contact-form, .audit-card, .section-head'
  );
  targets.forEach((el) => el.classList.add('reveal'));
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add('is-visible');
          io.unobserve(e.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: '0px 0px -6% 0px' }
  );
  targets.forEach((el) => io.observe(el));
}

function initHeroParallax() {
  if (prefersReduced) return;
  const chips = Array.from(document.querySelectorAll<HTMLElement>('[data-parallax]'));
  if (!chips.length) return;
  const hero = document.getElementById('hero');
  hero?.addEventListener('pointermove', (e) => {
    const r = hero.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    chips.forEach((chip) => {
      const depth = Number(chip.dataset.parallax || 0.02);
      chip.style.transform = `translate(${x * depth * 500}px, ${y * depth * 500}px)`;
    });
  });
  hero?.addEventListener('pointerleave', () => {
    chips.forEach((chip) => { chip.style.transform = ''; });
  });
}

function initFooterYear() {
  const y = document.getElementById('footer-year');
  if (y) y.textContent = String(new Date().getFullYear());
}

function initContactForm() {
  const form = document.getElementById('contact-form') as HTMLFormElement | null;
  const note = document.getElementById('form-note');
  if (!form) return;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = new FormData(form);
    try {
      const body = new URLSearchParams();
      data.forEach((v, k) => body.append(k, String(v)));
      const res = await fetch('/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: body.toString(),
      });
      if (res.ok) {
        if (note) { note.textContent = 'Message sent. I’ll get back to you soon.'; note.className = 'form-note success'; }
        form.reset();
      } else {
        throw new Error('bad response');
      }
    } catch {
      if (note) {
        note.textContent = 'Could not send right now. Please message me on WhatsApp.';
        note.className = 'form-note error';
      }
    }
  });
}

initLoader();
initProgress();
initNav();
initWork();
initReveal();
initHeroParallax();
initFooterYear();
initContactForm();
initScene3D();
