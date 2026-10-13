// Family Care — day notes.
// Family members can attach a short note to any day explaining what happened.

(function () {

  const elderlyId = window.__elderlyId;

  function buildNoteElement(note) {
    const wrap = document.createElement('div');
    wrap.className = 'day-note note-cat-' + (note.category || 'general');
    wrap.setAttribute('data-note-id', note.id);
    wrap.innerHTML = `
      <div class="day-note-header">
        <span class="day-note-category"></span>
      </div>
      <div class="day-note-text"></div>
      <div class="day-note-meta"></div>
    `;
    wrap.querySelector('.day-note-category').textContent =
      (note.categoryIcon || '📝') + ' ' + (note.categoryLabel || 'General note');
    wrap.querySelector('.day-note-text').textContent = note.noteText;
    wrap.querySelector('.day-note-meta').textContent =
      (note.authorName || 'Someone') + ' · ' + (note.displayTime || '');
    return wrap;
  }

  function toggleForm(logId, open) {
    const form = document.getElementById('note-form-' + logId);
    const toggle = document.querySelector(`[data-toggle-note="${logId}"]`);
    if (!form || !toggle) return;

    if (open) {
      form.hidden = false;
      toggle.style.display = 'none';
      const input = form.querySelector('textarea');
      if (input) input.focus();
    } else {
      form.hidden = true;
      toggle.style.display = '';
      const input = form.querySelector('textarea');
      if (input) input.value = '';
      const err = form.querySelector('.day-note-error');
      if (err) { err.hidden = true; err.textContent = ''; }
      // Reset category to default
      form.querySelectorAll('.day-note-cat-btn').forEach((btn, i) => {
        btn.classList.toggle('active', i === 0);
      });
    }
  }

  function getSelectedCategory(logId) {
    const form = document.getElementById('note-form-' + logId);
    if (!form) return 'general';
    const active = form.querySelector('.day-note-cat-btn.active');
    return active ? active.getAttribute('data-cat') : 'general';
  }

  async function submitNote(logId) {
    const form = document.getElementById('note-form-' + logId);
    const toggle = document.querySelector(`[data-toggle-note="${logId}"]`);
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
      submitBtn.textContent = 'Saving…';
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
          submitBtn.textContent = 'Save note';
        }
        return;
      }

      const notesContainer = document.getElementById('notes-' + logId);
      if (notesContainer && data.note) {
        notesContainer.appendChild(buildNoteElement(data.note));
        const added = notesContainer.lastElementChild;
        added.style.animation = 'softPop 0.4s ease';
      }

      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Save note';
      }
      toggleForm(logId, false);

    } catch (err) {
      if (errorEl) {
        errorEl.textContent = 'Network error. Try again.';
        errorEl.hidden = false;
      }
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Save note';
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
        el.style.opacity = '0';
        el.style.transform = 'translateY(-6px)';
        el.style.transition = 'all 0.25s ease';
        setTimeout(() => el.remove(), 260);
      }
    } catch (err) {
      alert('Network error.');
    }
  }

  // ---- Event delegation ----
  document.addEventListener('click', (e) => {
    const toggle = e.target.closest('[data-toggle-note]');
    if (toggle) {
      toggleForm(toggle.getAttribute('data-toggle-note'), true);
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
      }
      return;
    }

    const delBtn = e.target.closest('[data-delete-note]');
    if (delBtn) {
      deleteNote(delBtn.getAttribute('data-delete-note'));
      return;
    }
  });

  // Ctrl+Enter or Cmd+Enter submits the note
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      const input = e.target.closest('[data-note-input]');
      if (input) {
        submitNote(input.getAttribute('data-note-input'));
      }
    }
  });

})();