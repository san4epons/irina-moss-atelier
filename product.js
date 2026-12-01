'use strict';

(() => {
  const model = JSON.parse(document.getElementById('model-data').textContent);
  const find = id => document.getElementById(id);
  const picker = find('colors');
  const thumbs = find('thumbs');
  const query = new URLSearchParams(location.search);
  const kitPicker = find('p-kit');
  const orderLabel = find('p-order-label');
  const defaultOrderLabel = orderLabel?.textContent;
  if (kitPicker && Array.from(kitPicker.options).some(option => option.value === query.get('kit'))) {
    kitPicker.value = query.get('kit');
  }
  function bounded(input, maximum, fallback) {
    if (input === null || !/^\d+$/.test(input)) return fallback;
    return Math.min(Number(input), maximum);
  }
  let color = bounded(query.get('color'), model.variants.length - 1, model.color);
  let shot = bounded(query.get('shot'), model.variants[color].photos.length - 1, color === model.color ? model.shot : 0);

  function save() {
    const url = new URL(location.href);
    url.searchParams.set('color', color);
    url.searchParams.set('shot', shot);
    if (kitPicker) {
      if (kitPicker.selectedIndex === 0) url.searchParams.delete('kit');
      else url.searchParams.set('kit', kitPicker.value);
    }
    history.replaceState(history.state, '', url);
  }

  function showPhoto() {
    const variant = model.variants[color];
    const picture = variant.photos[shot];
    const image = find('p-photo');
    image.src = 'assets/' + picture.file;
    image.alt = model.name + ', ' + variant.color.toLowerCase() + '. ' + picture.caption;
    find('p-caption').textContent = picture.caption;
    for (const btn of thumbs.children) btn.setAttribute('aria-pressed', Number(btn.dataset.shot) === shot);
  }

  function showOffer(variant) {
    const offer = (kitPicker && variant.offers?.[kitPicker.value]) || variant;
    find('p-price').textContent = offer.price;
    const mobilePrice = document.querySelector('.model-mobile-price');
    if (mobilePrice) mobilePrice.textContent = offer.price;
    find('p-order').href = offer.order;
    if (orderLabel) orderLabel.textContent = offer.orderLabel || defaultOrderLabel;
  }

  function chooseColor() {
    const variant = model.variants[color];
    for (const btn of picker.children) btn.setAttribute('aria-pressed', Number(btn.dataset.color) === color);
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
    thumbs.replaceChildren();
    if (variant.photos.length > 1) {
      for (const [i, picture] of variant.photos.entries()) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.dataset.shot = i;
        btn.setAttribute('aria-label', picture.caption);
        const image = document.createElement('img');
        image.loading = 'lazy';
        image.src = 'assets/' + picture.file;
        image.alt = '';
        btn.append(image);
        thumbs.append(btn);
      }
    }
    if (variant.chapter) {
      find('chapter-photo').src = 'assets/' + variant.chapter.file;
      find('chapter-photo').alt = variant.chapter.caption;
      find('chapter-caption').textContent = variant.chapter.caption;
    }
    showPhoto();
  }

  picker.addEventListener('click', event => {
    const btn = event.target.closest('button');
    if (!btn || Number(btn.dataset.color) === color) return;
    color = Number(btn.dataset.color);
    shot = 0;
    chooseColor();
    save();
  });
  kitPicker?.addEventListener('change', () => {
    showOffer(model.variants[color]);
    save();
  });
  thumbs.addEventListener('click', event => {
    const btn = event.target.closest('button');
    if (!btn) return;
    shot = Number(btn.dataset.shot);
    showPhoto();
    save();
  });
  chooseColor();
})();
