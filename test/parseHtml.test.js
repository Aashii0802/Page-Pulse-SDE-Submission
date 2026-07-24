'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { parseHtml } = require('../lib/parseHtml');

test('parseHtml — happy path: well-formed page', () => {
  const html = `
    <html>
      <head>
        <title>Page Pulse Demo</title>
        <meta name="description" content="A demo page for testing.">
      </head>
      <body>
        <h1>Welcome</h1>
        <img src="a.jpg" alt="A photo">
        <img src="b.jpg" alt="">
        <img src="c.jpg">
        <p>This is a short paragraph with seven words.</p>
      </body>
    </html>
  `;

  const result = parseHtml(html);

  assert.equal(result.title, 'Page Pulse Demo');
  assert.equal(result.metaDescription, 'A demo page for testing.');
  assert.equal(result.h1Count, 1);
  assert.equal(result.imagesTotal, 3);
  assert.equal(result.imagesMissingAlt, 2); // one empty alt, one missing entirely
  // Word count is a whole-page approximation (title + heading + body text),
  // matching the brief's "approximate word count" — not just <body> prose.
  assert.equal(result.wordCount, 12);
});

test('parseHtml — failure case: empty/blank body', () => {
  const result = parseHtml('');

  assert.equal(result.title, null);
  assert.equal(result.metaDescription, null);
  assert.equal(result.h1Count, 0);
  assert.equal(result.imagesTotal, 0);
  assert.equal(result.imagesMissingAlt, 0);
  assert.equal(result.wordCount, 0);
});

test('parseHtml — failure case: malformed markup with no head/meta/h1, script noise', () => {
  const html = `
    <div>
      <script>var trackerWordCount = "this should not be counted";</script>
      <style>.hidden { display: none; }</style>
      <h2>Not an H1</h2>
      <p>Real visible text here.</p>
    </div>
  `;

  const result = parseHtml(html);

  assert.equal(result.title, null);
  assert.equal(result.metaDescription, null);
  assert.equal(result.h1Count, 0);
  // Script/style content is excluded; "Not an H1" + the paragraph remain.
  assert.equal(result.wordCount, 7);
});

test('parseHtml — multiple H1s and mixed quote styles on alt attributes', () => {
  const html = `
    <h1>First</h1>
    <h1>Second</h1>
    <img src='x.jpg' alt='no quotes issue'>
    <img src="y.jpg" alt=unquoted>
  `;
  const result = parseHtml(html);

  assert.equal(result.h1Count, 2);
  assert.equal(result.imagesMissingAlt, 0);
});
