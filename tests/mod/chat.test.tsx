import { expect, mock, test } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'
import type { On } from 'claude-code'

import { taskSummary } from '../../hooks/mod/chat'

const SHOW = `## T-05 Export as CSV

T-05 · status: todo · size: S · needs: T-01 · group: export · files: src/a.js, test/a.test.js

### Acceptance
- [x] A file is saved
- [ ] An empty list saves headers

### Tasks
- [ ] Write it

### Notes
- 2026-01-01 careful
`
const OPEN = (state: string) =>
  `T-05 ${state} S · needs: — · files: src/a.js · Export as CSV\nopen 1 · ready 1 · done 1 · total 2`

function project(on: On, over: { state?: string; isPlaced?: boolean } = {}) {
  const host = { state: 'todo READY', isPlaced: true, opened: [] as unknown[], ...over }
  mock.clock(on)
  mock.store(on)
  on('session.cwd', () => ({ value: '/p' }))
  on('env.get', () => ({ value: undefined }))
  on('fs.exists', (_$, e) => ({ value: e.path === '/p/_ck-code-lite/tasks/PLAN.md' }))
  on('process.run', (_$, e) => {
    const isKnown = e.argv[1] !== 'show' || e.argv[2] === 'T-05'
    return {
      value: {
        exitCode: isKnown ? 0 : 1,
        stdout: !isKnown ? '' : e.argv[1] === 'show' ? SHOW : OPEN(host.state),
        stderr: '', isStdoutTruncated: false, isStderrTruncated: false,
      },
    }
  })
  on('ui.open', (_$, e) => {
    host.opened.push(e)
    return { value: host.isPlaced ? { isPlaced: true } : { isPlaced: false, reason: 'none' } } as never
  })
  on('classic.UserPromptSubmit', () => ({}))
  return host
}
const say = async ($: Engine, prompt: string, session_title?: string) =>
  (await $.classic.UserPromptSubmit({ prompt, session_title } as never)).sessionTitle
const typed = (command: string, args = '') =>
  ({ command, args, origin: { kind: 'composer' }, presentation: { isFullscreen: true, columns: 160 } }) as const

test('the chat is named after its task, feature, plan or idea', async ($, on) => {
  project(on)
  expect(await say($, '/ck-code-lite:build T-05')).toBe('T-05 · Export as CSV')
  expect(await say($, '/ck-code-lite:build T-05 T-06')).toBe('T-05 +1 · Export as CSV')
  expect(await say($, '/ck-code-lite:build --group export-csv --auto')).toBe('Feature · Export csv')
  expect(await say($, '/ck-code-lite:build --waves')).toBe('Plan · All remaining tasks')
  expect(await say($, '/ck-code-lite:start a word counter')).toBe('Plan · A word counter')
  expect(await say($, '/ck-code-lite:build T-99')).toBeUndefined()
  expect(await say($, '/ck-code-lite:build T-05', 'My own name')).toBeUndefined()
})

test('a bare build takes its name once a task is in progress', async ($, on) => {
  const host = project(on)
  expect(await say($, '/ck-code-lite:build')).toBeUndefined()
  expect(await say($, 'the first one')).toBeUndefined()
  host.state = 'doing'
  expect(await say($, 'an agent finished')).toBe('T-05 · Export as CSV')
})

test('/lite-summary opens the next task, or prints it with no panel', async ($, on) => {
  const host = project(on)
  await $.command.run(typed('lite-summary'))
  expect(host.opened[0]).toMatchObject({ id: 'lite-summary', placement: 'full' })
  for (const surface of ['terminal', 'desktop'] as const) {
    const ui = await $.ui.mount({
      plugin: 'ck-code-lite', surface, component: 'Pane', requestId: 'lite-summary',
      props: { title: 'x', scroll: { offset: 0, bodyRows: 20 } } as never,
    })
    expect(await ui.find({ text: /T-05 · Export as CSV/ })).toBeDefined()
    await ui.unmount()
  }
  host.isPlaced = false
  expect((await $.command.run(typed('lite-summary', 'T-05'))).text).toContain('## Acceptance criteria (1/2)')
  expect((await $.command.run(typed('lite-summary', 'T-99'))).text).toContain('not in the plan')
})

test('a task summary keeps every field apart', () => {
  const { title, markdown } = taskSummary(SHOW)
  expect(title).toBe('T-05 · Export as CSV')
  expect(markdown).toContain('**Status** todo · **Size** S · **After** T-01 · **Feature** export')
  expect(markdown).toContain('- `src/a.js`\n- `test/a.test.js`')
  expect(markdown).toContain('careful')
})
