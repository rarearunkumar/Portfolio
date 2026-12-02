// ── Sticky nav: adds .scrolled class when page is scrolled ─────────────────
const header = document.getElementById('top');
if (header) {
  function updateNav() {
    header.classList.toggle('scrolled', window.scrollY > 8);
  }
  updateNav();
  window.addEventListener('scroll', updateNav, { passive: true });
}

// ── Hamburger toggle for mobile ─────────────────────────────────────────────
const hamburger = document.getElementById('hamburger');
const navDrawer = document.getElementById('nav-drawer');

if (hamburger && navDrawer) {
  hamburger.addEventListener('click', () => {
    const open = hamburger.classList.toggle('open');
    navDrawer.classList.toggle('open', open);
    hamburger.setAttribute('aria-expanded', String(open));
  });

  navDrawer.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      hamburger.classList.remove('open');
      navDrawer.classList.remove('open');
      hamburger.setAttribute('aria-expanded', 'false');
    });
  });
}

// ── Hero One-Time Entrance (motion.md) ──────────────────────────────────────
(function runHeroEntrance() {
  const hero = document.querySelector('.gallery-hero[data-enter]');
  if (!hero) return;

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const motionOff = document.documentElement.getAttribute('data-motion') === 'off';
  if (prefersReduced || motionOff) {
    hero.classList.add('is-entered', 'is-still');
    document.documentElement.classList.add('m-enter-done');
    return;
  }

  hero.classList.add('is-entering');
  const h1 = hero.querySelector('#gallery-h1');
  const originalText = h1 ? h1.textContent : '';

  const wordInners = [];
  if (h1 && originalText.trim()) {
    const tokens = originalText.trim().split(/(\s+)/);
    h1.textContent = '';
    tokens.forEach((tok) => {
      if (/^\s+$/.test(tok)) {
        h1.appendChild(document.createTextNode(tok));
      } else {
        const mask = document.createElement('span');
        mask.className = 'm-w';
        const inner = document.createElement('span');
        inner.className = 'm-w__in';
        inner.textContent = tok;
        inner.style.transform = 'translateY(108%)';
        mask.appendChild(inner);
        h1.appendChild(mask);
        wordInners.push(inner);
      }
    });
  }

  const followers = [
    hero.querySelector('.hero-top-row'),
    hero.querySelector('.gallery-lead'),
  ].filter(Boolean);

  followers.forEach((el) => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(12px)';
  });

  const opener = hero.querySelector('.opener-stage-wrap');
  if (opener) {
    opener.style.opacity = '0.01';
    opener.style.transform = 'scale(0.985)';
  }

  requestAnimationFrame(() => {
    wordInners.forEach((inner, idx) => {
      const delay = Math.min(idx * 70, 210);
      inner.style.transition = `transform 700ms cubic-bezier(0.22, 1, 0.36, 1) ${delay}ms`;
      inner.style.transform = 'translateY(0)';
    });

    followers.forEach((el, idx) => {
      const delay = 140 + idx * 60;
      el.style.transition = `opacity 520ms cubic-bezier(0.22, 1, 0.36, 1) ${delay}ms, transform 520ms cubic-bezier(0.22, 1, 0.36, 1) ${delay}ms`;
      el.style.opacity = '1';
      el.style.transform = 'translateY(0)';
    });

    if (opener) {
      opener.style.transition = 'transform 900ms cubic-bezier(0.22, 1, 0.36, 1) 180ms, opacity 600ms cubic-bezier(0.22, 1, 0.36, 1) 180ms';
      opener.style.opacity = '1';
      opener.style.transform = 'scale(1)';
    }

    setTimeout(() => {
      if (h1 && originalText) h1.textContent = originalText;
      followers.forEach((el) => {
        el.style.transition = '';
        el.style.opacity = '';
        el.style.transform = '';
      });
      if (opener) {
        opener.style.transition = '';
        opener.style.opacity = '';
        opener.style.transform = '';
      }
      hero.classList.remove('is-entering');
      hero.classList.add('is-entered');
      document.documentElement.classList.add('m-enter-done');
    }, 1150);
  });
})();

// ── Gallery Items Registry ──────────────────────────────────────────────────
const galleryItems = Array.from(document.querySelectorAll('[data-gallery-item]')).map((el) => ({
  el,
  index: Number(el.getAttribute('data-index')),
  src: el.getAttribute('data-src') || el.querySelector('img')?.getAttribute('src') || '',
  alt: el.querySelector('img')?.getAttribute('alt') || '',
  title: el.getAttribute('data-title') || '',
  platform: el.getAttribute('data-platform') || '',
  desc: el.getAttribute('data-desc') || '',
}));

// ── Kenko Companion Hardware Interactive Selector ───────────────────────────
const hwSteps = Array.from(document.querySelectorAll('.hw-step'));
const hwDevices = Array.from(document.querySelectorAll('.hw-device-frame'));

function highlightDevice(target) {
  hwSteps.forEach((step) => {
    step.classList.toggle('is-active', step.getAttribute('data-hw-target') === target);
  });
  hwDevices.forEach((device) => {
    device.classList.toggle('is-highlighted', device.getAttribute('data-device') === target);
  });
}

hwSteps.forEach((step) => {
  const target = step.getAttribute('data-hw-target');
  const openIdx = Number(step.getAttribute('data-open-index'));

  step.addEventListener('mouseenter', () => highlightDevice(target));
  step.addEventListener('focus', () => highlightDevice(target));
  step.addEventListener('click', () => {
    highlightDevice(target);
    const pos = galleryItems.findIndex((it) => it.index === openIdx);
    openLightbox(pos >= 0 ? pos : 0, step);
  });
});

hwDevices.forEach((device) => {
  const target = device.getAttribute('data-device');
  device.addEventListener('mouseenter', () => highlightDevice(target));
  device.addEventListener('focus', () => highlightDevice(target));
});

// ── Bind Master Gallery Item Triggers ───────────────────────────────────────
galleryItems.forEach((item, pos) => {
  item.el.addEventListener('click', () => {
    openLightbox(pos, item.el);
  });
});

// ── Upgraded Inspection Lightbox (Zoom, Pan, Filmstrip, Focus Trap) ─────────
const lightboxModal = document.getElementById('lightbox-modal');
const lightboxViewport = document.getElementById('lightbox-viewport');
const lightboxWrapper = document.getElementById('lightbox-img-wrapper');
const lightboxImage = document.getElementById('lightbox-image');
const lightboxTitle = document.getElementById('lightbox-title');
const lightboxSub = document.getElementById('lightbox-sub');
const lightboxCounter = document.getElementById('lightbox-counter');
const lightboxPlatform = document.getElementById('lightbox-platform');
const lightboxClose = document.getElementById('lightbox-close');
const lightboxPrev = document.getElementById('lightbox-prev');
const lightboxNext = document.getElementById('lightbox-next');
const lightboxZoomBtn = document.getElementById('lightbox-zoom-btn');
const lightboxZoomLabel = document.getElementById('lightbox-zoom-label');
const lightboxFilmstrip = document.getElementById('lightbox-filmstrip');

let currentPos = 0;
let lastTriggerEl = null;
let isZoomed = false;
let panX = 0;
let panY = 0;
let isDragging = false;
let dragMoved = false;
let dragStartX = 0;
let dragStartY = 0;
let panStartX = 0;
let panStartY = 0;

function resetZoom() {
  isZoomed = false;
  panX = 0;
  panY = 0;
  if (lightboxViewport) lightboxViewport.classList.remove('is-zoomed', 'is-dragging');
  if (lightboxWrapper) {
    lightboxWrapper.style.setProperty('--zoom-s', '1');
    lightboxWrapper.style.setProperty('--pan-x', '0px');
    lightboxWrapper.style.setProperty('--pan-y', '0px');
  }
  if (lightboxZoomBtn) lightboxZoomBtn.setAttribute('aria-pressed', 'false');
  if (lightboxZoomLabel) lightboxZoomLabel.textContent = 'Zoom 1.85×';
}

function toggleZoom() {
  if (!lightboxViewport || !lightboxWrapper) return;
  if (isZoomed) {
    resetZoom();
  } else {
    isZoomed = true;
    panX = 0;
    panY = 0;
    lightboxViewport.classList.add('is-zoomed');
    lightboxWrapper.style.setProperty('--zoom-s', '1.85');
    lightboxWrapper.style.setProperty('--pan-x', '0px');
    lightboxWrapper.style.setProperty('--pan-y', '0px');
    if (lightboxZoomBtn) lightboxZoomBtn.setAttribute('aria-pressed', 'true');
    if (lightboxZoomLabel) lightboxZoomLabel.textContent = 'Reset 1×';
  }
}

function clampPan(nx, ny) {
  if (!lightboxImage) return { x: 0, y: 0 };
  const maxX = Math.max(lightboxImage.clientWidth * 0.45, 160);
  const maxY = Math.max(lightboxImage.clientHeight * 0.45, 140);
  return {
    x: Math.max(-maxX, Math.min(maxX, nx)),
    y: Math.max(-maxY, Math.min(maxY, ny)),
  };
}

function buildFilmstrip() {
  if (!lightboxFilmstrip) return;
  lightboxFilmstrip.innerHTML = '';
  galleryItems.forEach((item, pos) => {
    const thumb = document.createElement('button');
    thumb.type = 'button';
    thumb.className = 'lightbox-thumb';
    thumb.setAttribute('role', 'option');
    thumb.setAttribute('aria-selected', String(pos === currentPos));
    thumb.setAttribute('aria-label', `${item.title}`);
    if (pos === currentPos) thumb.classList.add('is-active');

    const img = document.createElement('img');
    img.src = item.src;
    img.alt = '';
    thumb.appendChild(img);

    thumb.addEventListener('click', () => {
      currentPos = pos;
      renderLightboxItem();
    });
    lightboxFilmstrip.appendChild(thumb);
  });
}

function renderLightboxItem() {
  if (!galleryItems.length || !lightboxImage) return;
  resetZoom();

  const item = galleryItems[currentPos];
  lightboxImage.src = item.src;
  lightboxImage.alt = item.alt;
  if (lightboxTitle) lightboxTitle.textContent = item.title;
  if (lightboxSub) lightboxSub.textContent = item.desc;
  if (lightboxPlatform) lightboxPlatform.textContent = item.platform;
  if (lightboxCounter) {
    lightboxCounter.textContent = `${String(currentPos + 1).padStart(2, '0')} / ${String(galleryItems.length).padStart(2, '0')}`;
  }

  if (lightboxWrapper) {
    if (item.index === 0) {
      lightboxWrapper.style.backgroundColor = '#ffffff';
      lightboxWrapper.style.padding = 'clamp(1.25rem, 3vw, 2.5rem)';
    } else if (item.index === 5 || item.index === 6) {
      lightboxWrapper.style.backgroundColor = '#f4f4f1';
      lightboxWrapper.style.padding = '1.75rem';
    } else {
      lightboxWrapper.style.backgroundColor = '';
      lightboxWrapper.style.padding = '';
    }
  }

  if (lightboxFilmstrip) {
    const thumbs = Array.from(lightboxFilmstrip.querySelectorAll('.lightbox-thumb'));
    thumbs.forEach((t, idx) => {
      const active = idx === currentPos;
      t.classList.toggle('is-active', active);
      t.setAttribute('aria-selected', String(active));
      if (active) {
        t.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
      }
    });
  }
}

function openLightbox(pos, triggerEl = null) {
  if (!lightboxModal || !galleryItems.length) return;
  lastTriggerEl = triggerEl || document.activeElement;
  currentPos = Math.max(0, Math.min(pos, galleryItems.length - 1));
  buildFilmstrip();
  renderLightboxItem();

  lightboxModal.hidden = false;
  requestAnimationFrame(() => {
    lightboxModal.classList.add('is-open');
  });
  document.body.classList.add('lightbox-open');
  document.addEventListener('keydown', handleLightboxKeydown);
  if (lightboxClose) lightboxClose.focus();
}

function closeLightbox() {
  if (!lightboxModal) return;
  resetZoom();
  lightboxModal.classList.remove('is-open');
  document.body.classList.remove('lightbox-open');
  document.removeEventListener('keydown', handleLightboxKeydown);

  setTimeout(() => {
    if (!lightboxModal.classList.contains('is-open')) {
      lightboxModal.hidden = true;
    }
  }, 220);

  if (lastTriggerEl && typeof lastTriggerEl.focus === 'function') {
    lastTriggerEl.focus();
  }
}

function showNext() {
  if (galleryItems.length <= 1) return;
  currentPos = (currentPos + 1) % galleryItems.length;
  renderLightboxItem();
}

function showPrev() {
  if (galleryItems.length <= 1) return;
  currentPos = (currentPos - 1 + galleryItems.length) % galleryItems.length;
  renderLightboxItem();
}

function handleLightboxKeydown(e) {
  if (e.key === 'Escape') {
    if (isZoomed) {
      resetZoom();
    } else {
      closeLightbox();
    }
  } else if (e.key === 'ArrowRight') {
    showNext();
  } else if (e.key === 'ArrowLeft') {
    showPrev();
  } else if (e.key === 'z' || e.key === 'Z') {
    toggleZoom();
  } else if (e.key === 'Tab' && lightboxModal) {
    const focusables = Array.from(
      lightboxModal.querySelectorAll('button:not([disabled]), [tabindex]:not([tabindex="-1"])')
    );
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }
}

if (lightboxClose) lightboxClose.addEventListener('click', closeLightbox);
if (lightboxNext) lightboxNext.addEventListener('click', showNext);
if (lightboxPrev) lightboxPrev.addEventListener('click', showPrev);
if (lightboxZoomBtn) lightboxZoomBtn.addEventListener('click', toggleZoom);

// Click image to toggle zoom, drag when zoomed to pan
if (lightboxWrapper && lightboxViewport) {
  lightboxWrapper.addEventListener('pointerdown', (e) => {
    if (!isZoomed) return;
    isDragging = true;
    dragMoved = false;
    dragStartX = e.clientX;
    dragStartY = e.clientY;
    panStartX = panX;
    panStartY = panY;
    lightboxViewport.classList.add('is-dragging');
    lightboxWrapper.setPointerCapture(e.pointerId);
  });

  lightboxWrapper.addEventListener('pointermove', (e) => {
    if (!isDragging || !isZoomed) return;
    const dx = e.clientX - dragStartX;
    const dy = e.clientY - dragStartY;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) dragMoved = true;
    const clamped = clampPan(panStartX + dx, panStartY + dy);
    panX = clamped.x;
    panY = clamped.y;
    lightboxWrapper.style.setProperty('--pan-x', `${panX}px`);
    lightboxWrapper.style.setProperty('--pan-y', `${panY}px`);
  });

  const endDrag = () => {
    if (!isDragging) return;
    isDragging = false;
    lightboxViewport.classList.remove('is-dragging');
  };
  lightboxWrapper.addEventListener('pointerup', endDrag);
  lightboxWrapper.addEventListener('pointercancel', endDrag);

  lightboxWrapper.addEventListener('click', () => {
    if (dragMoved) {
      dragMoved = false;
      return;
    }
    toggleZoom();
  });
}

// Backdrop click closes modal
if (lightboxModal) {
  lightboxModal.addEventListener('click', (e) => {
    if (e.target === lightboxModal || e.target.id === 'lightbox-stage') {
      closeLightbox();
    }
  });
}

// Touch swipe navigation when not zoomed
let touchStartX = 0;
let touchEndX = 0;
if (lightboxModal) {
  lightboxModal.addEventListener('touchstart', (e) => {
    if (isZoomed) return;
    touchStartX = e.changedTouches[0].screenX;
  }, { passive: true });

  lightboxModal.addEventListener('touchend', (e) => {
    if (isZoomed) return;
    touchEndX = e.changedTouches[0].screenX;
    const diffX = touchEndX - touchStartX;
    if (Math.abs(diffX) > 50) {
      if (diffX < 0) showNext();
      else showPrev();
    }
  }, { passive: true });
}

// ── Dynamic Copyright Year ──────────────────────────────────────────────────
const currentYear = new Date().getFullYear();
document.querySelectorAll('.current-year').forEach((el) => {
  el.textContent = currentYear;
});
