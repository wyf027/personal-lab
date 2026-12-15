const byId = (id) => document.getElementById(id)
const problems = [
  [
    1,
    '两数之和',
    0,
    '数组 · 哈希表',
    '给定一个整数数组 nums 和一个目标值 target，请找出数组中和为目标值的两个整数，返回它们的下标。每个元素只能使用一次。',
    'nums = [2, 7, 11, 15], target = 9',
    '[0, 1]',
    'two-sum',
    'twoSum',
    'nums, target',
    `  const seen = new Map();

  for (let i = 0; i < nums.length; i++) {
    const diff = target - nums[i];
    if (seen.has(diff)) {
      return [seen.get(diff), i];
    }
    seen.set(nums[i], i);
  }
  return [];`,
  ],
  [
    2,
    '两数相加',
    1,
    '链表 · 数学',
    '两条链表分别存放两个非负整数的各位数字，低位在前。将两数相加，用相同的链表格式返回结果。',
    'l1 = [2,4,3], l2 = [5,6,4]',
    '[7,0,8]',
    'add-two-numbers',
    'addTwoNumbers',
    'l1, l2',
  ],
  [
    3,
    '无重复字符的最长子串',
    1,
    '字符串 · 滑动窗口',
    '找出字符串 s 中不含重复字符的最长连续子串，返回它的长度。',
    's = "abcabcbb"',
    '3',
    'longest-substring-without-repeating-characters',
    'lengthOfLongestSubstring',
    's',
  ],
  [
    4,
    '寻找两个正序数组的中位数',
    2,
    '数组 · 二分查找',
    '给出两个有序数组 nums1 和 nums2，求把它们合在一起排序后的中位数。',
    'nums1 = [1,3], nums2 = [2]',
    '2.0',
    'median-of-two-sorted-arrays',
    'findMedianSortedArrays',
    'nums1, nums2',
  ],
  [
    5,
    '最长回文子串',
    1,
    '字符串 · 动态规划',
    '在字符串 s 中找出一段最长的连续子串，要求从左往右和从右往左读完全一样。',
    's = "cbbd"',
    '"bb"',
    'longest-palindromic-substring',
    'longestPalindrome',
    's',
  ],
  [
    7,
    '整数反转',
    1,
    '数学',
    '反转一个有符号整数 x 的十进制数字。若结果超出 32 位有符号整数的范围，则返回 0。',
    'x = -123',
    '-321',
    'reverse-integer',
    'reverse',
    'x',
  ],
  [
    9,
    '回文数',
    0,
    '数学',
    '判断整数 x 的十进制表示是否正读和反读都一样。',
    'x = 121',
    'true',
    'palindrome-number',
    'isPalindrome',
    'x',
  ],
  [
    11,
    '盛最多水的容器',
    1,
    '数组 · 双指针',
    '把数组中的每个数字视作对应位置的竖线高度，选择两条竖线和横轴组成容器，求最大容量。',
    'height = [1,8,6,2,5,4,8,3,7]',
    '49',
    'container-with-most-water',
    'maxArea',
    'height',
  ],
  [
    14,
    '最长公共前缀',
    0,
    '字符串',
    '求一组字符串共同拥有的最长前缀。若不存在，返回空字符串。',
    'strs = ["flower","flow","flight"]',
    '"fl"',
    'longest-common-prefix',
    'longestCommonPrefix',
    'strs',
  ],
  [
    20,
    '有效的括号',
    0,
    '字符串 · 栈',
    '检查字符串 s 中的圆括号、方括号和花括号是否按正确顺序成对闭合。',
    's = "()[]{}"',
    'true',
    'valid-parentheses',
    'isValid',
    's',
  ],
]
const levels = ['简单', '中等', '困难'],
  tones = ['easy', 'mid', 'hard']
const favorite = new Set([1, 3, 20]),
  drafts = new Map()
const panes = byId('panes'),
  frame = byId('window'),
  edit = byId('edit'),
  source = byId('source')
const lang = byId('lang'),
  query = byId('query'),
  difficulty = byId('difficulty')
let selected = problems[0],
  tab = 0
const buttons = (id) => Array.from(byId(id).querySelectorAll('button'))
function select(id, i) {
  buttons(id).forEach((btn, n) => btn.setAttribute('aria-pressed', String(n === i)))
}
function bind(id, fn) {
  buttons(id).forEach(
    (btn, i) =>
      (btn.onclick = () => {
        select(id, i)
        fn(i)
      }),
  )
}
function mobile(i) {
  panes.dataset.mobile = i
  select('mini', i)
}
function layout(i) {
  panes.dataset.layout = i
  select('layouts', i)
  for (const el of panes.querySelectorAll('section')) {
    el.style.width = ''
    el.classList.remove('rail')
    el.title = ''
  }
  splits.forEach((el) => (el.hidden = i === 2))
  library = 0.24
  ratio = 0.45
  restore = null
  arrange()
}
function render() {
  showList()
  const [id, title, d, tags, body, input, output] = selected
  byId('statement').innerHTML =
    '<h3>' +
    id +
    '. ' +
    title +
    '</h3><small><span class="' +
    tones[d] +
    '">' +
    levels[d] +
    '</span>　│　' +
    tags +
    '</small><p>' +
    body.replace(/\b(nums|target|s|x)\b/g, '<code>$1</code>') +
    '</p><h4>示例 1</h4><pre>输入　' +
    input +
    '\n输出　' +
    output +
    '</pre>'
  byId('statement').scrollTop = 0
  byId('favorite').textContent = favorite.has(id) ? '★' : '☆'
  byId('favorite').setAttribute('aria-pressed', String(favorite.has(id)))
  byId('sample').textContent = '输入　' + input + '\n预期　' + output
  code()
}

const samples = [
  ['面试经典 150 题', [1, 11, 20]],
  ['LeetCode 热题 100', [3, 5]],
]
const folded = new Set()
function showList() {
  const rows = problems.filter(
    ([id, name, d]) =>
      (tab === 0 ||
        (tab === 1 && favorite.has(id)) ||
        (tab === 2 && samples.some(([, ids]) => ids.includes(id)))) &&
      (!difficulty.selectedIndex || difficulty.selectedIndex === d + 1) &&
      (id + ' ' + name).includes(query.value.trim()),
  )
  const list = byId('list')
  list.replaceChildren()
  if (!rows.length) {
    const p = document.createElement('p')
    p.textContent =
      tab === 1 && !favorite.size ? '还没有收藏，点击题面星标添加。' : '没有匹配的示例题目'
    list.append(p)
  }
  if (tab !== 2) rows.forEach((problem) => appendQuestion(problem))
  else
    for (const [name, ids] of samples) {
      const group = rows.filter(([id]) => ids.includes(id))
      if (!group.length) continue
      const btn = document.createElement('button')
      const expanded = !folded.has(name)
      btn.className = 'plan'
      btn.setAttribute('aria-expanded', String(expanded))
      btn.textContent = (expanded ? '▾ ' : '▸ ') + name
      btn.onclick = () => {
        if (expanded) folded.add(name)
        else folded.delete(name)
        showList()
        list.querySelectorAll('.plan')[index].focus({ preventScroll: true })
      }
      const index = list.querySelectorAll('.plan').length
      list.append(btn)
      if (expanded)
        group.forEach((problem, i) => appendQuestion(problem, i === group.length - 1 ? '└─' : '├─'))
    }
  function appendQuestion(problem, branch) {
    const [id, name, d] = problem
    const btn = document.createElement('button')
    btn.setAttribute('aria-pressed', String(selected === problem))
    btn.innerHTML =
      '<span class="mark">' +
      (branch ?? (favorite.has(id) ? '★' : '')) +
      '</span><span class="num">' +
      id +
      '</span><span>' +
      name +
      '</span><small class="' +
      tones[d] +
      '">' +
      ['易', '中', '难'][d] +
      '</small>'
    btn.onclick = () => {
      selected = problem
      mobile(1)
      if (parts[1].classList.contains('rail')) layout(0)
      render()
    }
    list.append(btn)
  }
}
function template() {
  const [, , , , , , , , name, args, solution] = selected
  const l = lang.selectedIndex
  if (!l)
    return (
      'function ' + name + '(' + args + ') {\n' + (solution || '  // 在这里尝试你的解法') + '\n}'
    )
  if (l === 1) return 'class Solution:\n    def ' + name + '(self, ' + args + '):\n        pass'
  const types = {
    nums: 'int[]',
    nums1: 'int[]',
    nums2: 'int[]',
    target: 'int',
    s: 'String',
    height: 'int[]',
    strs: 'String[]',
    x: 'int',
    l1: 'ListNode',
    l2: 'ListNode',
  }
  const type = (s) =>
    l === 2
      ? s
      : {
          'int[]': 'vector<int>',
          String: 'string',
          'String[]': 'vector<string>',
          boolean: 'bool',
          ListNode: 'ListNode*',
        }[s] || s
  const ret = type(
    ['int[]', 'ListNode', 'int', 'double', 'String', 'int', 'boolean', 'int', 'String', 'boolean'][
      problems.indexOf(selected)
    ],
  )
  const params = args
    .split(', ')
    .map((a) => type(types[a]) + ' ' + a)
    .join(', ')
  return (
    'class Solution {\n' +
    (l === 2 ? '    public ' : 'public:\n    ') +
    ret +
    ' ' +
    name +
    '(' +
    params +
    ') {\n        // 在这里尝试你的解法\n    }\n}' +
    (l === 3 ? ';' : '')
  )
}
function key() {
  return selected[0] + ':' + lang.selectedIndex
}
function code() {
  clearResult()
  const l = lang.selectedIndex
  byId('badge').textContent = ['JS', 'PY', 'JV', 'C++'][l]
  byId('file').textContent = selected[0] + '.' + selected[7] + ['.js', '.py', '.java', '.cpp'][l]
  const text = drafts.get(key()) ?? template()
  edit.value = text
  edit.scrollTop = 0
  edit.scrollLeft = 0
  paint(text)
  byId('editStatus').textContent = drafts.has(key()) ? '已保留本页修改' : '点击代码编辑'
}
function paint(text) {
  source.replaceChildren()
  const step = lang.selectedIndex === 0 ? 2 : 4
  const lines = text.split('\n')
  const depth = lines.map((line) =>
    line.trim() ? Math.floor(line.match(/^ */)[0].length / step) : null,
  )
  let after = 0
  for (let i = depth.length - 1; i >= 0; i--) {
    if (depth[i] === null) depth[i] = after
    else after = depth[i]
  }
  let before = 0
  lines.forEach((line, i) => {
    const row = document.createElement('span')
    row.dataset.n = i + 1
    if (line.trim()) before = depth[i]
    row.style.setProperty('--indent', Math.min(depth[i], before) * step + 'ch')
    row.style.setProperty('--step', step + 'ch')
    for (const piece of line.split(
      /(\b(?:const|class|return|function|if|for|let|new|def|public|pass)\b|\b\w+(?=\()|\b\d+\b)/g,
    )) {
      const type = /^(const|class|return|function|if|for|let|new|def|public|pass)$/.test(piece)
        ? 'i'
        : /^\d+$/.test(piece)
          ? 'em'
          : /^\w+$/.test(piece)
            ? 'b'
            : null
      if (type) {
        const el = document.createElement(type)
        el.textContent = piece
        row.append(el)
      } else row.append(piece)
    }
    source.append(row)
  })
  syncScroll()
}
function syncScroll() {
  source.scrollTop = edit.scrollTop
  source.scrollLeft = edit.scrollLeft
}
edit.onscroll = syncScroll
edit.oninput = () => {
  clearResult()
  drafts.set(key(), edit.value)
  paint(edit.value)
}
edit.onfocus = () => {
  byId('editStatus').textContent = '编辑中 · 点击外部退出'
}
edit.onblur = () => {
  byId('editStatus').textContent = drafts.has(key()) ? '已保留本页修改' : '点击代码编辑'
}
edit.onkeydown = (e) => {
  if (e.key === 'Escape') {
    e.stopPropagation()
    edit.blur()
  }
}
lang.onchange = code
query.oninput = difficulty.onchange = () => {
  folded.clear()
  showList()
}
byId('favorite').onclick = () => {
  const id = selected[0]
  if (favorite.has(id)) favorite.delete(id)
  else favorite.add(id)
  render()
}
bind('tabs', (i) => {
  tab = i
  layout(0)
  query.value = ''
  difficulty.selectedIndex = 0
  showList()
})
bind('layouts', layout)
bind('mini', mobile)
byId('today').onclick = () => {
  selected = problems[Math.floor(Date.now() / 86400000) % problems.length]
  buttons('tabs')[0].click()
  render()
}
byId('today').title = '每日轮换一道演示题'
let resultTimer
function clearResult() {
  clearTimeout(resultTimer)
  byId('result').hidden = true
  byId('run').disabled = byId('submit').disabled = false
}
byId('cases').onclick = () => {
  clearResult()
  const sample = byId('sample')
  sample.hidden = !sample.hidden
  byId('cases').setAttribute('aria-expanded', String(!sample.hidden))
  byId('cases').lastElementChild.textContent = sample.hidden ? '⌃' : '⌄'
}
byId('reset').onclick = () => {
  folded.clear()
  drafts.clear()
  favorite.clear()
  ;[1, 3, 20].forEach((x) => favorite.add(x))
  selected = problems[0]
  lang.selectedIndex = 0
  buttons('tabs')[0].click()
  mobile(1)
  if (!byId('sample').hidden) byId('cases').click()
  render()
}
function zoom() {
  const max = frame.classList.toggle('max')
  byId('zoom').title = max ? '退出放大' : '放大工作区'
  byId('zoom').setAttribute('aria-label', byId('zoom').title)
  document.querySelectorAll('header,.intro,.content,footer,.hint').forEach((el) => (el.inert = max))
  byId('zoom').focus({ preventScroll: true })
}
byId('zoom').onclick = zoom
byId('try').onclick = () => {
  if (!frame.classList.contains('max')) zoom()
}
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && frame.classList.contains('max')) {
    zoom()
    return
  }
  if (
    !frame.contains(document.activeElement) ||
    e.metaKey ||
    e.ctrlKey ||
    e.altKey ||
    e.target.matches('input,textarea,select')
  )
    return
  if (e.key === '/') {
    e.preventDefault()
    layout(0)
    mobile(0)
    query.focus()
  }
  if (e.key === 'g') {
    lang.selectedIndex = (lang.selectedIndex + 1) % 4
    code()
  }
  if (e.key === 'e') {
    mobile(2)
    if (parts[2].classList.contains('rail')) layout(0)
    edit.focus()
  }
})
bind('platform', (i) => {
  byId('startTitle').textContent = i
    ? '已安装 · 从 le-e 项目目录启动'
    : '已安装 · 从 le-e 项目目录启动 Ghostty'
  byId('start').textContent = i ? 'corepack pnpm start' : 'corepack pnpm start:ghostty'
})
for (const btn of document.querySelectorAll('[data-copy]')) {
  btn.onclick = async () => {
    const target = byId(btn.dataset.copy)
    try {
      await navigator.clipboard.writeText(target.textContent)
      btn.lastChild.textContent = '已复制'
      byId('feedback').textContent = '命令已复制'
    } catch {
      const range = document.createRange()
      range.selectNodeContents(target)
      window.getSelection().removeAllRanges()
      window.getSelection().addRange(range)
      byId('feedback').textContent = '命令已选中，请手动复制。'
    }
    setTimeout(() => {
      btn.lastChild.textContent = '复制'
      byId('feedback').textContent = ''
    }, 1800)
  }
}
render()

// The first divider shares the remaining space between the two right panes.
// Moving the second divider always leaves the library at its current width.
const parts = Array.from(panes.querySelectorAll('section'))
const splits = Array.from(panes.querySelectorAll('.split'))
const narrow = matchMedia('(max-width:700px)')
const rail = 36
let library = 0.24,
  ratio = 0.45,
  restore
function arrange() {
  const w = panes.clientWidth
  const mode = Number(panes.dataset.layout)
  if (narrow.matches || mode === 2) return
  const a = mode === 1 ? 0 : Math.max(rail, Math.min(w - 2 * rail, Math.round(library * w)))
  const b = rail + Math.round((w - a - 2 * rail) * ratio)
  const sizes = [a, b, w - a - b]
  parts.forEach((el, i) => {
    if (i !== 2) el.style.width = sizes[i] + 'px'
    el.classList.toggle('rail', sizes[i] === rail)
    el.title = sizes[i] === rail ? '双击展开' : ''
  })
  splits.forEach((el, i) => {
    el.hidden = !i && mode === 1
    el.style.left = (i ? a + b : a) + 'px'
    el.setAttribute('aria-valuenow', Math.round(((i ? a + b : a) / w) * 100))
  })
}
function resize(i, x) {
  const w = panes.clientWidth
  const a = parts[0].offsetWidth
  if (i === 0) library = Math.max(rail, Math.min(w - 2 * rail, x)) / w
  else if (w - a > 2 * rail) ratio = Math.min(1, Math.max(0, (x - a - rail) / (w - a - 2 * rail)))
  arrange()
}
function remember() {
  if (!parts.some((el) => el.classList.contains('rail'))) restore = { library, ratio }
}
splits.forEach((el, i) => {
  el.onpointerdown = (e) => {
    if (e.button !== 0) return
    remember()
    el.setPointerCapture(e.pointerId)
    el.classList.add('held')
  }
  el.onpointermove = (e) => {
    if (el.hasPointerCapture(e.pointerId)) resize(i, e.clientX - panes.getBoundingClientRect().left)
  }
  el.onlostpointercapture = () => el.classList.remove('held')
  el.onkeydown = (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault()
      remember()
      resize(i, el.offsetLeft + (e.key === 'ArrowLeft' ? -10 : 10))
    }
  }
})
parts.forEach((el, i) => {
  el.ondblclick = () => {
    if (!el.classList.contains('rail')) return
    if (i === 0 || (parts[1].classList.contains('rail') && parts[2].classList.contains('rail')))
      library = restore?.library ?? 0.24
    if (i !== 0)
      ratio = parts[3 - i].classList.contains('rail') ? (i === 1 ? 1 : 0) : (restore?.ratio ?? 0.45)
    arrange()
  }
})
new ResizeObserver(arrange).observe(panes)
narrow.onchange = () => layout(0)
arrange()
