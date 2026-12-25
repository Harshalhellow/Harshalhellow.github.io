const main = document.querySelector('main');
const notice = document.querySelector('#notice');
const count = document.querySelector('#count');
const dialog = document.querySelector('dialog');
const storageKey = 'good-hands-v1';
let noticeTimer;
let groups;

function storageWarning() {
  document.querySelector('#storage').textContent = 'Saving is unavailable. Changes will clear when you reload.';
}

try {
  groups = restoreGroups(JSON.parse(localStorage.getItem(storageKey)));
} catch {
  groups = sampleGroups();
  storageWarning();
}

function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(snapshot(groups)));
  } catch {
    storageWarning();
  }
}

function notify(message) {
  clearTimeout(noticeTimer);
  notice.textContent = message;
  noticeTimer = setTimeout(() => { notice.textContent = ''; }, 3500);
}

function confirmAction(title, description, action, onConfirm) {
  dialog.querySelector('h2').textContent = title;
  dialog.querySelector('p').textContent = description;
  dialog.querySelector('[value="confirm"]').textContent = action;
  dialog.returnValue = '';
  dialog.onclose = () => { if (dialog.returnValue === 'confirm') onConfirm(); };
  dialog.showModal();
}

function escapeHtml(text) {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;').replaceAll("'", '&#39;');
}

const icons = {
  pin: '<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.6"/>',
  people: '<circle cx="9" cy="8" r="4"/><path d="M2 20a7 6 0 0 1 14 0M16 4a4 4 0 0 1 0 8m1 2.5a6 6 0 0 1 5 5.5"/>',
  right: '<path d="M3 12h18m-8-8 8 8-8 8"/>',
  left: '<path d="M21 12H3m8-8-8 8 8 8"/>',
  search: '<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>',
  time: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l4 2"/>',
  check: '<path d="m4 13 5 5L20 6"/>'
};

function icon(name) {
  return `<svg class="icon" aria-hidden="true" viewBox="0 0 24 24">${icons[name]}</svg>`;
}

const dateFormat = new Intl.DateTimeFormat('en-AU', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const timeFormat = new Intl.DateTimeFormat('en-AU', { hour: 'numeric', minute: '2-digit' });

function timeRange(event) {
  const end = new Date(+event.start + event.duration * 60000);
  return `<time datetime="${event.start.toISOString()}">${timeFormat.format(event.start)}</time> – ${timeFormat.format(end)}`;
}

function art(group) {
  return `<img src="volunteer/${group.id}.svg" alt="" width="440" height="196">`;
}

function eventCard({ group, event }) {
  const day = event.start.toLocaleDateString('en-AU', { weekday: 'short' });
  const month = event.start.toLocaleDateString('en-AU', { month: 'short' });
  return `<a class="card" href="?event=${event.id}">
    <div class="cover">
      ${art(group)}
      <time class="date" datetime="${localTime(event.start).slice(0, 10)}">
        <strong>${event.start.getDate()}</strong> ${month}
      </time>
      ${event.going ? `<span class="badge">${icon('check')} Going</span>` : ''}
    </div>
    <div class="info">
      <p class="byline">${group.name}</p>
      <h3>${escapeHtml(event.title)}</h3>
      <p class="meta">${icon('time')}<span>${day} · ${timeRange(event)}</span></p>
      <p class="meta">${icon('pin')}${escapeHtml(event.location)}</p>
    </div>
    <div class="card-end"><span class="meta">${icon('people')}${event.attending + Number(event.going)} going</span>
      <span>View event ${icon('right')}</span>
    </div>
  </a>`;
}

function groupCard(group) {
  return `<a class="card" href="?group=${group.id}">
    <div class="cover">
      ${art(group)}
      ${group.joined ? `<span class="badge">${icon('check')} Joined</span>` : ''}
    </div>
    <div class="info"><p class="byline">${group.cause}</p><h3>${group.name}</h3><p>${group.description}</p></div>
    <div class="card-end"><span class="meta">${icon('people')}${group.members + Number(group.joined)} members</span>
      <span>View group ${icon('right')}</span>
    </div>
  </a>`;
}

function grid(items, card = eventCard) {
  return `<div class="grid">${items.map(card).join('')}</div>`;
}

function empty(message, label, href) {
  return `<div class="empty"><p>${message}</p><a class="button outline" href="${href}">${label} ${icon('right')}</a></div>`;
}

function eventsPage(params) {
  const cause = groups.find(group => group.id === params.get('cause'))?.id || '';
  return `<section class="hero">
    <div>
      <p class="eyebrow">${icon('pin')}Adelaide, SA</p>
      <h1>Lend a hand.</h1>
      <p>Find a volunteer shift in your neighbourhood.</p>
      <form role="search">
        ${icon('search')}
        <input type="search" name="q" aria-label="Search events, groups or suburbs" placeholder="Event or suburb" value="${escapeHtml(params.get('q') || '')}">
        <button class="button" type="submit">Search</button>
      </form>
    </div>
    <img src="volunteer/neighbours.svg" width="600" height="340" alt="">
  </section>
  <section>
    <div class="tools">
      <h2 id="results-title" tabindex="-1">Upcoming events</h2>
      <div class="filters" role="group" aria-label="Filter by cause">
        ${[{ id: '', cause: 'All' }, ...groups].map(group =>
          `<button type="button" data-filter="${group.id}" aria-pressed="${cause === group.id}">${group.cause}</button>`
        ).join('')}
      </div>
    </div>
    <div id="results"></div>
    <span class="sr-only" role="status" id="result-count"></span>
  </section>`;
}

function filterEvents(updateUrl) {
  const query = main.querySelector('[name="q"]').value;
  const cause = main.querySelector('[data-filter][aria-pressed="true"]').dataset.filter;
  const matches = findEvents(groups, query, cause);
  main.querySelector('#results').innerHTML = matches.length ? grid(matches)
    : empty('No shifts match your search. Try a different suburb or cause.', 'Clear filters', 'volunteer.html');
  main.querySelector('#result-count').textContent = `${matches.length} ${matches.length === 1 ? 'event' : 'events'} found`;
  if (updateUrl) {
    const url = new URL(location.href);
    for (const [key, value] of Object.entries({ q: query, cause })) {
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    history.replaceState(null, '', url);
  }
}

function groupPage(group) {
  return `<a class="back" href="?view=groups">${icon('left')} All groups</a>
    <section class="feature">
      ${art(group)}
      <div>
        <p class="eyebrow">${group.cause} · ${group.members + Number(group.joined)} members</p>
        <h1>${group.name}</h1>
        <p>${group.description}</p>
        <div class="links">
          <button type="button" class="button ${group.joined ? 'outline' : ''}" data-join="${group.id}">${group.joined ? 'Leave group' : 'Join group'}</button>
          <a href="?view=create&amp;host=${group.id}">Create event ${icon('right')}</a>
        </div>
        <p class="hint">Sample group · Membership stays in this browser.</p>
      </div>
    </section>
    <div class="tools"><h2>Upcoming events</h2></div>
    ${grid(eventsFor([group]))}`;
}

function eventPage({ group, event }) {
  return `<a class="back" href="volunteer.html">${icon('left')} All events</a>
    <article class="feature event">
      <div>
        ${art(group)}
        <p class="eyebrow">${group.cause}</p>
        <h1>${escapeHtml(event.title)}</h1>
        <p>Hosted by <a href="?group=${group.id}">${group.name} ${icon('right')}</a></p>
        ${event.details ? `<p class="details">${escapeHtml(event.details)}</p>` : ''}
      </div>
      <div class="booking">
        <h2>${dateFormat.format(event.start)}</h2>
        <p class="meta">${icon('time')}<span>${timeRange(event)}</span></p>
        <p class="meta">${icon('pin')}${escapeHtml(event.location)}</p>
        <p class="meta">${icon('people')}${event.attending + Number(event.going)} going</p>
        <button class="button ${event.going ? 'outline' : ''}" type="button" data-rsvp="${event.id}">${event.going ? 'Cancel RSVP' : 'RSVP to event'}</button>
        ${event.going ? `<a href="?view=schedule">View my schedule ${icon('right')}</a>` : ''}
        <p class="hint">This is a sample event. RSVPs only update your schedule in this browser.</p>
        ${event.created ? `<button type="button" class="delete" data-delete="${event.id}">Delete event</button>` : ''}
      </div>
    </article>`;
}

function schedulePage() {
  const schedule = scheduleFor(groups);
  const joined = groups.filter(group => group.joined);
  const created = eventsFor(groups).filter(({ event }) => event.created);
  return `<h1>My schedule</h1>
    <div class="tools"><h2>My RSVPs</h2><a href="volunteer.html">Find events ${icon('right')}</a></div>
    ${schedule.length ? grid(schedule) : empty('RSVP to an event and it will appear here.', 'Browse events', 'volunteer.html')}
    <div class="tools"><h2>My groups</h2><a href="?view=groups">All groups ${icon('right')}</a></div>
    ${joined.length ? grid(joined, groupCard) : empty('Join a group to keep its events close by.', 'Explore groups', '?view=groups')}
    ${created.length ? `<div class="tools"><h2>Events I organise</h2></div>${grid(created)}` : ''}`;
}

function createPage(host) {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(10, 0, 0, 0);
  return `<div class="editor">
    <h1>Create event</h1>
    <p>Organise a shift for a sample group. Your event will only be visible in this browser.</p>
    <form id="create">
      <label>Group<select name="group">
        ${groups.map(group => `<option value="${group.id}" ${host === group.id ? 'selected' : ''}>${group.name}</option>`).join('')}
      </select></label>
      <label>Event name<input name="title" required maxlength="60" pattern=".*\\S.*" placeholder="Seed swap"></label>
      <label>Location<input name="location" required maxlength="60" pattern=".*\\S.*" placeholder="Community hall, Norwood"></label>
      <div class="when">
        <label>Local date and time<input name="start" type="datetime-local" required min="${localTime(new Date())}" value="${localTime(tomorrow)}"></label>
        <label>Duration<select name="duration">
          <option value="30">30 minutes</option><option value="60" selected>1 hour</option>
          <option value="90">90 minutes</option><option value="120">2 hours</option>
          <option value="180">3 hours</option><option value="240">4 hours</option>
        </select></label>
      </div>
      <label>Details (optional)<textarea name="details" rows="4" maxlength="600" placeholder="What will volunteers do? What should they bring?"></textarea></label>
      <div class="links">
        <button class="button" type="submit">Create event</button>
        <a href="${groups.some(g => g.id === host) ? '?group=' + host : 'volunteer.html'}">Cancel</a>
      </div>
    </form>
  </div>`;
}

function render() {
  const params = new URLSearchParams(location.search);
  const group = groups.find(group => group.id === params.get('group'));
  const item = eventsFor(groups).find(({ event }) => event.id === params.get('event'));
  let page = params.get('view');
  let title;
  if (params.has('group') || params.has('event')) {
    if (group) {
      page = 'groups';
      title = group.name;
      main.innerHTML = groupPage(group);
    } else if (item) {
      page = 'events';
      title = item.event.title;
      main.innerHTML = eventPage(item);
    } else {
      title = 'Listing unavailable';
      main.innerHTML = '<h1>Listing unavailable</h1>' + empty('This listing has ended or is only available on another device.', 'Find events', 'volunteer.html');
    }
  } else if (page === 'groups') {
    title = 'Community groups';
    main.innerHTML = '<h1>Community groups</h1>' + grid(groups, groupCard);
  } else if (page === 'schedule') {
    title = 'My schedule';
    main.innerHTML = schedulePage();
  } else if (page === 'create') {
    title = 'Create event';
    main.innerHTML = createPage(params.get('host'));
  } else {
    page = 'events';
    title = 'Volunteering in Adelaide';
    main.innerHTML = eventsPage(params);
    filterEvents(false);
  }
  document.title = title + ' | Good Hands';
  count.textContent = scheduleFor(groups).length;
  count.hidden = count.textContent === '0';
  for (const link of document.querySelectorAll('[data-page]')) {
    if (link.dataset.page === page) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
}

// Keep links usable with browser history, opening in a new tab and reloading.
// Same-tab navigation also works when private browsing blocks local storage.
function navigate(url) {
  history.pushState(null, '', url);
  render();
  main.focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

window.addEventListener('popstate', render);
document.addEventListener('click', e => {
  const link = e.target.closest('a');
  if (!link || link.hash || link.origin !== location.origin || link.pathname !== location.pathname ||
      e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  navigate(link.href);
});

main.addEventListener('click', e => {
  const button = e.target.closest('button');
  if (!button) return;
  const { filter, join, rsvp, delete: remove } = button.dataset;
  if (filter !== undefined) {
    for (const other of main.querySelectorAll('[data-filter]')) other.setAttribute('aria-pressed', other === button);
    filterEvents(true);
  } else if (join) {
    const group = groups.find(group => group.id === join);
    group.joined = !group.joined;
    save();
    render();
    main.querySelector('[data-join]').focus({ preventScroll: true });
    notify(group.joined ? 'Group added to My schedule.' : 'You left the group.');
  } else if (rsvp) {
    const { event } = eventsFor(groups).find(({ event }) => event.id === rsvp);
    if (event.start <= new Date()) {
      groups = restoreGroups(snapshot(groups));
      render();
      notify('This event has already started.');
      return;
    }
    event.going = !event.going;
    save();
    render();
    main.querySelector('[data-rsvp]').focus({ preventScroll: true });
    notify(event.going ? 'Added to your schedule.' : 'RSVP cancelled.');
  } else if (remove) {
    const { group, event } = eventsFor(groups).find(({ event }) => event.id === remove);
    confirmAction('Delete event?', event.title + ' will be removed from this browser.', 'Delete', () => {
      group.events.splice(group.events.indexOf(event), 1);
      save();
      navigate('?view=schedule');
      notify('Event deleted.');
    });
  }
});

main.addEventListener('input', e => {
  if (e.target.name === 'q') filterEvents(true);
  if (e.target.name === 'start') e.target.setCustomValidity('');
});

main.addEventListener('submit', e => {
  e.preventDefault();
  const form = e.target;
  if (form.matches('[role="search"]')) {
    filterEvents(true);
    main.querySelector('#results-title').focus();
    main.querySelector('#results-title').scrollIntoView({ block: 'start' });
    return;
  }
  const fields = Object.fromEntries(new FormData(form));
  const group = groups.find(group => group.id === fields.group);
  const id = 'local-' + Date.now();
  if (!addEvent(group, fields, new Date(), id)) {
    form.elements.start.setCustomValidity('Choose a future date and time.');
    form.elements.start.reportValidity();
    return;
  }
  save();
  navigate('?event=' + id);
  notify('Event created in this browser.');
});

document.querySelector('#reset').addEventListener('click', () => {
  confirmAction('Reset demo?', 'This clears your memberships, RSVPs and created events in this browser.', 'Reset demo', () => {
    groups = sampleGroups();
    save();
    navigate('volunteer.html');
    notify('Demo reset.');
  });
});

render();
