const chat = document.querySelector('.chat');
const starters = chat.querySelector('.starters');
const messages = chat.querySelector('.history');
const followups = chat.querySelector('.followups');
const form = chat.querySelector('form');
const input = form.querySelector('input');
const submit = form.querySelector('button');
const reset = chat.querySelector('#reset');
const mode = chat.querySelector('#mode');
const info = document.querySelector('#mode-info');
const quickInfo = info.textContent;
const options = chat.querySelector('#model-options');
const toggle = chat.querySelector('#switch-mode');
const downloadInfo = chat.querySelector('#download-info');
const githubStatus = chat.querySelector('#github-status');
const endpoint = window.location.origin === new URL(window.PORTFOLIO.links.Portfolio).origin
  ? form.dataset.chatEndpoint : '';
const githubEndpoint = endpoint && form.dataset.githubEndpoint;
const model = window.LanguageModel;
let engine = null;
let active = null;
let historyTurns = [];
let topic = null;
let refreshing = null;
let nextCheck = 0;
let lastSnapshot = 0;
let directSnapshot = false;

async function loadGithub(signal) {
  if (githubEndpoint) {
    try {
      const response = await fetch(new URL(githubEndpoint, endpoint), {
        method: 'GET', credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'error', signal
      });
      if (response.ok) {
        const index = await response.json();
        if (Number.isFinite(index.checkedAt) && index.practice === window.PORTFOLIO.github.practice &&
            Date.now() - index.checkedAt < 15 * 60000) return index;
      }
    } catch {
      // Fall back to the fixed public GitHub URLs below.
    }
  }
  nextCheck = Date.now() + 5 * 60000;
  const index = await buildGithubIndex(undefined, signal);
  return { ...index, checkedAt: Date.now(), direct: true };
}

// Only the published page refreshes. No questions go into these GET requests.
function refreshGithub() {
  if (!endpoint || refreshing || Date.now() < nextCheck) return;
  nextCheck = Date.now() + 60000;
  const request = new AbortController();
  const timeout = setTimeout(() => request.abort(), 5000);
  refreshing = loadGithub(request.signal).then(index => {
    if (index.checkedAt <= lastSnapshot) return;
    window.PORTFOLIO.github = window.PORTFOLIO.github.fromIndex(index);
    lastSnapshot = index.checkedAt;
    directSnapshot = Boolean(index.direct);
    const checked = new Date(lastSnapshot).toLocaleTimeString('en-AU', { hour: 'numeric', minute: '2-digit' });
    const total = window.PORTFOLIO.github.problemCount;
    githubStatus.textContent = 'GitHub checked at ' + checked + ' · ' + index.repositories.length +
      (index.repositories.length === 1 ? ' public repository' : ' public repositories') +
      (total ? ' · ' + total + (total === 1 ? ' NeetCode problem' : ' NeetCode problems') : '');
    githubStatus.hidden = false;
  }).catch(() => {
    // Keep the previous index or the bundled fallback while offline.
    if (!lastSnapshot) {
      githubStatus.textContent = 'GitHub unavailable · Using the saved portfolio snapshot';
      githubStatus.hidden = false;
    }
  }).finally(() => {
    clearTimeout(timeout);
    refreshing = null;
  });
}

function element(tag, text) {
  const el = document.createElement(tag);
  el.textContent = text;
  return el;
}

function setMode(next) {
  // Never send a question typed for local mode after switching to hosted AI.
  if (next !== engine) clearChat();
  engine = next;
  mode.textContent = next === 'hosted' ? 'GPT‑OSS' : next === 'device' ? 'On-device AI' : 'Quick answers';
  info.textContent = next === 'hosted'
    ? 'Cloudflare processes your question and up to two previous exchanges. Leave out personal information. AI can make mistakes. Switch to quick answers to start a private chat in your browser.'
    : next === 'device'
      ? 'AI runs on this device. Your questions stay in your browser. Check important details against the project links.'
      : quickInfo;
  toggle.textContent = next ? 'Use quick answers' : endpoint ? 'Use GPT‑OSS on Cloudflare' : 'Use on-device AI';
  options.hidden = false;
}

async function setup() {
  if (endpoint) return setMode('hosted');
  if (!model?.availability) return;
  try {
    const status = await model.availability(portfolioAI.options);
    if (status === 'available') setMode('device');
    if (status === 'downloadable' || status === 'downloading') {
      downloadInfo.textContent = 'Optional on-device AI needs a browser download that can use several GB.';
      setMode(null);
      toggle.textContent = 'Download and enable AI';
    }
  } catch {
    // Quick answers also work where the browser blocks access to its model.
  }
}

toggle.addEventListener('click', async () => {
  if (engine) return setMode(null);
  if (endpoint) return setMode('hosted');
  toggle.disabled = true;
  try {
    const session = await model.create({
      ...portfolioAI.options,
      monitor(monitor) {
        monitor.addEventListener('downloadprogress', event => {
          downloadInfo.textContent = 'Preparing on-device AI… ' + Math.round(100 * event.loaded) + '%';
        });
      }
    });
    session.destroy();
    downloadInfo.textContent = '';
    setMode('device');
  } catch {
    downloadInfo.textContent = 'The browser couldn’t start its model. Quick answers are still available.';
  } finally {
    toggle.disabled = false;
  }
});

function updateSubmit() {
  submit.disabled = Boolean(active) || !input.value.trim();
}

function showExchange(exchange) {
  messages.scrollTop += exchange.getBoundingClientRect().top - messages.getBoundingClientRect().top;
}

async function ask(question) {
  if (active || !question) return;
  refreshGithub();
  if (refreshing) {
    const pending = new AbortController();
    active = pending;
    updateSubmit();
    await refreshing;
    if (active !== pending) return;
    active = null;
  }
  const answer = portfolioAnswer(window.PORTFOLIO, question, topic);
  // Describe the active mode directly, without forwarding a privacy question.
  if (!answer.localOnly && /\b(privacy|private|where (?:do|does|are) (?:my |our )?(?:messages|questions|chats)|(?:store|save|share|send|keep) (?:my |our )?(?:messages|questions|data|chat))\b/i.test(question)) {
    answer.text = info.textContent;
    answer.localOnly = true;
    answer.links = { 'How it works': 'projects.html#ask' };
    answer.topic = 'ask';
    answer.prompts = ['How does Ask Harshal work?', 'What can I play?'];
  }
  topic = answer.topic;
  const exchange = document.createElement('section');
  const reply = element('p', 'Checking the portfolio…');
  reply.className = 'pending';
  exchange.append(element('h2', question), reply);
  followups.replaceChildren();
  starters.hidden = true;
  reset.hidden = messages.hidden = false;
  messages.append(exchange);
  input.value = '';
  submit.disabled = true;
  showExchange(exchange);
  if (matchMedia('(pointer: fine)').matches) input.focus({ preventScroll: true });
  else input.blur();
  chat.scrollIntoView({ block: 'nearest' });

  let text = answer.text;
  let note = 'Quick answer';
  // Preserve the exact reviewed technique, counts and complete repository
  // inventory. A model paraphrase can change what the linked code actually does.
  const reviewed = (directSnapshot && !answer.localOnly &&
      (/^(github|repo:|neetcode|problem:|group:)/.test(answer.topic) || answer.links['NeetCode submissions'])) ||
    (answer.topic?.startsWith('problem:') && !/\b(compare|comparison|versus|vs|similar|different)\b/i.test(question)) ||
    (answer.topic === 'neetcode' && /\b(how many|count|solved|accepted|passed)\b/i.test(question)) ||
    (answer.topic === 'github' && /\b(list|all|every|which)\b/i.test(question));
  if (reviewed || (answer.portfolioFact && !answer.localOnly)) {
    note = reviewed ? 'GitHub snapshot' : 'Portfolio facts';
    // In AI mode a subsequent follow-up still needs the problem and its answer.
    if (engine) historyTurns = [...historyTurns, { role: 'user', content: question },
      { role: 'assistant', content: text.slice(0, 1800) }].slice(-4);
  } else if (engine && !answer.localOnly) {
    const request = new AbortController();
    active = request;
    toggle.disabled = true;
    const timeout = setTimeout(() => request.abort(), 20000);
    const turns = [...historyTurns, { role: 'user', content: question }];
    try {
      text = engine === 'device'
        ? await portfolioAI.onDevice(model, window.PORTFOLIO, turns, request.signal)
        : await portfolioAI.hosted(endpoint, turns, request.signal);
      note = mode.textContent;
    } catch {
      note = 'AI unavailable · Quick answer';
    } finally {
      clearTimeout(timeout);
    }
    if (active !== request) return; // New chat discarded the previous conversation.
    active = null;
    toggle.disabled = false;
    historyTurns = [...turns, { role: 'assistant', content: text }].slice(-4);
  }
  reply.className = '';
  reply.textContent = text;
  if (!options.hidden) {
    const label = element('p', note);
    label.className = 'answer-note';
    exchange.append(label);
  }
  for (const [label, url] of Object.entries(answer.links)) {
    const link = element('a', label);
    link.href = url;
    exchange.append(link);
  }
  followups.replaceChildren(...answer.prompts.map(prompt => element('button', prompt)));
  updateSubmit();
  showExchange(exchange);
}

form.addEventListener('submit', event => {
  event.preventDefault();
  ask(input.value.trim());
});
input.addEventListener('input', updateSubmit);
chat.addEventListener('click', event => {
  const suggestion = event.target.closest('.suggestions button');
  if (suggestion) ask(suggestion.textContent);
});
function clearChat() {
  if (active) {
    active.abort();
    active = null;
    toggle.disabled = false;
  }
  historyTurns = [];
  topic = null;
  messages.replaceChildren();
  followups.replaceChildren();
  messages.hidden = reset.hidden = true;
  starters.hidden = false;
  input.value = '';
  submit.disabled = true;
}

reset.addEventListener('click', () => {
  clearChat();
  input.focus();
});

setup();
refreshGithub();
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) refreshGithub();
});
if (endpoint) setInterval(() => {
  if (!document.hidden) refreshGithub();
}, 5 * 60000);
chat.hidden = false;
