(function () {
  var slugs = Array.prototype.map.call(document.querySelectorAll('.project'), function (el) {
    return el.id.replace(/^p-/, '');
  });
  var home = document.getElementById('home');

  function render() {
    var h = location.hash.replace(/^#/, '');
    var isProject = slugs.indexOf(h) > -1;
    home.hidden = isProject;
    document.querySelectorAll('.project').forEach(function (el) {
      el.hidden = el.id !== 'p-' + h;
    });
    document.body.classList.toggle('in-project', isProject);
    if (isProject) {
      window.scrollTo(0, 0);
      document.title = document.querySelector('#p-' + h + ' .proj-title').textContent +
        ' — Eslam Samy';
    } else {
      document.title = 'Eslam Samy — Interior Design & 3D Visualization';
    }
  }

  window.addEventListener('hashchange', render);
  render();

  var items = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window) ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    items.forEach(function (el) { el.classList.add('in'); });
    return;
  }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
  items.forEach(function (el) { io.observe(el); });
})();
