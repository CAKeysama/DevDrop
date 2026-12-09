// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import ToolsPage from './ToolsPage'

afterEach(cleanup)

function open(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <ToolsPage />
    </MemoryRouter>,
  )
}

describe('catalog search with typos', () => {
  it('shows what the visitor probably meant, with its results', () => {
    open('/tools?q=cpg')
    expect(screen.getByText(/Nada para “cpg”\. Você quis dizer/)).toBeTruthy()
    expect(screen.getByRole('link', { name: 'cpf' }).getAttribute('href')).toBe('/tools?q=cpf')
    expect(screen.getByRole('link', { name: /^CPF/ }).getAttribute('href')).toBe('/tools/cpf')
    expect(screen.queryByText('Nenhuma ferramenta encontrada')).toBeNull()
  })

  it('switches the search to the suggestion when it is clicked', async () => {
    const user = userEvent.setup()
    open('/tools?q=jsno')
    await user.click(screen.getByRole('link', { name: 'json' }))
    expect((screen.getByRole('searchbox') as HTMLInputElement).value).toBe('json')
    expect(screen.queryByText(/Você quis dizer/)).toBeNull()
  })

  it('keeps the empty state when nothing is close', () => {
    open('/tools?q=xyzzy')
    expect(screen.getByText('Nenhuma ferramenta encontrada')).toBeTruthy()
    expect(screen.queryByText(/Você quis dizer/)).toBeNull()
  })
})
