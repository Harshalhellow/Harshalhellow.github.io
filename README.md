# Harshal Mishra

[harshalhellow.github.io](https://harshalhellow.github.io/) is the primary portfolio. GitHub Pages serves these static files from the repository root. The [older site](https://github.com/Harshalhellow/harshal.github.io) forwards existing links here.

## Preview

Run `python -m http.server 8000` in this directory and open [localhost:8000](http://localhost:8000/). No package installation or build is required.

## Content

- `index.html` introduces Harshal and lists selected work, experience and skills.
- `projects.html` links the portfolio entries to their code or research. Keep the section IDs in sync with the homepage.
- `ask.html` runs the Ask Harshal demo. Update the public facts in `ask/portfolio.js` alongside project or résumé edits. Questions are matched locally by `ask/answers.js` and stay in the browser. The optional GPT server is separate from this site.
- `writings.html` links to the two original university papers.
- `resume.html` is the editable résumé. To refresh `resume.pdf`, print that page from Chrome on A4 at 100% with headers and footers off. Check it fits on one page and refresh the legacy download as well.

The pages share `styles.css`, `nav.js` and local assets. The font is [DM Sans](https://github.com/googlefonts/dm-fonts), distributed under the [SIL Open Font License](assets/OFL.txt). The mobile navigation also works without JavaScript.

Run `node --test tests/answers.test.js` to check common questions, project links, follow-ups and unsupported requests.
