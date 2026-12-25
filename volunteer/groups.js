// Sample shifts repeat weekly. Include the occurrence in the ID so an RSVP
// never carries over to another week. Dates use the visitor's local clock.
function localTime(date) {
  return new Date(date - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

function sampleGroups(today = new Date()) {
  function shift(key, weekday, hour, duration, title, location, attending, details) {
    const start = new Date(today);
    start.setDate(start.getDate() + (weekday - start.getDay() + 7) % 7);
    start.setHours(hour, 0, 0, 0);
    if (start <= today) start.setDate(start.getDate() + 7);
    return {
      id: key + '-' + localTime(start).slice(0, 10),
      title, location, start, duration, details, attending, going: false
    };
  }

  return [
    {
      id: 'garden', cause: 'Gardening', name: 'Garden Club', members: 36, joined: false,
      description: 'Grow vegetables for local food banks and share gardening skills with neighbours.',
      events: [
        shift('herbs', 6, 9, 120, 'Plant the herb beds', 'Community garden, Goodwood', 8,
          'Meet by the potting shed. We’ll loosen the soil, plant parsley and basil, and label each row. Wear closed shoes and bring a hat. Gloves and tools are provided.'),
        shift('harvest', 3, 10, 90, 'Harvest for the food bank', 'Glasshouse, Goodwood', 14,
          'Pick greens with a garden volunteer, then weigh the harvest and pack it into crates. There’s a seated sorting station too. Bring a water bottle.')
      ]
    },
    {
      id: 'kitchen', cause: 'Food relief', name: 'Open Kitchen', members: 61, joined: false,
      description: 'Turn surplus produce into hot meals and share a table with the community.',
      events: [
        shift('dinner', 5, 16, 120, 'Prep the evening meal', 'Community hall, Norwood', 6,
          'Help our kitchen crew wash produce, chop vegetables and set tables for dinner. Meet at the side entrance for a short induction. Wear enclosed shoes and tie back long hair.'),
        shift('market', 2, 8, 60, 'Collect market donations', 'Market square, Adelaide', 3,
          'Pair up with a regular volunteer to collect donated fruit and vegetables from stallholders. We’ll sort everything at the market and load the kitchen van. No car required.')
      ]
    },
    {
      id: 'books', cause: 'Literacy', name: 'Book Buddies', members: 24, joined: false,
      description: 'Help young readers find their next book and practise reading aloud.',
      events: [
        shift('reading', 4, 15, 60, 'After-school reading circle', 'Library courtyard, Unley', 5,
          'Set up cushions and books for our family reading session. A librarian will lead the stories. You’ll help families find books to take home and pack up afterwards.'),
        shift('donations', 0, 11, 90, 'Sort book donations', 'Library foyer, Unley', 7,
          'Sort donated picture books and novels by reading level. Add a short recommendation to your favourites and arrange the new arrivals on our free book trolley.')
      ]
    }
  ];
}

function addEvent(group, fields, now = new Date(), id = 'local-' + Date.now()) {
  const title = typeof fields.title === 'string' && fields.title.trim();
  const location = typeof fields.location === 'string' && fields.location.trim();
  const details = typeof fields.details === 'string' ? fields.details.trim() : '';
  const duration = Number(fields.duration ?? 60);
  const start = new Date(fields.start);
  if (!title || title.length > 60 || !location || location.length > 60 || details.length > 600 ||
      ![30, 60, 90, 120, 180, 240].includes(duration) || !(start > now)) return false;
  group.events.push({ id, title, location, start, duration, details, attending: 0, going: false, created: true });
  group.events.sort((a, b) => a.start - b.start);
  return true;
}

function eventsFor(groups) {
  return groups.flatMap(group => group.events.map(event => ({ group, event })))
    .sort((a, b) => a.event.start - b.event.start);
}

function scheduleFor(groups) {
  return eventsFor(groups).filter(({ event }) => event.going);
}

function findEvents(groups, query, cause) {
  const terms = query.toLowerCase().trim().split(/\s+/);
  return eventsFor(groups).filter(({ group, event }) => {
    const text = [event.title, event.location, group.name, group.cause].join(' ').toLowerCase();
    return (!cause || group.id === cause) && terms.every(term => text.includes(term));
  });
}

// Only persist local changes. Keep the public listings fresh on each visit.
function snapshot(groups) {
  return {
    memberships: groups.filter(group => group.joined).map(group => group.id),
    rsvps: scheduleFor(groups).map(({ event }) => event.id),
    events: eventsFor(groups).filter(({ event }) => event.created)
      .map(({ group, event }) => ({
        group: group.id, id: event.id, title: event.title, location: event.location,
        details: event.details, start: event.start.toISOString(), duration: event.duration
      }))
  };
}

function restoreGroups(data, now = new Date()) {
  const groups = sampleGroups(now);
  if (Array.isArray(data?.events)) {
    for (const item of data.events) {
      const group = groups.find(group => group.id === item?.group);
      if (group && typeof item.id === 'string' && /^local-\d+$/.test(item.id)) {
        addEvent(group, item, now, item.id);
      }
    }
  }
  const memberships = new Set(Array.isArray(data?.memberships) ? data.memberships : []);
  const rsvps = new Set(Array.isArray(data?.rsvps) ? data.rsvps : []);
  for (const group of groups) {
    group.joined = memberships.has(group.id);
    for (const event of group.events) event.going = rsvps.has(event.id);
  }
  return groups;
}

if (typeof module !== 'undefined') {
  module.exports = { sampleGroups, addEvent, eventsFor, scheduleFor, findEvents, snapshot, restoreGroups };
}
