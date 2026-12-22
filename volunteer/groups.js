// All sample memberships and events live in memory for this page only.
function sampleGroups(today = new Date()) {
  function shift(days, hour, title, location, attending) {
    const start = new Date(today);
    start.setDate(start.getDate() + days);
    start.setHours(hour, 0, 0, 0);
    return { title, location, start, attending, going: false };
  }

  return [
    {
      name: 'Garden Club', members: 36, joined: false,
      description: 'Grow vegetables for local food banks and share gardening skills with neighbours.',
      events: [
        shift(2, 9, 'Plant the herb beds', 'South garden', 8),
        shift(9, 10, 'Harvest for the food bank', 'Glasshouse', 14)
      ]
    },
    {
      name: 'Open Kitchen', members: 61, joined: false,
      description: 'Turn surplus produce into hot meals and share a table with the community.',
      events: [
        shift(1, 16, 'Prep the evening meal', 'Community hall', 6),
        shift(4, 8, 'Collect market donations', 'Market square', 3)
      ]
    },
    {
      name: 'Book Buddies', members: 24, joined: false,
      description: 'Help young readers find their next book and practise reading aloud.',
      events: [
        shift(3, 15, 'After-school reading circle', 'Library courtyard', 5),
        shift(6, 11, 'Sort book donations', 'Library foyer', 7)
      ]
    }
  ];
}

function addEvent(group, fields, now = new Date()) {
  const title = fields.title.trim();
  const location = fields.location.trim();
  const start = new Date(fields.start);
  if (!title || !location || !(start > now)) return false;
  group.events.push({ title, location, start, attending: 0, going: false });
  group.events.sort((a, b) => a.start - b.start);
  return true;
}

function scheduleFor(groups) {
  return groups.flatMap(group => group.events.filter(event => event.going)
    .map(event => ({ group, event }))).sort((a, b) => a.event.start - b.event.start);
}

if (typeof module !== 'undefined') module.exports = { sampleGroups, addEvent, scheduleFor };
