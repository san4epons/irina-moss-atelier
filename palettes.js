(() => {
  const families = [
    ['Основные', [
      ['graphite', 'Молочный и графит'], ['pearl-sand', 'Жемчуг и песок'], ['burgundy', 'Бордо и жемчуг'],
      ['espresso', 'Песок и эспрессо'], ['olive', 'Ночная олива']
    ]],
    ['Тёплые', [
      ['cocoa', 'Молоко и какао'], ['wax', 'Воск и латунь'], ['clay', 'Лён и терракота'],
      ['mahogany', 'Красное дерево'], ['rosewood', 'Пыльная роза']
    ]],
    ['Холодные', [
      ['teal', 'Глубокая бирюза'], ['sea-glass', 'Морское стекло'], ['ink-blue', 'Сталь и чернила'],
      ['ultramarine', 'Светлый ультрамарин'], ['iris', 'Сумеречный ирис']
    ]],
    ['Яркие акценты', [
      ['acacia', 'Цветущая акация'], ['meadow', 'Луговая зелень'], ['paprika', 'Мел и паприка'],
      ['fuchsia', 'Шёлк и фуксия'], ['wild-rose', 'Шиповник и пудра']
    ]]
  ];
  const names = new Map(families.flatMap(([, schemes]) => schemes));
  const storageKey = 'irina-moss-palette';
  const query = new URL(location.href).searchParams.get('palette');
  let saved;
  try { saved = localStorage.getItem(storageKey); } catch {}
  let active = names.has(query) ? query : names.has(saved) ? saved : 'graphite';
  let personalised = names.has(query) || names.has(saved);
  document.documentElement.dataset.palette = active;

  function remember() {
    try { localStorage.setItem(storageKey, active); } catch {}
  }
  if (names.has(query)) remember();

  function reflectInAddress() {
    const url = new URL(location.href);
    if (!personalised || url.searchParams.get('palette') === active) return;
    url.searchParams.set('palette', active);
    try { history.replaceState(history.state, '', url.href); } catch {}
  }
  function decorateLink(link) {
    if (!personalised || !link || !link.hasAttribute('href') || link.hasAttribute('download')) return;
    const href = link.getAttribute('href');
    if (!href || href.startsWith('#')) return;
    const url = new URL(href, location.href);
    if (url.origin !== location.origin || !/^https?:$/.test(url.protocol)) return;
    if (/\.[^/]+$/.test(url.pathname) && !url.pathname.endsWith('.html')) return;
    if (url.searchParams.get('palette') === active) return;
    url.searchParams.set('palette', active);
    link.setAttribute('href', href.split(/[?#]/)[0] + url.search + url.hash);
  }

  window.addEventListener('popstate', reflectInAddress);
  document.addEventListener('DOMContentLoaded', () => {
    const pickers = [];
    function sync() {
      document.documentElement.dataset.palette = active;
      for (const link of document.querySelectorAll('a[href]')) decorateLink(link);
      for (const picker of pickers) {
        picker.querySelector('summary').setAttribute('aria-label', 'Палитра сайта. Выбрано: ' + names.get(active));
        for (const radio of picker.querySelectorAll('input')) radio.checked = radio.value === active;
      }
      document.querySelector('meta[name=theme-color]').content =
        getComputedStyle(document.documentElement).getPropertyValue('--milk').trim();
    }
    function choose(event) {
      if (!(event.target instanceof HTMLInputElement)) return;
      active = event.target.value;
      personalised = true;
      sync();
      remember();
      reflectInAddress();
    }
    for (const slot of document.querySelectorAll('[data-palette-slot]')) {
      const picker = document.querySelector('#palette-template').content.firstElementChild.cloneNode(true);
      const sections = document.createElement('div');
      sections.className = 'palette-sections';
      picker.querySelector('.palette-panel').append(sections);
      for (const [family, schemes] of families) {
        const group = document.createElement('div');
        group.className = 'palette-family';
        const title = document.createElement('p');
        title.className = 'palette-family-title';
        title.textContent = family;
        group.append(title);
        for (const [id, name] of schemes) {
          const label = document.createElement('label');
          const chips = document.createElement('span');
          chips.className = 'palette-chips';
          chips.dataset.palette = id;
          chips.setAttribute('aria-hidden', 'true');
          const radio = document.createElement('input');
          radio.type = 'radio';
          radio.name = 'palette-' + slot.dataset.paletteSlot;
          radio.value = id;
          label.append(chips, document.createTextNode(name), radio);
          group.append(label);
        }
        sections.append(group);
      }
      picker.addEventListener('change', choose);
      picker.addEventListener('click', event => {
        if (event.target instanceof HTMLInputElement && !personalised) choose(event);
      });
      picker.addEventListener('focusout', event => {
        if (event.relatedTarget && !picker.contains(event.relatedTarget)) picker.open = false;
      });
      picker.addEventListener('toggle', () => {
        if (!picker.open) return;
        const menuElement = document.querySelector('#mobile-menu');
        if (menuElement && !menuElement.hidden && typeof menu === 'function') menu(false);
        const panel = picker.querySelector('.palette-panel');
        const selected = panel.querySelector('input:checked')?.closest('label');
        if (selected) {
          const distance = selected.getBoundingClientRect().top - panel.getBoundingClientRect().top;
          if (distance < 0 || distance + selected.offsetHeight > panel.clientHeight) {
            panel.scrollTop += distance - (panel.clientHeight - selected.offsetHeight) / 2;
          }
        }
      });
      pickers.push(picker);
      slot.replaceWith(picker);
    }
    sync();
    // Refresh late-rendered model links before opening, copying or dragging them.
    for (const eventType of ['click', 'auxclick', 'contextmenu', 'dragstart']) {
      document.addEventListener(eventType, event => decorateLink(event.target.closest('a')), true);
    }
    document.addEventListener('pointerdown', event => {
      for (const picker of pickers) if (!picker.contains(event.target)) picker.open = false;
    });
    document.addEventListener('keydown', event => {
      if (event.key !== 'Escape') return;
      const picker = pickers.find(control => control.open);
      if (picker) {
        event.preventDefault();
        event.stopImmediatePropagation();
        picker.open = false;
        picker.querySelector('summary').focus();
      }
    }, true);
  });
})();
