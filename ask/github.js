// Only curated notes that still match the public snapshot can appear in answers.
function createGithubGuide(index) {
  const { repositories, practice, problems, otherSubmissions = {}, branch = 'main' } = index;
  const languages = typeof module !== 'undefined' ? require('./submission-languages') : submissionLanguages;
  const notes = typeof module !== 'undefined' ? require('./neetcode') : neetcodeNotes;
  const files = new Map(Object.entries(problems).map(([slug, ids]) =>
    [slug, ids.map(id => 'submission-' + id + '.cpp')]));
  for (const [slug, names] of Object.entries(otherSubmissions)) {
    files.set(slug, [...(files.get(slug) || []), ...names]);
  }
  const languageOf = file => languages[file.split('.').at(-1)];
  const submissions = [...files.values()].flat();
  const practiceLanguages = [...new Set(submissions.map(languageOf))];
  const repoLanguages = [...new Set(repositories.filter(r => !r.fork && r.language)
    .map(r => r.language).concat(practiceLanguages))];
  const hasPractice = repositories.some(r => !r.fork && r.name === practice);
  const hasRepo = name => repositories.some(r => !r.fork && r.name === name);

  const repoNotes = {
    workshop1: 'Harshal’s C++ workshops cover inheritance, file I/O, exception handling and unit tests. Ship extends GameEntity, and another exercise handles invalid numbers read from a file.',
    Valobutbetter: 'The master branch contains an early Unreal Engine 5.3 C++ project with a map, HUD and controller. It shows initial setup work.',
    'harshal.github.io': 'The older portfolio redirects visitors to the current site with HTML and JavaScript.',
    'calander-application': 'The repository contains just a README title.',
    'practicals-': 'The repository is empty.',
    website: 'The repository is empty.'
  };
  const extraLinks = {
    workshop1: {
      'Inheritance in Ship.h': 'blob/workshop12/Ship.h',
      'File handling': 'blob/workshop11/ws11-1.cpp',
      'Unit tests': 'blob/workshop9/UnitTest.h'
    },
    Valobutbetter: { 'Unreal project': 'tree/master' }
  };
  const topicTerms = {
    'Arrays and hashing': /\b(arrays?|hash(ing| ?maps?| ?tables?| ?sets?)|unordered map|strings?)\b/,
    'Two pointers': /\b(two|2) pointers?\b/,
    'Sliding window': /\bsliding windows?\b/,
    Stacks: /\b(stacks|monotonic stack|stack problems?|stack data structure)\b/,
    'Binary search': /\bbinary search\b(?! trees?\b)/,
    'Linked lists': /\b(linked lists?|linkedlists?|pointers|caches?)\b/,
    'Binary trees': /\b(trees?|bst|dfs|depth first search|recursion|recursive)\b/,
    'Heaps and priority queues': /\b(heaps?|priority queues?)\b/,
    Backtracking: /\b(backtracking|backtrack)\b/,
    Tries: /\b(trie|tries|prefix trees?)\b/,
    Intervals: /\b(intervals?|sorting)\b/
  };
  const aliases = {
    'two-integer-sum': ['two sum', '2sum', '2 sum'],
    'two-integer-sum-ii': ['two sum ii', 'two sum 2', '2sum ii'],
    'three-integer-sum': ['three sum', '3sum', '3 sum'],
    'lru-cache': ['lru', 'least recently used'],
    'n-queens': ['nqueens'],
    'find-median-in-a-data-stream': ['median finder', 'median from data stream', 'streaming median'],
    'anagram-groups': ['group anagrams'],
    'is-anagram': ['valid anagram'],
    'duplicate-integer': ['contains duplicate'],
    'is-palindrome': ['valid palindrome'],
    'validate-parentheses': ['valid parentheses'],
    'minimum-stack': ['min stack'],
    'reverse-a-linked-list': ['reverse linked list'],
    'max-water-container': ['container with most water'],
    'minimum-window-with-characters': ['minimum window substring'],
    'search-for-word': ['word search'],
    'search-for-word-ii': ['word search ii'],
    'implement-prefix-tree': ['implement trie'],
    'products-of-array-discluding-self': ['product of array except self'],
    'top-k-elements-in-list': ['top k frequent elements']
  };

  const byProblem = new Map();
  const groups = {};
  for (const [topic, entries] of Object.entries(notes)) {
    for (const [slug, [id, approach]] of Object.entries(entries)) {
      if (!files.get(slug)?.includes('submission-' + id + '.cpp')) continue;
      byProblem.set(slug, { topic, id, approach });
      (groups[topic] ??= []).push(slug);
    }
  }
  const slugs = [...files.keys()];
  for (const slug of slugs) {
    if (!byProblem.has(slug)) (groups['Other practice'] ??= []).push(slug);
  }
  function describeFiles(names) {
    const types = [...new Set(names.map(languageOf))];
    return names.length + (types.length === 1 ? ' ' + types[0] : '') +
      (names.length === 1 ? ' submission' : ' submissions') +
      (types.length > 1 ? ' in ' + types.join(', ') : '');
  }
  const summary = hasPractice ? 'Harshal’s public NeetCode repository contains ' + describeFiles(submissions) +
    ' across ' + slugs.length + ' distinct ' + (slugs.length === 1 ? 'problem.' : 'problems.') :
    'There is no public NeetCode repository in the current GitHub index.';
  const caveat = 'The files include repeat attempts, so they don’t establish how many problems he passed.';
  const titles = Object.fromEntries(slugs.map(slug => [slug, slug.split('-').map((word, i) => {
    if (/^(bst|lru|ii|2d)$/.test(word)) return word.toUpperCase();
    if (i && /^(a|an|and|the|of|in|to|with|for)$/.test(word)) return word;
    return word.charAt(0).toUpperCase() + word.slice(1);
  }).join(' ').replace('N Queens', 'N-Queens')]));
  const examples = ['lru-cache', 'n-queens', 'two-integer-sum'].filter(key => byProblem.has(key));

  function clean(text) {
    return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .toLowerCase().replace(/c#/g, 'csharp').replace(/['’]/g, '').replace(/[^a-z0-9+]+/g, ' ').trim();
  }

  function matchPractice(q) {
    const query = ' ' + q + ' ';
    // Prefer the full name, e.g. Two Sum II over Two Sum.
    let slug, length = 0;
    for (const key of slugs) {
      for (const name of [clean(key), ...(Object.hasOwn(aliases, key) ? aliases[key] : [])]) {
        if (name.length > length && query.includes(' ' + name + ' ')) {
          slug = key;
          length = name.length;
        }
      }
    }
    if (slug === 'binary-search' && /\bbinary search (trees?|problems?|questions?)\b/.test(q)) slug = undefined;
    const topic = byProblem.get(slug)?.topic || Object.keys(topicTerms).find(t => groups[t] && topicTerms[t].test(q));
    return { slug, topic };
  }

  function describe(repo, projects) {
    if (repo.fork) return 'A fork. It provides no independent evidence of Harshal’s contributions.';
    if (repo.name === practice) return summary;
    const project = projects.find(p => p.code?.split('/')[4] === repo.name);
    if (project) return project.title;
    if (Object.hasOwn(repoNotes, repo.name) && !repo.language) return repoNotes[repo.name];
    if (repo.name === 'harshal.github.io') return repoNotes[repo.name];
    return (repo.language ? 'GitHub lists ' + repo.language + ' as the main language.' :
      'GitHub hasn’t identified a main language.') + (repo.topics?.length ? ' Topics include ' + repo.topics.join(', ') + '.' : '');
  }

  // Use user turns only to select reviewed examples. Never copy question text
  // or assistant replies into the system instructions.
  function facts(projects, messages) {
    const selected = new Set();
    for (const turn of messages.slice().reverse()) {
      if (turn.role !== 'user') continue;
      const { slug, topic } = matchPractice(clean(turn.content));
      if (slug) selected.add(slug);
      else if (topic) groups[topic].slice(0, 2).forEach(key => selected.add(key));
    }
    for (const key of examples) selected.add(key);
    return {
      publicRepositories: Object.fromEntries(repositories.map(repo => [repo.name, describe(repo, projects)])),
      repositoryCount: repositories.length,
      repoLanguages,
      neetcode: slugs.length ? {
        summary, caveat,
        problemsByTopic: Object.fromEntries(Object.entries(groups).map(([topic, keys]) =>
          [topic, keys.map(key => titles[key]).join(', ')])),
        examples: Object.fromEntries([...selected].slice(0, 4).map(key => [titles[key], {
          submissions: files.get(key).length,
          approach: byProblem.get(key)?.approach
        }]))
      } : undefined
    };
  }

  function answer(data, q, previous) {
    const home = data.links.GitHub;
    const repoURL = home + '/' + practice;
    const overview = { 'Public repositories': home + '?tab=repositories' };
    if (hasPractice) overview.NeetCode = repoURL;
    const all = 'Show all GitHub repositories';
    const dsa = 'What has he practised on NeetCode?';
    const prompts = [hasPractice && dsa, hasRepo('workshop1') && 'Show C++ workshops', all].filter(Boolean);
    const result = (text, links, topic, suggestions = prompts) => ({ text, links, topic, prompts: suggestions });
    const contains = term => (' ' + q + ' ').includes(' ' + clean(term) + ' ');
    const github = /\b(git ?hub|repos?|repositories|repository|harshalhellow)\b/.test(q);
    const practiceQuery = /\b(neet ?code|leet ?code|dsa|data structures?|algorithms?|coding (problems?|questions?|challenges?|interviews?|practice)|problem solving|competitive programming|interview prep)\b/.test(q);
    const followup = /\b(it|its|this|that|there|those|these|which ones|how many|examples?|more|details?|approach|how did he|what (tools?|language)|show (me )?(the )?(code|source)|what else)\b/.test(q);
    const { slug, topic } = matchPractice(q);
    const lastProblem = previous?.startsWith('problem:') && files.has(previous.slice(8)) ? previous.slice(8) : null;
    const lastGroup = previous?.startsWith('group:') && Object.hasOwn(groups, previous.slice(6)) ? previous.slice(6) : null;
    const afterPractice = lastProblem || lastGroup || previous === 'neetcode';
    const asksForCounts = /\b(solved?|pass(ed)?|accept(ed|ance)?|rank(ing)?|success|rating|score|how many)\b/.test(q);
    const morePractice = afterPractice && /\b(other|more|which|what) (questions?|problems?|topics?|examples?)\b/.test(q);

    function submission(key, filename) {
      const note = byProblem.get(key);
      const file = filename || (note ? 'submission-' + note.id + '.cpp' : files.get(key).at(-1));
      return repoURL + '/blob/' + branch.split('/').map(encodeURIComponent).join('/') +
        '/Data%20Structures%20%26%20Algorithms/' + key + '/' + file;
    }

    if (!slugs.length && practiceQuery) return result(summary, overview, 'github');
    if (slugs.length && (slug || topic || practiceQuery || morePractice || (afterPractice && followup && !github))) {
      const key = slug || (!topic && !practiceQuery && !morePractice && lastProblem);
      if (key) {
        const note = byProblem.get(key);
        const names = files.get(key);
        const text = 'Harshal has ' + describeFiles(names) + ' for ' + titles[key] +
          ' on NeetCode. ' + (note?.approach || 'You can inspect the submitted code on GitHub.') +
          (asksForCounts ? ' GitHub does not confirm an accepted result.' : '');
        const links = {};
        if (note) links['View C++ submission'] = submission(key);
        for (const file of names) {
          const label = 'View ' + languageOf(file) + ' submission';
          if (!note || languageOf(file) !== 'C++') links[label] = submission(key, file);
        }
        if (names.length > 1) links['All attempts'] = submission(key).replace('/blob/', '/tree/').replace(/\/[^/]+$/, '');
        return result(text, { ...links, NeetCode: repoURL }, 'problem:' + key,
          ['Show other NeetCode topics', 'Show C++ workshops', all]);
      }
      const area = topic || (!practiceQuery && (lastGroup || (morePractice && byProblem.get(lastProblem)?.topic)));
      if (area && area !== 'Other practice') {
        const items = groups[area];
        const text = 'Harshal has C++ submissions for ' + items.length + ' NeetCode problems on ' +
          area.toLowerCase() + ', including ' + items.slice(0, 3).map(s => titles[s]).join(', ') + '. ' +
          'For ' + titles[items[0]] + ', ' + byProblem.get(items[0]).approach.replace(/^He /, 'he ');
        return result(text, Object.fromEntries(items.slice(0, 3).map(s => [titles[s], submission(s)])),
          'group:' + area, items.slice(0, 2).map(s => 'Explain ' + titles[s]).concat(dsa));
      }
      const topics = Object.keys(groups).filter(t => t !== 'Other practice');
      let text = summary;
      if (asksForCounts) text += ' ' + caveat;
      else if (topics.length) text += ' His practice covers ' + topics.join(', ').toLowerCase() + '.';
      if (/\bleet ?code\b/.test(q)) text += ' I can’t verify a separate LeetCode record.';
      const links = { NeetCode: repoURL };
      const unreviewed = (groups['Other practice'] || []).slice(0, 3);
      if (unreviewed.length && !asksForCounts) {
        text += ' Other submissions include ' + unreviewed.map(s => titles[s]).join(', ') + '.';
        for (const s of unreviewed) links[titles[s]] = submission(s);
      }
      for (const s of examples) links[titles[s]] = submission(s);
      if (examples.length && !asksForCounts) text += ' For ' + titles[examples[0]] + ', ' +
        byProblem.get(examples[0]).approach.replace(/^He /, 'he ');
      return result(text, links, 'neetcode', [...examples, ...unreviewed].slice(0, 3).map(s => 'Explain ' + titles[s]));
    }

    const workshop = /\b(workshops?|cpp workshops?|oop|object oriented|inheritance|file (io|i o|handling)|exception handling|unit test(s|ing)?)\b/.test(q);
    const unreal = /\b(unreal|ue5|valo but better)\b/.test(q);
    const name = workshop ? 'workshop1' : unreal ? 'Valobutbetter'
      : /\b(old|older|previous|legacy) (portfolio|site|website)\b/.test(q) ? 'harshal.github.io'
      : github && /\b(this|his|the|portfolio) website\b/.test(q) ? 'Harshalhellow.github.io'
      : /\bcalendar application\b/.test(q) ? 'calander-application' : null;
    const repo = repositories.find(r => name ? r.name === name : contains(r.name) &&
      (r.name !== 'website' || github || q === 'website'));
    const lastRepo = previous?.startsWith('repo:') && followup && !github
      ? repositories.find(r => r.name === previous.slice(5)) : null;
    if (repo || lastRepo) {
      const item = repo || lastRepo;
      const url = home + '/' + item.name;
      const links = { [item.name]: url };
      for (const [label, path] of Object.entries(Object.hasOwn(extraLinks, item.name) ? extraLinks[item.name] : {})) links[label] = url + '/' + path;
      return result(item.name + ' — ' + describe(item, data.projects), links, 'repo:' + item.name);
    }
    const newLanguage = repoLanguages.some(lang => contains(lang) &&
      !data.projects.some(p => p.tech.includes(lang)));
    if (!github && !newLanguage && !(previous === 'github' && followup)) return null;
    const extraLanguages = {
      workshop1: ['C++'], Valobutbetter: ['C++'], 'harshal.github.io': ['JavaScript']
    };
    const matches = repositories.filter(r => !r.fork && [r.language, ...(r.topics || []),
      ...(r.name === practice ? practiceLanguages : []),
      ...(Object.hasOwn(extraLanguages, r.name) ? extraLanguages[r.name] : [])].some(lang => lang && contains(lang)));
    if (matches.length) {
      return result(matches.map(r => '• ' + r.name + ' — ' + describe(r, data.projects)).join('\n'),
        Object.fromEntries(matches.map(r => [r.name, home + '/' + r.name])), 'github');
    }
    if (/\b(skills?|strengths?|experience|know|good at|languages?|technologies|examples?|evidence)\b/.test(q)) {
      const evidence = [];
      if (hasRepo('workshop1')) {
        evidence.push('Harshal practised C++ inheritance and unit tests in workshop1.');
        overview['C++ workshops'] = home + '/workshop1/branches';
      }
      if (hasPractice) evidence.push(summary);
      if (hasRepo('pokemon-showdown-aibestai-')) evidence.push('He built the Showdown agent in Python.');
      if (hasRepo('VolunteeringWebsite')) evidence.push('He used JavaScript on the volunteer platform.');
      const extra = repoLanguages.filter(lang => !evidence.some(fact => fact.includes(lang)));
      if (extra.length) evidence.push('Other languages on GitHub include ' + extra.join(', ') + '.');
      return result(evidence.join(' ') || 'No languages are listed for these repositories.', overview, 'github');
    }
    const rows = repositories.map(r => '• ' + r.name + ' — ' + (r.name === practice ? 'NeetCode practice' :
      r.fork ? 'fork' : describe(r, data.projects).split('. ')[0].replace(/\.$/, '')));
    return result('Harshal has ' + rows.length + ' public repositories on GitHub.\n' + rows.join('\n'),
      overview, 'github', [...prompts.filter(p => p !== all), 'What skills does his GitHub show?']);
  }

  return { clean, answer, facts, practice, summary, hasPractice, hasRepo, repoLanguages,
    problemCount: slugs.length, fromIndex: createGithubGuide };
}

const githubGuide = createGithubGuide(typeof module !== 'undefined' ? require('./github-index') : githubIndex);

if (typeof module !== 'undefined') module.exports = githubGuide;
