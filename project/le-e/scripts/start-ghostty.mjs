import { spawn, spawnSync } from 'node:child_process'
import { access, readdir, stat } from 'node:fs/promises'
import { homedir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

if (process.platform !== 'darwin') throw new Error('start:ghostty currently supports macOS.')
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const entry = join(root, 'dist-terminal/main.js')
let app
for (const candidate of [
  '/Applications/Ghostty.app',
  join(homedir(), 'Applications/Ghostty.app'),
]) {
  if (
    await access(candidate).then(
      () => true,
      () => false,
    )
  ) {
    app = candidate
    break
  }
}
if (!app) throw new Error('未找到 Ghostty.app，请先安装 Ghostty。')
// An embedded Node can run pnpm but fail macOS library validation for native addons.
// Probe in a child process before opening Ghostty so failures stay in the calling shell.
const candidates = [process.execPath, '/opt/homebrew/bin/node', '/usr/local/bin/node']
const runtime = candidates.find((candidate) => {
  const check = spawnSync(candidate, ['-e', "require('sharp'); require('node-pty')"], {
    cwd: root,
    stdio: 'ignore',
    timeout: 5000,
  })
  return check.status === 0
})
if (!runtime) {
  throw new Error(
    '找不到能加载 sharp 和 node-pty 的 Node.js。请检查 Node 版本并在 le-e 目录运行 pnpm install。',
  )
}
if (runtime !== process.execPath) console.log(`le-e 将使用 ${runtime} 启动 Ghostty。`)

// Rebuild with the verified runtime so launching from a checkout never reuses a stale UI.
const built = await stat(entry).catch(() => null)
const inputs = [
  'vite.config.ts',
  'package.json',
  ...(await readdir(join(root, 'src'), { recursive: true }))
    .filter((path) => /\.(ts|vue)$/.test(path))
    .map((path) => join('src', path)),
]
const sources = await Promise.all(inputs.map((file) => stat(join(root, file))))
if (!built || sources.some((file) => file.mtimeMs > built.mtimeMs)) {
  console.log('正在构建 le-e 终端界面…')
  const build = spawnSync(
    runtime,
    [join(root, 'node_modules/vite/bin/vite.js'), 'build', '--mode', 'terminal'],
    {
      cwd: root,
      stdio: 'inherit',
    },
  )
  if (build.status !== 0) throw build.error ?? new Error('le-e 构建失败。')
}

const child = spawn(
  '/usr/bin/open',
  [
    '-na',
    app,
    '--args',
    '--title=le-e · 题库',
    `--config-file=${join(root, 'config/ghostty-vscode.conf')}`,
    `--working-directory=${root}`,
    '-e',
    // macOS login may reset the initial directory before starting the command.
    '/usr/bin/env',
    '-C',
    root,
    runtime,
    entry,
  ],
  { stdio: 'inherit' },
)
child.once('error', () => {
  console.error('无法打开 Ghostty。')
  process.exitCode = 1
})
child.once('exit', (code) => {
  process.exitCode = code ?? 1
})
