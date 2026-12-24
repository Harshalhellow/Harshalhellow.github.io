# Harshal Mishra

[harshalhellow.github.io](https://harshalhellow.github.io/) is the primary portfolio. GitHub Pages serves these static files from the repository root. The [older site](https://github.com/Harshalhellow/harshal.github.io) forwards existing links here.

## Preview

Run `python -m http.server 8000 --bind 127.0.0.1` in this directory and open [the local preview](http://127.0.0.1:8000/). No package installation or build is required for Pages. Run `node --test` with Node 22 or newer to check the demos, local answers and simulated model responses.

## Content

- `index.html` introduces Harshal and lists selected work, experience and skills.
- `projects.html` links to the demos, original code and research. The risk slider uses synthetic scores to illustrate the effect of a classification threshold. Keep section IDs in sync with the homepage.
- `battle.html` offers an opt-in Pokémon Showdown challenge against RandSearchr9 and a separate 20-turn robot demo based on the [original scoring rules](https://github.com/Harshalhellow/pokemon-showdown-aibestai-/blob/main/src/agents/heuristic_agent.py). The robot demo runs entirely in the browser. The official Showdown client loads only when a visitor chooses to play.
- The Showdown section’s `data-bot-base` holds the public HTTPS origin of the bot service. The portfolio checks [the bot’s status](https://randsearchr9.onrender.com/status) for readiness and opens the official challenge form. Local previews and an empty origin allow manual challenges without checking availability. Keep the bot password in the host’s environment only.
- `games.html` includes Market garden and Crop slide. These JavaScript adaptations explore the C++ farming game and move evaluator.
- `2048.html` runs the [genetic trainer](https://github.com/Harshalhellow/GenticAlgorithim2048) in a Web Worker. To update it, follow the C++ repository’s WebAssembly build instructions, copy `trainer.wasm` into `learn/`, run `node learn/generate.mjs` for a new seed 42 example, then run `node --test`. The graph uses six training games per candidate. The before and after scores use 32 separate games.
- `volunteer.html` uses fictional groups. Memberships, RSVPs and new events live only in the current page. There is no account or shared database.
- `ask.html` runs Ask Harshal. Update public facts in `ask/portfolio.js` alongside project or résumé edits and redeploy the Worker to refresh the model’s context.
- `writings.html` links to the two original university papers.
- `resume.html` is the editable résumé. To refresh `resume.pdf`, print that page from Chrome on A4 at 100% with headers and footers off. Check it fits on one page and refresh the legacy download as well.

The pages share `styles.css`, `nav.js` and local assets. The font is [DM Sans](https://github.com/googlefonts/dm-fonts), distributed under the [SIL Open Font License](assets/OFL.txt). The mobile navigation also works without JavaScript.

## Ask Harshal

The published site uses GPT‑OSS through the Worker below. Quick answers from `ask/answers.js` work without a model. The browser supplies links from the portfolio and public GitHub snapshot. The site keeps conversation history in page memory only. Switching modes starts a fresh conversation.

On a preview origin or with an empty `data-chat-endpoint` in `ask.html`, questions stay in the browser. The [Prompt API](https://developer.chrome.com/docs/ai/prompt-api) can use an on-device model on supported devices. If a download is needed, visitors must choose it.

### Refreshing the GitHub snapshot

Run `node scripts/update-github.mjs` with Node 22.19+ to regenerate `ask/github-index.js`. It reads the public repositories owned by Harshalhellow and the C++ submission paths in the NeetCode repository. It needs no token. Visitors’ questions never go to GitHub.

Review the diff before publishing. Update the project or branch notes in `ask/portfolio.js` and `ask/github.js` where needed. For a new NeetCode problem, read the submission and add its folder name, submission number and a short explanation to the appropriate group in `ask/neetcode.js`. An unreviewed problem still links to its code. Multiple submissions may belong to one problem, and the files alone do not establish acceptance.

Run `node --test`, redeploy the Worker and publish the updated Pages files together. Check “What skills does Harshal’s GitHub show?” and “How did he approach Sliding Window Maximum?” in both chat modes. Both models receive a compact list of topics and problems plus relevant reviewed examples selected from the conversation.

### Deploying the GPT‑OSS endpoint

GitHub Pages continues to host the site. The optional Cloudflare Worker uses [GPT‑OSS 20B](https://developers.cloudflare.com/workers-ai/models/gpt-oss-20b/) through the AI binding. It needs no OpenAI key. Keep the account on **Workers Free** to avoid paid overages. Cloudflare currently allows [10,000 neurons a day](https://developers.cloudflare.com/workers-ai/platform/pricing/) across the account, with reset at 00:00 UTC. The [per-location rate limiter](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/) slows repeated requests. It is approximate, and the endpoint is public. Origin checks alone cannot prevent quota abuse.

1. Check the target account’s Workers plan in the [Cloudflare dashboard](https://dash.cloudflare.com/). Use a free account with an available workers.dev subdomain. Keep credentials out of Git and the site.
2. With Node 22.19+ and npm, run `npx wrangler@4 login --device --scopes account:read user:read workers_scripts:write ai:write`, then `npx wrangler@4 whoami` to confirm the selected account.
3. Check the bundle with `npx wrangler@4 deploy --config _worker/wrangler.jsonc --dry-run`. Then run the same command without `--dry-run` to publish the Worker.
4. Append `/api/chat` to the printed HTTPS Worker URL, put that URL in `data-chat-endpoint` and publish the updated `ask.html`. Only the published portfolio origin is allowed by the Worker. Check for a GPT‑OSS answer to a project question and a follow-up on the live page.

In hosted mode, the page discloses that the current question and up to two prior exchanges go to Cloudflare. Switching to quick answers clears the model context and keeps new questions local. On timeout, quota exhaustion or an invalid response the page labels its local answer. To turn off hosted requests, clear `data-chat-endpoint` and republish. Disable the Worker in Cloudflare to stop direct access as well.
