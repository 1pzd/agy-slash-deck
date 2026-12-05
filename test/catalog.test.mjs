import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {
  buildCommandCatalog,
  parseSkillFrontmatter,
  resolvePluginEnabledState,
} from '../sidecars/deck/command-catalog.mjs';

test('parseSkillFrontmatter parses multiline folded descriptions and visibility flags', () => {
  const md = `---
name: sample-skill
description: >-
  First line of summary
  second line of summary.
disable-slash-command: true
disable-model-invocation: true
argument-hint: <target>
---

# Sample Heading
`;
  const parsed = parseSkillFrontmatter(md);
  assert.equal(parsed.name, 'sample-skill');
  assert.equal(parsed.description, 'First line of summary second line of summary.');
  assert.equal(parsed.disableSlashCommand, true);
  assert.equal(parsed.disableModelInvocation, true);
  assert.equal(parsed.argumentHint, '<target>');
  assert.equal(parsed.bodyHeading, 'Sample Heading');
});

test('resolvePluginEnabledState gives config.json priority over plugin.json disabled', () => {
  assert.equal(resolvePluginEnabledState('foo', { disabled: true }, {}), false);
  assert.equal(resolvePluginEnabledState('foo', { disabled: true }, { plugins: { foo: { enabled: true } } }), true);
  assert.equal(resolvePluginEnabledState('foo', { disabled: false }, { plugins: { foo: { enabled: false } } }), false);
  assert.equal(resolvePluginEnabledState('foo', {}, {}), true);
});

test('buildCommandCatalog scans temp environment, deduplicates skills, and excludes disable-slash-command', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'slashdeck-cat-'));
  try {
    const pluginA = path.join(tmp, '.gemini', 'config', 'plugins', 'alpha');
    const pluginB = path.join(tmp, '.gemini', 'config', 'plugins', 'beta');
    const wsDir = path.join(tmp, 'my-repo');

    fs.mkdirSync(path.join(pluginA, 'skills', 'shared-tool'), { recursive: true });
    fs.mkdirSync(path.join(pluginA, 'skills', 'hidden-internal'), { recursive: true });
    fs.mkdirSync(path.join(pluginB, 'skills', 'shared-tool'), { recursive: true });
    fs.mkdirSync(path.join(wsDir, '.agents', 'skills', 'repo-helper'), { recursive: true });
    fs.mkdirSync(path.join(wsDir, '.agents', 'workflows'), { recursive: true });

    fs.writeFileSync(path.join(pluginA, 'plugin.json'), JSON.stringify({ name: 'alpha', displayName: 'Alpha Pack' }));
    fs.writeFileSync(path.join(pluginB, 'plugin.json'), JSON.stringify({ name: 'beta', displayName: 'Beta Pack' }));
    fs.writeFileSync(
      path.join(tmp, '.gemini', 'config', 'config.json'),
      JSON.stringify({ plugins: { beta: { enabled: false } } })
    );

    const sharedMd = '---\nname: shared-tool\ndescription: Shared tool across plugins.\n---\n# Shared Tool\n';
    fs.writeFileSync(path.join(pluginA, 'skills', 'shared-tool', 'SKILL.md'), sharedMd);
    fs.writeFileSync(path.join(pluginB, 'skills', 'shared-tool', 'SKILL.md'), sharedMd);
    fs.writeFileSync(
      path.join(pluginA, 'skills', 'hidden-internal', 'SKILL.md'),
      '---\nname: hidden-internal\ndisable-slash-command: true\n---\n'
    );
    fs.writeFileSync(
      path.join(wsDir, '.agents', 'skills', 'repo-helper', 'SKILL.md'),
      '---\nname: repo-helper\ndescription: Project helper\n---\n# Repo Helper\n'
    );
    fs.writeFileSync(
      path.join(wsDir, '.agents', 'workflows', 'deploy-check.md'),
      '# Deploy Check\nRun preflight verification.\n'
    );

    const catalog = buildCommandCatalog({ homeDir: tmp, workspaces: [wsDir] });
    const names = catalog.commands.map((c) => c.name);

    assert.equal(names.includes('plan'), true);
    assert.equal(names.includes('compact'), true);
    assert.equal(names.includes('hidden-internal'), false);
    assert.equal(names.filter((n) => n === 'shared-tool').length, 1);

    const shared = catalog.commands.find((c) => c.name === 'shared-tool');
    assert.equal(shared.disabled, false);
    assert.deepEqual(shared.pluginDirs, ['alpha', 'beta']);

    const wsSkill = catalog.commands.find((c) => c.name === 'repo-helper');
    assert.equal(wsSkill.category, 'workspace');
    const wsWf = catalog.commands.find((c) => c.name === 'deploy-check');
    assert.equal(wsWf.category, 'workspace');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
