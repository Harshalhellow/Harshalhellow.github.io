// Return only public repository metadata and recognised submission paths.
// Never ingest descriptions, READMEs, commits or source code into prompts.
async function buildGithubIndex(get, signal) {
  const owner = 'Harshalhellow';
  const practice = 'neetcode-submissions-lze8wxlb';
  const languages = typeof module !== 'undefined' ? require('./submission-languages') : submissionLanguages;
  get ??= async path => {
    const response = await fetch('https://api.github.com/' + path, {
      headers: typeof window === 'undefined' ? { 'User-Agent': 'Ask-Harshal-index' } : {},
      method: 'GET', credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'error',
      signal: signal || AbortSignal.timeout(10000)
    });
    if (response.status !== 200) throw new Error('GitHub returned ' + response.status + ' for ' + path);
    return response.json();
  };
  const repositories = [];
  const names = new Set();
  let branch;
  for (let page = 1; ; page++) {
    const rows = await get(`users/${owner}/repos?type=owner&per_page=100&page=${page}`);
    if (!Array.isArray(rows) || rows.length > 100) throw new Error('Invalid GitHub repository page');
    for (const repo of rows) {
      if (typeof repo?.owner?.login !== 'string' || typeof repo.private !== 'boolean' ||
          typeof repo.visibility !== 'string') throw new Error('Incomplete GitHub repository');
      if (repo.owner.login !== owner || repo.private || repo.visibility !== 'public') continue;
      const { name, language, fork, topics = [] } = repo;
      if (typeof name !== 'string' || !/^[A-Za-z0-9_.-]{1,100}$/.test(name) || name === '.' || name === '..' ||
          (language !== null && typeof language !== 'string') || typeof fork !== 'boolean' || !Array.isArray(topics))
        throw new Error('Invalid GitHub repository');
      // The list may change during pagination. Retry the next run instead of publishing duplicates.
      if (names.has(name)) throw new Error('Duplicate GitHub repository');
      names.add(name);
      const item = { name, language, fork };
      const tags = topics.filter(t => typeof t === 'string' && /^[a-z0-9][a-z0-9-]{0,49}$/.test(t));
      if (tags.length) item.topics = [...new Set(tags)].sort().slice(0, 20);
      repositories.push(item);
      if (name === practice && !fork) branch = repo.default_branch ?? 'main';
    }
    if (rows.length < 100) break;
  }
  repositories.sort((a, b) => a.name.localeCompare(b.name, 'en'));
  const index = { repositories, practice, problems: {} };
  if (branch === undefined) return index;
  if (typeof branch !== 'string' || !branch || branch.split('/').some(s => !s || s === '.' || s === '..'))
    throw new Error('Invalid NeetCode branch');
  if (branch !== 'main') index.branch = branch;

  const result = await get(`repos/${owner}/${practice}/git/trees/HEAD?recursive=1`);
  if (result?.truncated !== false || !Array.isArray(result.tree)) throw new Error('Incomplete NeetCode tree');
  const cpp = Object.create(null);
  const other = Object.create(null);
  for (const file of result.tree) {
    if (typeof file?.path !== 'string' || !['blob', 'tree', 'commit'].includes(file.type))
      throw new Error('Invalid NeetCode tree entry');
    if (file.type !== 'blob' || file.mode === '120000') continue;
    const match = /^Data Structures & Algorithms\/([a-z0-9][a-z0-9-]*)\/(submission-(0|[1-9]\d*)\.([a-z]+))$/.exec(file.path);
    if (!match) continue;
    const [, slug, filename, id, ext] = match;
    if (!Object.hasOwn(languages, ext) || !Number.isSafeInteger(Number(id))) continue;
    if (ext === 'cpp') (cpp[slug] ??= []).push(Number(id));
    else (other[slug] ??= []).push(filename);
  }
  for (const ids of Object.values(cpp)) ids.sort((a, b) => a - b);
  for (const files of Object.values(other)) files.sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
  index.problems = { ...cpp };
  if (Object.keys(other).length) index.otherSubmissions = { ...other };
  return index;
}

if (typeof module !== 'undefined') module.exports = buildGithubIndex;
