// Family Care — day notes.
// Notes are collapsed behind a badge by default. Click to expand.

(function () {

  // Read dashboard context from the hidden div with data- attributes
  const ctx = document.getElementById('dashboard-context');
  const elderlyId = ctx ? parseInt(ctx.dataset.elderlyId, 10) : null;
  const currentUsername = ctx ? ctx.dataset.username : null;

  const CATEGORY_LABELS = {
    reason:  'Why unusual',
    doctor:  'Doctor visit',
    general: 'General note',
  };

  function buildNoteElement(note) {
    const wrap = document.createElement('div');
    wrap.className = 'day-note note-cat-' + (note.category || 'general');
    wrap.setAttribute('data-note-id', note.id);

    const isMine = (note.authorName === currentUsername);
    wrap.innerHTML = `
      <div class="day-note-header">
        <span class="day-note-category"></span>
        ${isMine ? '<button type="button" class="day-note-delete" title="Delete this note">×</button>' : ''}
      </div>
      <div class="day-note-text"></div>
      <div class="day-note-meta"></div>
    `;

    wrap.querySelector('.day-note-category').textContent =
      (note.categoryIcon || '📝') + ' ' + (note.categoryLabel || 'General note');
    wrap.querySelector('.day-note-text').textContent = note.noteText;
    wrap.querySelector('.day-note-meta').textContent =
      (note.authorName || 'Someone') + ' · ' + (note.displayTime || '');

    const del = wrap.querySelector('.day-note-delete');
    if (del) del.setAttribute('data-delete-note', note.id);

    return wrap;
  }

  function updateBadge(logId) {
    const badge = document.querySelector(`[data-toggle-notes-panel="${logId}"]`);
    const list = document.getElementById('notes-' + logId);
    if (!list) return;
    const count = list.children.length;

    if (count === 0) {
      if (badge) badge.remove();
      return;
    }
    if (badge) {
      badge.textContent = `💬 ${count} note${count !== 1 ? 's' : ''}`;
    } else {
      const toggle = document.querySelector(`[data-toggle-note="${logId}"]`);
      const card = toggle ? toggle.closest('.day-card') : null;
      if (!card) return;
      const newBadge = document.createElement('button');
      newBadge.type = 'button';
      newBadge.className = 'day-notes-badge';
      newBadge.setAttribute('data-toggle-notes-panel', logId);
      newBadge.textContent = `💬 ${count} note${count !== 1 ? 's' : ''}`;
      const actions = card.querySelector('.day-card-actions');
      if (actions) card.insertBefore(newBadge, actions);
    }
  }

  function toggleNotesPanel(logId, open) {
    const panel = document.getElementById('notes-panel-' + logId);
    const badge = document.querySelector(`[data-toggle-notes-panel="${logId}"]`);
    if (!panel) return;

    if (open === undefined) {
      panel.hidden = !panel.hidden;
    } else {
      panel.hidden = !open;
    }

    if (badge) badge.classList.toggle('open', !panel.hidden);
  }

  function toggleForm(logId, open) {
    const form = document.getElementById('note-form-' + logId);
    const toggle = document.querySelector(`[data-toggle-note="${logId}"]`);
    if (!form) return;

    if (open) {
      form.hidden = false;
      if (toggle) toggle.classList.add('active');
      const input = form.querySelector('textarea');
      if (input) input.focus();
    } else {
      form.hidden = true;
      if (toggle) toggle.classList.remove('active');
      const input = form.querySelector('textarea');
      if (input) input.value = '';
      const err = form.querySelector('.day-note-error');
      if (err) { err.hidden = true; err.textContent = ''; }
      form.querySelectorAll('.day-note-cat-btn').forEach((btn, i) => {
        btn.classList.toggle('active', i === 0);
      });
      updateCatLabel(logId, 'reason');
    }
  }

  function updateCatLabel(logId, cat) {
    const labelEl = document.getElementById('cat-label-' + logId);
    if (labelEl) labelEl.textContent = CATEGORY_LABELS[cat] || 'Note';
  }

  function getSelectedCategory(logId) {
    const form = document.getElementById('note-form-' + logId);
    if (!form) return 'general';
    const active = form.querySelector('.day-note-cat-btn.active');
    return active ? active.getAttribute('data-cat') : 'general';
  }

  async function submitNote(logId) {
    const form = document.getElementById('note-form-' + logId);
    const input = document.querySelector(`[data-note-input="${logId}"]`);
    const errorEl = document.getElementById('note-error-' + logId);
    const submitBtn = document.querySelector(`[data-submit-note="${logId}"]`);

    if (!input || !form) return;
    const text = input.value.trim();
    const category = getSelectedCategory(logId);

    if (!text) {
      if (errorEl) {
        errorEl.textContent = 'Please write a short note first.';
        errorEl.hidden = false;
      }
      return;
    }

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = '…';
    }
    if (errorEl) errorEl.hidden = true;

    try {
      const res = await fetch('/api/add-note', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ elderlyId, logId, text, category })
      });
      const data = await res.json();

      if (!res.ok) {
        if (errorEl) {
          errorEl.textContent = data.error || 'Could not save note.';
          errorEl.hidden = false;
        }
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = 'Save';
        }
        return;
      }

      let panel = document.getElementById('notes-panel-' + logId);
      if (!panel) {
        const card = form.closest('.day-card');
        panel = document.createElement('div');
        panel.className = 'day-notes-panel';
        panel.id = 'notes-panel-' + logId;
        const list = document.createElement('div');
        list.className = 'day-notes';
        list.id = 'notes-' + logId;
        panel.appendChild(list);
        card.insertBefore(panel, form);
      }
      panel.hidden = false;

      const list = document.getElementById('notes-' + logId);
      if (list && data.note) {
        list.appendChild(buildNoteElement(data.note));
        const added = list.lastElementChild;
        added.style.animation = 'softPop 0.4s ease';
      }

      updateBadge(logId);
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Save';
      }
      toggleForm(logId, false);

    } catch (err) {
      if (errorEl) {
        errorEl.textContent = 'Network error. Try again.';
        errorEl.hidden = false;
      }
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Save';
      }
    }
  }

  async function deleteNote(noteId) {
    if (!confirm('Delete this note?')) return;
    try {
      const res = await fetch('/api/delete-note/' + noteId, { method: 'POST' });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || 'Could not delete note.');
        return;
      }
      const el = document.querySelector(`[data-note-id="${noteId}"]`);
      if (el) {
        const logId = el.closest('.day-card').getAttribute('data-log-id');
        el.style.opacity = '0';
        el.style.transform = 'translateY(-6px)';
        el.style.transition = 'all 0.25s ease';
        setTimeout(() => {
          el.remove();
          updateBadge(logId);
        }, 260);
      }
    } catch (err) {
      alert('Network error.');
    }
  }

  document.addEventListener('click', (e) => {
    const badge = e.target.closest('[data-toggle-notes-panel]');
    if (badge) {
      toggleNotesPanel(badge.getAttribute('data-toggle-notes-panel'));
      return;
    }

    const toggle = e.target.closest('[data-toggle-note]');
    if (toggle) {
      const logId = toggle.getAttribute('data-toggle-note');
      const form = document.getElementById('note-form-' + logId);
      toggleForm(logId, form && form.hidden);
      return;
    }

    const cancel = e.target.closest('[data-cancel-note]');
    if (cancel) {
      toggleForm(cancel.getAttribute('data-cancel-note'), false);
      return;
    }

    const submit = e.target.closest('[data-submit-note]');
    if (submit) {
      submitNote(submit.getAttribute('data-submit-note'));
      return;
    }

    const catBtn = e.target.closest('.day-note-cat-btn');
    if (catBtn) {
      const logId = catBtn.getAttribute('data-cat-for');
      const form = document.getElementById('note-form-' + logId);
      if (form) {
        form.querySelectorAll('.day-note-cat-btn').forEach(b => b.classList.remove('active'));
        catBtn.classList.add('active');
        updateCatLabel(logId, catBtn.getAttribute('data-cat'));
      }
      return;
    }

    const delBtn = e.target.closest('[data-delete-note]');
    if (delBtn) {
      deleteNote(delBtn.getAttribute('data-delete-note'));
      return;
    }
  });

  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      const input = e.target.closest('[data-note-input]');
      if (input) submitNote(input.getAttribute('data-note-input'));
    }
  });

})();