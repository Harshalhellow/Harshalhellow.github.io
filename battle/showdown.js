// No requests to the bot or Showdown until the visitor chooses a challenge.
function setupShowdown(root) {
  // Local previews can open the challenge without polling the production bot.
  const preview = ['localhost', '127.0.0.1', '[::1]', ''].includes(window.location?.hostname);
  const base = preview ? '' : root.dataset.botBase.trim().replace(/\/+$/, '');
  const play = root.querySelector('#play-here');
  const stop = root.querySelector('#end-session');
  const link = root.querySelector('#challenge-link');
  const frame = root.querySelector('#showdown-client');
  const status = root.querySelector('#bot-status');
  const idle = base ? 'One unranked battle at a time. The bot may take a minute to wake up.' : status.textContent;
  let session = null;

  function report(state, text) {
    status.dataset.state = state;
    if (status.textContent !== text) status.textContent = text;
  }

  function controls() {
    play.hidden = !frame.hidden;
    stop.hidden = frame.hidden && !session;
    stop.textContent = frame.hidden ? 'Stop checking' : 'Close game';
  }

  function stopChecking() {
    if (!session) return;
    clearTimeout(session.timer);
    session.request.abort();
    session = null;
    const restore = document.activeElement === stop && frame.hidden;
    controls();
    if (restore) play.focus();
  }

  function close() {
    stopChecking();
    frame.hidden = true;
    frame.removeAttribute('src');
    controls();
    report('idle', idle);
  }

  async function poll(current) {
    const request = new AbortController();
    current.request = request;
    const timeout = setTimeout(() => request.abort(), 15000);
    let state;
    try {
      const response = await fetch(base + '/status', {
        cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', signal: request.signal
      });
      if (response.ok) state = (await response.json()).status;
    } catch {
      // A cold start can time out before the server has sent a response.
    } finally {
      clearTimeout(timeout);
    }
    if (session !== current) return;

    const now = Date.now();
    if (state === 'ready') {
      current.connected = true;
      report('ready', 'RandSearchr9 is ready. Send your challenge in Showdown.');
    } else if (state === 'busy') {
      report('busy', 'RandSearchr9 is in a battle. Wait until it finishes to send a new challenge.');
    } else if (state === 'starting') {
      report('starting', 'RandSearchr9 is starting up. This can take a minute or two.');
    } else {
      report('error', state === 'offline' ? 'RandSearchr9 is offline. Checking again…' : 'Couldn’t verify the bot’s status. Retrying…');
    }

    // Allow two minutes for a cold start. Keep checking through an active
    // match, then let the server sleep if the page is left open and idle.
    if (current.connected) {
      if (state === 'busy' || !current.idleUntil) current.idleUntil = now + 5 * 60000;
      if (now >= current.idleUntil) {
        stopChecking();
        report('idle', 'Status checks paused. Open a new challenge to check again.');
        return;
      }
    } else if (now >= current.deadline) {
      stopChecking();
      if (state === 'busy') report('busy', 'RandSearchr9 is still in a battle. Try again later.');
      else if (state === 'offline') report('error', 'RandSearchr9 is still offline. Try again later.');
      else report('error', 'Couldn’t confirm the bot is ready. Check RandSearchr9 in Showdown.');
      return;
    }
    current.timer = setTimeout(() => poll(current), current.connected ? 45000 : 5000);
  }

  function checkStatus() {
    if (!base) {
      report('idle', 'Live status is unavailable here. Check RandSearchr9 in Showdown.');
      return;
    }
    if (session) return;
    session = { deadline: Date.now() + 120000 };
    controls();
    report('starting', 'Checking whether RandSearchr9 is ready…');
    poll(session);
  }

  play.addEventListener('click', () => {
    // Readiness is advisory. A slow or unavailable status service must never
    // block the official client or reload a match already in progress.
    frame.src = link.href;
    frame.hidden = false;
    controls();
    checkStatus();
    stop.focus({ preventScroll: true });
    frame.scrollIntoView({ block: 'nearest' });
  });
  link.addEventListener('click', checkStatus);
  stop.addEventListener('click', () => {
    close();
    play.focus({ preventScroll: true });
  });
  window.addEventListener('pagehide', close);
  controls();
  report('idle', idle);
}

setupShowdown(document.getElementById('showdown'));
