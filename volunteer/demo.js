const demo = document.querySelector('#demo');
const groupButtons = demo.querySelectorAll('.group');
const roleButtons = demo.querySelectorAll('#roles button');
const schedule = demo.querySelector('#schedule');
const join = demo.querySelector('#join');
const create = demo.querySelector('#create');
const events = demo.querySelector('#events');
const statusLine = demo.querySelector('[role="status"]');
const dialog = demo.querySelector('dialog');
const form = dialog.querySelector('form');
const dateField = form.elements.start;
const dateFormat = new Intl.DateTimeFormat('en-AU', {
  weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit'
});

let groups = sampleGroups();
let current = groups[0];
let organiser = false;

function eventRow(group, event, index) {
  const row = demo.querySelector('#event-row').content.firstElementChild.cloneNode(true);
  row.querySelector('.calendar span').textContent = event.start.toLocaleString('en-AU', { month: 'short' });
  row.querySelector('.calendar strong').textContent = event.start.getDate();
  row.querySelector('h4').textContent = event.title;
  row.querySelector('time').dateTime = event.start.toISOString();
  row.querySelector('time').textContent = dateFormat.format(event.start);
  row.querySelector('p span').textContent = event.location;
  row.querySelector('.attendance').textContent = (current ? '' : group.name + ' · ') +
    (event.attending + Number(event.going)) + ' going';
  const button = row.querySelector('button');
  button.hidden = organiser;
  button.textContent = event.going ? 'Cancel RSVP' : 'RSVP';
  button.setAttribute('aria-label', button.textContent + ' for ' + event.title);
  button.addEventListener('click', () => {
    event.going = !event.going;
    render((event.going ? 'Added to your schedule. ' : 'Removed from your schedule. ') + event.title);
    const next = events.children[index] || events.lastElementChild;
    (next?.querySelector('button') || schedule).focus({ preventScroll: true });
  });
  return row;
}

function render(message = '') {
  const attending = scheduleFor(groups);
  statusLine.textContent = message;
  roleButtons.forEach(button => button.setAttribute('aria-pressed', (button.id === 'organiser') === organiser));
  groupButtons.forEach((button, index) => {
    const group = groups[index];
    button.setAttribute('aria-pressed', group === current);
    button.querySelector('strong').textContent = group.name;
    button.querySelector('small').textContent = (group.members + Number(group.joined)) + ' members' +
      (group.joined && !organiser ? ' · Joined' : '');
  });
  schedule.hidden = organiser;
  schedule.setAttribute('aria-pressed', !current);
  schedule.querySelector('span').textContent = attending.length;
  join.hidden = organiser || !current;
  join.textContent = current?.joined ? 'Leave group' : 'Join group';
  join.classList.toggle('outline', !!current?.joined);
  create.hidden = !organiser;
  demo.querySelector('#group-name').textContent = current ? current.name : 'My schedule';
  demo.querySelector('#description').textContent = current ? current.description : 'Your RSVPs across all groups.';
  const rows = current ? current.events.map(event => ({ group: current, event })) : attending;
  events.replaceChildren(...rows.map(({ group, event }, index) => eventRow(group, event, index)));
  if (!rows.length) events.textContent = 'Choose a group and RSVP to add an event here.';
}

roleButtons.forEach(button => button.addEventListener('click', () => {
  organiser = button.id === 'organiser';
  if (organiser && !current) current = groups[0];
  render();
}));
groupButtons.forEach((button, index) => button.addEventListener('click', () => {
  current = groups[index];
  render();
}));
schedule.addEventListener('click', () => {
  current = null;
  render();
});
join.addEventListener('click', () => {
  current.joined = !current.joined;
  render((current.joined ? 'You joined ' : 'You left ') + current.name + '.');
});
demo.querySelector('#reset').addEventListener('click', () => {
  groups = sampleGroups();
  current = groups[0];
  organiser = false;
  render('Demo reset.');
});

// datetime-local expects wall time without a timezone.
function localTime(date) {
  return new Date(date - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

create.addEventListener('click', () => {
  form.reset();
  form.querySelector('p').textContent = current.name + ' · Only visible in this demo';
  dateField.min = localTime(new Date());
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(10, 0, 0, 0);
  dateField.value = localTime(tomorrow);
  dateField.setCustomValidity('');
  dialog.showModal();
});
demo.querySelector('#cancel').addEventListener('click', () => dialog.close());
dateField.addEventListener('input', () => dateField.setCustomValidity(''));
form.addEventListener('submit', e => {
  e.preventDefault();
  if (!addEvent(current, Object.fromEntries(new FormData(form)))) {
    dateField.setCustomValidity('Choose a future date and time.');
    dateField.reportValidity();
    return;
  }
  dialog.close();
  render('Event added. Switch to volunteer to RSVP.');
});

render();
demo.hidden = false;
