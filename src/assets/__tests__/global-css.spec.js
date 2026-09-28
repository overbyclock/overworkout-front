import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'

const css = readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), '../global.css'), 'utf-8')

describe('global.css - diálogos básicos de Quasar ($q.dialog)', () => {
  it('.q-dialog-plugin define fondo y texto propios (no hereda el blanco del body)', () => {
    const rule = css.match(/\.q-dialog-plugin\s*\{[^}]*\}/)

    expect(rule).not.toBeNull()
    expect(rule[0]).toMatch(/background-color:\s*var\(--surface-secondary\)/)
    expect(rule[0]).toMatch(/color:\s*var\(--text-primary\)/)
  })
})
