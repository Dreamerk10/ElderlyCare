// Family Care — client-side polish.
//   - Smooth page transitions between navigations
//   - Scroll reveal for cards and sections
//   - Live BMI preview on the edit profile page
//   - Live profile completeness ring
//   - Animated count-up for verdict scores
// No dependencies. Each feature only activates when its target exists.

(function () {

  // ============================================================
  // 1. Page transitions + top loading bar
  // ============================================================

  const fade = document.getElementById('pageFade');
  const progress = document.getElementById('topProgress');

  function isInternalNav(link) {
    if (!link || !link.href) return false;
    if (link.target === '_blank') return false;
    if (link.hasAttribute('download')) return false;
    if (link.hostname !== window.location.hostname) return false;
    if (link.href.startsWith('mailto:') || link.href.startsWith('tel:')) return false;
    // Skip in-page anchors
    if (link.pathname === window.location.pathname && link.hash) return false;
    return true;
  }

  // Fade-out on internal link click
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a');
    if (!link || !isInternalNav(link)) return;
    // Let forms and modifiers behave normally
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;

    if (fade) {
      fade.classList.add('active');
    }
    if (progress) {
      progress.classList.add('loading');
      progress.style.width = '30%';
      // Fake progress: 30 → 70 → 90 while page loads
      setTimeout(() => { progress.style.width = '70%'; }, 150);
      setTimeout(() => { progress.style.width = '90%'; }, 400);
    }
  });

  // Fade-in when page loads
  window.addEventListener('pageshow', () => {
    if (fade) {
      fade.classList.remove('active');
    }
    if (progress) {
      progress.style.width = '100%';
      setTimeout(() => {
        progress.classList.remove('loading');
        progress.style.width = '0%';
      }, 250);
    }
  });

  // Also fade-out on browser back/forward navigation
  window.addEventListener('pagehide', () => {
    if (fade) fade.classList.add('active');
  });

  // ============================================================
  // 2. Scroll reveal
  // ============================================================

  function activateReveals() {
    if (!('IntersectionObserver' in window)) {
      document.querySelectorAll('.reveal').forEach(el => el.classList.add('visible'));
      return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -40px 0px' });

    document.querySelectorAll('.reveal:not(.visible)').forEach(el => io.observe(el));
  }

  // Auto-tag common cards so pages don't need to do it manually
  function autoReveal() {
    const selectors = [
      '.stat-card',
      '.feature-card',
      '.step-card',
      '.different-card',
      '.doctor-card',
      '.explain-block',
      '.chart-card',
      '.medical-profile',
      '.input-card',
      '.wearable-card',
      '.alert-hero',
      '.completeness-card',
      '.form-section',
    ];
    selectors.forEach(sel => {
      document.querySelectorAll(sel).forEach((el, i) => {
        if (!el.classList.contains('reveal') && !el.classList.contains('visible')) {
          el.classList.add('reveal');
          // Stagger within a group
          el.style.transitionDelay = Math.min(i * 40, 260) + 'ms';
        }
      });
    });
    activateReveals();
  }

  // ============================================================
  // 3. Live BMI preview + completeness ring (edit profile)
  // ============================================================

  const heightInput = document.querySelector('[name="height_cm"]');
  const weightInput = document.querySelector('[name="weight_kg"]');

  function classifyBmi(bmi) {
    if (bmi < 18.5) return { label: 'Underweight', cls: 'bmi-cat-under',  warn: 'warn' };
    if (bmi < 25)   return { label: 'Normal',      cls: 'bmi-cat-normal', warn: '' };
    if (bmi < 30)   return { label: 'Overweight',  cls: 'bmi-cat-over',   warn: 'warn' };
    return                { label: 'Obese',       cls: 'bmi-cat-obese',  warn: 'alert' };
  }

  function updateBmi() {
    const chip = document.getElementById('bmiPreview');
    if (!chip || !heightInput || !weightInput) return;

    const h = parseFloat(heightInput.value);
    const w = parseFloat(weightInput.value);

    if (!h || !w || h < 30 || h > 250 || w < 5 || w > 300) {
      chip.hidden = true;
      chip.classList.remove('bmi-preview-warn', 'bmi-preview-alert');
      return;
    }

    const bmi = w / ((h / 100) ** 2);
    const cat = classifyBmi(bmi);

    chip.querySelector('.bmi-preview-value').textContent = bmi.toFixed(1);
    const catEl = chip.querySelector('.bmi-preview-category');
    catEl.textContent = cat.label;
    catEl.className = 'bmi-preview-category ' + cat.cls;

    chip.classList.remove('bmi-preview-warn', 'bmi-preview-alert');
    if (cat.warn) chip.classList.add('bmi-preview-' + cat.warn);

    chip.hidden = false;
  }

  const COMPLETENESS_FIELDS = [
    'name', 'age', 'gender', 'relationship',
    'height_cm', 'weight_kg',
    'medical_conditions', 'previous_hospitalizations',
  ];

  function updateCompleteness() {
    const ring = document.getElementById('completenessRing');
    const pctEl = document.getElementById('completenessPct');
    const subEl = document.getElementById('completenessSub');
    if (!ring || !pctEl) return;

    let filled = 0;
    for (const name of COMPLETENESS_FIELDS) {
      const el = document.querySelector(`[name="${name}"]`);
      if (el && el.value.trim() !== '') filled++;
    }
    const pct = Math.round((filled / COMPLETENESS_FIELDS.length) * 100);

    const radius = 36;
    const circumference = 2 * Math.PI * radius;
    ring.style.strokeDasharray = `${circumference}`;
    ring.style.strokeDashoffset = `${circumference * (1 - pct / 100)}`;

    pctEl.textContent = pct + '%';

    if (subEl) {
      if (pct === 100) subEl.textContent = 'Complete — everything is filled in.';
      else if (pct >= 75) subEl.textContent = 'Almost there — a couple of fields left.';
      else if (pct >= 40) subEl.textContent = 'Halfway. Add vitals and medical history to complete it.';
      else subEl.textContent = 'Fill in more fields to help doctors get the full picture.';
    }
  }

  if (heightInput && weightInput) {
    heightInput.addEventListener('input', () => { updateBmi(); updateCompleteness(); });
    weightInput.addEventListener('input', () => { updateBmi(); updateCompleteness(); });
  }
  document.querySelectorAll('[name]').forEach(el => {
    if (COMPLETENESS_FIELDS.includes(el.name)) {
      el.addEventListener('input', updateCompleteness);
      el.addEventListener('change', updateCompleteness);
    }
  });
  updateBmi();
  updateCompleteness();

  // ============================================================
  // 4. Verdict score count-up
  // ============================================================

  function animateNumber(el, target, duration = 900) {
    const startTime = performance.now();
    const decimals = (String(target).split('.')[1] || '').length;

    function tick(now) {
      const t = Math.min((now - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      const val = target * eased;
      el.textContent = val.toFixed(decimals);
      if (t < 1) requestAnimationFrame(tick);
      else el.textContent = target.toFixed(decimals);
    }
    requestAnimationFrame(tick);
  }

  const verdictScores = document.querySelectorAll('[data-count-up]');
  if (verdictScores.length && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const el = entry.target;
          const target = parseFloat(el.getAttribute('data-count-up'));
          if (!isNaN(target)) {
            el.classList.add('verdict-counting');
            animateNumber(el, target);
          }
          io.unobserve(el);
        }
      });
    }, { threshold: 0.4 });
    verdictScores.forEach(el => io.observe(el));
  }

  // ============================================================
  // 5. Auto-tag reveals after DOM is ready
  // ============================================================

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', autoReveal);
  } else {
    autoReveal();
  }

  // Re-run reveals after dynamic content loads (wearable list, etc)
  window.addEventListener('load', autoReveal);

})();