// FacilityCare v1.0.0 - Member 1 (UI): navigation, home, asset directory, about, responsive menu.
// Fictional demo data only. Asset statuses are illustrative.
// Other modules (for example js/maintenance.js) plug in through window.FC.
(function () {
  'use strict';

  var VERSION = 'v1.0.0';

  // ---------- Data (fictional, illustrative statuses) ----------
  var ASSETS = [
    { name: 'HVAC System',     id: 'A-1001', location: 'Main Block - Floor 3', status: 'Operational',     icon: '❄️' },
    { name: 'Generator',       id: 'A-1002', location: 'Utility Area',         status: 'Operational',     icon: '⚡' },
    { name: 'Elevator',        id: 'A-1003', location: 'Tower A - Lobby',      status: 'Maintenance Due', icon: '' },
    { name: 'Water Pump',      id: 'A-1004', location: 'Basement',             status: 'Operational',     icon: '' },
    { name: 'Lighting System', id: 'A-1005', location: 'Block B - Floor 2',    status: 'Operational',     icon: '' },
    { name: 'Access Door',     id: 'A-1006', location: 'Main Gate',            status: 'Operational',     icon: '' }
  ];
  var VIEWS = ['home', 'assets', 'schedule', 'confirmation', 'my-maintenance', 'about'];
  var TITLES = {
    'home': 'Home', 'assets': 'Assets', 'schedule': 'Schedule Maintenance',
    'confirmation': 'Confirmation', 'my-maintenance': 'My Maintenance', 'about': 'About'
  };
  var hooks = {};   // view name -> function run when the view is shown
  var guards = {};  // view name -> function returning true if the view may be shown

  // ---------- Helpers shared with other modules ----------
  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }
  function findAsset(id) {
    for (var i = 0; i < ASSETS.length; i++) if (ASSETS[i].id === id) return ASSETS[i];
    return null;
  }
  function statusClass(status) {
    switch (status) {
      case 'Operational': return 'status-operational';
      case 'Maintenance Due': return 'status-due';
      case 'Scheduled': return 'status-scheduled';
      case 'In Progress': return 'status-inprogress';
      case 'Completed': return 'status-completed';
      case 'Cancelled': return 'status-cancelled';
      default: return '';
    }
  }

  // ---------- Navigation (FR-01) ----------
  function currentViewFromHash() {
    var h = (window.location.hash || '').replace('#', '');
    return VIEWS.indexOf(h) !== -1 ? h : 'home';
  }
  function showView(name) {
    if (guards[name] && !guards[name]()) {
      name = 'schedule';
      if (window.location.hash !== '#schedule') window.location.hash = '#schedule';
    }
    VIEWS.forEach(function (v) {
      var s = $('view-' + v);
      if (s) s.hidden = (v !== name);
    });
    var links = document.querySelectorAll('.main-nav [data-nav], .main-nav a');
    Array.prototype.forEach.call(links, function (a) {
      var target = a.getAttribute('data-nav');
      var active = target === name || (name === 'confirmation' && target === 'schedule');
      if (active) { a.classList.add('active'); a.setAttribute('aria-current', 'page'); }
      else { a.classList.remove('active'); a.removeAttribute('aria-current'); }
    });
    if (hooks[name]) hooks[name]();
    document.title = 'FacilityCare - ' + TITLES[name];
    $('main-nav').classList.remove('open');
    $('menu-toggle').setAttribute('aria-expanded', 'false');
    window.scrollTo(0, 0);
  }
  function onHashChange() { showView(currentViewFromHash()); }

  // ---------- Asset directory (FR-02) ----------
  function populateLocations() {
    var sel = $('location-filter');
    var seen = {};
    ASSETS.forEach(function (a) {
      if (!seen[a.location]) {
        seen[a.location] = true;
        var o = el('option', '', a.location);
        o.value = a.location;
        sel.appendChild(o);
      }
    });
  }
  function renderAssets() {
    var q = $('search').value.trim().toLowerCase();
    var loc = $('location-filter').value;
    var list = $('asset-list');
    list.textContent = '';
    var shown = ASSETS.filter(function (a) {
      var hay = (a.name + ' ' + a.id + ' ' + a.location).toLowerCase();
      return (!q || hay.indexOf(q) !== -1) && (!loc || a.location === loc);
    });
    shown.forEach(function (a) {
      var card = el('article', 'asset-card');
      var icon = el('span', 'asset-icon', a.icon);
      icon.setAttribute('aria-hidden', 'true');
      card.appendChild(icon);
      card.appendChild(el('h2', '', a.name));
      card.appendChild(el('p', 'asset-id', a.id));
      card.appendChild(el('p', 'asset-loc', a.location));
      card.appendChild(el('span', 'badge ' + statusClass(a.status), a.status));
      list.appendChild(card);
    });
    $('result-count').textContent = 'Showing ' + shown.length + ' of ' + ASSETS.length + ' assets (statuses are illustrative)';
    $('empty-message').hidden = shown.length !== 0;
  }

  // ---------- Public hooks for other modules ----------
  window.FC = {
    version: VERSION,
    ASSETS: ASSETS,
    $: $,
    el: el,
    findAsset: findAsset,
    statusClass: statusClass,
    onShow: function (name, fn) { hooks[name] = fn; },
    guard: function (name, fn) { guards[name] = fn; }
  };

  // ---------- Start ----------
  ['version-badge', 'about-version', 'footer-version'].forEach(function (id) {
    var n = $(id); if (n) n.textContent = VERSION;
  });
  populateLocations();
  renderAssets();
  $('search').addEventListener('input', renderAssets);
  $('location-filter').addEventListener('change', renderAssets);
  $('menu-toggle').addEventListener('click', function () {
    var open = $('main-nav').classList.toggle('open');
    this.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
  window.addEventListener('hashchange', onHashChange);
  // Run after every script has loaded, so other modules can register first.
  window.addEventListener('load', function () { showView(currentViewFromHash()); });

  window.addEventListener('error', function (e) {
    window.__fcErrors = (window.__fcErrors || []).concat(String(e.message));
  });
})();