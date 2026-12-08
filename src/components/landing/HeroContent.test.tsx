// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { HeroContent } from './HeroContent'

afterEach(cleanup)

function Catalog() {
  const location = useLocation()
  return <p>catálogo {location.search}</p>
}

function renderHero() {
  const user = userEvent.setup()
  render(
    <MemoryRouter>
      <Routes>
        <Route
          path="/"
          element={
            <>
              <HeroContent />
              <textarea aria-label="outro campo" />
            </>
          }
        />
        <Route path="/tools" element={<Catalog />} />
      </Routes>
    </MemoryRouter>,
  )
  return user
}

describe('hero search', () => {
  it('is the hero action: "/" focuses it and Enter opens the catalog filtered', async () => {
    const user = renderHero()
    const search = screen.getByRole('searchbox', { name: 'Buscar ferramentas' })
    expect(search.getAttribute('aria-keyshortcuts')).toBe('/')

    await user.keyboard('/')
    expect(document.activeElement).toBe(search)
    // The slash opened the search; it is not typed into it.
    expect((search as HTMLInputElement).value).toBe('')

    await user.keyboard('json{Enter}')
    expect(await screen.findByText('catálogo ?q=json')).toBeTruthy()
  })

  it('leaves "/" alone while typing in another field', async () => {
    const user = renderHero()
    const other = screen.getByRole('textbox', { name: 'outro campo' })
    await user.click(other)
    await user.keyboard('a/b')
    expect((other as HTMLTextAreaElement).value).toBe('a/b')
    expect(document.activeElement).toBe(other)
  })

  it('offers shortcuts to the most used tools', () => {
    renderHero()
    expect(screen.getByRole('link', { name: 'Formatador JSON' }).getAttribute('href')).toBe('/tools/json-formatter')
    expect(screen.getByRole('link', { name: 'Ver todas' }).getAttribute('href')).toBe('/tools')
  })
})
