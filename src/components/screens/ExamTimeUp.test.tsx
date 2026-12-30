/** Founder case 7: the exam timer runs out with questions unanswered, in the real app. */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, act } from '@testing-library/react'
import { App } from '@/App'
import { ALL_QUESTIONS, META } from '@/domain/questions'

vi.mock('@/analytics', async (importActual) => ({
  ...(await importActual<typeof import('@/analytics')>()),
  track: vi.fn(),
  conversion: vi.fn(),
  identify: vi.fn(),
}))

beforeEach(() => {
  localStorage.clear()
  vi.useFakeTimers()
})
afterEach(() => vi.useRealTimers())

function answer(wrong: boolean) {
  const q = ALL_QUESTIONS.find((x) => x.q === screen.getByRole('heading', { level: 2 }).textContent)!
  const opts = [...document.querySelectorAll<HTMLButtonElement>('button[data-state="idle"]')]
  const right = ['a', 'b', 'c'].indexOf(q.correct)
  fireEvent.click(opts[wrong ? (right + 1) % opts.length : right])
  fireEvent.click(screen.getByRole('button', { name: /Další|Dokončit/ }))
  return q
}

describe('exam timer expiry', () => {
  it('ends on its own and the review lists the wrong and the unanswered, each with its correct answer', () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: /Procvičovat/ }))
    fireEvent.click(screen.getByRole('button', { name: /Zkušební test/ }))
    const missed = answer(true)
    answer(false)

    act(() => {
      vi.advanceTimersByTime(30 * 60 * 1000 + 2000) // 30 min limit, no manual finish
    })

    expect(screen.getByText('Chybné odpovědi (1)')).toBeTruthy()
    const open = META.exam.totalQuestions - 2 // asked 2, the rest left blank
    expect(screen.getByText(`Nezodpovězené (${open})`)).toBeTruthy()
    // The wrong one is listed with its correct answer (letter and text, or the picture).
    const item = screen.getByText(missed.q).closest('li')!
    expect(item.textContent).toContain(`${missed.correct})`)
    // Every listed item, wrong or unanswered, carries a correct-answer line.
    const items = [...document.querySelectorAll('li')].filter((li) => li.querySelector('p.text-moss-400'))
    expect(items).toHaveLength(open + 1)
  })
})
