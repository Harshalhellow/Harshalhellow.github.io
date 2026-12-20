// Public demo. The optional Python service and API credentials are kept off the site.
const chat = document.querySelector('.chat');
const starters = chat.querySelector('.starters');
const messages = chat.querySelector('.history');
const followups = chat.querySelector('.followups');
const form = chat.querySelector('form');
const input = form.querySelector('input');
const submit = form.querySelector('button');
const reset = chat.querySelector('#reset');
let topic = null;

function element(tag, text) {
  const el = document.createElement(tag);
  el.textContent = text;
  return el;
}

function ask(question) {
  if (!question) return;
  const answer = portfolioAnswer(window.PORTFOLIO, question, topic);
  topic = answer.topic;
  const exchange = document.createElement('section');
  exchange.append(element('h2', question), element('p', answer.text));
  for (const [label, url] of Object.entries(answer.links)) {
    const link = element('a', label);
    link.href = url;
    exchange.append(link);
  }
  followups.replaceChildren(...answer.prompts.map(prompt => element('button', prompt)));
  starters.hidden = true;
  reset.hidden = messages.hidden = false;
  messages.append(exchange);
  input.value = '';
  submit.disabled = true;
  messages.scrollTop = exchange.getBoundingClientRect().top - messages.getBoundingClientRect().top + messages.scrollTop;
  if (matchMedia('(pointer: fine)').matches) input.focus({ preventScroll: true });
  else input.blur();
  chat.scrollIntoView({ block: 'nearest' });
}

form.addEventListener('submit', event => {
  event.preventDefault();
  ask(input.value.trim());
});
input.addEventListener('input', () => { submit.disabled = !input.value.trim(); });
chat.addEventListener('click', event => {
  const suggestion = event.target.closest('.suggestions button');
  if (suggestion) ask(suggestion.textContent);
});
reset.addEventListener('click', () => {
  topic = null;
  messages.replaceChildren();
  followups.replaceChildren();
  messages.hidden = reset.hidden = true;
  starters.hidden = false;
  input.value = '';
  submit.disabled = true;
  input.focus();
});

chat.hidden = false;
