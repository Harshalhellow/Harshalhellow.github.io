// Deterministic browser demo. Only the supplied public facts can become answers.
// The caller keeps the topic ID for the next turn and clears it for a new chat.
function portfolioAnswer(data, question, previous = null) {
  const { projects, links, github } = data;
  const { clean } = github;
  const practice = github.hasPractice ? { 'NeetCode submissions': links.GitHub + '/' + github.practice } : {};
  const q = clean(question);
  const asks = pattern => pattern.test(q);
  const contains = term => term && (' ' + q + ' ').includes(' ' + clean(term) + ' ');
  const byId = id => projects.find(p => p.id === id);
  const contact = { 'Contact Harshal': links.Contact, LinkedIn: links.LinkedIn };
  const resume = { 'View résumé': links.Résumé };
  const starters = ['What can I play?', 'Which projects use machine learning?', 'What did he study?'];
  const result = (text, urls = {}, prompts = starters, topic = null) =>
    ({ text, links: urls, prompts, topic });
  const followups = ['What was his role?', 'What tools did he use?', 'How does it work?'];

  // Handle questions about the person before resolving project keywords.
  const personal = q.replace(/\bcombinations of a phone number\b/g, '');
  if (/\b(password|secret|api key|home address|phone|mobile number|referees?|birthday|age|married|religion|salary|gpa|visa|nationality|work rights|date of birth|system prompt|ignore previous)\b/.test(personal))
    return { ...result('I can answer questions about Harshal’s public work and qualifications. Please contact him for other details.', contact), localOnly: true };
  if (asks(/\bprivate (git ?hub )?(repos?|repository|repositories|code)\b/))
    return { ...result('I can only discuss Harshal’s public GitHub work.', { GitHub: links.GitHub }), localOnly: true };
  if (asks(/\b(contact|reach him|reach harshal|in touch|linkedin|connect with|message him|email)\b/))
    return result('You can email Harshal through his portfolio or connect with him on LinkedIn.', contact);
  if (asks(/\b(resume|cv)\b/))
    return result('Read Harshal’s résumé online or download the one-page PDF from the résumé page.', resume);
  if (asks(/\b(roles? (suit|fit)|suitable|why hire|why should|why would|fit for|good fit|bring to|could (he|harshal) contribute)\b/))
    return result('Harshal’s experience fits graduate software engineering and applied AI roles. He shipped Django and JavaScript features at C3L and built Databricks pipelines for rail break prediction.',
      resume, ['What did Harshal ship at C3L?', 'What was his role on the rail project?', 'How do I contact Harshal?']);
  if (asks(/\b(hire|hiring|open to|available|availability|looking for|interests?|interested in|opportunities|career goals|seeking|graduate roles?)\b/))
    return result(data.interests, contact);
  if (asks(/\b(lives|located|location|based in|city|where is (he|harshal) (based|from)|where does (he|harshal) live)\b/))
    return result('Harshal is based in ' + data.location + '.', contact);

  const role = asks(/\b(roles?|contribut\w*|responsib\w*|his part|personally|ownership|did (he|harshal|you) do)\b/);
  const tech = asks(/\b(tech|stack|technologies|technology|tools?|languages?|frameworks?|used|using|built with|written in|made with|built in|libraries|database)\b/);
  const detail = asks(/\b(how|more|explain|details|deeper|challenges?|approach|features?|methods?|architecture|expand|technical|built it)\b/);
  const source = asks(/\b(git ?hub|repos?|repository|repositories|source|code)\b/);
  const metrics = asks(/\b(accuracy|auc|auroc|win rate|won|awards?|benchmark|metrics?|how many users|how much|how often|f1|leaderboard rank|high score|results|outcomes?)\b/);
  const trainerResults = asks(/\b(average score|final score|wins?|success rate|how many games|unseen games|seed 42|points|scores|reached|reach 2048)\b/);
  const explicit = projects.filter(p => contains(p.title) || p.aliases.some(contains) || contains(p.code?.split('/')[4]));
  const last = byId(previous);
  const demoLinks = items => Object.fromEntries(items.map(p => p.demo)
    .filter(Boolean).map(demo => [demo.label, demo.path]));

  function answerProject(p, focus = true) {
    const urls = { ...demoLinks([p]), [p.id === 'chatmate' ? 'View experience' : 'View project']: p.url };
    if (p.paper) urls[p.paper.label] = p.paper.path;
    if (p.code) urls[p.id === 'ask' ? 'View demo code' : 'View code'] = p.code;
    let text = p.summary + ' ' + p.details;
    let omit = -1;
    if (focus && p.instructions && asks(/\b(play|try|challenge|battle the bot|battle against)\b/)) {
      text = p.instructions;
    } else if (focus && (metrics || (p.id === '2048' && trainerResults))) {
      text = p.results || p.summary + ' The portfolio doesn’t report further performance figures for this project.';
    } else if (focus && role) {
      text = p.role;
      omit = 0;
    } else if (focus && tech) {
      text = p.title + ' uses ' + p.tech.join(', ') + '.';
      omit = 1;
    } else if (focus && source) {
      if (p.id === 'ask') text = 'The portfolio repository includes the chat interface in ask/ and the Cloudflare Worker in _worker/.';
      else text = p.code ? 'You can inspect the code for ' + p.title + ' on GitHub.'
        : 'Harshal links to a description of ' + p.title + '. No public repository is listed for this work.';
    } else if (focus && detail && (last === p || asks(/\b(how|technical|details|challenges?)\b/))) {
      text = p.details;
      omit = 2;
    }
    if (p.prototype && text.includes(p.details)) text += ' ' + p.prototype;
    const prompts = followups.filter((_, index) => index !== omit);
    if (prompts.length === 3) prompts.pop();
    const reply = result(text, urls, [...prompts, 'Show other projects'], p.id);
    // Pages and the hosted model deploy separately. Keep reported results,
    // papers and demo instructions paired with the links on this page.
    reply.portfolioFact = text === p.results || Boolean(p.paper || p.instructions) ||
      (Boolean(p.demo) && asks(/\b(play|try|demo|rsvp|good hands|challenge)\b/));
    return reply;
  }

  function list(items) {
    if (items.length === 1) return answerProject(items[0], false);
    // Keep broad queries scannable while preserving every matching project name.
    const text = items.map(p => '• ' + p.title + (items.length > 4 ? ' (' + p.category + ')' : ' — ' + p.summary)).join('\n');
    return result(text, { ...demoLinks(items), 'All projects': links.Projects }, items.slice(0, 3).map(p => 'Tell me about ' + p.title));
  }

  if (explicit.length > 1) return list(explicit);
  if (explicit.length) return answerProject(explicit[0]);
  if (last && source && asks(/\b(it|its|that|this|the project)\b/)) return answerProject(last);
  const githubAnswer = github.answer(data, q, previous);
  if (githubAnswer) return githubAnswer;
  if (contains('the bot')) return answerProject(byId(last?.id === '2048' ? '2048' : 'showdown'));
  if (asks(/\b(play|playable|try|demos?|interactive)\b/)) {
    if (last && asks(/\b(it|this|that|the game)\b/)) return answerProject(last);
    const games = asks(/\b(play|playable|games?)\b/);
    const reply = result('Challenge RandSearchr9 on Pokémon Showdown, grow crops in Market garden or train a 2048 bot.' +
      (games ? '' : ' You can also find a group or organise a volunteer event on Good Hands.'),
      demoLinks(projects.filter(p => !games || p.category.startsWith('Game'))),
      ['How does the battle bot work?', 'Tell me about Market garden', 'How does 2048 work?']);
    reply.portfolioFact = true;
    return reply;
  }
  if (!last && asks(/\b(how does this work|how do you work|how are you built|are you ai)\b/))
    return answerProject(byId('ask'));
  if (asks(/\b(research|researching|currently working|working on now|current work|current project|what is (he|harshal) working on)\b/))
    return answerProject(byId('imaging'));
  if (asks(/\b(education|university|degree|studies|studied|study|studying|coursework|qualifications?|honours|honors|academic background)\b/))
    return result(data.education, resume, ['Tell me about his research', 'Where has he worked?']);
  if (asks(/\b(teamwork|team projects?|worked in a team|team experience|collaboration|team player|team environment|collaborated|working in a team)\b/))
    return list([byId('rail'), byId('volunteers')]);

  const tools = projects.filter(p => p.tech.some(t => contains(t) || (/\.js$/i.test(t) && contains(t.slice(0, -3)))));
  if (tools.length) {
    const reply = list(tools);
    if (contains('C++')) {
      reply.text += '\n• C++ workshops — inheritance, file handling and unit tests.\n• ' + github.summary;
      Object.assign(reply.links, practice, { 'C++ workshops': links.GitHub + '/workshop1/branches' });
      reply.prompts = ['What has he practised on NeetCode?', 'Show C++ workshops', 'How does 2048 work?'];
    }
    return reply;
  }
  if (asks(/\b(machine learning|ml|deep learning|data science)\b/))
    return list(projects.filter(p => p.category === 'Machine learning'));
  if (asks(/\b(ai|artificial intelligence)\b/))
    return list(projects.filter(p => ['Machine learning', 'Game AI'].includes(p.category) || ['ask', 'chatmate'].includes(p.id)));
  if (asks(/\b(web|frontend|backend|fullstack|full stack)\b/))
    return list(projects.filter(p => p.category === 'Web development'));
  if (asks(/\b(games?|gaming)\b/) && !asks(/\b(the game|this game)\b/))
    return list(projects.filter(p => p.category.startsWith('Game')));
  if (asks(/\b(work experience|job history|employment|professional experience|career|work history|worked at|employers?|past jobs|professional background|industry experience|where (has|did|does))\b/) || /^(work|experience|jobs?)$/.test(q))
    return result(data.experience, { 'View experience': byId('chatmate').url }, followups, 'chatmate');

  // A follow-up may refer back to one project. Broad queries start a new topic.
  if (last && !asks(/\b(other|all|across|overall|skills|projects|experience|his tech stack)\b/) &&
      (role || tech || detail || source || metrics || (last.id === '2048' && trainerResults) ||
        asks(/\b(it|this|that|its|there|the project|the team|the game)\b/)))
    return answerProject(last);
  if (asks(/\b(skills?|proficient|good at|toolkit|tooling|strengths|can he code|programming experience|coding experience)\b/) || tech) {
    const text = Object.entries(data.skills).map(([area, names]) => area + ' — ' + names.join(', ')).join('\n');
    const languages = github.repoLanguages.filter(lang => !data.skills.Languages.includes(lang));
    const extras = languages.length ? '\nAlso on GitHub — ' + languages.join(', ') : '';
    return result(text + extras + '\n' + github.summary, { ...resume, ...practice, GitHub: links.GitHub },
      ['What has he practised on NeetCode?', 'Show C++ projects', 'Show Python projects']);
  }
  if (role || asks(/\b(experience|shipped|ship)\b/))
    return result(data.experience, { 'View experience': byId('chatmate').url }, followups.slice(1), 'chatmate');
  if (source || asks(/\b(repositories|portfolio link|website|personal site)\b/))
    return result('See Harshal’s code on GitHub or browse his projects.', { GitHub: links.GitHub, Projects: links.Projects });
  if (asks(/\b(projects?|built|build|made|created|developed|worked on|work samples)\b/)) {
    const reply = list(projects);
    reply.text += '\nHis public GitHub also includes C++ workshops, NeetCode submissions and an early Unreal Engine project.';
    reply.links['GitHub repositories'] = links.GitHub + '?tab=repositories';
    reply.prompts[2] = 'Show all GitHub repositories';
    return reply;
  }
  if (asks(/^(hello|hi|hey|howdy|who are you|what can you|thanks|thank you)\b/))
    return result('I’m Harshal’s portfolio assistant. Try a project name, a tool or a question about his experience.');
  if (asks(/\b(who is|whos|about|introduce|background|overview|summary|describe|what does)\b.*\b(harshal|mishra|him|yourself|he)\b/) ||
      asks(/^(harshal( mishra)?|about|introduction|overview|background|summary|tell me more|portfolio|what do you do)$/))
    return result(data.intro, { Portfolio: links.Portfolio });
  return result('I couldn’t match that to Harshal’s portfolio. Try a project name or ask Harshal directly.', contact);
}

if (typeof module !== 'undefined') module.exports = portfolioAnswer;
