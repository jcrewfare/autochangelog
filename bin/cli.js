#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { generateChangelog } = require('../src/index');

const args = process.argv.slice(2);
const flags = {};
const positional = [];

for (let i = 0; i < args.length; i++) {
  if (args[i] === '--help' || args[i] === '-h') {
    printHelp();
    process.exit(0);
  }
  if (args[i] === '--version' || args[i] === '-V') {
    const pkg = require('../package.json');
    console.log(pkg.version);
    process.exit(0);
  }
  if (args[i].startsWith('--')) {
    const key = args[i].replace(/^--/, '');
    if (i + 1 < args.length && !args[i + 1].startsWith('--')) {
      flags[key] = args[++i];
    } else {
      flags[key] = true;
    }
  } else {
    positional.push(args[i]);
  }
}

function printHelp() {
  console.log(`
  autochangelog - Generate beautiful changelogs from git history

  Usage:
    autochangelog [options]

  Options:
    --from <ref>       Start from this tag/commit (default: latest tag)
    --to <ref>         End at this ref (default: HEAD)
    --version <ver>    Version string for the heading
    --repo-url <url>   Repository URL for commit links
    --output <file>    Write to file (default: stdout)
    --format <fmt>     Output format: markdown | json (default: markdown)
    --template <file>  Custom template file (Pro feature)
    --all              Generate full changelog from all tags
    --prepend <file>   Prepend to existing changelog file
    -h, --help         Show this help
    -V, --version      Show version

  Examples:
    autochangelog                          # Changes since last tag
    autochangelog --all                    # Full changelog
    autochangelog --from v1.0.0           # Changes since v1.0.0
    autochangelog --output CHANGELOG.md   # Write to file
    autochangelog --all --prepend CHANGELOG.md  # Update existing file
    autochangelog --format json           # JSON output
    autochangelog --repo-url https://github.com/user/repo

  Free features:
    ✅ Conventional Commits parsing
    ✅ Grouped output (features, fixes, etc.)
    ✅ Commit links with --repo-url
    ✅ JSON output
    ✅ Full changelog with --all

  Pro features ($5 one-time):
    ⭐ Custom templates (--template)
    ⭐ Slack/Discord webhook integration
    ⭐ JIRA/Linear ticket linking
    ⭐ Priority support
`);
}

// Validate pro features
const PRO_KEY = process.env.AUTOCHANGELOG_PRO;

if (flags.template && !PRO_KEY) {
  console.error('⭐ Custom templates are a Pro feature.');
  console.error('   Get your Pro key at: https://jcrewfare.gumroad.com/l/autochangelog');
  console.error('   Then: export AUTOCHANGELOG_PRO=your-key');
  process.exit(1);
}

try {
  const changelog = generateChangelog({
    from: flags.from,
    to: flags.to,
    version: flags.version,
    repoUrl: flags['repo-url'],
    format: flags.format,
    template: PRO_KEY ? flags.template : undefined,
    all: flags.all === true,
    cwd: process.cwd(),
  });

  if (flags.output) {
    fs.writeFileSync(flags.output, changelog, 'utf8');
    console.log(`✅ Changelog written to ${flags.output}`);
  } else if (flags.prepend) {
    const existing = fs.existsSync(flags.prepend)
      ? fs.readFileSync(flags.prepend, 'utf8')
      : '';
    // Remove header if it exists in existing
    const body = existing.replace(/^# Changelog\n+.*documented.*\n*/m, '');
    const header = '# Changelog\n\nAll notable changes to this project will be documented in this file.\n\n';
    fs.writeFileSync(flags.prepend, header + changelog + '\n' + body, 'utf8');
    console.log(`✅ Changelog prepended to ${flags.prepend}`);
  } else {
    process.stdout.write(changelog);
  }
} catch (err) {
  console.error(`Error: ${err.message}`);
  process.exit(1);
}
