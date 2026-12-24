import { useEffect, useMemo, useState } from 'react'
import { Check, Copy, X } from 'lucide-react'

interface HtmlInspectorProps {
  open: boolean
  title: string
  html: string
  onClose: () => void
}

/** Formatação simples de HTML (indentação por profundidade de tags). */
export function formatHtml(html: string): string {
  const compact = html.replace(/>\s+</g, '><').trim()
  const tokens = compact.split(/(<[^>]+>)/g).filter((t) => t.trim().length > 0)
  const voidTags = /^(input|br|img|hr|meta|link|source)$/
  let indent = 0
  const lines: string[] = []
  for (const raw of tokens) {
    const token = raw.trim()
    if (token.startsWith('</')) {
      indent = Math.max(indent - 1, 0)
      lines.push('  '.repeat(indent) + token)
      continue
    }
    lines.push('  '.repeat(indent) + token)
    const openMatch = token.match(/^<([a-zA-Z0-9-]+)/)
    if (
      openMatch &&
      !token.endsWith('/>') &&
      !voidTags.test(openMatch[1].toLowerCase()) &&
      !token.startsWith('<!--')
    ) {
      indent++
    }
  }
  return lines.join('\n')
}

export default function HtmlInspector({ open, title, html, onClose }: HtmlInspectorProps) {
  const [copied, setCopied] = useState(false)
  const formatted = useMemo(() => formatHtml(html), [html])

  useEffect(() => {
    if (!open) return
    setCopied(false)
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(formatted)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1500)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-box modal-box-lg"
        role="dialog"
        aria-modal="true"
        aria-labelledby="inspector-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-head">
          <h2 id="inspector-title">HTML — {title}</h2>
          <div className="modal-head-actions">
            <button type="button" className="btn btn-ghost" onClick={copy}>
              {copied ? <Check size={16} /> : <Copy size={16} />}{' '}
              {copied ? 'Copiado!' : 'Copiar'}
            </button>
            <button
              type="button"
              className="icon-btn"
              onClick={onClose}
              aria-label="Fechar inspetor de HTML"
            >
              <X size={19} />
            </button>
          </div>
        </div>
        <pre className="inspector-code">
          <code>{formatted}</code>
        </pre>
        <p className="inspector-note">
          Este é o HTML interno do card do desafio. Procure por <code>data-cy</code>,{' '}
          <code>id</code> e <code>aria-label</code> para montar seus seletores.
        </p>
      </div>
    </div>
  )
}
