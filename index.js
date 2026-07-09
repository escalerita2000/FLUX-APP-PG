document.addEventListener('DOMContentLoaded', () => {
  // ─────────────────────────────────────────────
  // SLIDE NAVIGATION
  // ─────────────────────────────────────────────
  const slides = document.querySelectorAll('.slide-card');
  const dots = document.querySelectorAll('.dot');
  const prevBtn = document.getElementById('prevBtn');
  const nextBtn = document.getElementById('nextBtn');
  const progressBar = document.getElementById('progressBar');
  const slideCounter = document.getElementById('slideCounter');

  const totalSlides = slides.length;
  let currentSlide = 0;

  updateSlideView();

  function goToSlide(index) {
    if (index < 0 || index >= totalSlides) return;
    currentSlide = index;
    updateSlideView();
  }

  function updateSlideView() {
    slides.forEach((slide, idx) => {
      slide.classList.remove('active', 'prev');
      if (idx === currentSlide) {
        slide.classList.add('active');
        slide.setAttribute('aria-hidden', 'false');
      } else if (idx < currentSlide) {
        slide.classList.add('prev');
        slide.setAttribute('aria-hidden', 'true');
      } else {
        slide.setAttribute('aria-hidden', 'true');
      }
    });

    dots.forEach((dot, idx) => {
      dot.classList.toggle('active', idx === currentSlide);
    });

    const progressPercent = ((currentSlide + 1) / totalSlides) * 100;
    progressBar.style.width = `${progressPercent}%`;

    const pad = n => String(n).padStart(2, '0');
    slideCounter.innerHTML = `${pad(currentSlide + 1)} <span>/ ${pad(totalSlides)}</span>`;

    prevBtn.disabled = currentSlide === 0;
    nextBtn.disabled = currentSlide === totalSlides - 1;
  }

  prevBtn.addEventListener('click', () => goToSlide(currentSlide - 1));
  nextBtn.addEventListener('click', () => goToSlide(currentSlide + 1));

  dots.forEach(dot => {
    dot.addEventListener('click', e => {
      goToSlide(parseInt(e.target.getAttribute('data-slide')));
    });
  });

  window.addEventListener('keydown', e => {
    if (lightboxOpen) return; // let lightbox handle keys
    if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') {
      if (e.key === ' ') e.preventDefault();
      if (currentSlide < totalSlides - 1) goToSlide(currentSlide + 1);
    } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
      if (currentSlide > 0) goToSlide(currentSlide - 1);
    }
  });

  // Touch swipe
  let touchStartX = 0;
  let touchEndX = 0;
  const slideDeckContainer = document.getElementById('slideDeck');

  slideDeckContainer.addEventListener('touchstart', e => {
    touchStartX = e.changedTouches[0].screenX;
  }, { passive: true });

  slideDeckContainer.addEventListener('touchend', e => {
    touchEndX = e.changedTouches[0].screenX;
    const delta = touchEndX - touchStartX;
    if (Math.abs(delta) > 50) {
      if (delta < 0 && currentSlide < totalSlides - 1) goToSlide(currentSlide + 1);
      else if (delta > 0 && currentSlide > 0) goToSlide(currentSlide - 1);
    }
  }, { passive: true });


  // ─────────────────────────────────────────────
  // DIAGRAM LIGHTBOX  (zoom · pan · fullscreen)
  // ─────────────────────────────────────────────

  // --- Build lightbox DOM ---
  const lightboxOverlay = document.createElement('div');
  lightboxOverlay.id = 'diagramLightbox';
  lightboxOverlay.setAttribute('role', 'dialog');
  lightboxOverlay.setAttribute('aria-modal', 'true');
  lightboxOverlay.setAttribute('aria-label', 'Vista ampliada del diagrama');
  lightboxOverlay.innerHTML = `
    <div class="lb-toolbar">
      <div class="lb-title" id="lbTitle">Diagrama</div>
      <div class="lb-controls">
        <button class="lb-btn" id="lbZoomOut" title="Alejar (−)">
          <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="8" y1="11" x2="14" y2="11"/></svg>
        </button>
        <span class="lb-zoom-level" id="lbZoomLevel">100%</span>
        <button class="lb-btn" id="lbZoomIn" title="Acercar (+)">
          <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="11" y1="8" x2="11" y2="14"/><line x1="8" y1="11" x2="14" y2="11"/></svg>
        </button>
        <button class="lb-btn" id="lbReset" title="Restablecer (doble clic)">
          <svg viewBox="0 0 24 24"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 .49-3.5"/></svg>
        </button>
        <button class="lb-btn" id="lbFullscreen" title="Pantalla completa (F)">
          <svg viewBox="0 0 24 24" id="lbFsIcon"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>
        </button>
        <button class="lb-btn lb-close-btn" id="lbClose" title="Cerrar (Esc)">
          <svg viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>
      </div>
    </div>
    <div class="lb-canvas" id="lbCanvas">
      <img id="lbImage" src="" alt="Diagrama ampliado" draggable="false">
    </div>
    <div class="lb-hint" id="lbHint">
      <span>🖱 Rueda: zoom</span>
      <span>🖱 Arrastrar: mover</span>
      <span>⌨ +/−: zoom</span>
      <span>⌨ F: pantalla completa</span>
      <span>⌨ Esc: cerrar</span>
    </div>
  `;
  document.body.appendChild(lightboxOverlay);

  // --- State ---
  let lightboxOpen = false;
  let scale = 1;
  let translateX = 0;
  let translateY = 0;
  let isDragging = false;
  let dragStartX = 0;
  let dragStartY = 0;
  let lastTranslateX = 0;
  let lastTranslateY = 0;

  const MIN_SCALE = 0.5;
  const MAX_SCALE = 8;
  const ZOOM_STEP = 0.25;

  const lbImage    = document.getElementById('lbImage');
  const lbCanvas   = document.getElementById('lbCanvas');
  const lbZoomIn   = document.getElementById('lbZoomIn');
  const lbZoomOut  = document.getElementById('lbZoomOut');
  const lbReset    = document.getElementById('lbReset');
  const lbFullscreen = document.getElementById('lbFullscreen');
  const lbClose    = document.getElementById('lbClose');
  const lbZoomLevel = document.getElementById('lbZoomLevel');
  const lbTitle    = document.getElementById('lbTitle');
  const lbHint     = document.getElementById('lbHint');

  // --- Open / Close ---
  function openLightbox(img) {
    lbImage.src = img.src;
    lbTitle.textContent = img.alt || 'Diagrama';
    
    // Once image size is known, compute the perfect scale so it fits nicely
    const initOnLoad = () => {
      calculateFitScale();
      lightboxOverlay.classList.add('lb-visible');
      lightboxOpen = true;
      document.body.style.overflow = 'hidden';

      // Auto-hide hint after 3s
      lbHint.style.opacity = '1';
      clearTimeout(lbHint._timer);
      lbHint._timer = setTimeout(() => { lbHint.style.opacity = '0'; }, 3000);
    };

    if (img.complete && img.naturalWidth) {
      initOnLoad();
    } else {
      lbImage.onload = () => {
        initOnLoad();
        lbImage.onload = null;
      };
    }
  }

  function closeLightbox() {
    lightboxOverlay.classList.remove('lb-visible');
    lightboxOpen = false;
    document.body.style.overflow = '';
    if (document.fullscreenElement) document.exitFullscreen();
  }

  // --- Transform helpers ---
  function calculateFitScale() {
    const rect = lbCanvas.getBoundingClientRect();
    // Default fallback if naturalWidth is zero or not loaded yet
    const imgW = lbImage.naturalWidth || 1200;
    const imgH = lbImage.naturalHeight || 800;

    const scaleX = (rect.width * 0.9) / imgW;
    const scaleY = (rect.height * 0.9) / imgH;
    
    fitScale = Math.min(scaleX, scaleY, 1); // Fit inside canvas, max scale 100% on start
    scale = fitScale;
    translateX = 0;
    translateY = 0;
    lastTranslateX = 0;
    lastTranslateY = 0;
    applyTransform();
  }

  function applyTransform() {
    lbImage.style.transform =
      `translate(calc(-50% + ${translateX}px), calc(-50% + ${translateY}px)) scale(${scale})`;
    lbZoomLevel.textContent = `${Math.round(scale * 100)}%`;
    lbImage.style.cursor = scale > fitScale ? (isDragging ? 'grabbing' : 'grab') : 'default';
  }

  function resetTransform() {
    calculateFitScale();
  }

  function zoomBy(zoomFactor, pivotX, pivotY) {
    const oldScale = scale;
    scale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, scale * zoomFactor));
    if (scale === oldScale) return;

    // Zoom toward pivot point (default = canvas center)
    const rect = lbCanvas.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const cx = (pivotX ?? centerX) - centerX;  // offset from center
    const cy = (pivotY ?? centerY) - centerY;

    // Adjust translation so zoom appears to originate at the pivot
    translateX = translateX + cx * (1 - scale / oldScale);
    translateY = translateY + cy * (1 - scale / oldScale);
    lastTranslateX = translateX;
    lastTranslateY = translateY;
    applyTransform();
  }

  // --- Mouse wheel zoom ---
  lbCanvas.addEventListener('wheel', e => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.1 : 1 / 1.1;
    zoomBy(factor, e.clientX, e.clientY);
  }, { passive: false });

  // --- Drag to pan ---
  lbCanvas.addEventListener('mousedown', e => {
    if (e.button !== 0) return;
    isDragging = true;
    dragStartX = e.clientX - lastTranslateX;
    dragStartY = e.clientY - lastTranslateY;
    lbImage.style.cursor = 'grabbing';
    e.preventDefault();
  });

  window.addEventListener('mousemove', e => {
    if (!isDragging) return;
    translateX = e.clientX - dragStartX;
    translateY = e.clientY - dragStartY;
    applyTransform();
  });

  window.addEventListener('mouseup', () => {
    if (!isDragging) return;
    isDragging = false;
    lastTranslateX = translateX;
    lastTranslateY = translateY;
    lbImage.style.cursor = scale > fitScale ? 'grab' : 'default';
  });

  // --- Double-click to reset ---
  lbCanvas.addEventListener('dblclick', resetTransform);

  // --- Pinch to zoom (touch) ---
  let lastPinchDist = 0;
  let lastPinchMidX = 0;
  let lastPinchMidY = 0;
  let touchPanStartX = 0;
  let touchPanStartY = 0;

  lbCanvas.addEventListener('touchstart', e => {
    if (e.touches.length === 2) {
      lastPinchDist = getPinchDist(e.touches);
      const mid = getPinchMid(e.touches);
      lastPinchMidX = mid.x;
      lastPinchMidY = mid.y;
    } else if (e.touches.length === 1) {
      touchPanStartX = e.touches[0].clientX - lastTranslateX;
      touchPanStartY = e.touches[0].clientY - lastTranslateY;
    }
  }, { passive: true });

  lbCanvas.addEventListener('touchmove', e => {
    e.preventDefault();
    if (e.touches.length === 2) {
      const dist = getPinchDist(e.touches);
      const mid = getPinchMid(e.touches);
      const factor = dist / lastPinchDist;
      zoomBy(factor, mid.x, mid.y);
      lastPinchDist = dist;
      lastPinchMidX = mid.x;
      lastPinchMidY = mid.y;
    } else if (e.touches.length === 1) {
      translateX = e.touches[0].clientX - touchPanStartX;
      translateY = e.touches[0].clientY - touchPanStartY;
      lastTranslateX = translateX;
      lastTranslateY = translateY;
      applyTransform();
    }
  }, { passive: false });

  function getPinchDist(touches) {
    const dx = touches[0].clientX - touches[1].clientX;
    const dy = touches[0].clientY - touches[1].clientY;
    return Math.sqrt(dx * dx + dy * dy);
  }

  function getPinchMid(touches) {
    return {
      x: (touches[0].clientX + touches[1].clientX) / 2,
      y: (touches[0].clientY + touches[1].clientY) / 2,
    };
  }

  // --- Buttons ---
  lbZoomIn.addEventListener('click', () => zoomBy(1.2));
  lbZoomOut.addEventListener('click', () => zoomBy(1 / 1.2));
  lbReset.addEventListener('click', resetTransform);

  lbClose.addEventListener('click', closeLightbox);

  // Stop clicks inside the panel from bubbling to the backdrop
  [document.querySelector('.lb-toolbar'), lbCanvas, document.querySelector('.lb-hint')]
    .forEach(el => el && el.addEventListener('click', e => e.stopPropagation()));

  // Click on the backdrop (outside the panel) closes it
  lightboxOverlay.addEventListener('click', () => closeLightbox());

  // --- Fullscreen toggle ---
  lbFullscreen.addEventListener('click', toggleFullscreen);

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      lightboxOverlay.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen();
    }
  }

  document.addEventListener('fullscreenchange', () => {
    const fsIcon = document.getElementById('lbFsIcon');
    if (document.fullscreenElement) {
      fsIcon.innerHTML = `<polyline points="8 3 3 3 3 8"/><polyline points="21 8 21 3 16 3"/><polyline points="3 16 3 21 8 21"/><polyline points="16 21 21 21 21 16"/>`;
      lbFullscreen.title = 'Salir de pantalla completa (F)';
    } else {
      fsIcon.innerHTML = `<polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/>`;
      lbFullscreen.title = 'Pantalla completa (F)';
    }
  });

  // --- Keyboard shortcuts (when open) ---
  window.addEventListener('keydown', e => {
    if (!lightboxOpen) return;
    switch (e.key) {
      case 'Escape': closeLightbox(); break;
      case 'f': case 'F': toggleFullscreen(); break;
      case '+': case '=': zoomBy(1.15); break;
      case '-': zoomBy(1 / 1.15); break;
      case '0': resetTransform(); break;
      case 'ArrowLeft':  translateX += 40; lastTranslateX = translateX; applyTransform(); break;
      case 'ArrowRight': translateX -= 40; lastTranslateX = translateX; applyTransform(); break;
      case 'ArrowUp':    translateY += 40; lastTranslateY = translateY; applyTransform(); break;
      case 'ArrowDown':  translateY -= 40; lastTranslateY = translateY; applyTransform(); break;
    }
    e.stopPropagation();
  });

  // --- Attach trigger to all .diagram-img images ---
  function attachDiagramTriggers() {
    document.querySelectorAll('.diagram-img').forEach(img => {
      if (img.dataset.lbAttached) return;
      img.dataset.lbAttached = 'true';
      img.style.cursor = 'zoom-in';
      img.title = 'Clic para ampliar';

      // Expand button overlay
      const wrapper = img.closest('.diagram-visual');
      if (wrapper) {
        const expandBtn = document.createElement('button');
        expandBtn.className = 'lb-expand-trigger';
        expandBtn.title = 'Ampliar diagrama';
        expandBtn.setAttribute('aria-label', 'Ver diagrama en pantalla completa');
        expandBtn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg> Ampliar`;
        expandBtn.addEventListener('click', () => openLightbox(img));
        wrapper.appendChild(expandBtn);
      }

      img.addEventListener('click', () => openLightbox(img));
    });
  }

  attachDiagramTriggers();
});
