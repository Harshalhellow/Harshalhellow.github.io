// Public portfolio facts only. Both the browser demo and the tests use this data.
const portfolio = {
  github: typeof module !== 'undefined' ? require('./github') : githubGuide,
  name: 'Harshal Mishra',
  location: 'Adelaide, Australia',
  intro: 'Harshal Mishra is a software developer and machine learning researcher based in Adelaide, Australia. He shipped features for C3L’s teaching platform and studies medical imaging at Adelaide University.',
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
      details: 'The team handled class imbalance, tracked experiments with MLflow and used SHAP and Integrated Gradients to examine which features influenced predictions. A separate slider uses fictional data to illustrate false alarms and missed breaks.',
      role: 'Harshal built the Databricks pipelines for data preparation, feature engineering and selection, model training and leaderboard submissions. He worked in a nine-person Agile team.',
      tech: ['Python', 'SQL', 'Databricks', 'PySpark', 'Pandas', 'scikit-learn', 'LightGBM', 'MLflow', 'SHAP', 'Integrated Gradients'],
      aliases: ['rail', 'railway', 'railroad', 'railbreak', 'rail breaks', 'train tracks', 'sensor', 'agile', 'shap', 'threshold', 'false alarms'],
      demo: { label: 'Try the risk threshold', path: 'projects.html#rail-demo' },
      url: 'https://harshalhellow.github.io/projects.html#rail'
    },
    {
      id: 'imaging',
      title: 'AI for colon cancer staging',
      category: 'Machine learning',
      summary: 'Harshal’s Honours research investigates whether CT scans can help predict if colon cancer has spread to nearby lymph nodes before surgery.',
      details: 'He is exploring how a model trained on one patient group performs on scans from a separate group. The project is research in progress.',
      role: 'As an Honours researcher at Adelaide University, Harshal is studying Swin Transformers in PyTorch and how to validate predictions on an independent patient cohort.',
      tech: ['Python', 'PyTorch', 'Swin Transformer', 'CT imaging'],
      aliases: ['medical', 'imaging', 'cancer', 'colorectal', 'colon', 'lymph', 'ct', 'staging', 'metastasis', 'healthcare', 'honours project', 'honors project', 'thesis', 'swin'],
      url: 'https://harshalhellow.github.io/projects.html#imaging'
    },
    {
      id: 'showdown',
      title: 'Pokémon Showdown AI',
      category: 'Game AI',
      summary: 'Harshal built a Python agent that ranks legal moves and switches in Pokémon battles.',
      details: 'The agent scores options using type matchups, move power, health and entry hazards. It logs alternatives and its reasoning in JSONL. The browser demo adapts its scoring rules to a short robot battle.',
      role: 'Harshal implemented the scoring rules and tested edge cases such as forced switches and disabled moves.',
      tech: ['Python', 'asyncio', 'WebSockets', 'JSONL'],
      aliases: ['pokemon', 'showdown', 'battle', 'heuristic', 'battle bot', 'robot', 'poke'],
      demo: { label: 'Battle the bot', path: 'battle.html' },
      url: 'https://harshalhellow.github.io/projects.html#showdown',
      code: 'https://github.com/Harshalhellow/pokemon-showdown-aibestai-/blob/main/src/agents/heuristic_agent.py'
    },
    {
      id: 'volunteers',
      title: 'Volunteer platform',
      category: 'Web development',
      summary: 'Harshal helped build a community website where volunteers find groups and organisers publish events and updates.',
      details: 'The Vue.js dashboard calls an Express API that stores memberships, posts and notification preferences in MySQL. The browser preview lets visitors join a fictional group, RSVP or create an event without an account.',
      role: 'Harshal worked with a team on sign-in, event management and the responsive Vue.js dashboard.',
      tech: ['Vue.js', 'JavaScript', 'Node.js', 'Express.js', 'MySQL', 'CSS', 'Google Sign-In'],
      aliases: ['volunteer', 'volunteers', 'volunteering', 'community', 'voluntary', 'events', 'google sign in', 'rsvp'],
      demo: { label: 'Try the volunteer platform', path: 'volunteer.html' },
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
      aliases: ['farm', 'farming', 'simulator', 'crops', 'harvest', 'sfml', '2d game', 'market garden'],
      demo: { label: 'Play Market garden', path: 'games.html#farming' },
      url: 'https://harshalhellow.github.io/projects.html#farming',
      code: 'https://github.com/Harshalhellow/Farming-Simulator-Game-'
    },
    {
      id: '2048',
      title: '2048 genetic algorithm',
      category: 'Game AI',
      summary: 'Harshal built a genetic algorithm that trains a C++ player to choose moves in 2048.',
      results: 'For one example run with seed 42, the generation 0 and generation 20 leaders averaged 14,283 and 15,795 points respectively on the same 32 unseen games (+10.6%). Other runs can score higher or lower. The project reports no all-time record or win rate.',
      details: 'A population of 32 players evolves over 20 generations. Selection, crossover and mutation adjust seven weights for scoring possible moves. The trainer compares leaders on 32 games excluded from training. Crop slide is a separate puzzle with fixed position weights.',
      role: 'Harshal extended a move evaluator into a genetic algorithm and made the C++ trainer run in the browser through WebAssembly.',
      tech: ['C++', 'WebAssembly', 'JavaScript', 'genetic algorithms', 'weighted scoring'],
      aliases: ['2048', 'genetic', 'evolutionary', 'fitness', 'tile', 'tiles', 'crop slide', 'train a bot', 'train the bot', 'crossover', 'mutation'],
      demo: { label: 'Train a 2048 bot', path: '2048.html' },
      puzzle: { label: 'Play Crop slide', path: 'games.html#tiles' },
      url: 'https://harshalhellow.github.io/projects.html#2048',
      code: 'https://github.com/Harshalhellow/GenticAlgorithim2048'
    }
  ]
};

if (typeof window !== 'undefined') window.PORTFOLIO = portfolio;
if (typeof module !== 'undefined') module.exports = portfolio;
