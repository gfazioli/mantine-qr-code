import chalk from 'chalk';
import fs from 'fs-extra';
import signale from 'signale';
import { simpleGit } from 'simple-git';
import { getNextVersion, VersionIncrement, VersionStage } from 'version-next';
import yargs from 'yargs';
import { hideBin } from 'yargs/helpers';
import { $, sleep } from 'zx';
import { run } from './run';
import { updateVersion } from './update-version';
import path from 'node:path';

/**
 * The release flow: this script builds as a preflight, bumps the version, commits, tags and pushes
 * the commit and the tag together. The tag starts `.github/workflows/publish.yml`, which publishes
 * to npm with trusted publishing (OIDC, no token on this machine). The script waits for that run,
 * then creates the GitHub release here, because the curated notes come from a local, gitignored
 * `CHANGELOG.md`. `release:*` deploys the docs after it.
 */
const PUBLISH_WORKFLOW = 'publish.yml';

function extractChangelogBody(changelogPath: string): string {
  // CHANGELOG.md is optional: release announcements live in Notion, and the GitHub release notes
  // fall back to GitHub's auto-generated notes when the file is absent. When present, its curated
  // sections are prepended to those auto-notes.
  if (!fs.existsSync(changelogPath)) {
    signale.info(
      `${chalk.cyan('CHANGELOG.md')} not found — using GitHub auto-generated notes only.`
    );
    return '';
  }

  const raw = fs.readFileSync(changelogPath, 'utf8');
  const cutIdx = raw.search(/^##.*?\bDiscord\s+Summary\b/m);
  const upToCut = cutIdx >= 0 ? raw.slice(0, cutIdx) : raw;

  const lines = upToCut.split('\n');
  const firstSectionIdx = lines.findIndex((line) => /^##\s+/.test(line));

  if (firstSectionIdx < 0) {
    signale.warn(
      `${chalk.cyan('CHANGELOG.md')} has no content sections — using GitHub auto-generated notes only.`
    );
    return '';
  }

  let endIdx = lines.length;
  while (endIdx > firstSectionIdx && /^(\s*|-{3,}\s*)$/.test(lines[endIdx - 1])) {
    endIdx--;
  }

  return lines.slice(firstSectionIdx, endIdx).join('\n').trim();
}

async function generateGitHubAutoNotes(
  repoSlug: string,
  tag: string,
  previousTag: string | undefined
): Promise<{ name: string; body: string }> {
  const args = ['-X', 'POST', `repos/${repoSlug}/releases/generate-notes`, '-f', `tag_name=${tag}`];

  if (previousTag) {
    args.push('-f', `previous_tag_name=${previousTag}`);
  }

  const result = await $`gh api ${args}`.quiet();
  return JSON.parse(result.stdout);
}

function parseRepoSlug(repositoryField: string): string {
  return repositoryField
    .replace(/^.*github\.com[/:]/, '')
    .replace(/\.git$/, '')
    .replace(/\/$/, '');
}

/**
 * Resolves the `owner/repo` slug the GitHub release should target.
 *
 * Derived from the `origin` remote rather than from `package/package.json` → `repository`, because
 * in the template (`mantine-base-component`) that field still points at `gfazioli/mantine-led` by
 * design — `rename-mantine-component` rewrites it only when a real component is bootstrapped. Read
 * from package.json, every template release aimed at the LED repo and died with
 * `HTTP 422 … Release.tag_name already exists`, since the LED's own history owns those low version
 * numbers. That also aborted `release:patch` before `docs:deploy` could run.
 *
 * Falls back to the package.json field if there is no `origin` remote.
 */
async function resolveRepoSlug(): Promise<string> {
  const remotes = await git.getRemotes(true);
  const originUrl = remotes.find((remote) => remote.name === 'origin')?.refs?.push;

  if (originUrl) {
    return parseRepoSlug(originUrl);
  }

  signale.warn(
    `No ${chalk.cyan('origin')} remote found — falling back to ${chalk.cyan('package/package.json')} repository field.`
  );
  return parseRepoSlug(packageJson.repository.url || packageJson.repository);
}

/** The id of the publish run the pushed tag started: it shows up a few seconds after the push. */
async function findPublishRun(repoSlug: string, commit: string): Promise<string> {
  for (let attempt = 0; attempt < 24; attempt++) {
    const result =
      await $`gh run list --repo ${repoSlug} --workflow ${PUBLISH_WORKFLOW} --commit ${commit} --event push --json databaseId --limit 1`.quiet();
    const [found] = JSON.parse(result.stdout) as { databaseId: number }[];
    if (found) {
      return String(found.databaseId);
    }
    await sleep(5000);
  }
  throw new Error(`no ${PUBLISH_WORKFLOW} run for ${commit} after two minutes`);
}

const packageJsonPath = path.join(process.cwd(), 'package/package.json');
const packageJson = fs.readJsonSync(packageJsonPath);
const { argv } = yargs(hideBin(process.argv)) as any;
const git = simpleGit();

const versionIncrement: VersionIncrement = argv._[0] || 'patch';
const versionStage: VersionStage | undefined = argv.stage;

async function release() {
  await run(git.pull(), {
    info: 'Pulling the latest changes from the remote repository',
    success: 'The latest changes have been pulled from the remote repository',
    error: 'Failed to pull the latest changes from the remote repository',
  });

  const gitStatus = await git.status();

  if (gitStatus.files.length > 0) {
    signale.error(
      'Working directory is not clean, commit all changes before publishing the package.'
    );

    process.exit(1);
  }

  // npm refuses a trusted publish whose package.json repository is not the publishing repository:
  // find out here, before a tag is pushed that cannot be published
  const repoSlug = await resolveRepoSlug();
  const packageRepoSlug = parseRepoSlug(
    packageJson.repository?.url ?? packageJson.repository ?? ''
  );
  if (packageRepoSlug !== repoSlug) {
    signale.error(
      `package/package.json repository is ${chalk.cyan(packageRepoSlug)}, but origin is ${chalk.cyan(repoSlug)}: npm would reject the publish.`
    );
    process.exit(1);
  }

  const nextVersion = getNextVersion(packageJson.version, {
    type: versionIncrement,
    stage: versionStage,
  });

  signale.info(
    `Publishing next ${chalk.cyan(versionIncrement)} version of ${chalk.cyan(packageJson.name)} to npm.`
  );

  signale.info(
    `Current version: ${chalk.cyan(packageJson.version)}, next version: ${chalk.cyan(nextVersion)}`
  );

  await run($`yarn`, {
    info: 'Installing fresh dependencies',
    success: 'Fresh dependencies have been installed',
    error: 'Failed to install fresh dependencies',
  });

  await run($`yarn run clean`, {
    info: 'Removing dist directory',
    success: 'dist directory has been removed',
    error: 'Failed to remove dist directory',
  });

  await run($`yarn run build`, {
    info: 'Building the package',
    success: 'The package has been built',
    error: 'Failed to build the package',
  });

  const revertVersion = await updateVersion(nextVersion);
  const branch = gitStatus.current;
  let committed = false;
  let tagged = false;

  await run(
    (async () => {
      await git.add([packageJsonPath]);
      await git.commit(`Release ${nextVersion}`);
      committed = true;
      await git.addTag(nextVersion);
      tagged = true;
      // Both or neither: a tag pushed without its commit would publish a commit master never had
      await git.raw([
        'push',
        '--atomic',
        'origin',
        `HEAD:refs/heads/${branch}`,
        `refs/tags/${nextVersion}`,
      ]);
    })(),
    {
      info: `Committing, tagging and pushing ${chalk.cyan(nextVersion)}`,
      success: `${chalk.cyan(nextVersion)} pushed with its tag`,
      error: `Failed to push ${chalk.cyan(nextVersion)}`,
    },
    async () => {
      if (tagged) {
        // An atomic push can fail here after origin took both refs (a lost connection): roll back
        // only when origin is known not to have the tag, or its publish run would go on alone
        const onOrigin = await git
          .listRemote(['--tags', 'origin', `refs/tags/${nextVersion}`])
          .then(
            (refs) => (refs.trim() ? 'has' : 'lacks'),
            () => 'may have'
          );
        if (onOrigin !== 'lacks') {
          signale.warn(
            `origin ${onOrigin} the tag ${nextVersion}, so its publish run may have started: the local commit and tag stay. Check https://github.com/${repoSlug}/actions before retrying.`
          );
          return;
        }
        await git.tag(['-d', nextVersion]);
      }
      if (committed) {
        await git.reset(['--hard', 'HEAD~1']);
      } else {
        await git.reset([packageJsonPath]);
        await revertVersion();
      }
    }
  );

  const releaseCommit = (await git.revparse(['HEAD'])).trim();
  const runId = await run(findPublishRun(repoSlug, releaseCommit), {
    info: `Looking for the ${chalk.cyan(PUBLISH_WORKFLOW)} run of ${chalk.cyan(nextVersion)}`,
    success: `Found the publish run`,
    error: `No ${PUBLISH_WORKFLOW} run started for ${nextVersion}: check the Actions tab`,
  });
  const runUrl = `https://github.com/${repoSlug}/actions/runs/${runId}`;

  await run(
    $`gh run watch ${runId} --repo ${repoSlug} --exit-status --compact`.quiet(),
    {
      info: `Waiting for npm publish: ${chalk.cyan(runUrl)}`,
      success: `The publish run succeeded`,
      error: `The publish run did not report success: ${runUrl}`,
    },
    async () => {
      signale.warn(
        [
          `${nextVersion} is committed and tagged on ${repoSlug}. Open ${runUrl}:`,
          `- if the run succeeded (only watching it failed), finish the release:`,
          `    gh release create ${nextVersion} --repo ${repoSlug} --verify-tag --generate-notes`,
          `    yarn docs:deploy`,
          `- if it failed, fix the cause (is the trusted publisher configured on npmjs.com?), then`,
          `  rerun it, wait for it, and finish the release as above once it succeeds:`,
          `    gh run rerun ${runId} --repo ${repoSlug} --failed`,
          `    gh run watch ${runId} --repo ${repoSlug} --exit-status`,
        ].join('\n')
      );
    }
  );

  const changelogBody = extractChangelogBody(path.join(process.cwd(), 'CHANGELOG.md'));

  const tags = await git.tags();
  const previousTag = tags.all.includes(nextVersion)
    ? tags.all[tags.all.indexOf(nextVersion) - 1]
    : tags.latest;

  const autoNotes = await generateGitHubAutoNotes(repoSlug, nextVersion, previousTag);
  const releaseBody = (
    changelogBody ? `${changelogBody}\n\n---\n\n${autoNotes.body}` : autoNotes.body
  ).trim();

  await run(
    $`gh release create ${nextVersion} --repo ${repoSlug} --verify-tag --title ${autoNotes.name} --notes ${releaseBody}`,
    {
      info: `Creating GitHub release ${chalk.cyan(nextVersion)}`,
      success: `GitHub release ${chalk.cyan(nextVersion)} created`,
      error: `Failed to create GitHub release ${chalk.cyan(nextVersion)}`,
    }
  );
}

release();
