const { getCommits, getTags, getLatestTag } = require('./git');
const { groupCommits, suggestBump } = require('./parser');
const { render, renderJSON } = require('./renderer');

/**
 * Generate a changelog.
 *
 * @param {object} opts
 * @param {string} [opts.from]      - Start ref (tag or commit)
 * @param {string} [opts.to]        - End ref (default: HEAD)
 * @param {string} [opts.version]   - Version string for the heading
 * @param {string} [opts.repoUrl]   - GitHub/GitLab repo URL for commit links
 * @param {string} [opts.template]  - Path to custom template (PRO)
 * @param {string} [opts.format]    - Output format: "markdown" | "json"
 * @param {string} [opts.cwd]       - Repository path
 * @param {boolean} [opts.all]      - Generate full changelog from all tags
 * @returns {string}
 */
function generateChangelog(opts = {}) {
  const { cwd = process.cwd(), format = 'markdown', all = false } = opts;

  if (all) {
    return generateFullChangelog(opts);
  }

  const from = opts.from || getLatestTag({ cwd });
  const commits = getCommits({ from, to: opts.to, cwd });

  if (commits.length === 0) {
    return format === 'json' ? '{"sections":[]}' : '> No changes found.\n';
  }

  const { parsed, groups } = groupCommits(commits);
  const bump = suggestBump(parsed);
  const date = new Date().toISOString().split('T')[0];

  const renderOpts = {
    version: opts.version || `Unreleased (suggested: ${bump})`,
    date,
    repoUrl: opts.repoUrl,
    template: opts.template,
  };

  return format === 'json' ? renderJSON(groups, renderOpts) : render(groups, renderOpts);
}

function generateFullChangelog(opts = {}) {
  const { cwd = process.cwd(), format = 'markdown' } = opts;
  const tags = getTags({ cwd });
  const sections = [];

  // Unreleased (HEAD to latest tag)
  if (tags.length > 0) {
    const unreleased = getCommits({ from: tags[0].tag, to: 'HEAD', cwd });
    if (unreleased.length > 0) {
      const { groups } = groupCommits(unreleased);
      sections.push(render(groups, { version: 'Unreleased', repoUrl: opts.repoUrl }));
    }
  }

  // Tag to tag
  for (let i = 0; i < tags.length; i++) {
    const from = i + 1 < tags.length ? tags[i + 1].tag : null;
    const to = tags[i].tag;
    const commits = getCommits({ from, to, cwd });
    if (commits.length === 0) continue;
    const { groups } = groupCommits(commits);
    const date = tags[i].date?.split(' ')[0];
    sections.push(render(groups, { version: to, date, repoUrl: opts.repoUrl }));
  }

  // No tags at all
  if (tags.length === 0) {
    const commits = getCommits({ cwd });
    if (commits.length === 0) return '> No changes found.\n';
    const { groups } = groupCommits(commits);
    sections.push(render(groups, { version: 'Unreleased', repoUrl: opts.repoUrl }));
  }

  const header = '# Changelog\n\nAll notable changes to this project will be documented in this file.\n\n';
  return header + sections.join('\n---\n\n');
}

module.exports = { generateChangelog };
