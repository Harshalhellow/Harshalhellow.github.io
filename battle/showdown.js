// No requests to the bot or Showdown until the visitor chooses a challenge.
function setupShowdown(root) {
  // Only the public portfolio can read the status endpoint. Local previews
  // can still open the official challenge while the bot is online.
  const preview = ['localhost', '127.0.0.1', '[::1]', ''].includes(window.location?.hostname);
  const base = preview ? '' : root.dataset.botBase.trim().replace(/\/+$/, '');
  const play = root.querySelector('#play-here');
  const stop = root.querySelector('#end-session');
  const link = root.querySelector('#challenge-link');
  const frame = root.querySelector('#showdown-client');
  const status = root.querySelector('#bot-status');
  const idle = base ? 'One battle at a time. The bot may take a minute to wake up.' : status.textContent;
  let session = null;

  function report(state, text) {
    status.dataset.state = state;
    if (status.textContent !== text) status.textContent = text;
  }

  function controls() {
    const waiting = session?.inline && frame.hidden;
    play.hidden = !frame.hidden || !!waiting;
    stop.hidden = frame.hidden && !session;
    stop.textContent = !frame.hidden ? 'Close game' : waiting ? 'Cancel' : 'Stop checking';
  }

  function embed() {
    if (!frame.hidden) return; // A status change must never reload a match.
    frame.src = link.href;
    frame.hidden = false;
    controls();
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
      if (current.inline) embed();
      report('ready', 'The bot is ready. Send your challenge on Showdown.');
    } else if (state === 'busy') {
      // In a new tab the match may already have started before our first check.
      if (!current.inline) current.connected = true;
      report('busy', current.connected
        ? 'The bot is in a battle. If you’re waiting to play, give it a moment.'
        : 'The bot is in another battle. Your challenge will open when it’s free.');
    } else if (state === 'starting') {
      report('starting', 'The bot is starting up. This can take a minute or two.');
    } else {
      report('error', state === 'offline' ? 'The bot is offline. Retrying…' : 'Waiting for the server to respond…');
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
      report('error', state === 'busy' ? 'The bot is still in a battle. Try again later.'
        : 'Couldn’t reach the bot. Try again or play the robot demo below.');
      return;
    }
    current.timer = setTimeout(() => poll(current), current.connected ? 45000 : 5000);
  }

  function start(inline) {
    if (!base) {
      if (inline) embed();
      return;
    }
    if (session && !frame.hidden) return;
    stopChecking();
    session = { inline, deadline: Date.now() + 120000 };
    controls();
    report('starting', 'Checking the bot. Starting it can take a minute or two.');
    poll(session);
  }

  play.addEventListener('click', () => {
    start(true);
    stop.focus({ preventScroll: true });
  });
  link.addEventListener('click', () => start(false));
  stop.addEventListener('click', () => {
    close();
    play.focus({ preventScroll: true });
  });
  window.addEventListener('pagehide', close);
  controls();
  report('idle', idle);
}

setupShowdown(document.getElementById('showdown'));
