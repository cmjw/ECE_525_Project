import { useEffect, useState } from 'react'
import './code.css'

// Which part of the system each stage belongs to.
const KIND = {
  load: 'Frozen',
  image: 'Frozen',
  text: 'Frozen',
  arch: 'Trained by us',
  fusion: 'Trained by us',
  layer: 'Trained by us',
  data: 'Training',
  train: 'Training',
  readout: 'Inference',
}

// Live values for a stage, taken from the last model call made in the Viewer.
const facts = (id, result, run) => {
  if (!result || !run) return []
  const top = Object.entries(result.probs).sort((a, b) => b[1] - a[1])[0]
  switch (id) {
    case 'image':
      return [
        ['Image sent', `${run.name} (${Math.max(1, Math.round(run.bytes / 1024))} KB)`],
        ['Output', '197 tokens × 768 numbers'],
      ]
    case 'text':
      return [
        ['Words found', String(result.tokens.length)],
        ['Output', '64 tokens × 768 numbers (padded)'],
      ]
    case 'arch':
      return [
        ['Domain', run.domain],
        ['Labels scored', String(Object.keys(result.probs).length)],
      ]
    case 'fusion':
      return [
        ['Sequence', '1 + 197 + 64 = 262 tokens'],
        ['Patches hidden', String(run.masked)],
      ]
    case 'layer':
      return [['Attention matrix', '262 × 262 per layer, averaged over 4 heads']]
    case 'readout':
      return [
        ['Top score', top ? `${top[0]} ${top[1].toFixed(3)}` : 'none'],
        ['Round trip', `${run.ms} ms`],
      ]
    default:
      return []
  }
}

export default function CodeView({ result, run }) {
  const [stages, setStages] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let stale = false
    fetch('/api/source')
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.statusText))))
      .then((d) => !stale && setStages(d))
      .catch(() => !stale && setError("Can't load the code. Start the backend on port 8000, then open this page again."))
    return () => {
      stale = true
    }
  }, [])

  return (
    <main className="code">
      <p className="lede">
        Each stage shows the code that runs, read from the backend when this page opens. The values come from your last run in the
        Viewer.
      </p>
      {!run && <p className="hint">Run an example in the Viewer to fill in the values.</p>}
      {error && (
        <p className="status" data-state="error" role="alert">
          {error}
        </p>
      )}
      {!stages && !error && <p className="hint">Loading the code…</p>}
      {stages?.map((s) => {
        const rows = facts(s.id, result, run)
        return (
          <section key={s.id} className="stage">
            <h2 className="section-title">{s.title}</h2>
            <p className="stage-meta">
              {KIND[s.id] || 'Model'}, {s.file} line {s.line}
            </p>
            <p className="hint">{s.what}</p>
            {rows.length > 0 && (
              <dl className="facts">
                {rows.map(([k, v]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
            )}
            <details>
              <summary>Show code</summary>
              <pre className="src">
                <code>{s.code}</code>
              </pre>
            </details>
          </section>
        )
      })}
    </main>
  )
}
