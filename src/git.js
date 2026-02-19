const { execSync } = require('child_process');

/**
 * Parse a git log into structured commits.
 * @param {object} opts
 * @param {string} [opts.from] - Start ref (exclusive)
 * @param {string} [opts.to]   - End ref (inclusive, default HEAD)
 * @param {string} [opts.cwd]  - Repo path
 * @returns {Array<{hash:string, date:string, author:string, subject:string, body:string}>}
 */
function getCommits({ from, to = 'HEAD', cwd = process.cwd() } = {}) {
  const SEP = '---AUTOCHANGELOG---';
  const FIELD = '|||';
  const range = from ? `${from}..${to}` : to;
  const format = [`%H`, `%ai`, `%an`, `%s`, `%b`].join(FIELD);

  let cmd = `git log ${range} --pretty=format:"${format}${SEP}" --no-merges`;
  let raw;
  try {
    raw = execSync(cmd, { cwd, encoding: 'utf8', maxBuffer: 50 * 1024 * 1024 });
  } catch (e) {
    // If `from` doesn't exist, fall back to full log
    if (from) {
      cmd = `git log ${to} --pretty=format:"${format}${SEP}" --no-merges`;
      raw = execSync(cmd, { cwd, encoding: 'utf8', maxBuffer: 50 * 1024 * 1024 });
    } else {
      throw e;
    }
  }

  return raw
    .split(SEP)
    .map(chunk => chunk.trim())
    .filter(Boolean)
    .map(chunk => {
      const [hash, date, author, subject, ...bodyParts] = chunk.split(FIELD);
      return { hash, date: date?.trim(), author, subject, body: bodyParts.join(FIELD).trim() };
    });
}

/**
 * Get tags sorted by date (newest first).
 */
function getTags({ cwd = process.cwd() } = {}) {
  try {
    const raw = execSync(
      `git tag --sort=-creatordate --format='%(refname:short)|||%(creatordate:iso)'`,
      { cwd, encoding: 'utf8' }
    );
    return raw
      .trim()
      .split('\n')
      .filter(Boolean)
      .map(line => {
        const [tag, date] = line.split('|||');
        return { tag: tag.trim(), date: date?.trim() };
      });
  } catch {
    return [];
  }
}

/**
 * Get the latest tag.
 */
function getLatestTag({ cwd = process.cwd() } = {}) {
  try {
    return execSync('git describe --tags --abbrev=0', { cwd, encoding: 'utf8' }).trim();
  } catch {
    return null;
  }
}

module.exports = { getCommits, getTags, getLatestTag };
