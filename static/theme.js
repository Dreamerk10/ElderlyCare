// Theme toggle wiring.
// The initial theme is applied by an inline script in <head> (base.html)
// so there's no flash of light theme before this file loads.
// This file only handles the click.

(function () {
  const KEY = 'familycare-theme';
  const root = document.documentElement;

  function init() {
    const btn = document.getElementById('themeToggle');
    if (!btn) {
      console.warn('theme.js: toggle button not found');
      return;
    }

    btn.addEventListener('click', function () {
      const current = root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
      const next = current === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem(KEY, next); } catch (e) {}
      console.log('Theme switched to:', next);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();