/* Portfolio analytics — Google Analytics 4 + Microsoft Clarity.
   Both free. Loaded from the <head> of index.html and index-ar.html.
   GA4 answers: how many visitors, which project got opened, how many reached
   the certificates, how long they stayed. Clarity adds recordings, heatmaps
   and scroll depth. */
(function () {
  var GA_ID = 'G-E325S52GGF';
  var CLARITY_ID = 'zyhw16n6tp';
  var LANG = (document.documentElement.lang || 'en').toLowerCase().indexOf('ar') === 0 ? 'ar' : 'en';

  var PROJECTS = {
    'courtyard': 'The Courtyard',
    'two-styles': 'Two Styles. Two Identities.',
    'young-mans-bedroom': "Modern Young Man's Bedroom",
    'modern-bedroom': 'Modern Bedroom',
    'moroccan-bathroom': 'Modern Moroccan Bathroom',
    'dark-luxury': 'Dark Luxury Bathroom'
  };

  var SECTIONS = ['projects', 'about', 'services', 'journey', 'open', 'work', 'certificates', 'contact'];

  /* ---- Microsoft Clarity ---- */
  (function (c, l, a, r, i, t, y) {
    c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); };
    t = l.createElement(r); t.async = 1; t.src = 'https://www.clarity.ms/tag/' + i;
    y = l.getElementsByTagName(r)[0]; y.parentNode.insertBefore(t, y);
  })(window, document, 'clarity', 'script', CLARITY_ID);

  function claritySet(key, value) {
    if (typeof window.clarity === 'function') { window.clarity('set', key, value); }
  }

  /* ---- Google Analytics 4 ---- */
  var ga = document.createElement('script');
  ga.async = true;
  ga.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
  document.head.appendChild(ga);

  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  window.gtag = gtag;
  gtag('js', new Date());
  gtag('config', GA_ID, { anonymize_ip: true, send_page_view: true });
  gtag('set', { language: LANG });

  claritySet('language', LANG);

  /* ---- Project opens (hash routes such as #courtyard) ---- */
  var lastSlug = null;
  function trackProject() {
    var slug = (location.hash || '').replace(/^#/, '');
    if (!slug || !Object.prototype.hasOwnProperty.call(PROJECTS, slug)) { return; }
    if (slug === lastSlug) { return; }
    lastSlug = slug;
    gtag('event', 'project_open', {
      project: PROJECTS[slug],
      project_slug: slug,
      language: LANG
    });
    claritySet('project_opened', PROJECTS[slug]);
  }
  window.addEventListener('hashchange', trackProject);
  if (location.hash) { setTimeout(trackProject, 800); }

  /* ---- How far down the page people get ---- */
  if ('IntersectionObserver' in window) {
    var seen = {};
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var id = entry.target.id;
        if (!entry.isIntersecting || seen[id]) { return; }
        seen[id] = true;
        gtag('event', 'section_view', { section: id, language: LANG });
        if (id === 'certificates') { claritySet('reached_certificates', 'yes'); }
        observer.unobserve(entry.target);
      });
    }, { threshold: 0, rootMargin: '0px 0px -30% 0px' });

    SECTIONS.forEach(function (id) {
      var el = document.getElementById(id);
      if (el) { observer.observe(el); }
    });
  }
})();
