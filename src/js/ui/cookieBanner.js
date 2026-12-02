// Cookie consent banner. Port of class `B`: choice stored in localStorage.cookieConsent, Google Consent Mode
// updated if gtag exists, and <script type="text/plain" data-category="..."> blocks enabled per category.
const KEY = 'cookieConsent';

export class CookieBanner {
  constructor() {
    this.banner = document.getElementById('cookieBanner');
    if (!this.banner) return;
    this.bg = document.querySelector('.cookies-banner-bg');
    this.container = document.querySelector('.cookie-banner-container');
    this.toggles = {
      statistics: document.getElementById('statToggle'),
      marketing: document.getElementById('marketingToggle'),
      functional: document.getElementById('functionalToggle'),
    };
    this.bind();
    const saved = this.load();
    if (saved) { this.apply(saved); this.hide(); } else this.show();
  }

  save(c) { try { localStorage.setItem(KEY, JSON.stringify(c)); } catch { this.memory = c; } }
  load() { try { const v = localStorage.getItem(KEY); return v ? JSON.parse(v) : null; } catch { return this.memory || null; } }

  apply(c) {
    for (const k of ['statistics', 'marketing', 'functional']) if (this.toggles[k]) this.toggles[k].checked = c[k];
    if (typeof window.gtag === 'function') {
      window.gtag('consent', 'update', {
        analytics_storage: c.statistics ? 'granted' : 'denied',
        ad_storage: c.marketing ? 'granted' : 'denied',
        ad_user_data: c.marketing ? 'granted' : 'denied',
        ad_personalization: c.marketing ? 'granted' : 'denied',
      });
    }
    if (!c.statistics) this.deleteGACookies();
    if (c.functional) this.enable('functional');
    if (c.marketing) this.enable('marketing');
  }
  // Swap a blocked <script type="text/plain" data-category> for a live one
  enable(category) {
    document.querySelectorAll(`script[type="text/plain"][data-category="${category}"]`).forEach((s) => {
      const live = document.createElement('script');
      for (const a of s.attributes) if (a.name !== 'type') live.setAttribute(a.name, a.value);
      live.text = s.textContent;
      s.replaceWith(live);
    });
  }
  deleteGACookies() {
    const host = location.hostname, parts = host.split('.');
    const base = parts.length > 2 ? parts.slice(-2).join('.') : host;
    document.cookie.split(';').map((c) => c.split('=')[0].trim()).filter((n) => /^_ga|^GA1\./.test(n)).forEach((n) => {
      [host, `.${host}`, base, `.${base}`, null].forEach((d) => { document.cookie = `${n}=; Max-Age=0; path=/${d ? `; domain=${d}` : ''}`; });
    });
  }

  decide(c) { this.save(c); this.apply(c); this.hide(); }
  acceptAll() { this.decide({ necessary: true, statistics: !!this.toggles.statistics, marketing: !!this.toggles.marketing, functional: !!this.toggles.functional }); }
  denyAll() { this.decide({ necessary: true, statistics: false, marketing: false, functional: false }); }
  saveSettings() {
    this.decide({ necessary: true, statistics: !!this.toggles.statistics?.checked, marketing: !!this.toggles.marketing?.checked, functional: !!this.toggles.functional?.checked });
  }

  bind() {
    const on = (id, fn) => document.getElementById(id)?.addEventListener('click', fn);
    on('CBDenyAllBtn', () => this.denyAll());
    on('CBAcceptAllBtn', () => this.acceptAll());
    on('CBAdjustBtn', () => this.expand());
    on('CBDenyAllExpandedBtn', () => this.denyAll());
    on('CBSaveSettingsBtn', () => this.saveSettings());
    on('CBAcceptAllExpandedBtn', () => this.acceptAll());
    // Clicking a row (not the switch) shows/hides its explanation
    this.banner.querySelectorAll('.cookie-option').forEach((row) => row.addEventListener('click', (e) => {
      if (e.target.tagName === 'INPUT' || e.target.closest('.c-b-toggle')) return;
      const cat = row.dataset.category;
      const info = document.getElementById(`info-${cat}`), icon = document.getElementById(`icon-${cat}`);
      const open = info.classList.toggle('c-b-hidden') === false;
      icon.textContent = open ? '−' : '+';
    }));
  }

  expand() { this.banner.classList.remove('c-b-collapsed-mode'); this.banner.classList.add('c-b-expanded-mode'); }
  show() {
    this.container.style.display = '';
    this.container.classList.remove('c-b-hidden');
    setTimeout(() => { this.banner.classList.add('c-b-active'); this.bg?.classList.remove('cookies-banner-hidden'); }, 20);
  }
  hide() {
    this.banner.classList.remove('c-b-active');
    this.bg?.classList.add('cookies-banner-hidden');
    setTimeout(() => { this.container.style.display = 'none'; }, 1000);
  }
  showSettings() { this.show(); this.expand(); }
}
