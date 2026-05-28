'use strict';

const TOTAL_STEPS = 7;
let currentStep = 1;

/* ── Step navigation ──────────────────────────────────────── */
function showStep(n) {
  document.querySelectorAll('.form-step').forEach(s => s.classList.remove('active'));
  const target = document.querySelector(`.form-step[data-step="${n}"]`);
  if (target) target.classList.add('active');

  updateProgress(n);
  updateNav(n);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function updateProgress(n) {
  document.querySelectorAll('.step-item').forEach(item => {
    const s = parseInt(item.dataset.step);
    item.classList.toggle('active', s === n);
    item.classList.toggle('done', s < n);
  });
  document.querySelectorAll('.step-line').forEach((line, i) => {
    line.classList.toggle('done', i < n - 1);
  });
}

function updateNav(n) {
  const prevBtn   = document.getElementById('prevBtn');
  const nextBtn   = document.getElementById('nextBtn');
  const submitBtn = document.getElementById('submitBtn');
  const counter   = document.getElementById('stepCounter');

  prevBtn.style.visibility = n === 1 ? 'hidden' : 'visible';
  counter.textContent = `Step ${n} of ${TOTAL_STEPS}`;

  if (n === TOTAL_STEPS) {
    nextBtn.style.display   = 'none';
    submitBtn.style.display = 'inline-block';
  } else {
    nextBtn.style.display   = 'inline-block';
    submitBtn.style.display = 'none';
  }
}

/* ── Validation ───────────────────────────────────────────── */
function validateStep(n) {
  const section = document.querySelector(`.form-step[data-step="${n}"]`);
  if (!section) return true;

  let valid = true;

  /* Required text / email / tel / date / select */
  section.querySelectorAll('[required]').forEach(el => {
    clearError(el);
    if (!el.value.trim()) {
      showError(el, 'This field is required.');
      valid = false;
    }
    if (el.type === 'email' && el.value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(el.value)) {
      showError(el, 'Please enter a valid email address.');
      valid = false;
    }
  });

  /* Required radio groups */
  section.querySelectorAll('[required][type="radio"]').forEach(radio => {
    const name = radio.name;
    const group = section.querySelectorAll(`[name="${name}"]`);
    const checked = [...group].some(r => r.checked);
    group.forEach(r => clearError(r));
    if (!checked) {
      showError(group[group.length - 1], 'Please select an option.');
      valid = false;
    }
  });

  if (!valid) {
    const firstErr = section.querySelector('.error, .field-error[style*="block"]');
    if (firstErr) firstErr.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  return valid;
}

function showError(el, msg) {
  el.classList.add('error');
  let errEl = el.parentElement.querySelector('.field-error');
  if (!errEl) {
    errEl = document.createElement('p');
    errEl.className = 'field-error';
    el.parentElement.appendChild(errEl);
  }
  errEl.textContent = msg;
  errEl.style.display = 'block';
}

function clearError(el) {
  el.classList.remove('error');
  const errEl = el.parentElement ? el.parentElement.querySelector('.field-error') : null;
  if (errEl) errEl.style.display = 'none';
}

/* ── Conditional blocks ───────────────────────────────────── */
function initConditionals() {
  /* "Have you tried before?" → show methods */
  bindRadio('triedBefore', 'Yes', 'triedBeforeBlock');

  /* Snacks */
  bindRadio('snacks', 'Yes', 'snacksBlock');

  /* Alcohol */
  document.querySelectorAll('[name="alcohol"]').forEach(r => {
    r.addEventListener('change', () => {
      const block = document.getElementById('alcoholBlock');
      if (block) block.classList.toggle('visible', r.value !== 'Never' && r.checked);
    });
  });

  /* Caffeine */
  bindRadio('caffeine', 'Yes', 'caffeineBlock');

  /* Medications */
  bindRadio('onMedications', 'Yes', 'medicationsBlock');

  /* Surgery */
  bindRadio('weightSurgery', 'Yes', 'surgeryBlock');
}

function bindRadio(radioName, triggerValue, blockId) {
  document.querySelectorAll(`[name="${radioName}"]`).forEach(r => {
    r.addEventListener('change', () => {
      const block = document.getElementById(blockId);
      if (block) block.classList.toggle('visible', r.value === triggerValue && r.checked);
    });
  });
}

/* ── Collect form data ────────────────────────────────────── */
function collectData() {
  const data = {};
  const form = document.getElementById('consultForm');

  /* Text / email / tel / date / time / number / select / range / textarea */
  form.querySelectorAll('input:not([type=radio]):not([type=checkbox]), select, textarea').forEach(el => {
    if (el.name) data[el.name] = el.value.trim();
  });

  /* Radio buttons */
  form.querySelectorAll('input[type="radio"]:checked').forEach(r => {
    data[r.name] = r.value;
  });

  /* Checkboxes — collect as array */
  const cbNames = new Set([...form.querySelectorAll('input[type="checkbox"]')].map(c => c.name));
  cbNames.forEach(name => {
    data[name] = [...form.querySelectorAll(`input[type="checkbox"][name="${name}"]:checked`)].map(c => c.value);
  });

  return data;
}

/* ── Submit ───────────────────────────────────────────────── */
async function submitForm() {
  const submitBtn = document.getElementById('submitBtn');
  submitBtn.disabled = true;
  submitBtn.innerHTML = '<span class="spinner"></span>Sending…';

  const data = collectData();

  try {
    const res = await fetch('/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });

    const result = await res.json();

    if (result.success) {
      document.getElementById('formCard').style.display = 'none';
      document.getElementById('progressBar').style.display = 'none';
      const screen = document.getElementById('successScreen');
      screen.style.display = 'block';
      const nameEl = document.getElementById('successName');
      if (nameEl) nameEl.textContent = data.fullName ? `Thank you, ${data.fullName}.` : '';
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      showToast(result.message || 'Something went wrong. Please try again.');
      submitBtn.disabled = false;
      submitBtn.textContent = 'Submit';
    }
  } catch {
    showToast('Connection error. Please check your internet and try again.');
    submitBtn.disabled = false;
    submitBtn.textContent = 'Submit';
  }
}

function showToast(msg) {
  const toast = document.getElementById('errorToast');
  document.getElementById('errorMsg').textContent = msg;
  toast.style.display = 'flex';
  setTimeout(() => { if (toast) toast.style.display = 'none'; }, 8000);
}

/* ── Event listeners ──────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  initConditionals();
  showStep(1);

  document.getElementById('nextBtn').addEventListener('click', () => {
    if (validateStep(currentStep)) {
      currentStep++;
      showStep(currentStep);
    }
  });

  document.getElementById('prevBtn').addEventListener('click', () => {
    if (currentStep > 1) {
      currentStep--;
      showStep(currentStep);
    }
  });

  document.getElementById('consultForm').addEventListener('submit', e => {
    e.preventDefault();
    if (validateStep(currentStep)) submitForm();
  });

  /* Clear error styling on input */
  document.getElementById('consultForm').addEventListener('input', e => {
    if (e.target.classList.contains('error')) clearError(e.target);
  });
  document.getElementById('consultForm').addEventListener('change', e => {
    if (e.target.classList.contains('error')) clearError(e.target);
  });
});
