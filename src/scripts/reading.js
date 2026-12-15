import { recommend } from './recommend.js';

const savedKey = 'ups_saved_articles';
const historyKey = 'ups_recent';
const savedGrid = document.querySelector('#savedGrid');
const savedSearch = document.querySelector('#saved-search');
const status = document.querySelector('#reading-status');
const storyOf = node => JSON.parse(node.querySelector('.bookmark-btn').dataset.story);
let timer;

function notify(message) {
  clearTimeout(timer);
  status.textContent = message;
  status.hidden = false;
  timer = setTimeout(() => status.hidden = true, 2600);
}

function read(key) {
  try {
    const list = JSON.parse(localStorage.getItem(key) || '[]');
    if (Array.isArray(list)) return list.filter(item => typeof item?.title === 'string' &&
      typeof item.category === 'string' && /^https?:\/\//i.test(item.url));
  } catch {}
  return [];
}

function store(key, items, quiet = false) {
  try {
    localStorage.setItem(key, JSON.stringify(items));
    return true;
  } catch {
    if (!quiet) notify('Unable to save changes. Check your browser storage.');
    return false;
  }
}

function savedCard(item, routes) {
  const card = document.querySelector('#saved-template').content.firstElementChild.cloneNode(true);
  const slug = routes[item.url];
  card.querySelector('.bookmark-btn').dataset.story = JSON.stringify(item);
  card.querySelector('img').src = /^https:\/\//i.test(item.image) ? item.image : '/social-image.jpg';
  card.querySelector('.kicker').textContent = item.category;
  const topic = '/category/' + encodeURIComponent(item.category.toLowerCase().replace(/\s+/g, '-')) + '/';
  const kicker = card.querySelector('.kicker');
  if (document.querySelector('#mobile-menu a[href="' + topic.slice(0,-1) + '"]')) kicker.href = topic;
  else kicker.removeAttribute('href');
  card.querySelector('h2 a').textContent = item.title;
  card.querySelectorAll('.photo,h2 a').forEach(a => a.href = slug ? '/article/' + slug + '/' : item.url);
  card.querySelector('p').textContent = item.summary || '';
  card.querySelector('.byline').textContent = (item.sourceName || 'Publisher') + (slug ? '' : ' ↗');
  return card;
}

function matches({title, category, sourceName}, query) {
  return [title, category, sourceName].join(' ').toLowerCase().includes(query);
}

function filterSaved() {
  const query = savedSearch.value.trim().toLowerCase();
  for (const card of savedGrid.children) card.hidden = !matches(storyOf(card), query);
  document.querySelector('#no-saved-results').hidden = !query || !!savedGrid.querySelector('.story:not([hidden])');
}
savedSearch?.addEventListener('input', filterSaved);

function syncBookmarks() {
  const saved = read(savedKey);
  const urls = new Set(saved.map(item => item.url));
  if (savedGrid) {
    const routes = JSON.parse(document.querySelector('#routes').textContent);
    savedGrid.replaceChildren(...saved.reverse().map(item => savedCard(item, routes)));
    document.querySelector('#emptyState').hidden = !!saved.length;
    savedSearch.closest('label').hidden = !saved.length;
    if (!saved.length) savedSearch.value = '';
    filterSaved();
  }
  document.querySelectorAll('.bookmark-btn').forEach(button => {
    const active = urls.has(JSON.parse(button.dataset.story).url);
    button.setAttribute('aria-pressed', String(active));
    button.title = active ? 'Remove bookmark' : 'Save article';
    button.setAttribute('aria-label', button.title);
  });
  document.querySelector('#save-count').textContent = urls.size || '';
  document.querySelector('.saved-link').setAttribute('aria-label', urls.size ? `Bookmarks (${urls.size})` : 'Bookmarks');
}

document.addEventListener('click', event => {
  const button = event.target.closest('.bookmark-btn');
  if (!button) return;
  const item = JSON.parse(button.dataset.story);
  const saved = read(savedKey);
  const rest = saved.filter(s => s.url !== item.url);
  const adding = rest.length === saved.length;
  if (adding) rest.push(item);
  if (store(savedKey, rest)) {
    syncBookmarks();
    notify(adding ? 'Saved to bookmarks' : 'Bookmark removed');
  }
});


function preference(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
  catch { return fallback; }
}

const reader = document.querySelector('.reader');
if (reader) {
  const {url,title,category} = storyOf(reader);
  const recent = read(historyKey);
  const current = recent.find(h => h.url === url) || {url,title,category};
  store(historyKey, [current, ...recent.filter(h => h.url !== url)].slice(0,40), true);

  const paragraphs = [...reader.querySelectorAll('.prose-body p')];
  let seconds = 0;
  let position = current.position;
  function checkpoint() {
    const history = read(historyKey);
    const entry = history.find(h => h.url === url);
    if (!entry) return;
    entry.seconds = Math.min(60, (entry.seconds || 0) + seconds);
    entry.position = position;
    store(historyKey, history, true);
    seconds = 0;
  }
  function observe() {
    if (document.hidden || !document.hasFocus()) return;
    const visible = paragraphs.find(p => {
      const rect = p.getBoundingClientRect();
      return rect.bottom > innerHeight * 0.22 && rect.top < innerHeight * 0.95;
    });
    if (!visible) return;
    seconds++;
    const finished = paragraphs.at(-1).getBoundingClientRect().bottom < innerHeight * 0.95;
    position = finished ? null : visible.id;
    if (seconds >= 10) checkpoint();
  }
  setInterval(observe, 1000);
  document.addEventListener('visibilitychange', () => { if (document.hidden) checkpoint(); });
  window.addEventListener('pagehide', checkpoint);

  const width = document.querySelector('#reading-width');
  const savedWidth = preference('ups_width', 'standard');
  if (['narrow','standard','wide'].includes(savedWidth)) width.value = savedWidth;
  reader.dataset.width = width.value;
  width.addEventListener('change', () => {
    reader.dataset.width = width.value;
    store('ups_width', width.value);
  });

  const smaller = document.querySelector('#smaller');
  const larger = document.querySelector('#larger');
  let size = Number(preference('ups_size', 20)) || 20;
  function setSize(value) {
    size = Math.min(28, Math.max(16,value));
    reader.style.setProperty('--reading-size', size + 'px');
    smaller.disabled = size === 16;
    larger.disabled = size === 28;
  }
  setSize(size);
  for (const [button, delta] of [[smaller,-2],[larger,2]]) {
    button.addEventListener('click', () => {
      setSize(size + delta);
      store('ups_size', size);
    });
  }
  document.querySelector('#copy-link').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(location.origin + location.pathname);
      notify('Article link copied');
    } catch { notify('Copy the link from your address bar'); }
  });
}

const latest = document.querySelector('#latest');
const personal = document.querySelector('#personal');
const search = document.querySelector('.section-line .search input');
const dialog = document.querySelector('#topics-dialog');
const more = document.querySelector('#more');
const view = document.querySelector('#view');
const cards = [...document.querySelectorAll('.edition .story, #latest .story')].map(node => ({
  ...storyOf(node), node, parent:node.parentElement, style:node.className
}));
let limit = 15;
const topicKey = 'ups_topics';
function follows() {
  const topics = preference(topicKey, []);
  return Array.isArray(topics) ? topics : [];
}

function updateFeed() {
  if (!latest) return;
  const query = search.value.trim().toLowerCase();
  const history = read(historyKey);
  const topics = follows();
  const selected = query ? [] : recommend(cards.filter(c => c.parent === latest), history, read(savedKey), topics);
  const resume = document.querySelector('#resume');
  const previous = history.find(h => h.position && cards.some(c => c.url === h.url));
  resume.hidden = !previous || !!query;
  if (previous) {
    const card = cards.find(c => c.url === previous.url);
    resume.href = card.node.querySelector('h2 a').href + '#' + encodeURIComponent(previous.position);
    resume.querySelector('span').textContent = card.title;
  }
  document.querySelector('.edition')?.toggleAttribute('hidden', !!query);
  personal.hidden = !selected.length;
  let count = 0;
  for (const card of cards) {
    const {node,parent,style} = card;
    node.className = query ? 'story' : style;
    node.hidden = false;
    if (!query && parent !== latest) {
      if (node.parentElement !== parent) {
        if (style.includes('lead')) parent.prepend(node);
        else parent.append(node);
      }
    } else if (!selected.includes(card)) {
      node.hidden = !matches(card, query) || ++count > limit;
      latest.append(node);
    }
  }
  personal.querySelector('.stories').append(...selected.map(c => c.node));
  latest.classList.toggle('compact', !!preference('ups_list', false));
  view.setAttribute('aria-pressed', String(latest.classList.contains('compact')));
  more.hidden = count <= limit;
  document.querySelector('#no-results').hidden = !query || count > 0;
  document.querySelector('#feed-title').textContent = query ? 'Search results (' + count + ')' : 'Latest research';
}

search?.addEventListener('input', () => { limit = 15; updateFeed(); });
more?.addEventListener('click', () => {
  const next = limit;
  limit += 15;
  updateFeed();
  latest.querySelectorAll('.story:not([hidden]) h2 a')[next]?.focus({preventScroll:true});
});
view?.addEventListener('click', () => {
  store('ups_list', !latest.classList.contains('compact'));
  updateFeed();
});

if (dialog) {
  const choices = [...dialog.querySelectorAll('input')];
  function openTopics() {
    const topics = follows();
    for (const input of choices) input.checked = topics.includes(input.value);
    dialog.returnValue = '';
    dialog.showModal();
  }
  document.querySelector('#personalize').addEventListener('click', openTopics);
  document.querySelector('#adjust').addEventListener('click', openTopics);
  dialog.addEventListener('close', () => {
    if (dialog.returnValue === 'apply') {
      if (store(topicKey, choices.filter(input => input.checked).map(input => input.value))) {
        updateFeed();
        notify('Topics updated');
      }
    }
  });
  document.querySelector('#reset').addEventListener('click', () => {
    dialog.close();
    if (store(historyKey, [])) {
      updateFeed();
      notify('Reading history cleared');
    }
  });
}

function sync() {
  syncBookmarks();
  updateFeed();
}
sync();
window.addEventListener('pageshow', e => { if (e.persisted) sync(); });
window.addEventListener('storage', e => {
  if (!e.key || [savedKey,historyKey,topicKey,'ups_list'].includes(e.key)) sync();
});
