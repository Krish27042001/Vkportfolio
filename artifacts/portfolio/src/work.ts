type Project = {
  tag: string;
  title: string;
  problem: string;
  did: string;
  result: string;
};

const PROJECTS: Project[] = [
  {
    tag: '[PLACEHOLDER: Industry / Campaign type]',
    title: '[Project Name 01]',
    problem: '[PLACEHOLDER] What was the challenge?',
    did: '[PLACEHOLDER] Design/content/ads you handled.',
    result: '[PLACEHOLDER — add real number when ready]',
  },
  {
    tag: '[PLACEHOLDER: Industry / Campaign type]',
    title: '[Project Name 02]',
    problem: '[PLACEHOLDER] What was the challenge?',
    did: '[PLACEHOLDER] Design/content/ads you handled.',
    result: '[PLACEHOLDER — add real number when ready]',
  },
  {
    tag: '[PLACEHOLDER: Industry / Campaign type]',
    title: '[Project Name 03]',
    problem: '[PLACEHOLDER] What was the challenge?',
    did: '[PLACEHOLDER] Design/content/ads you handled.',
    result: '[PLACEHOLDER — add real number when ready]',
  },
];

export function initWork() {
  const tiles = Array.from(document.querySelectorAll<HTMLElement>('.tool-tile'));
  const stage = document.getElementById('tools-stage');
  tiles.forEach((tile) => {
    const activate = () => {
      tiles.forEach((t) => t.classList.toggle('is-active', t === tile));
      stage?.classList.add('has-active');
    };
    const deactivate = () => {
      tile.classList.remove('is-active');
      if (!tiles.some((t) => t.matches(':hover') || t.matches(':focus-visible') || t.classList.contains('is-active'))) {
        stage?.classList.remove('has-active');
      }
    };
    tile.addEventListener('mouseenter', activate);
    tile.addEventListener('mouseleave', () => { tile.classList.remove('is-active'); stage?.classList.toggle('has-active', tiles.some(t => t.matches(':hover') || t.matches(':focus-visible'))); });
    tile.addEventListener('focus', activate);
    tile.addEventListener('blur', deactivate);
    tile.addEventListener('click', () => {
      const active = tile.classList.contains('is-active');
      tiles.forEach((t) => t.classList.remove('is-active'));
      if (!active) { tile.classList.add('is-active'); stage?.classList.add('has-active'); }
      else stage?.classList.remove('has-active');
    });
    tile.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tile.click(); }
    });
  });

  const cards = Array.from(document.querySelectorAll<HTMLElement>('.project-card'));
  const slides = Array.from(document.querySelectorAll<HTMLElement>('.phone-screen-slide'));
  const setActiveProject = (index: number) => {
    slides.forEach((s) => s.classList.toggle('is-active', Number(s.dataset.project) === index));
  };
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) setActiveProject(Number((entry.target as HTMLElement).dataset.project));
    });
  }, { threshold: 0.45 });
  cards.forEach((c) => io.observe(c));

  // Modal
  const modal = document.getElementById('project-modal');
  const backdrop = document.getElementById('project-modal-backdrop');
  const close = document.getElementById('project-modal-close');
  const modalTag = document.getElementById('modal-tag');
  const modalTitle = document.getElementById('modal-title');
  const modalDetail = document.getElementById('modal-detail');
  const openButtons = Array.from(document.querySelectorAll<HTMLElement>('[data-open-project]'));

  const openModal = (index: number) => {
    const p = PROJECTS[index];
    if (!p || !modal) return;
    if (modalTag) modalTag.textContent = p.tag;
    if (modalTitle) modalTitle.textContent = p.title;
    if (modalDetail) modalDetail.innerHTML = `
      <p><span class="project-label">Problem</span>${p.problem}</p>
      <p><span class="project-label">What I did</span>${p.did}</p>
      <p><span class="project-label">Result</span>${p.result}</p>`;
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  };
  const closeModal = () => {
    modal?.classList.remove('open');
    modal?.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  };
  openButtons.forEach((btn) => btn.addEventListener('click', () => openModal(Number(btn.dataset.openProject))));
  backdrop?.addEventListener('click', closeModal);
  close?.addEventListener('click', closeModal);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });
}
