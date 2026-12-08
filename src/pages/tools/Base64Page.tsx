import { useState } from 'react'
import { ArrowRightLeft } from 'lucide-react'
import {
  ClearButton,
  CodeInput,
  CodeOutput,
  ExampleButton,
  PasteButton,
  ToggleGroup,
  ToolShell,
} from '../../components/tools/shared'
import {
  BASE64_ENCODED_EXAMPLE,
  BASE64_TEXT_EXAMPLE,
  decodeBase64,
  encodeBase64,
  type CodecResult,
} from '../../lib/codecs/base64'

type Mode = 'encode' | 'decode'

export default function Base64Page() {
  const [mode, setMode] = useState<Mode>('encode')
  const [input, setInput] = useState('')
  const [output, setOutput] = useState('')
  const [problem, setProblem] = useState<CodecResult | null>(null)

  function processConversion(val: string, currentMode: Mode) {
    if (!val.trim()) {
      setOutput('')
      setProblem(null)
      return
    }

    if (currentMode === 'encode') {
      const res = encodeBase64(val)
      if (res.error) {
        setProblem(res)
        setOutput('')
      } else {
        setProblem(null)
        setOutput(res.result)
      }
    } else {
      const res = decodeBase64(val)
      if (res.error) {
        setProblem(res)
        setOutput('')
      } else {
        setProblem(null)
        setOutput(res.result)
      }
    }
  }

  function handleInputChange(val: string) {
    setInput(val)
    processConversion(val, mode)
  }

  function handleModeChange(nextMode: Mode) {
    if (nextMode === mode) return
    setMode(nextMode)
    if (output) {
      setInput(output)
      processConversion(output, nextMode)
    } else {
      processConversion(input, nextMode)
    }
  }

  function handleClear() {
    setInput('')
    setOutput('')
    setProblem(null)
  }

  function handleLoadExample() {
    const exampleVal = mode === 'encode' ? BASE64_TEXT_EXAMPLE : BASE64_ENCODED_EXAMPLE
    setInput(exampleVal)
    processConversion(exampleVal, mode)
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault()
      processConversion(input, mode)
    }
  }

  return (
    <ToolShell
      toolId="base64"
      title="Base64"
      description="Codifica texto em Base64 e decodifica Base64 em texto, com suporte a Unicode."
      categoryId="developer"
      metaDescription="Codifique e decodifique Base64 online com suporte total a Unicode e UTF-8. Rápido, seguro e 100% executado no cliente."
    >
      <div className="flex flex-col gap-6">
        {/* 2-Column Responsive Workspace */}
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Left Column: Input Card */}
          <CodeInput
            id="base64-input"
            label={mode === 'encode' ? 'Texto de entrada' : 'Base64 de entrada'}
            value={input}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            placeholder={
              mode === 'encode'
                ? 'Digite ou cole o texto que deseja codificar…'
                : 'Cole o código Base64 para decodificar (ex: SGVsbG8gV29ybGQ=)…'
            }
            error={problem ? (problem.hint ?? problem.error) : null}
            errorTitle={problem?.error}
            errorLine={problem?.line}
            errorColumn={problem?.column}
            actions={
              <>
                <ExampleButton onLoadExample={handleLoadExample} label="Exemplo" />
                <PasteButton onPaste={(text) => handleInputChange(text)} />
                <ClearButton onClear={handleClear} disabled={!input && !output} />
              </>
            }
            footer={
              <div className="flex flex-col gap-4">
                <p className="text-[12px] text-subtle">
                  Atalho: <kbd className="font-sans font-medium text-slate-600">Ctrl + Enter</kbd> (
                  <kbd className="font-sans font-medium text-slate-600">⌘ + Enter</kbd> no Mac) executa a ação principal.
                </p>

                <div className="flex flex-wrap items-end gap-2">
                  <ToggleGroup
                    label="Operação"
                    value={mode}
                    onChange={handleModeChange}
                    options={[
                      { value: 'encode', label: 'Texto → Base64 (Codificar)' },
                      { value: 'decode', label: 'Base64 → Texto (Decodificar)' },
                    ]}
                  />
                  <button
                    type="button"
                    onClick={() => handleModeChange(mode === 'encode' ? 'decode' : 'encode')}
                    aria-label="Inverter operação e usar o resultado como entrada"
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-line-strong bg-white px-3.5 py-1.5 text-[12px] font-semibold text-slate-700 transition-[color,background-color,border-color,scale] duration-150 ease-out hover:border-ink hover:text-ink active:scale-[0.97]"
                  >
                    <ArrowRightLeft className="size-3" aria-hidden="true" />
                    <span>Inverter</span>
                  </button>
                </div>
              </div>
            }
          />

          {/* Right Column: Output Card */}
          <CodeOutput
            id="base64-output"
            label="Resultado"
            value={output}
            placeholder={
              mode === 'encode'
                ? 'O Base64 resultante aparecerá aqui…'
                : 'O texto decodificado aparecerá aqui…'
            }
            filename={mode === 'encode' ? 'devdrop-base64.txt' : 'devdrop-texto.txt'}
            mimeType="text/plain"
          />
        </div>
      </div>
    </ToolShell>
  )
}
