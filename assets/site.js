// Menu, in-page navigation and language switch for the static site.
(function () {
  var page = (location.pathname.replace(/\.html$/, '').replace(/^\/|\/$/g, '')) || 'index';
  var korean = page === 'homekr' || page === 'ai-ethics-ko';
  var current = ['index', 'homekr', 'ai-ethics', 'ai-ethics-ko'].indexOf(page) >= 0;
  var home = korean ? '/homekr' : '/';

  // label -> section key
  var LABELS = {
    'Company': 'company', 'Portfolio': 'portfolio', 'Careers': 'careers',
    '회사소개': 'company', '사업포트폴리오': 'portfolio', '인재상': 'careers'
  };
  // section key -> text that marks the section on each home page
  var TARGETS = {
    index: { company: 'Vision', portfolio: 'Business Portfolio', careers: 'Our Principles' },
    homekr: { company: 'AI 시대, 커리어의 변화', portfolio: '5단계 비즈니스 모델링', careers: 'Our Principles' }
  };
  var MENU = current
    ? (korean ? [['회사소개', home + '#company'], ['사업포트폴리오', home + '#portfolio'], ['인재상', home + '#careers']]
              : [['Company', home + '#company'], ['Portfolio', home + '#portfolio'], ['Careers', home + '#careers']])
    : [['회사소개', '/introduction'], ['포트폴리오', '/coporation-identity'], ['인재상', '/coporation-identity']];

  function visible(el) { var r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; }
  function text(el) { return (el.textContent || '').replace(/[\s\u200b]+/g, ' ').trim(); }

  function scrollToSection(key, smooth) {
    var marker = TARGETS[page] && TARGETS[page][key];
    if (!marker) return false;
    var el = [].slice.call(document.querySelectorAll('#container p, #container h1, #container h2, #container h3'))
      .filter(function (e) { return visible(e) && text(e).indexOf(marker) >= 0; })[0];
    if (!el) return false;
    window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 64, behavior: smooth ? 'smooth' : 'auto' });
    return true;
  }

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
    panel.style.top = (button.getBoundingClientRect().bottom + window.scrollY + 12) + 'px';
    document.body.appendChild(panel);
    button.setAttribute('aria-expanded', 'true');
  }

  // Icon-only buttons in the header: the last one is the menu, one before it is the language switch.
  function headerIcons() {
    return [].slice.call(document.querySelectorAll('#container button')).filter(function (b) {
      return visible(b) && !text(b) && b.getBoundingClientRect().top + window.scrollY < 120;
    });
  }

  document.addEventListener('click', function (e) {
    var button = e.target.closest('button, [role="button"], a');
    if (panel && panel.contains(e.target)) {
      var key = (button && button.hash || '').slice(1);
      closeMenu();
      if (key && scrollToSection(key, true)) e.preventDefault();
      return;
    }
    // Some footer labels are plain text in the original design; treat them as links too.
    if (!button && current && LABELS[text(e.target)]) button = e.target;
    if (!button) { closeMenu(); return; }

    var icons = headerIcons(), i = icons.indexOf(button);
    if (i >= 0) {
      e.preventDefault();
      if (i === icons.length - 1) { panel ? closeMenu() : openMenu(button); }
      else location.href = { index: '/homekr', homekr: '/', 'ai-ethics': '/ai-ethics-ko', 'ai-ethics-ko': '/ai-ethics' }[page] || '/';
      return;
    }
    closeMenu();
    // A wide tablet header wraps all labels in one button, so check the clicked text first.
    var label = LABELS[text(e.target)] ? text(e.target) : text(button);
    if (label === '블로그로 돌아가기') { e.preventDefault(); location.href = '/blog'; return; }
    if (current && LABELS[label]) {
      e.preventDefault();
      if (!scrollToSection(LABELS[label], true)) location.href = home + '#' + LABELS[label];
    } else if (button.tagName !== 'A' && (label === 'AI Ethics Principles' || label === 'AI 윤리 원칙')) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenu(); });
  window.addEventListener('resize', closeMenu);

  headerIcons().forEach(function (b, i, all) {
    b.setAttribute('aria-label', i === all.length - 1 ? (korean || !current ? '메뉴' : 'Menu') : 'Language');
  });
  window.addEventListener('load', function () { if (location.hash) scrollToSection(location.hash.slice(1), false); });
})();
