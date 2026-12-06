'use strict';

(() => {
  const model = JSON.parse(document.getElementById('model-data').textContent);
  const find = id => document.getElementById(id);
  const article = document.querySelector('.model-page');
  const colorPickers = article.querySelectorAll('#colors, [data-color-picker]');
  const colorNames = article.querySelectorAll('#spec-color, [data-color-name]');
  const drawings = article.querySelectorAll('[data-variant-drawing]');
  const kit = find('p-kit');
  const orderLabel = find('p-order-label');
  const defaultOrderLabel = orderLabel.textContent;
  const query = new URLSearchParams(location.search);
  const specList = find('specs');
  const specStack = specList.closest('.order-spec-stack');
  const variantLists = specStack && model.variants.map((variant, index) => {
    const list = index === 0 ? specList : specStack.appendChild(document.createElement('dl'));
    list.replaceChildren(...variant.specs.map(makeSpecRow));
    return list;
  });

  function makeSpecRow([name, value]) {
    const row = document.createElement('div');
    const term = document.createElement('dt');
    term.textContent = name;
    const content = document.createElement('dd');
    content.textContent = value;
    if (name === 'Материал' && /кож[аи]/i.test(value)) addLeatherHelp(content);
    row.append(term, content);
    return row;
  }

  function indexParam(raw, max, fallback) {
    return raw !== null && /^\d+$/.test(raw) ? Math.min(Number(raw), max) : fallback;
  }

  let color = indexParam(query.get('color'), model.variants.length - 1, model.color);

  if (kit) {
    for (const choice of kit.querySelectorAll('input, option')) {
      if (choice.value !== query.get('kit')) continue;
      if (choice.tagName === 'OPTION') choice.selected = true;
      else choice.checked = true;
    }
    kit.disabled = false;
  }

  function selectedKit() {
    // Older product pages use a select instead of the current pair of radios.
    return kit?.value || kit?.querySelector('input:checked')?.value || 'base';
  }

  function save() {
    const url = new URL(location.href);
    url.searchParams.set('color', color);
    url.searchParams.delete('shot');
    if (kit && selectedKit() !== 'base') url.searchParams.set('kit', selectedKit());
    else if (kit) url.searchParams.delete('kit');
    history.replaceState(history.state, '', url);
  }

  function showOffer(variant) {
    const offer = variant.offers?.[selectedKit()] || variant;
    find('p-price').textContent = offer.price;
    find('p-order').href = offer.order;
    orderLabel.textContent = offer.orderLabel || defaultOrderLabel;
  }

  function selectColor() {
    const variant = model.variants[color];
    article.dataset.selectedColor = color;
    article.style.setProperty('--selected-leather', variant.hue);
    for (const drawing of drawings) drawing.setAttribute('href', variant.drawing);
    for (const picker of colorPickers) {
      for (const button of picker.querySelectorAll('button[data-color]')) {
        button.setAttribute('aria-pressed', Number(button.dataset.color) === color);
      }
    }
    for (const name of colorNames) name.textContent = variant.color;
    showOffer(variant);
    find('p-more').href = variant.more;
    if (variantLists) {
      find('specs').removeAttribute('id');
      variantLists[color].id = 'specs';
    } else {
      specList.replaceChildren(...variant.specs.map(makeSpecRow));
    }
  }

  function chooseColor(event) {
    const button = event.target.closest('button');
    if (!button || Number(button.dataset.color) === color) return;
    color = Number(button.dataset.color);
    selectColor();
    save();
  }
  for (const picker of colorPickers) {
    picker.addEventListener('click', chooseColor);
    picker.hidden = false;
  }
  kit?.addEventListener('change', () => {
    showOffer(model.variants[color]);
    save();
  });

  selectColor();
})();
