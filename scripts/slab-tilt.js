/* ==========================================================================
   slab-tilt.js — Cursor-tracked 3D tilt & specular sheen for the front slab
   Drives --tilt-x, --tilt-y on .glass-slab.is-front .slab-content and
   --sheen-x, --sheen-y, --sheen-opacity on .glass-slab.is-front so the
   slab's inline cycling transform is never overwritten.
   ========================================================================== */
(function () {
  'use strict';

  const canHover = window.matchMedia('(hover: hover) and (pointer: fine)');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (!canHover.matches || reducedMotion.matches) return;

  const stage = document.getElementById('wheelStage');
  if (!stage) return;

  const MAX_DEG = 4;
  let rafId = 0;
  let activeSlab = null;
  let pendingEvent = null;

  function resetSlab(slab) {
    if (!slab) return;
    slab.style.setProperty('--tilt-x', '0deg');
    slab.style.setProperty('--tilt-y', '0deg');
    slab.style.setProperty('--sheen-opacity', '0');
  }

  function applyTilt() {
    rafId = 0;
    if (!pendingEvent || reducedMotion.matches || document.body.classList.contains('is-expanded')) {
      resetSlab(activeSlab);
      return;
    }

    const front = stage.querySelector('.glass-slab.is-front:not(.is-standing)');
    if (front !== activeSlab) {
      resetSlab(activeSlab);
      activeSlab = front;
    }
    if (!front) return;

    const rect = front.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const nx = Math.max(-1, Math.min(1, ((pendingEvent.clientX - rect.left) / rect.width) * 2 - 1));
    const ny = Math.max(-1, Math.min(1, ((pendingEvent.clientY - rect.top) / rect.height) * 2 - 1));
    const tiltX = (-ny * MAX_DEG).toFixed(2);
    const tiltY = (nx * MAX_DEG).toFixed(2);
    const sx = (((nx + 1) / 2) * 100).toFixed(1);
    const sy = (((ny + 1) / 2) * 100).toFixed(1);

    front.style.setProperty('--tilt-x', `${tiltX}deg`);
    front.style.setProperty('--tilt-y', `${tiltY}deg`);
    front.style.setProperty('--sheen-x', `${sx}%`);
    front.style.setProperty('--sheen-y', `${sy}%`);
    front.style.setProperty('--sheen-opacity', '1');
  }

  stage.addEventListener('pointermove', (ev) => {
    if (ev.pointerType !== 'mouse' || reducedMotion.matches) return;
    pendingEvent = ev;
    if (!rafId) rafId = window.requestAnimationFrame(applyTilt);
  }, { passive: true });

  stage.addEventListener('pointerleave', () => {
    pendingEvent = null;
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
    resetSlab(activeSlab);
  }, { passive: true });

  // Reset cleanly whenever the active slab cycles or expands
  const observer = new MutationObserver(() => {
    const current = stage.querySelector('.glass-slab.is-front:not(.is-standing)');
    if (activeSlab && current !== activeSlab) {
      resetSlab(activeSlab);
      activeSlab = current;
    }
  });
  observer.observe(stage, { subtree: true, attributes: true, attributeFilter: ['class'] });
})();
