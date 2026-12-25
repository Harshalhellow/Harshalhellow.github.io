// Public portfolio facts only. Both the browser demo and the tests use this data.
const portfolio = {
  github: typeof module !== 'undefined' ? require('./github') : githubGuide,
  name: 'Harshal Mishra',
  location: 'Adelaide, Australia',
  intro: 'Harshal Mishra is a software developer and machine learning researcher based in Adelaide, Australia. He shipped features for C3L’s teaching platform and researched medical imaging at Adelaide University.',
  education: 'Harshal completed a Bachelor of Computer Science (Advanced) at the University of Adelaide in 2025. His 2026 Honours research at Adelaide University focuses on machine learning and AI.',
  experience: 'Harshal worked at C3L as an Assistant Researcher and Software Developer in 2025–2026. He completed 10+ tickets for new features and production fixes across several Chatmate releases.',
  interests: 'Harshal is open to graduate roles in software engineering and applied AI. Contact him directly to discuss timing.',
  skills: {
    Languages: ['Python', 'C++', 'JavaScript', 'SQL'],
    'C++ practice': ['data structures and algorithms', 'object-oriented programming', 'unit tests'],
    Web: ['Django', 'Vue.js', 'Node.js', 'Express.js', 'MySQL'],
    'Machine learning': ['PyTorch', 'scikit-learn', 'LightGBM', 'OpenCV'],
    'Data and experiments': ['Databricks', 'PySpark', 'Pandas', 'NumPy', 'MLflow']
  },
  links: {
    Portfolio: 'https://harshalhellow.github.io/',
    Projects: 'https://harshalhellow.github.io/projects.html',
    Résumé: 'https://harshalhellow.github.io/resume.html',
    Contact: 'https://harshalhellow.github.io/#contact',
    GitHub: 'https://github.com/Harshalhellow',
    LinkedIn: 'https://www.linkedin.com/in/harshal-mishra-507b77187/'
  },
  projects: [
    {
      id: 'chatmate',
      title: 'C3L Chatmate',
      category: 'Web development',
      summary: 'Harshal completed 10+ tickets for C3L’s AI teaching platform, including controls for attachments, word limits and task complexity.',
      details: 'He fixed a workflow that took administrators back to the first page after editing a record. They could return to the same page with their filters intact.',
      role: 'As an Assistant Researcher and Software Developer at C3L, Harshal worked on the JavaScript interface, Django backend and database migrations. He made activity settings persist across edits.',
      tech: ['Python', 'Django', 'JavaScript', 'relational databases'],
      aliases: ['c3l', 'chatmate', 'chat mate', 'edtech', 'teaching platform', 'educational platform', 'attachments', 'pagination', 'word limits'],
      url: 'https://harshalhellow.github.io/#chatmate'
    },
    {
      id: 'ask',
      title: 'Ask Harshal',
      category: 'Web development',
      summary: 'Harshal built a portfolio assistant that answers questions about his work, understands follow-ups and links to projects and C++ examples from his public GitHub repositories.',
      details: 'GPT‑OSS 20B runs on Cloudflare Workers AI. When the daily AI allowance runs out, JavaScript matches questions to prepared portfolio facts and a snapshot of Harshal’s public GitHub work in your browser. You can also choose quick answers at any time.',
      prototype: 'The separate Python version uses OpenAI’s Responses API and runs independently of this site.',
      role: 'Harshal built the chat interface and local answer matching. He connected a Cloudflare Worker to GPT‑OSS and added request validation, rate limiting and a fallback for AI outages.',
      tech: ['JavaScript', 'HTML', 'CSS', 'Cloudflare Workers AI', 'GPT‑OSS 20B'],
      aliases: ['gpt', 'chatgpt', 'chatbot', 'chat bot', 'this demo', 'this chat', 'this assistant', 'portfolio assistant', 'openai', 'responses api', 'llm', 'cloudflare'],
      url: 'https://harshalhellow.github.io/projects.html#ask',
      code: 'https://github.com/Harshalhellow/Harshalhellow.github.io/tree/main/ask'
    },
    {
      id: 'rail',
      title: 'Rail Break Prediction',
      category: 'Machine learning',
      summary: 'Harshal built Databricks pipelines for a nine-person team using sensor and historical data to identify rail sections at risk of breaking.',
      details: 'The team handled class imbalance, tracked experiments with MLflow and used SHAP and Integrated Gradients to examine which features influenced predictions.',
      role: 'Harshal built the Databricks pipelines for data preparation, feature engineering and selection, model training and leaderboard submissions. He worked in a nine-person Agile team.',
      tech: ['Python', 'SQL', 'Databricks', 'PySpark', 'Pandas', 'scikit-learn', 'LightGBM', 'MLflow', 'SHAP', 'Integrated Gradients'],
      aliases: ['rail', 'railway', 'railroad', 'railbreak', 'rail breaks', 'train tracks', 'sensor', 'agile', 'shap'],
      url: 'https://harshalhellow.github.io/projects.html#rail'
    },
    {
      id: 'imaging',
      title: 'AI for colon cancer staging',
      category: 'Machine learning',
      summary: 'Harshal’s Honours thesis examined whether CT scans could predict if colon cancer had spread to nearby lymph nodes before surgery.',
      details: 'He reviewed 18 studies and compared two ResNet-50 models with a Swin UNETR model. On scans from 409 patients at a second hospital, all three performed close to chance. The full 38-page thesis is available as a PDF.',
      results: 'On the 409 patients in the external test cohort, the two ResNet-50 models had AUROCs of 0.506 and 0.494. The Swin UNETR model scored 0.509. All three results were close to chance.',
      role: 'For his Adelaide University Honours thesis, Harshal reviewed the literature, compared three CT models and evaluated them on scans from an independent hospital.',
      tech: ['Python', 'PyTorch', 'ResNet-50', 'Swin UNETR', 'CT imaging'],
      aliases: ['medical', 'imaging', 'cancer', 'colorectal', 'colon', 'lymph', 'ct', 'staging', 'metastasis', 'healthcare', 'honours project', 'honors project', 'honours pdf', 'honors pdf', 'thesis', 'swin', 'resnet'],
      paper: { label: 'Read the Honours thesis (PDF)', path: 'thesis.pdf' },
      url: 'https://harshalhellow.github.io/projects.html#imaging'
    },
    {
      id: 'showdown',
      title: 'Pokémon Showdown AI',
      category: 'Game AI',
      summary: 'Harshal built RandSearchr9, a Python bot you can challenge on Pokémon Showdown from the portfolio.',
      details: 'The bot estimates the opponent’s team and simulates possible turns to choose between attacks and switches.',
      instructions: 'Open Battle the bot and select Play here. Choose a guest name in the embedded Pokémon Showdown client, select [Gen 9] Random Battle and challenge RandSearchr9 when the bot is ready.',
      role: 'Harshal implemented the battle agent, tested forced switches and disabled moves, and embedded the Showdown challenge on this site.',
      tech: ['Python', 'asyncio', 'WebSockets'],
      aliases: ['pokemon', 'showdown', 'battle', 'heuristic', 'battle bot', 'randsearchr9', 'poke'],
      demo: { label: 'Battle the bot', path: 'battle.html' },
      url: 'https://harshalhellow.github.io/projects.html#showdown',
      code: 'https://github.com/Harshalhellow/pokemon-showdown-aibestai-'
    },
    {
      id: 'volunteers',
      title: 'Volunteer platform',
      category: 'Web development',
      summary: 'Harshal helped build a community website where volunteers find groups and organisers publish events and updates.',
      details: 'The original Vue.js dashboard calls an Express API that stores memberships, posts and notification preferences in MySQL. Good Hands lets visitors explore sample Adelaide groups, RSVP to events and organise activities. Changes stay in the browser.',
      role: 'Harshal worked with a team on sign-in, event management and the responsive Vue.js dashboard.',
      tech: ['Vue.js', 'JavaScript', 'Node.js', 'Express.js', 'MySQL', 'CSS', 'Google Sign-In'],
      aliases: ['volunteer', 'volunteers', 'volunteering', 'community', 'voluntary', 'events', 'google sign in', 'rsvp', 'good hands'],
      demo: { label: 'Visit Good Hands', path: 'volunteer.html' },
      url: 'https://harshalhellow.github.io/projects.html#volunteers',
      code: 'https://github.com/Harshalhellow/VolunteeringWebsite'
    },
    {
      id: 'sadtalker',
      title: 'SadTalker facial animation',
      category: 'Machine learning',
      summary: 'Harshal fine-tuned SadTalker and compared its facial animations with those from the original model.',
      details: 'In his comparison of one recorded monologue, the pretrained model showed a wider range of expressions and better lip sync. The retrained model stayed mostly neutral.',
      role: 'Harshal prepared facial landmarks and audio features, adjusted training settings and debugged GPU execution in Google Colab.',
      tech: ['Python', 'PyTorch', 'OpenCV', 'NumPy', 'Librosa', 'Google Colab', 'CUDA'],
      aliases: ['sadtalker', 'sad talker', 'facial', 'animation', 'audio', 'face', 'cuda'],
      url: 'https://harshalhellow.github.io/projects.html#sadtalker',
      code: 'https://github.com/Harshalhellow/Sadtalker-project'
    },
    {
      id: 'farming',
      title: 'Farming simulator',
      category: 'Game development',
      summary: 'Harshal built a 2D farming game in C++ where players plant, harvest and sell crops.',
      details: 'A separate thread runs the game clock. The harvest logic checks elapsed days to decide when crops are ready. Market garden adapts the planting and trading mechanics for the browser.',
      role: 'Harshal designed the game objects and implemented event-driven planting, harvesting and trading.',
      tech: ['C++', 'SFML', 'multithreading'],
      aliases: ['farm', 'farming', 'crops', 'harvest', 'sfml', '2d game', 'market garden'],
      demo: { label: 'Play Market garden', path: 'games.html#farming' },
      url: 'https://harshalhellow.github.io/projects.html#farming',
      code: 'https://github.com/Harshalhellow/Farming-Simulator-Game-'
    },
    {
      id: '2048',
      title: '2048 genetic algorithm',
      category: 'Game AI',
      summary: 'Harshal built a genetic algorithm that trains bots to choose moves in 2048.',
      results: 'In the example with seed 42, the initial and final leaders reached 2048 in 24 and 28 of the same 32 unseen games, respectively. Their average scores were 35,665 and 40,457 points (+13.4%). Other runs can score higher or lower.',
      details: 'Selection, crossover and mutation adjust seven weights across 32 players over 20 generations. With four or fewer empty cells, each bot considers every possible new 2 or 4 and weighs its best replies by how likely each spawn is. The trainer tests both leaders on 32 separate games.',
      role: 'Harshal extended a move evaluator into a genetic algorithm. The browser trainer runs the C++ board engine through WebAssembly and uses JavaScript for lookahead and evolution.',
      tech: ['C++', 'WebAssembly', 'JavaScript', 'genetic algorithms', 'weighted scoring'],
      aliases: ['2048', 'genetic', 'evolutionary', 'fitness', 'tile', 'tiles', 'train a bot', 'train the bot', 'crossover', 'mutation'],
      demo: { label: 'Train a 2048 bot', path: '2048.html' },
      url: 'https://harshalhellow.github.io/projects.html#2048',
      code: 'https://github.com/Harshalhellow/GenticAlgorithim2048'
    }
  ]
};

if (typeof window !== 'undefined') window.PORTFOLIO = portfolio;
if (typeof module !== 'undefined') module.exports = portfolio;
