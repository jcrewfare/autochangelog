const fs = require('fs');
const path = require('path');

/**
 * Render changelog from grouped commits.
 */
function render(groups, { version, date, repoUrl, template } = {}) {
  if (template) {
    return renderTemplate(template, groups, { version, date, repoUrl });
  }
  return renderDefault(groups, { version, date, repoUrl });
}

function renderDefault(groups, { version, date, repoUrl } = {}) {
  const lines = [];
  const heading = version ? `## ${version}` : '## Unreleased';
  const dateStr = date || new Date().toISOString().split('T')[0];
  lines.push(`${heading} (${dateStr})`);
  lines.push('');

  // Sort groups: Features first, Bug Fixes second, then alphabetical
  const priority = ['✨ Features', '🐛 Bug Fixes', '⚡ Performance'];
  const sorted = Object.keys(groups).sort((a, b) => {
    const ai = priority.indexOf(a);
    const bi = priority.indexOf(b);
    if (ai !== -1 && bi !== -1) return ai - bi;
    if (ai !== -1) return -1;
    if (bi !== -1) return 1;
    return a.localeCompare(b);
  });

  for (const group of sorted) {
    const commits = groups[group];
    lines.push(`### ${group}`);
    lines.push('');
    for (const c of commits) {
      const scope = c.scope ? `**${c.scope}:** ` : '';
      const breaking = c.breaking ? '⚠️ **BREAKING:** ' : '';
      const hashLink = repoUrl
        ? `([${c.hash.slice(0, 7)}](${repoUrl}/commit/${c.hash}))`
        : `(${c.hash.slice(0, 7)})`;
      lines.push(`- ${breaking}${scope}${c.description} ${hashLink}`);
    }
    lines.push('');
  }

  return lines.join('\n');
}

function renderTemplate(templatePath, groups, opts) {
  const tpl = fs.readFileSync(templatePath, 'utf8');
  // Simple template engine: {{version}}, {{date}}, {{#groups}}...{{/groups}}
  let out = tpl
    .replace(/\{\{version\}\}/g, opts.version || 'Unreleased')
    .replace(/\{\{date\}\}/g, opts.date || new Date().toISOString().split('T')[0]);

  // Handle {{#groups}} block
  const groupMatch = tpl.match(/\{\{#groups\}\}([\s\S]*?)\{\{\/groups\}\}/);
  if (groupMatch) {
    const block = groupMatch[1];
    let groupContent = '';
    for (const [name, commits] of Object.entries(groups)) {
      let section = block.replace(/\{\{groupName\}\}/g, name);
      const commitMatch = block.match(/\{\{#commits\}\}([\s\S]*?)\{\{\/commits\}\}/);
      if (commitMatch) {
        const cBlock = commitMatch[1];
        const commitLines = commits.map(c =>
          cBlock
            .replace(/\{\{description\}\}/g, c.description)
            .replace(/\{\{scope\}\}/g, c.scope || '')
            .replace(/\{\{hash\}\}/g, c.hash.slice(0, 7))
            .replace(/\{\{author\}\}/g, c.author)
        ).join('');
        section = section.replace(/\{\{#commits\}\}[\s\S]*?\{\{\/commits\}\}/, commitLines);
      }
      groupContent += section;
    }
    out = out.replace(/\{\{#groups\}\}[\s\S]*?\{\{\/groups\}\}/, groupContent);
  }

  return out;
}

/**
 * Render JSON output.
 */
function renderJSON(groups, { version, date } = {}) {
  return JSON.stringify({
    version: version || 'unreleased',
    date: date || new Date().toISOString().split('T')[0],
    sections: Object.entries(groups).map(([name, commits]) => ({
      name,
      commits: commits.map(c => ({
        type: c.type,
        scope: c.scope,
        description: c.description,
        hash: c.hash,
        author: c.author,
        breaking: c.breaking,
      })),
    })),
  }, null, 2);
}

module.exports = { render, renderJSON };
