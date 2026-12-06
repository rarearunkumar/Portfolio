// ── Sticky nav & toolbar: add .scrolled class when page is scrolled ─────────
const header = document.getElementById('top');
const toolbar = document.getElementById('resume-toolbar');

function updateNav() {
  const isScrolled = window.scrollY > 8;
  if (header) header.classList.toggle('scrolled', isScrolled);
  if (toolbar) toolbar.classList.toggle('scrolled', isScrolled);
}
updateNav();
window.addEventListener('scroll', updateNav, { passive: true });

// ── Hamburger toggle for mobile ─────────────────────────────────────────────
const hamburger = document.getElementById('hamburger');
const navDrawer = document.getElementById('nav-drawer');

if (hamburger && navDrawer) {
  hamburger.addEventListener('click', () => {
    const open = hamburger.classList.toggle('open');
    navDrawer.classList.toggle('open', open);
    hamburger.setAttribute('aria-expanded', open);
  });

  navDrawer.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      hamburger.classList.remove('open');
      navDrawer.classList.remove('open');
      hamburger.setAttribute('aria-expanded', false);
    });
  });
}

// ── Smart Back Navigation ───────────────────────────────────────────────────
const backBtn = document.getElementById('resume-back-btn');
const backLabel = document.getElementById('resume-back-label');

if (backBtn) {
  let canGoBack = false;
  if (document.referrer && window.history.length > 1) {
    try {
      const refUrl = new URL(document.referrer);
      if (refUrl.origin === window.location.origin && refUrl.pathname !== window.location.pathname) {
        canGoBack = true;
        if (backLabel) {
          if (refUrl.pathname.endsWith('gallery.html')) {
            backLabel.textContent = 'Back to UI Gallery';
          } else if (refUrl.pathname.endsWith('prodigy-finance.html')) {
            backLabel.textContent = 'Back to Case Study';
          } else {
            backLabel.textContent = 'Back to Portfolio';
          }
        }
      }
    } catch (_) {
      canGoBack = false;
    }
  }

  if (canGoBack) {
    backBtn.addEventListener('click', (e) => {
      e.preventDefault();
      window.history.back();
    });
  }
}

// ── PDF.js Resume Preview ───────────────────────────────────────────────────
const PDF_URL = 'public/Resume-Arunkumar-LeadPD.pdf';
const PDF_WORKER_URL = 'vendor/pdfjs/pdf.worker.min.js';

const pagesContainer = document.getElementById('resume-pages');
const fallbackContainer = document.getElementById('resume-fallback');
const fallbackText = document.getElementById('resume-fallback-text');
const fallbackCloseBtn = document.getElementById('resume-fallback-close');

const LOADING_POPUP_DELAY_MS = 350;
let loadingPopupTimer = null;
let popupDismissed = false;
let previewReady = false;
let loadedPdf = null;
let lastRenderedWidth = 0;

if (fallbackCloseBtn) {
  fallbackCloseBtn.addEventListener('click', () => {
    popupDismissed = true;
    if (fallbackContainer) fallbackContainer.hidden = true;
  });
}

function hideFallbackPopup() {
  clearTimeout(loadingPopupTimer);
  loadingPopupTimer = null;
  if (fallbackContainer) fallbackContainer.hidden = true;
}

function showLoadingPopup() {
  if (previewReady || popupDismissed || !fallbackContainer) return;
  if (fallbackText) {
    fallbackText.textContent = 'Preview is still loading. You can view or download the PDF directly.';
  }
  fallbackContainer.hidden = false;
}

function showFallback() {
  clearTimeout(loadingPopupTimer);
  loadingPopupTimer = null;
  if (fallbackText) {
    fallbackText.textContent = 'Unable to render the inline preview right now. You can view or download the PDF directly.';
  }
  if (fallbackContainer) fallbackContainer.hidden = false;
}

async function renderPageCard(pdfDoc, pageNum, containerWidth, dpr) {
  const page = await pdfDoc.getPage(pageNum);
  const unscaledViewport = page.getViewport({ scale: 1 });
  const cssScale = containerWidth / unscaledViewport.width;
  const renderViewport = page.getViewport({ scale: cssScale * dpr });

  const card = document.createElement('div');
  card.className = 'resume-page-card';
  card.setAttribute('aria-label', `Resume page ${pageNum} of ${pdfDoc.numPages}`);

  const canvas = document.createElement('canvas');
  canvas.className = 'resume-page-canvas';
  canvas.width = Math.floor(renderViewport.width);
  canvas.height = Math.floor(renderViewport.height);

  const ctx = canvas.getContext('2d', { alpha: false });
  await page.render({
    canvasContext: ctx,
    viewport: renderViewport,
  }).promise;

  card.appendChild(canvas);
  return card;
}

async function renderPdfPages(pdfDoc, { progressive = false } = {}) {
  if (!pagesContainer) return;

  const containerWidth = pagesContainer.clientWidth || 896;
  lastRenderedWidth = containerWidth;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  if (progressive) {
    const skeletons = Array.from(pagesContainer.querySelectorAll('.resume-skeleton'));
    for (let pageNum = 1; pageNum <= pdfDoc.numPages; pageNum++) {
      const card = await renderPageCard(pdfDoc, pageNum, containerWidth, dpr);
      const placeholder = skeletons[pageNum - 1];
      if (placeholder && placeholder.parentNode === pagesContainer) {
        pagesContainer.replaceChild(card, placeholder);
      } else {
        pagesContainer.appendChild(card);
      }
      if (pageNum === 1) {
        previewReady = true;
        hideFallbackPopup();
      }
    }
    for (let i = pdfDoc.numPages; i < skeletons.length; i++) {
      skeletons[i].remove();
    }
    return;
  }

  const fragment = document.createDocumentFragment();
  for (let pageNum = 1; pageNum <= pdfDoc.numPages; pageNum++) {
    const card = await renderPageCard(pdfDoc, pageNum, containerWidth, dpr);
    fragment.appendChild(card);
  }

  pagesContainer.innerHTML = '';
  pagesContainer.appendChild(fragment);
}

async function initResumePreview() {
  if (typeof window.pdfjsLib === 'undefined') {
    showFallback();
    return;
  }

  loadingPopupTimer = setTimeout(showLoadingPopup, LOADING_POPUP_DELAY_MS);

  try {
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDF_WORKER_URL;
    const pdfWorker = new window.pdfjsLib.PDFWorker();

    let source = { url: PDF_URL, worker: pdfWorker };
    if (window.__resumePdfPromise) {
      try {
        const buffer = await window.__resumePdfPromise;
        source = { data: buffer, worker: pdfWorker };
      } catch (_) {
        source = { url: PDF_URL, worker: pdfWorker };
      }
    }

    const loadingTask = window.pdfjsLib.getDocument(source);
    loadedPdf = await loadingTask.promise;
    await renderPdfPages(loadedPdf, { progressive: true });
  } catch (err) {
    console.error('Failed to render resume PDF preview:', err);
    showFallback();
  }
}

initResumePreview();

// Re-render crisply if viewport width changes meaningfully (e.g., orientation change)
let resizeTimer = null;
window.addEventListener('resize', () => {
  if (!loadedPdf || !pagesContainer) return;
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    const currentWidth = pagesContainer.clientWidth;
    if (currentWidth && Math.abs(currentWidth - lastRenderedWidth) > 24) {
      renderPdfPages(loadedPdf).catch(() => {});
    }
  }, 200);
});

// ── Dynamic Copyright Year ──────────────────────────────────────────────────
const currentYear = new Date().getFullYear();
document.querySelectorAll('.current-year').forEach((el) => {
  el.textContent = currentYear;
});
