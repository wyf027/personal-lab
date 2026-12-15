import { mkdir, copyFile } from 'node:fs/promises'
await mkdir('dist/assets', { recursive: true })
for (const file of ['index.html', 'app.js', 'demo.js', 'demo.css', 'assets/login.mp4', 'assets/login.vtt', 'styles.css', 'assets/icon.svg', '_headers']) {
  await copyFile(file, 'dist/' + file)
}
await import('./landscape.mjs')
