/**
 * Parse conventional commit messages into structured data.
 *
 * Supports: type(scope): description
 * Also handles non-conventional commits gracefully.
 */

const CONVENTIONAL_RE = /^(\w+)(?:\(([^)]+)\))?(!)?:\s*(.+)$/;

const TYPE_MAP = {
  feat: { label: '✨ Features', bump: 'minor' },
  fix: { label: '🐛 Bug Fixes', bump: 'patch' },
  perf: { label: '⚡ Performance', bump: 'patch' },
  refactor: { label: '♻️ Refactoring', bump: 'patch' },
  docs: { label: '📚 Documentation', bump: 'patch' },
  style: { label: '💄 Styling', bump: 'patch' },
  test: { label: '✅ Tests', bump: 'patch' },
  build: { label: '📦 Build', bump: 'patch' },
  ci: { label: '🔧 CI', bump: 'patch' },
  chore: { label: '🏠 Chores', bump: 'patch' },
  revert: { label: '⏪ Reverts', bump: 'patch' },
};

function parseCommit(commit) {
  const match = commit.subject.match(CONVENTIONAL_RE);
  if (match) {
    const [, type, scope, breaking, description] = match;
    const typeInfo = TYPE_MAP[type.toLowerCase()] || { label: '📝 Other', bump: 'patch' };
    return {
      ...commit,
      type: type.toLowerCase(),
      scope: scope || null,
      description,
      breaking: !!breaking || /BREAKING[ -]CHANGE/i.test(commit.body),
      group: typeInfo.label,
      bump: !!breaking || /BREAKING[ -]CHANGE/i.test(commit.body) ? 'major' : typeInfo.bump,
    };
  }

  // Non-conventional: put in "Other"
  return {
    ...commit,
    type: 'other',
    scope: null,
    description: commit.subject,
    breaking: false,
    group: '📝 Other Changes',
    bump: 'patch',
  };
}

function groupCommits(commits) {
  const parsed = commits.map(parseCommit);
  const groups = {};
  for (const c of parsed) {
    if (!groups[c.group]) groups[c.group] = [];
    groups[c.group].push(c);
  }
  return { parsed, groups };
}

function suggestBump(parsed) {
  if (parsed.some(c => c.breaking)) return 'major';
  if (parsed.some(c => c.bump === 'minor')) return 'minor';
  return 'patch';
}

module.exports = { parseCommit, groupCommits, suggestBump, TYPE_MAP };
