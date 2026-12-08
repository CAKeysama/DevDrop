// @vitest-environment jsdom
import type { ComponentType } from 'react'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import Base64Page from './Base64Page'
import JsonFormatterPage from './JsonFormatterPage'
import UrlEncoderPage from './UrlEncoderPage'
import XmlFormatterPage from './XmlFormatterPage'

afterEach(cleanup)

function open(Page: ComponentType) {
  const user = userEvent.setup()
  render(
    <MemoryRouter>
      <Page />
    </MemoryRouter>,
  )
  return user
}

const area = (id: string) => document.getElementById(id) as HTMLTextAreaElement
const type = (id: string, value: string) => fireEvent.change(area(id), { target: { value } })
const errorText = () =>
  screen
    .getAllByRole('status')
    .map((element) => element.textContent)
    .join(' ')

describe('error messages of the developer tools', () => {
  it('JSON: says what is wrong in Portuguese and takes the cursor to it', async () => {
    const user = open(JsonFormatterPage)
    type('json-input', '{\n  "a": 1,\n}')

    const jump = await screen.findByRole('button', { name: /Linha 2, coluna 9/ })
    expect(errorText()).toMatch(/Vírgula sobrando antes de }/)
    expect(errorText()).toMatch(/Apague a vírgula/)
    expect(errorText()).not.toMatch(/Unexpected|JSON\.parse|position/)

    await user.click(jump)
    const input = area('json-input')
    expect(document.activeElement).toBe(input)
    expect(input.selectionStart).toBe('{\n  "a": 1'.length)
  })

  it('XML: translates the validator message', async () => {
    open(XmlFormatterPage)
    type('xml-input', '<a>\n  <b>\n</a>')
    await waitFor(() => expect(errorText()).toMatch(/Esperávamos <\/b>, mas veio <\/a>/))
    expect(screen.getByRole('button', { name: /Linha 3/ })).toBeTruthy()
  })

  it('Base64: operation is a pressed toggle and errors point at the character', async () => {
    const user = open(Base64Page)
    const encode = screen.getByRole('button', { name: /Codificar/ })
    const decode = screen.getByRole('button', { name: /Decodificar/ })
    expect(encode.getAttribute('aria-pressed')).toBe('true')

    await user.click(decode)
    expect(decode.getAttribute('aria-pressed')).toBe('true')
    expect(encode.getAttribute('aria-pressed')).toBe('false')

    type('base64-input', 'SGVsbG8gV29y!bGQ=')
    expect(errorText()).toMatch(/Caractere que não existe em Base64: !/)
    expect(screen.getByRole('button', { name: /Linha 1, coluna 13/ })).toBeTruthy()
  })

  it('URL: explains a broken percent sequence', async () => {
    const user = open(UrlEncoderPage)
    await user.click(screen.getByRole('button', { name: /^Decodificar/ }))
    type('url-input', 'busca=100%')
    expect(errorText()).toMatch(/Sequência incompleta: %/)
    expect(errorText()).toMatch(/%25/)
  })
})
