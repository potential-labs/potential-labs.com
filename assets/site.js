// Mobile menu for every page, plus the header buttons of the older pages that still use the Figma markup.
(function () {
  var header = document.querySelector('.pl-nav');
  var MENU = header
    ? [].map.call(header.querySelectorAll('a'), function (a) { return [a.textContent, a.getAttribute('href')]; })
    : [['회사소개', '/introduction'], ['포트폴리오', '/coporation-identity'], ['인재상', '/coporation-identity']];

  function visible(el) { var r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; }
  function text(el) { return (el.textContent || '').replace(/[\s\u200b]+/g, ' ').trim(); }

  var panel = null, opener = null;
  function closeMenu() {
    if (!panel) return;
    panel.remove(); panel = null;
    opener.setAttribute('aria-expanded', 'false');
  }
  function openMenu(button) {
    opener = button;
    panel = document.createElement('nav');
    panel.className = 'site-menu';
    MENU.forEach(function (item) {
      var a = document.createElement('a');
      a.textContent = item[0]; a.href = item[1];
      panel.appendChild(a);
    });
    panel.style.top = (button.getBoundingClientRect().bottom + window.scrollY + 8) + 'px';
    button.after(panel);
    button.setAttribute('aria-expanded', 'true');
  }

  // Older pages: icon-only buttons in the header. The last one is the menu, the one before it goes home.
  function headerIcons() {
    return [].slice.call(document.querySelectorAll('#container button')).filter(function (b) {
      return visible(b) && !text(b) && b.getBoundingClientRect().top + window.scrollY < 120;
    });
  }

  document.addEventListener('click', function (e) {
    var button = e.target.closest('button, [role="button"], a');
    if (!button || (panel && panel.contains(button))) { closeMenu(); return; }
    var icons = headerIcons(), i = icons.indexOf(button);
    if (button.hasAttribute('data-menu') || (i >= 0 && i === icons.length - 1)) {
      e.preventDefault();
      panel ? closeMenu() : openMenu(button);
      return;
    }
    closeMenu();
    if (i >= 0) { e.preventDefault(); location.href = '/'; return; }
    if (text(button) === '블로그로 돌아가기') { e.preventDefault(); location.href = '/blog'; }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && panel) { var b = opener; closeMenu(); b.focus(); }
  });
  window.addEventListener('resize', closeMenu);

  headerIcons().forEach(function (b, i, all) {
    b.setAttribute('aria-label', i === all.length - 1 ? '메뉴' : 'Language');
  });

  // The web font changes the page height, so settle on the linked section again once it is applied.
  window.addEventListener('load', function () {
    var target = header && location.hash.length > 1 && document.getElementById(location.hash.slice(1));
    if (target) document.fonts.ready.then(function () { target.scrollIntoView({ behavior: 'instant' }); });
  });
})();
