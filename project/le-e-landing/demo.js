// This static preview never evaluates editor input, installs an extension or sends a submission.
const walkthrough = byId('walkthrough')
const movie = walkthrough.querySelector('video')
const confirmSubmit = byId('confirm-submit')
const result = byId('result')
const verdict = byId('verdict')
const output = byId('output')

byId('login').onclick = () => {
  walkthrough.showModal()
  movie.currentTime = 0
  movie.play().catch(() => { /* Native controls remain available. */ })
}
byId('close-movie').onclick = () => walkthrough.close()
walkthrough.onclose = () => movie.pause()
for (const dialog of [walkthrough, confirmSubmit]) {
  dialog.onclick = (event) => {
    if (event.target !== dialog) return
    const rect = dialog.getBoundingClientRect()
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) dialog.close('cancel')
  }
}

function demonstrate(submit) {
  mobile(2)
  if (parts[2].classList.contains('rail')) layout(0)
  if (!byId('sample').hidden) byId('cases').click()
  const [, title, , , , input, expected] = selected
  result.hidden = false
  output.textContent = ''
  if (!edit.value.trim()) {
    verdict.textContent = '代码为空，请先填写解法'
    return
  }
  byId('run').disabled = byId('submit').disabled = true
  verdict.textContent = submit ? '模拟提交 · 等待评测…' : '模拟执行 · 测试中…'
  output.textContent = title + '  /  ' + lang.value
  resultTimer = setTimeout(() => {
    verdict.textContent = submit ? '模拟提交 · 通过 Accepted' : '模拟执行 · 示例通过'
    output.textContent = submit
      ? title + '  /  ' + lang.value + '\n测试用例  3 / 3 通过\n执行用时  4 ms     内存  16.2 MB'
      : '输入  ' + input + '\n输出  ' + expected + '\n预期  ' + expected
    byId('run').disabled = byId('submit').disabled = false
  }, submit ? 1350 : 750)
}
byId('dismiss').onclick = clearResult
byId('run').onclick = () => demonstrate(false)
byId('submit').onclick = () => {
  byId('selection').textContent = selected[0] + '. ' + selected[1] + '  /  ' + lang.value
  confirmSubmit.returnValue = 'cancel'
  confirmSubmit.showModal()
}
confirmSubmit.onclose = () => {
  if (confirmSubmit.returnValue === 'submit') demonstrate(true)
}
window.addEventListener('keydown', (event) => {
  if (walkthrough.open || confirmSubmit.open) {
    event.stopPropagation()
    return
  }
  if (!frame.classList.contains('max') && !frame.contains(event.target)) return
  if (event.key === 'F3' || event.key === 'F4') {
    event.preventDefault()
    if (!event.repeat) byId(event.key === 'F3' ? 'run' : 'submit').click()
  }
}, true)
