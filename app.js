// Tempel URL Web App Google Apps Script yang berakhiran /exec.
const APPS_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbwCre7cE-jJZZgEClfyl2noqbJa_veg3yaPnz540EUWIugXf5j3rcnzZ41UnSUVA0AO/exec';
const demo = !APPS_SCRIPT_URL.trim();
const draftKey = 'puasa-bedug:final:draf';
const demoKey = 'puasa-bedug:final:demo';
const form = document.querySelector('#ramadan-form');
const pages = [...form.querySelectorAll('.form-page')];
const fields = [...form.querySelectorAll('[name]')];
form.querySelectorAll('.question').forEach((label, index) => {
  label.prepend(`Q${index + 1}. `);
});
const next = document.querySelector('#next');
const back = document.querySelector('#back');
const errorBox = document.querySelector('#form-error');
let step = 0, sending = false, requestId = '';

function read(key) { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } }
function write(key, value) { try { value === null ? localStorage.removeItem(key) : localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; } }
function answers() {
  const data = new FormData(form);
  return {
    ...Object.fromEntries(data),
    consent_agreed: data.has('consent_agreed'),
    jenis_kelamin: data.get('jenis_kelamin') || '',
    jenis_sekolah: data.getAll('jenis_sekolah')
  };
}
function saveDraft() {
  if (!write(draftKey, { step, data: answers(), requestId }))
    document.querySelector('#draft-status span').textContent = 'Draf belum bisa disimpan di browser ini.';
}
function restoreDraft() {
  const draft = read(draftKey);
  if (!draft?.data) return;
  for (const field of fields) {
    const value = draft.data[field.name];
    if (field.type === 'checkbox') field.checked = field.name === 'consent_agreed' ? value === true : Array.isArray(value) && value.includes(field.value);
    else if (field.type === 'radio') field.checked = field.value === value;
    else if (value != null) field.value = value;
  }
  if (Number.isInteger(draft.step) && draft.step >= 0 && draft.step < pages.length) step = draft.step;
  if (typeof draft.requestId === 'string') requestId = draft.requestId;
}
function clearError() {
  errorBox.hidden = true;
  for (const field of fields) { field.removeAttribute('aria-invalid'); field.removeAttribute('aria-describedby'); }
}
function showError(message, field) {
  errorBox.textContent = message;
  errorBox.hidden = false;
  if (field) {
    field.closest('.field, fieldset').after(errorBox);
    field.setAttribute('aria-invalid', 'true');
    field.setAttribute('aria-describedby', 'form-error');
    field.focus();
  } else next.closest('.paper-actions').before(errorBox);
}
function missingField(index) {
  const page = pages[index];
  const field = [...page.querySelectorAll('[required]')].find(f => !f.validity.valid || (f.type !== 'checkbox' && !f.value.trim()));
  if (!field && index === 1 && !page.querySelector('[name="jenis_sekolah"]:checked'))
    return { field: page.querySelector('[name="jenis_sekolah"]'), message: 'Pilih setidaknya satu jenis sekolah.' };
  if (!field) return null;
  return { field, message: field.name === 'consent_agreed' ? 'Centang persetujuan untuk melanjutkan.' : field.name === 'usia_saat_ini' ? 'Isi usia antara 15 dan 45 tahun.' : 'Lengkapi jawaban ini sebelum melanjutkan.' };
}
function renderStep(focus = true) {
  pages.forEach((page, i) => { page.hidden = i !== step; });
  document.querySelector('#step-count').textContent = `Halaman ${step + 1} dari ${pages.length}`;
  document.querySelector('.timeline').style.setProperty('--progress', `${step / (pages.length - 1) * 100}%`);
  back.hidden = step === 0;
  next.querySelector('span').textContent = step === pages.length - 1 ? 'Kirim cerita' : 'Lanjut';
  if (focus) { pages[step].querySelector('h2').focus({ preventScroll: true }); document.querySelector('#journey').scrollIntoView({ block: 'start' }); }
}
function goTo(target) {
  if (sending) return false;
  clearError();
  for (let i = 0; i < target; i++) {
    const missing = missingField(i);
    if (missing) { step = i; renderStep(); showError(missing.message, missing.field); saveDraft(); return false; }
  }
  step = target; renderStep(); saveDraft(); return true;
}
async function submitStory() {
  if (!goTo(pages.length - 1)) return;
  const missing = missingField(step);
  if (missing) { showError(missing.message, missing.field); return; }
  const data = answers();
  sending = true; next.disabled = back.disabled = true; form.setAttribute('aria-busy', 'true');
  next.querySelector('span').textContent = 'Sedang mengirim…';
  let result, stored = true, timeout;
  try {
    if (demo) {
      const number = (read(demoKey)?.number || 0) + 1;
      result = { status: 'ok', kode: `HSE-${String(number).padStart(2, '0')}` };
      stored = write(demoKey, { number, data });
    } else {
      requestId ||= crypto.randomUUID(); saveDraft();
      const controller = new AbortController();
      timeout = setTimeout(() => controller.abort(), 25000);
      const response = await fetch(APPS_SCRIPT_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ ...data, request_id: requestId }), signal: controller.signal });
      if (!response.ok) throw Error('HTTP ' + response.status);
      result = await response.json();
      if (result.status !== 'ok' || !/^HSE-\d{2,}$/.test(result.kode)) throw Error('Respons tak valid');
    }
  } catch {
    showError('Ceritamu belum bisa dikonfirmasi. Coba kirim lagi, ya. Drafmu masih tersimpan.');
    return;
  } finally {
    clearTimeout(timeout); sending = false; next.disabled = back.disabled = false; form.removeAttribute('aria-busy');
    next.querySelector('span').textContent = 'Kirim cerita';
  }
  write(draftKey, null);
  form.hidden = document.querySelector('#journey').hidden = document.querySelector('#draft-status').hidden = document.querySelector('#demo-note').hidden = true;
  document.querySelector('#thanks').hidden = false;
  document.querySelector('#receipt-code').textContent = result.kode;
  document.querySelector('#receipt-label').textContent = demo ? 'Kode contoh' : 'Kode informanmu';
  document.querySelector('#thanks-message').textContent = demo ? (stored ? 'Cerita contoh tersimpan di browser ini.' : 'Pengiriman contoh berhasil.') : 'Ceritamu sudah diterima.';
  document.querySelector('#demo-reset').hidden = !demo;
  document.querySelector('#thanks-title').focus();
}
form.addEventListener('input', () => { clearError(); saveDraft(); });
form.addEventListener('change', () => { clearError(); saveDraft(); });
form.addEventListener('submit', event => { event.preventDefault(); if (sending) return; step < pages.length - 1 ? goTo(step + 1) : submitStory(); });
back.addEventListener('click', () => goTo(step - 1));
document.querySelector('#demo-reset').addEventListener('click', () => {
  form.reset(); step = 0; requestId = ''; document.querySelector('#thanks').hidden = true;
  form.hidden = document.querySelector('#journey').hidden = document.querySelector('#draft-status').hidden = false;
  document.querySelector('#demo-note').hidden = !demo; renderStep(); saveDraft();
});
restoreDraft(); renderStep(false); form.hidden = document.querySelector('#journey').hidden = false;
document.querySelector('#demo-note').hidden = !demo;
