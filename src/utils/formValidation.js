/**
 * Modern dialog light-dismiss fallback & post-interaction form validation sync
 * following modern-web-guidance best practices.
 */

export function installDialogLightDismissFallback(dialog) {
  if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return;

  const isOutside = (event) => {
    const rect = dialog.getBoundingClientRect();
    return (
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom
    );
  };

  let pressedOutside = false;
  dialog.addEventListener('pointerdown', (event) => {
    pressedOutside = isOutside(event);
  });
  dialog.addEventListener('pointerup', (event) => {
    if (pressedOutside && isOutside(event)) {
      dialog.close();
    }
    pressedOutside = false;
  });
}

let announcerEl = null;
let announceTimer = null;
let announcedField = null;

function ensureAnnouncer() {
  if (announcerEl) return announcerEl;
  announcerEl = document.createElement('div');
  announcerEl.setAttribute('aria-live', 'polite');
  announcerEl.classList.add('visually-hidden');
  document.body.append(announcerEl);
  return announcerEl;
}

function linkError(el, shown) {
  const errorId = el.dataset.error;
  if (!errorId) return;
  const ids = (el.getAttribute('aria-describedby') || '')
    .split(/\s+/)
    .filter((id) => id && id !== errorId);
  if (shown) ids.push(errorId);
  if (ids.length) {
    el.setAttribute('aria-describedby', ids.join(' '));
  } else {
    el.removeAttribute('aria-describedby');
  }
}

function announceError(el) {
  const errorNode = el.dataset.error ? document.getElementById(el.dataset.error) : null;
  if (!errorNode) return;
  const announcer = ensureAnnouncer();
  const labelText = el.labels?.[0]?.textContent?.trim() || '';
  const prefix = labelText ? `${labelText}: ` : '';
  clearTimeout(announceTimer);
  announcer.textContent = '';
  announcedField = el;
  announceTimer = setTimeout(() => {
    announcer.textContent = `${prefix}${errorNode.textContent.replace(/\s+/g, ' ').trim()}`;
  }, 500);
}

export function attachFormValidation(root) {
  if (!root) return;
  ensureAnnouncer();

  const supportsUserInvalid = CSS.supports('selector(:user-invalid)');
  const dirtyState = new WeakMap();
  const flagged = new WeakSet();
  const announced = new WeakSet();

  const syncAria = (el, shouldAnnounce = false) => {
    if (!el || !el.matches?.('input, select, textarea')) return;
    const isInvalid = supportsUserInvalid
      ? el.matches(':user-invalid')
      : el.classList.contains('user-invalid-fallback');

    if (isInvalid) {
      if (shouldAnnounce && !announced.has(el)) {
        announceError(el);
        announced.add(el);
      }
      el.setAttribute('aria-invalid', 'true');
      linkError(el, true);
      flagged.add(el);
    } else if (flagged.has(el) || el.getAttribute('aria-invalid') !== 'true') {
      el.setAttribute('aria-invalid', 'false');
      linkError(el, false);
      flagged.delete(el);
      announced.delete(el);
      if (announcedField === el) {
        clearTimeout(announceTimer);
        if (announcerEl) announcerEl.textContent = '';
      }
    }
  };

  root.querySelectorAll('input, select, textarea').forEach((el) => {
    if (!el.hasAttribute('aria-invalid')) {
      el.setAttribute('aria-invalid', 'false');
    }
  });

  if (!supportsUserInvalid) {
    const updateFallback = (input) => {
      const isValid = input.validity.valid;
      input.classList.toggle('user-invalid-fallback', !isValid);
      input.classList.toggle('user-valid-fallback', isValid);
      syncAria(input, !isValid);
    };

    root.addEventListener(
      'blur',
      (e) => {
        const input = e.target;
        if (!input.checkValidity) return;
        const state = dirtyState.get(input) || { hasInteracted: false, hasBlurred: false };
        state.hasBlurred = true;
        dirtyState.set(input, state);
        if (state.hasInteracted) updateFallback(input);
      },
      true
    );

    root.addEventListener('input', (e) => {
      const input = e.target;
      if (!input.checkValidity) return;
      const state = dirtyState.get(input) || { hasInteracted: false, hasBlurred: false };
      state.hasInteracted = true;
      dirtyState.set(input, state);
      if (state.hasBlurred) updateFallback(input);
    });

    root.addEventListener(
      'change',
      (e) => {
        const input = e.target;
        if (!input.checkValidity) return;
        const state = dirtyState.get(input) || { hasInteracted: false, hasBlurred: false };
        state.hasInteracted = true;
        state.hasBlurred = true;
        dirtyState.set(input, state);
        updateFallback(input);
      },
      true
    );

    root.addEventListener(
      'invalid',
      (e) => {
        const input = e.target;
        if (!input.checkValidity) return;
        dirtyState.set(input, { hasInteracted: true, hasBlurred: true });
        announced.add(input);
        updateFallback(input);
      },
      true
    );
  } else {
    root.addEventListener('blur', (e) => syncAria(e.target, true), true);
    root.addEventListener('input', (e) => {
      if (e.target.hasAttribute?.('aria-invalid')) syncAria(e.target, false);
    });
    root.addEventListener('change', (e) => syncAria(e.target, true), true);
    root.addEventListener(
      'invalid',
      (e) => {
        announced.add(e.target);
        syncAria(e.target, false);
      },
      true
    );
  }

  root.addEventListener(
    'reset',
    (e) => {
      setTimeout(() => {
        const controls = e.target.elements || [];
        for (const control of controls) {
          dirtyState.delete(control);
          control.classList?.remove('user-invalid-fallback', 'user-valid-fallback');
          syncAria(control, false);
        }
      });
    },
    true
  );
}
