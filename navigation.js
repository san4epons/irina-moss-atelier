'use strict';

// Menus, anchor links and pinned scenes share the height of the live header.
const siteHeader = document.querySelector('.mast');
if ('ResizeObserver' in window) {
  new ResizeObserver(() => {
    document.documentElement.style.setProperty('--mast-height', siteHeader.offsetHeight + 'px');
  }).observe(siteHeader);
}

const mobileMenu = document.querySelector('#mobile-menu');
const menuButton = document.querySelector('.menu-button');
function menu(open) {
  mobileMenu.hidden = !open;
  menuButton.setAttribute('aria-expanded', String(open));
  menuButton.querySelector('.menu-label').textContent = open ? 'Закрыть' : 'Меню';
  if (open) {
    const picker = document.querySelector('.mast .palette-picker[open]');
    if (picker) picker.open = false;
  }
}
menuButton.addEventListener('click', event => {
  menu(mobileMenu.hidden);
  if (!mobileMenu.hidden && !event.detail) mobileMenu.querySelector('a').focus();
});
mobileMenu.addEventListener('click', event => {
  if (event.target.closest('a')) menu(false);
});
function outsideMenu(target) {
  return !mobileMenu.contains(target) && !menuButton.contains(target);
}
document.addEventListener('pointerdown', event => {
  if (!mobileMenu.hidden && outsideMenu(event.target)) menu(false);
});
document.addEventListener('focusin', event => {
  if (!mobileMenu.hidden && outsideMenu(event.target)) menu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !mobileMenu.hidden) {
    menu(false);
    menuButton.focus();
  }
});
function followLegacyLink() {
  if (document.body.dataset.page !== 'home') return;
  const hash = location.hash;
  const routes = {
    '#about': 'atelier.html', '#studio': 'atelier.html', '#berta-details': 'atelier.html',
    '#service': 'buyers.html', '#accessories': 'collection.html', '#catalog': 'collection.html'
  };
  if (hash === '#masterskaya') {
    location.replace('atelier.html' + location.search + '#irina');
    return;
  }
  if (routes[hash]) location.replace(routes[hash] + location.search + (hash === '#service' ? '' : hash));
}
window.addEventListener('hashchange', followLegacyLink);
window.addEventListener('pageshow', event => {
  if (event.persisted) menu(false);
});
followLegacyLink();
