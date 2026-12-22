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
const endpoint = form.dataset.chatEndpoint;
const model = window.LanguageModel;
let engine = null;
let active = null;
let historyTurns = [];
let topic = null;

function element(tag, text) {
  const el = document.createElement(tag);
  el.textContent = text;
  return el;
}

function setMode(next) {
  engine = next;
  // Never forward messages entered in local mode after switching to a remote model.
  historyTurns = [];
  mode.textContent = next === 'hosted' ? 'GPT‑OSS' : next === 'device' ? 'On-device AI' : 'Quick answers';
  info.textContent = next === 'hosted'
    ? 'Cloudflare processes your question and up to two previous exchanges. Leave out personal information. AI can make mistakes.'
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
  const answer = portfolioAnswer(window.PORTFOLIO, question, topic);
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
  if (engine) {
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
reset.addEventListener('click', () => {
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
  input.focus();
});

setup();
chat.hidden = false;
