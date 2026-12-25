const { test } = require('node:test');
const assert = require('node:assert/strict');
const { existsSync, readFileSync, readdirSync } = require('node:fs');
const { join } = require('node:path');
const portfolio = require('../ask/portfolio');

const root = join(__dirname, '..');
const site = new URL(portfolio.links.Portfolio);

test('all local pages, assets, fragments and chat demo links resolve', () => {
  function check(from, link) {
    const url = new URL(link, new URL(from, site));
    if (url.origin !== site.origin) return;
    const path = decodeURIComponent(url.pathname.slice(1)) || 'index.html';
    const file = join(root, path);
    assert.ok(existsSync(file), from + ' links to missing ' + path);
    if (url.hash) {
      const id = decodeURIComponent(url.hash.slice(1));
      assert.ok(readFileSync(file, 'utf8').includes('id="' + id + '"'), from + ' links to missing ' + link);
    }
  }
  for (const page of readdirSync(root).filter(name => name.endsWith('.html'))) {
    const html = readFileSync(join(root, page), 'utf8');
    for (const match of html.matchAll(/(?:src|href)="([^"]+)"/g)) check(page, match[1]);
  }
  for (const project of portfolio.projects) {
    check('ask.html', project.url);
    if (project.demo) check('ask.html', project.demo.path);
    if (project.paper) check('ask.html', project.paper.path);
  }
});

test('research pages link directly to the thesis with a download on the writing page', () => {
  for (const page of ['index.html', 'projects.html', 'writings.html', 'resume.html']) {
    const html = readFileSync(join(root, page), 'utf8');
    assert.match(html, /href="(?:https:\/\/harshalhellow\.github\.io\/)?thesis\.pdf"/, page);
    if (page === 'writings.html') assert.match(html, /href="thesis\.pdf" download=/);
  }
  assert.equal(readFileSync(join(root, 'thesis.pdf')).subarray(0, 5).toString(), '%PDF-');
});
