const { spawn } = require('child_process');
const path = require('path');

const root = path.resolve(__dirname, '..');
const isWin = process.platform === 'win32';
const npmCmd = isWin ? 'npm.cmd' : 'npm';

const server = spawn(npmCmd, ['--prefix', 'server', 'run', 'dev'], {
  cwd: root,
  stdio: 'inherit',
  shell: isWin,
});

const client = spawn(npmCmd, ['--prefix', 'client', 'run', 'dev'], {
  cwd: root,
  stdio: 'inherit',
  shell: isWin,
});

function cleanup() {
  if (!server.killed) server.kill();
  if (!client.killed) client.kill();
  process.exit(0);
}

process.on('SIGINT', cleanup);
process.on('SIGTERM', cleanup);
server.on('exit', (code) => {
  if (code && code !== 0) console.error(`[server] exited with code ${code}`);
});
client.on('exit', (code) => {
  if (code && code !== 0) console.error(`[client] exited with code ${code}`);
});

