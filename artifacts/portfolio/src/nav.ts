export function initNav() {
  const toggle = document.getElementById('menu-toggle');
  const nav = document.getElementById('scene-nav');
  const buttons = Array.from(document.querySelectorAll<HTMLElement>('[data-scene-nav]'));
  const navButtons = Array.from(document.querySelectorAll<HTMLElement>('.scene-nav-btn'));

  const setOpen = (open: boolean) => {
    toggle?.classList.toggle('open', open);
    nav?.classList.toggle('open', open);
    document.body.classList.toggle('nav-open', open);
    toggle?.setAttribute('aria-expanded', String(open));
    toggle?.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  };

  toggle?.addEventListener('click', () => {
    const open = !nav?.classList.contains('open');
    setOpen(open);
  });

  const scenes = Array.from(document.querySelectorAll<HTMLElement>('[data-scene]'));
  const scrollToScene = (index: number) => {
    const target = scenes.find((s) => Number(s.dataset.scene) === index);
    if (!target) return;
    target.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    setOpen(false);
  };

  buttons.forEach((btn) => {
    btn.addEventListener('click', (e) => {
      const index = Number(btn.dataset.sceneNav);
      if (Number.isNaN(index)) return;
      e.preventDefault();
      scrollToScene(index);
    });
  });

  const setActive = (index: number) => {
    navButtons.forEach((btn) => {
      btn.classList.toggle('is-active', Number(btn.dataset.sceneNav) === index);
    });
  };

  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const index = Number((entry.target as HTMLElement).dataset.scene);
          if (!Number.isNaN(index)) setActive(index);
        }
      });
    },
    { threshold: 0.35 }
  );
  scenes.forEach((s) => io.observe(s));

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') setOpen(false);
  });
}
