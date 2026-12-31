// 只在临时目录操作哨兵文件，缺参分支带 --dry-run。
import { after, test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { tmpdir } from 'node:os'
import { spawnSync } from 'node:child_process'

const entry = fileURLToPath(new URL('../bin/install.js', import.meta.url))
const root = mkdtempSync(join(tmpdir(), 'art-guide-review-'))
after(() => rmSync(root, { recursive: true, force: true }))
const run = args => {
  const res = spawnSync(process.execPath, [entry, ...args], {
    cwd: root, encoding: 'utf8',
    env: { ...process.env, HOME: root, USERPROFILE: root },
  })
  if (res.error) throw res.error
  return res
}

test('05 未传 --force 时保留自定义文件', () => {
  const file = join(root, 'SKILL.md')
  writeFileSync(file, 'user edits')
  const preview = run(['--dir', root, '--dry-run'])
  assert.equal(preview.status, 0)
  assert.match(preview.stdout, /冲突/)
  assert.equal(readFileSync(file, 'utf8'), 'user edits')
  const result = run(['--dir', root])
  assert.equal(result.status, 1)
  assert.equal(readFileSync(file, 'utf8') === 'user edits', true, '本地改动被覆盖')
  assert.equal(result.signal, null)
  assert.equal(run(['--dir', root, '--force']).status, 0)
  assert.notEqual(readFileSync(file, 'utf8'), 'user edits')
})

test('12 --dir 缺少路径应提示参数错误', () => {
  const result = run(['--dir', '--dry-run'])
  assert.equal(result.signal, null)
  assert.notEqual(result.status, 0, result.stdout)
})
