// @vitest-environment jsdom
import { useRef } from 'react'
import { act, cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ResultPeek } from './ResultPeek'

let report: (visible: boolean) => void = () => undefined

beforeEach(() => {
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(callback: (entries: Array<{ isIntersecting: boolean }>) => void) {
        report = (visible) => act(() => callback([{ isIntersecting: visible }]))
      }
      observe() {}
      disconnect() {}
    },
  )
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

function Harness({ value }: { value: string }) {
  const ref = useRef<HTMLDivElement>(null)
  return (
    <>
      <div ref={ref}>card</div>
      <ResultPeek targetRef={ref} value={value} />
    </>
  )
}

const pill = () => screen.queryByText('Resultado pronto')

describe('ResultPeek', () => {
  it('shows only for a new result that landed off screen, until the card is seen', () => {
    const { rerender } = render(<Harness value="" />)
    report(false)
    expect(pill()).toBeNull()

    rerender(<Harness value="{}" />)
    expect(pill()).not.toBeNull()
    expect(screen.getByRole('button', { name: 'Copiar' })).toBeTruthy()

    report(true) // scrolled to the result
    expect(pill()).toBeNull()

    report(false) // scrolled back to the input: same result, no pill
    expect(pill()).toBeNull()

    rerender(<Harness value='{"a":1}' />)
    expect(pill()).not.toBeNull()
  })

  it('stays away when the result is already on screen', () => {
    const { rerender } = render(<Harness value="" />)
    report(true)
    rerender(<Harness value="{}" />)
    expect(pill()).toBeNull()
  })
})
