import { expect, test } from 'claude-code/testing'

const NOW = 1_798_056_904_000
const BACKDROP = { plugin: 'garden-theme', surface: 'desktop', component: 'Backdrop', props: { scene: 'garden' } } as const

/** The engine's side of what the theme calls. */
function engine(on: any, clock: { now: number }) {
  on('clock.now', () => ({ value: clock.now }))
  on('session.usage', () => ({ value: { context: { percent: 10 }, rateLimits: [], cost: { usd: 1 } } }))
  on('command.register', () => ({ value: { command: 'garden' } }))
  on('theme.set', () => ({ value: { isDrawn: true } }))
  on('session.start', (_: any, e: any) => ({ cwd: e.cwd }))
  on('turn.start', (_: any, e: any) => ({ turnId: e.turnId }))
  on('turn.complete', (_: any, e: any) => ({ text: e.answer }))
}

async function sourceOf($: any): Promise<string> {
  const ui = await $.ui.mount(BACKDROP)
  const svg = await ui.find({ type: 'Svg' })
  await ui.unmount()
  return String(svg?.props.source)
}

test('a turn whose start was never seen shows no time', async ($: any, on: any) => {
  engine(on, { now: NOW })
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.turn.complete({ turnId: 't1', answer: 'done', reason: 'answer', durationMs: 1 })

  const source = await sourceOf($)
  expect(source.includes('29967615:04')).toBe(false)
  expect(source.includes('>--</text>')).toBe(true)
})

test('a turn seen from its start shows how long it took', async ($: any, on: any) => {
  const clock = { now: NOW }
  engine(on, clock)
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.turn.start({ turnId: 't1', text: 'hi' })
  clock.now += 83_000
  await $.turn.complete({ turnId: 't1', answer: 'done', reason: 'answer', durationMs: 1 })

  expect((await sourceOf($)).includes('>1:23</text>')).toBe(true)
})
