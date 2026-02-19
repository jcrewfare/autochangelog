const { parseCommit, groupCommits, suggestBump } = require('../src/parser');

let passed = 0, failed = 0;

function assert(name, condition) {
  if (condition) { passed++; console.log(`  ✅ ${name}`); }
  else { failed++; console.error(`  ❌ ${name}`); }
}

console.log('Parser tests:');

// Test conventional commit parsing
const feat = parseCommit({ hash: 'abc123', date: '2024-01-01', author: 'dev', subject: 'feat(auth): add OAuth support', body: '' });
assert('parses feat type', feat.type === 'feat');
assert('parses scope', feat.scope === 'auth');
assert('parses description', feat.description === 'add OAuth support');
assert('feat = minor bump', feat.bump === 'minor');

const fix = parseCommit({ hash: 'def456', date: '2024-01-01', author: 'dev', subject: 'fix: resolve crash on startup', body: '' });
assert('parses fix type', fix.type === 'fix');
assert('fix = patch bump', fix.bump === 'patch');

const breaking = parseCommit({ hash: 'ghi789', date: '2024-01-01', author: 'dev', subject: 'feat!: remove old API', body: '' });
assert('parses breaking !', breaking.breaking === true);
assert('breaking = major bump', breaking.bump === 'major');

const bodyBreaking = parseCommit({ hash: 'jkl012', date: '2024-01-01', author: 'dev', subject: 'feat: new thing', body: 'BREAKING CHANGE: old thing removed' });
assert('parses BREAKING CHANGE in body', bodyBreaking.breaking === true);

const nonConventional = parseCommit({ hash: 'mno345', date: '2024-01-01', author: 'dev', subject: 'update readme', body: '' });
assert('handles non-conventional', nonConventional.type === 'other');
assert('uses subject as description', nonConventional.description === 'update readme');

console.log('\nGrouping tests:');
const { parsed, groups } = groupCommits([
  { hash: 'a', date: '', author: '', subject: 'feat: one', body: '' },
  { hash: 'b', date: '', author: '', subject: 'feat: two', body: '' },
  { hash: 'c', date: '', author: '', subject: 'fix: three', body: '' },
]);
assert('groups features together', groups['✨ Features']?.length === 2);
assert('groups fixes', groups['🐛 Bug Fixes']?.length === 1);
assert('suggests minor bump', suggestBump(parsed) === 'minor');

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
