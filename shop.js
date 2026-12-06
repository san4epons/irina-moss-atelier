'use strict';

const $ = selector => document.querySelector(selector);
const categoryButtons = [...document.querySelectorAll('[data-category]')];
const hasCatalog = Boolean($('#catalog'));
let activeCategory = '';

function modelDestination(id, color, shot) {
  const url = new URL('model-' + id + '.html', location.href);
  const palette = new URLSearchParams(location.search).get('palette');
  if (palette) url.searchParams.set('palette', palette);
  if (color !== undefined) url.searchParams.set('color', color);
  if (shot !== undefined) url.searchParams.set('shot', shot);
  return url.href;
}

function el(tag, className, value) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (value !== undefined) node.textContent = value;
  return node;
}

function swatch(hue) {
  const node = el('i', 'dot');
  node.style.setProperty('--hue', hue);
  node.setAttribute('aria-hidden', 'true');
  return node;
}

function itemCard(item) {
  const {color = 0} = item.cover || {};
  const v = item.variants[color];
  const a = el('a', 'card');
  a.href = modelDestination(item.id);
  const plate = el('span', 'cover-plate');
  plate.dataset.stitchCover = item.id;
  const cover = el('img', 'catalog-cover');
  cover.width = 500;
  cover.height = 600;
  cover.alt = 'Цвет кожи — ' + v.color.toLocaleLowerCase('ru');
  cover.loading = 'lazy';
  cover.decoding = 'async';
  cover.src = 'assets/covers/' + item.id + '-atelier.jpg';
  plate.append(cover);
  const label = el('div', 'label');
  label.append(el('h3', '', item.name), el('small', '', v.price));
  const colors = el('div', 'shade');
  colors.setAttribute('aria-label', item.variants.map(x => x.color).join(', '));
  for (const variant of item.variants) colors.append(swatch(variant.hue));
  a.append(plate, label, el('p', '', item.kind), colors);
  return a;
}

function renderGrid() {
  const list = PRODUCTS.filter(item => item.category === activeCategory && (!$('#shape').value || item.shape === $('#shape').value));
  $('#grid').replaceChildren(...list.map(itemCard));
  $('#count').textContent = list.length + ' ' + (list.length === 1 ? 'модель' : list.length < 5 ? 'модели' : 'моделей');
}

function setCategory(name) {
  activeCategory = name;
  for (const btn of categoryButtons) btn.setAttribute('aria-pressed', btn.dataset.category === name);
  const shapes = [...new Set(PRODUCTS.filter(item => item.category === name).map(item => item.shape))];
  $('#shape').replaceChildren(new Option('Все формы', ''), ...shapes.map(shape => new Option(shape, shape)));
  renderGrid();
}

function visit() {
  const [route, id, color, shot] = location.hash.slice(1).split('/');
  if (route === 'product' && PRODUCTS.some(item => item.id === id)) {
    const destination = new URL(modelDestination(id, color || '0', shot || '0'));
    for (const [key, value] of new URLSearchParams(location.search)) {
      if (!destination.searchParams.has(key)) destination.searchParams.set(key, value);
    }
    location.replace(destination);
    return;
  }
  if (!hasCatalog) return;
  const category = route === 'accessories' ? 'Аксессуары' : 'Сумки';
  if (!route || ['catalog', 'accessories'].includes(route) || !activeCategory) {
    if (category !== activeCategory) setCategory(category);
    if (route === 'accessories') $('#catalog').scrollIntoView();
  }
}

for (const btn of categoryButtons) {
  btn.onclick = () => {
    setCategory(btn.dataset.category);
    history.replaceState(history.state, '', activeCategory === 'Сумки' ? '#catalog' : '#accessories');
  };
}
if (hasCatalog) $('#shape').onchange = renderGrid;
window.addEventListener('hashchange', visit);
visit();
