// "Request an audit" form. Port of classes `Nt` (field check) and `Ft` (send): required fields are checked,
// errors get an icon, a valid form is POSTed as FormData and the success card fades in.
// WordPress later: point `endpoint` at admin-ajax.php (or a REST route) that returns { success, message }.
const EMAIL = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
const PHONE = /^[0-9,/+\s]{8,15}?$/;

export function fieldOk(field) {
  const tag = field.tagName.toLowerCase(), type = (field.getAttribute('type') || '').toLowerCase();
  if (tag === 'textarea' || tag === 'select' || type === 'text') return field.value !== '';
  if (type === 'email') return EMAIL.test(field.value);
  if (type === 'tel') return field.value.length > 7 && PHONE.test(field.value);
  if (type === 'checkbox') return field.checked;
  return true;
}

export class AuditForm {
  constructor(form, button, endpoint) {
    Object.assign(this, { form, button, endpoint });
    button.addEventListener('click', () => this.send());
  }

  valid() {
    let ok = true;
    this.form.querySelectorAll('[required]').forEach((f) => {
      const good = fieldOk(f);
      f.parentElement.classList.toggle('error-field', !good);
      if (!good) ok = false;
    });
    return ok;
  }

  async send() {
    this.form.querySelector('input[name="lang"]').value = document.body.dataset.lang;
    if (!this.valid()) return;
    try {
      const res = await fetch(this.endpoint, { method: 'POST', body: new FormData(this.form) });
      const json = await res.json();
      if (!res.ok || json.success === false) throw new Error(json.message || 'Unknown error');
      this.form.parentNode.querySelector('.success-message').classList.add('successful');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (e) {
      console.error('Failed:', e.message);
    }
  }
}
