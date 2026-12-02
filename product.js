'use strict';

(() => {
  const model = JSON.parse(document.getElementById('model-data').textContent);
  const find = id => document.getElementById(id);
  const colors = find('colors');
  const kit = find('p-kit');
  const orderLabel = find('p-order-label');
  const defaultOrderLabel = orderLabel.textContent;
  const query = new URLSearchParams(location.search);

  function indexParam(raw, max, fallback) {
    return raw !== null && /^\d+$/.test(raw) ? Math.min(Number(raw), max) : fallback;
  }

  let color = indexParam(query.get('color'), model.variants.length - 1, model.color);

  if (kit && Array.from(kit.options).some(option => option.value === query.get('kit'))) {
    kit.value = query.get('kit');
  }

  function save() {
    const url = new URL(location.href);
    url.searchParams.set('color', color);
    url.searchParams.delete('shot');
    if (kit && kit.selectedIndex > 0) url.searchParams.set('kit', kit.value);
    else if (kit) url.searchParams.delete('kit');
    history.replaceState(history.state, '', url);
  }

  function showOffer(variant) {
    const offer = (kit && variant.offers?.[kit.value]) || variant;
    find('p-price').textContent = offer.price;
    find('p-order').href = offer.order;
    orderLabel.textContent = offer.orderLabel || defaultOrderLabel;
  }

  function selectColor() {
    const variant = model.variants[color];
    for (const button of colors.children) {
      button.setAttribute('aria-pressed', Number(button.dataset.color) === color);
    }
    showOffer(variant);
    find('p-more').href = variant.more;
    find('spec-color').textContent = variant.color;
    find('specs').replaceChildren(...variant.specs.map(([name, value]) => {
      const row = document.createElement('div');
      const term = document.createElement('dt');
      term.textContent = name;
      const content = document.createElement('dd');
      content.textContent = value;
      if (name === 'Материал' && /кож[аи]/i.test(value)) addLeatherHelp(content);
      row.append(term, content);
      return row;
    }));
  }

  colors.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button || Number(button.dataset.color) === color) return;
    color = Number(button.dataset.color);
    selectColor();
    save();
  });
  kit?.addEventListener('change', () => {
    showOffer(model.variants[color]);
    save();
  });

  selectColor();
})();
