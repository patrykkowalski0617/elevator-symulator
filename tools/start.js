// `npm start` on any shell (cmd, PowerShell, bash) and any Node version.
// - react-scripts 3 (webpack 4) needs the legacy OpenSSL provider on Node 17+,
//   otherwise it dies with ERR_OSSL_EVP_UNSUPPORTED.
// - react-scripts 3.4.1 quits silently when stdin closes (a script, a
//   background job); CI=true turns that off.
const { spawn } = require('child_process');

const major = Number(process.versions.node.split('.')[0]);
const env = { ...process.env, BROWSER: process.env.BROWSER || 'none', CI: 'true' };
if (major >= 17 && !/openssl-legacy-provider/.test(env.NODE_OPTIONS || '')) {
    env.NODE_OPTIONS = `${env.NODE_OPTIONS || ''} --openssl-legacy-provider`.trim();
}

const child = spawn(process.execPath, [require.resolve('react-scripts/bin/react-scripts.js'), 'start'], {
    stdio: 'inherit',
    env,
});
child.on('exit', code => process.exit(code === null ? 1 : code));
