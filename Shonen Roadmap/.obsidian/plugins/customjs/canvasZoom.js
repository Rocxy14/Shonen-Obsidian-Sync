// canvasZoom.js — keeps --canvas-zoom in sync with Canvas zoom
(function () {
  const setZoomVar = (scale) =>
    document.documentElement.style.setProperty('--canvas-zoom', String(scale || 1));

  function parseScale(transform) {
    if (!transform || transform === 'none') return 1;
    // matrix(a, b, c, d, tx, ty)
    if (transform.startsWith('matrix(')) {
      const a = parseFloat(transform.split('(')[1].split(',')[0]);
      return isFinite(a) ? Math.abs(a) : 1;
    }
    // matrix3d(m11, m12, m13, m14, m21, ...)
    if (transform.startsWith('matrix3d(')) {
      const parts = transform.split('(')[1].split(',');
      const a = parseFloat(parts[0]); // m11
      return isFinite(a) ? Math.abs(a) : 1;
    }
    return 1;
  }

  function findZoomTarget(root) {
    // Try likely containers first
    const preferred = root.querySelector(
      '.canvas-container, .canvas-panels, .canvas-zoom, .canvas'
    );
    if (preferred) return preferred;

    // Fallback: first descendant with a transform
    const all = root.querySelectorAll('div');
    for (const el of all) {
      const t = getComputedStyle(el).transform;
      const s = parseScale(t);
      if (s !== 1) return el;
    }
    return root;
  }

  function hookCanvas(root) {
    const target = findZoomTarget(root);
    const apply = () => setZoomVar(parseScale(getComputedStyle(target).transform));
    apply();

    // Watch for style changes that alter the transform (zoom/pan)
    const mo = new MutationObserver(apply);
    mo.observe(target, { attributes: true, attributeFilter: ['style'] });

    // Keep a reference so we don't double-hook
    root.__canvasZoomObserver = mo;
  }

  function init() {
    // Hook existing canvases
    document
      .querySelectorAll('.workspace-leaf-content[data-type="canvas"], .canvas-wrapper')
      .forEach((root) => { if (!root.__canvasZoomObserver) hookCanvas(root); });

    // Hook future canvases
    const ro = new MutationObserver(() => {
      document
        .querySelectorAll('.workspace-leaf-content[data-type="canvas"], .canvas-wrapper')
        .forEach((root) => { if (!root.__canvasZoomObserver) hookCanvas(root); });
    });
    ro.observe(document.body, { childList: true, subtree: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
