#!/usr/bin/env node
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { run, runCapture } from '../shared/common.mjs';

const packageName = '@idenstra/messaging-runtime';
const supported = ['11.0.0', '11.2.14', '12.0.1', '12.7.4'];
const exploratory = ['9.4.3', '10.4.22'];
const telemetryApiVersions = ['1.9.1', '1.10.0'];
const npmInstall = [
  'install',
  '--ignore-scripts',
  '--no-audit',
  '--no-fund',
  '--engine-strict',
  '--strict-peer-deps',
  '--save-exact',
];
const env = { ...process.env };
delete env.NODE_PATH;

function prepareFixture(root, name, dependencies) {
  const cwd = path.join(root, name);
  mkdirSync(cwd);
  writeFileSync(path.join(cwd, 'package.json'), JSON.stringify({ private: true, dependencies }));
  return cwd;
}

function installFixture(cwd) {
  run('npm', npmInstall, { cwd, env, timeout: 120_000 });
  run('npm', ['ls', '--all', '--json'], { cwd, env, stdio: ['ignore', 'ignore', 'inherit'], timeout: 30_000 });
}

function runNode(cwd, args) {
  run(process.execPath, args, { cwd, env, timeout: 30_000 });
}

function nestDependencies(version) {
  return {
    '@nestjs/common': version,
    '@nestjs/core': version,
    'reflect-metadata': version.startsWith('9.') ? '0.1.14' : '0.2.2',
    rxjs: '7.8.2',
  };
}

function checkOptionalPeers(root, tarball) {
  const cwd = prepareFixture(root, 'optional-peers', { [packageName]: tarball });
  installFixture(cwd);
  runNode(cwd, [
    '-e',
    `const assert = require('node:assert/strict');
    for (const peer of ['@nestjs/common', '@opentelemetry/api']) {
      assert.throws(() => require.resolve(peer), { code: 'MODULE_NOT_FOUND' });
    }
    for (const name of ['${packageName}', '${packageName}/core', '${packageName}/nest']) {
      assert.equal(typeof require(name), 'object');
    }
    assert.throws(() => require('${packageName}/observability'),
      (error) => error.code === 'MODULE_NOT_FOUND' && error.message.includes('@opentelemetry/api'));`,
  ]);
  return cwd;
}

function checkSupported(root, version, tarball) {
  const cwd = prepareFixture(root, `nest-${version}`, {
    ...nestDependencies(version),
    [packageName]: tarball,
    '@types/node': '24.13.2',
    typescript: version.startsWith('12.') ? '6.0.3' : '5.9.3',
  });
  installFixture(cwd);
  runNode(cwd, [
    '-e',
    `const assert = require('node:assert/strict');
    const { readFileSync } = require('node:fs');
    for (const name of ['common', 'core']) {
      const manifest = JSON.parse(readFileSync('./node_modules/@nestjs/' + name + '/package.json', 'utf8'));
      assert.equal(manifest.version, ${JSON.stringify(version)});
    }
    const { createRequire } = require('node:module');
    const fromAdapter = createRequire(require.resolve('${packageName}/nest'));
    assert.equal(fromAdapter.resolve('@nestjs/common'), require.resolve('@nestjs/common'));`,
  ]);
  copyFileSync(new URL('../../../test/e2e/nest/consumer.ts', import.meta.url), path.join(cwd, 'consumer.ts'));
  writeFileSync(
    path.join(cwd, 'tsconfig.json'),
    JSON.stringify({
      compilerOptions: {
        target: 'ES2022',
        lib: ['ESNext'],
        module: 'Node20',
        experimentalDecorators: true,
        strict: true,
        esModuleInterop: true,
        types: ['node'],
        outDir: 'build',
      },
      files: ['consumer.ts'],
    }),
  );
  runNode(cwd, ['node_modules/typescript/bin/tsc', '-p', 'tsconfig.json']);
  runNode(cwd, ['--test', 'build/consumer.js']);
  console.log(`[nest] supported ${version}: tarball, strict peers, declarations and worker lifecycle passed`);
  return path.join(cwd, 'build/consumer.js');
}

function checkTelemetryConsumers(root, version, tarball) {
  const cwd = prepareFixture(root, `telemetry-${version}`, {
    [packageName]: tarball,
    '@opentelemetry/api': version,
    '@types/node': '24.13.2',
    typescript: '5.9.3',
  });
  installFixture(cwd);
  copyFileSync(new URL('../../../test/e2e/nest/telemetry-consumer.ts', import.meta.url), path.join(cwd, 'consumer.ts'));
  runNode(cwd, [
    'node_modules/typescript/bin/tsc',
    '--target',
    'ES2022',
    '--module',
    'Node20',
    '--strict',
    'consumer.ts',
  ]);
  runNode(cwd, ['--test', 'consumer.js']);
  console.log(`[observability] packed consumer with API ${version}: declarations, propagation and helpers passed`);
}

function checkExploratory(root, version, tarball, peerless, compiledConsumer) {
  const strictCwd = prepareFixture(root, `strict-${version}`, { ...nestDependencies(version), [packageName]: tarball });
  const result = spawnSync('npm', npmInstall, { cwd: strictCwd, env, encoding: 'utf8', timeout: 120_000 });
  assert.ifError(result.error);
  assert.notEqual(result.status, 0, `Nest ${version} must not become an accepted peer`);
  assert.match(result.stderr, /ERESOLVE/);
  assert.match(result.stderr, /peerOptional @nestjs\/common/);

  const cwd = prepareFixture(root, `runtime-${version}`, nestDependencies(version));
  installFixture(cwd);
  // Exercise runtime behavior separately without modifying metadata or forcing npm past the rejected peer.
  mkdirSync(path.join(cwd, 'node_modules/@idenstra'), { recursive: true });
  symlinkSync(
    path.join(peerless, 'node_modules', packageName),
    path.join(cwd, 'node_modules', packageName),
    'junction',
  );
  copyFileSync(compiledConsumer, path.join(cwd, 'consumer.cjs'));
  runNode(cwd, ['--test', 'consumer.cjs']);
  console.log(`[nest] exploratory ${version}: runtime probe passed; strict package installation rejected the peer`);
}

const root = mkdtempSync(path.join(os.tmpdir(), 'messaging-runtime-nest-'));
try {
  run('npm', ['run', 'build'], { timeout: 60_000 });
  const [packed] = JSON.parse(
    runCapture('npm', ['pack', '--ignore-scripts', '--json', '--pack-destination', root], { timeout: 60_000 }),
  );
  const tarball = `file:${path.join(root, packed.filename)}`;
  console.log(`[nest] Node ${process.version}; package ${packed.version}; one tarball for all consumers`);
  const peerless = checkOptionalPeers(root, tarball);
  for (const version of telemetryApiVersions) {
    checkTelemetryConsumers(root, version, tarball);
  }
  let compiledConsumer;
  for (const version of supported) {
    const compiled = checkSupported(root, version, tarball);
    compiledConsumer ??= compiled;
  }
  if (process.argv.includes('--exploratory')) {
    for (const version of exploratory) {
      checkExploratory(root, version, tarball, peerless, compiledConsumer);
    }
  }
} finally {
  rmSync(root, { recursive: true, force: true });
}
