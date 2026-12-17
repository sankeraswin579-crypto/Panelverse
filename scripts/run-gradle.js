'use strict';
const { spawn } = require('node:child_process');
const path = require('node:path');
const project = path.resolve(__dirname, '..', 'panelverse-android');
const windows = process.platform === 'win32';
const args = process.argv.slice(2);
const command = windows ? 'gradlew.bat' : './gradlew';

if (windows && args.some(arg => !/^[A-Za-z0-9_./:=+-]+$/.test(arg))) {
  console.error('Unsupported characters in Gradle arguments.');
  process.exit(2);
}

const child = windows
  ? spawn(process.env.ComSpec || 'cmd.exe', ['/d', '/s', '/c', [command, ...args].join(' ')], { cwd: project, stdio: 'inherit' })
  : spawn(command, args, { cwd: project, stdio: 'inherit' });
child.on('error', error => {
  console.error(`Could not start the Android Gradle wrapper: ${error.message}`);
  process.exitCode = 1;
});
child.on('exit', (code, signal) => {
  process.exitCode = code ?? (signal ? 1 : 0);
});
