// GitHub Action entry point
// Uses environment variables and file outputs instead of @actions/core to stay zero-dependency

const fs = require('fs');
const path = require('path');
const { generateChangelog } = require('./index');
const { getCommits, getLatestTag } = require('./git');
const { groupCommits, suggestBump } = require('./parser');

function getInput(name) {
  const val = process.env[`INPUT_${name.replace(/-/g, '_').toUpperCase()}`];
  return val && val.trim() !== '' ? val.trim() : undefined;
}

function setOutput(name, value) {
  const filePath = process.env.GITHUB_OUTPUT;
  if (filePath) {
    fs.appendFileSync(filePath, `${name}=${value}\n`);
  }
  console.log(`::set-output name=${name}::${value}`);
}

try {
  const repoUrl = getInput('repo-url') ||
    (process.env.GITHUB_SERVER_URL && process.env.GITHUB_REPOSITORY
      ? `${process.env.GITHUB_SERVER_URL}/${process.env.GITHUB_REPOSITORY}`
      : undefined);

  const changelog = generateChangelog({
    from: getInput('from'),
    to: getInput('to') || 'HEAD',
    version: getInput('version'),
    repoUrl,
    format: getInput('format') || 'markdown',
    all: getInput('all') === 'true',
  });

  // Set outputs
  setOutput('changelog', changelog.replace(/\n/g, '%0A'));

  // Compute suggested bump
  const from = getInput('from') || getLatestTag();
  const commits = getCommits({ from });
  if (commits.length > 0) {
    const { parsed } = groupCommits(commits);
    setOutput('suggested-bump', suggestBump(parsed));
  }

  // Write file if requested
  const output = getInput('output');
  if (output) {
    fs.writeFileSync(output, changelog, 'utf8');
    console.log(`✅ Changelog written to ${output}`);
  }

  console.log('\n' + changelog);
} catch (err) {
  console.error(`::error::${err.message}`);
  process.exit(1);
}
