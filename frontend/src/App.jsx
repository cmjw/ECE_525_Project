import { useEffect, useState } from 'react'
import Heatmap from './Heatmap'
import Predictions from './Predictions'
import TokenChips from './TokenChips'
import Samples from './Samples'
import CodeView from './CodeView'

const VIDEOS = [
  { title: 'Vision Transformer Patches', src: '/videos/vision_transformer_patches.mp4' },
  { title: 'Vision Transformer Embeddings', src: '/videos/vision_transformer_embedding.mp4' },
  { title: 'Tokenization', src: '/videos/tokenization.mp4' },
  { title: 'Multimodal Transformer', src: '/videos/multimodal_transformer.mp4' },
]

const REVIEW_SECTIONS = [
    {
      title: '1. Linear Algebra Foundations',
      summary:
        'Transformers operate entirely on vectors and matrices. Understanding three core operations explains how image patches and clinical text are compared.',
      items: [
        {
          term: 'Embeddings (Vectors)',
          detail:
            'Each image patch (14×14 grid = 196 patches) and each text token is projected into a high-dimensional vector (e.g., d = 768) that encodes semantic features.',
        },
        {
          term: 'Dot Product (Similarity)',
          detail:
            'Computed as a · b = Σ(aᵢ × bᵢ). When two vectors point in the same direction, their dot product is large—measuring how relevant an image patch is to a word.',
        },
        {
          term: 'Matrix Multiplication (Linear Projections)',
          detail:
            'Multiplying an input matrix X by learned weight matrices (W_Q, W_K, W_V) rotates and scales embeddings into specialized subspaces for querying and matching.',
        },
        {
          term: 'Softmax (Probability Normalization)',
          detail:
            'Converts raw dot-product scores into positive weights that sum to 1: softmax(zᵢ) = exp(zᵢ) / Σ exp(zⱼ). These weights form the attention heatmap.',
        },
      ],
    },
    {
      title: '2. Scaled Dot-Product Attention',
      summary:
        'Every attention layer transforms input embeddings into three distinct roles—Queries, Keys, and Values—to route information across tokens.',
      items: [
        {
          term: 'Query (Q), Key (K), and Value (V)',
          detail:
            'Q = XW_Q ("what am I looking for?"), K = XW_K ("what information do I contain?"), and V = XW_V ("what content do I pass forward if selected?").',
        },
        {
          term: 'The Attention Equation',
          detail:
            'Attention(Q, K, V) = softmax((Q Kᵀ) / √dₖ) V. Multiplying Q by Kᵀ computes all pairwise similarity scores at once.',
        },
        {
          term: 'Why Scale by √dₖ?',
          detail:
            'As vector dimension dₖ grows, dot products grow large in magnitude, pushing softmax into flat regions with near-zero gradients. Dividing by √dₖ stabilizes training.',
        },
      ],
    },
    {
      title: '3. Multi-Head & Multimodal Attention',
      summary:
        'Instead of running one large attention operation, the model splits embeddings into multiple parallel "heads" and fuses vision with text.',
      items: [
        {
          term: 'Parallel Attention Heads',
          detail:
            'If d_model = 768 and there are 12 heads, each head operates on dₖ = 64 dimensions. One head can track anatomical boundaries while another tracks opacities or texture.',
        },
        {
          term: 'Concatenation & Output Projection',
          detail:
            'Outputs from all heads are concatenated back to 768 dimensions and multiplied by W_O: MultiHead(Q, K, V) = Concat(head₁, …, headₕ)W_O.',
        },
        {
          term: 'Cross-Modal Fusion (BiomedCLIP)',
          detail:
            'Vision Transformer patch embeddings and clinical text token embeddings are projected into a shared space, allowing word queries ("pleural effusion") to highlight matching X-ray regions.',
        },
      ],
    },
  ]

const TOOLS = [
  { id: 'off', label: 'View' },
  { id: 'draw', label: 'Mask' },
  { id: 'erase', label: 'Unmask' },
]

// Check alignment
const TEST_GRID = Array.from({ length: 196 }, (_, k) => {
  const row = Math.floor(k / 14)
  const col = k % 14
  return row < 3 && col < 3 ? 1 : row === 0 && col < 9 ? 0.5 : 0
})

const emptyMask = () => Array(196).fill(false) // true = this 14x14 cell is masked
const IDLE = { state: 'idle', message: '' }

export default function App() {
  const [file, setFile] = useState(null)
  const [imageUrl, setImageUrl] = useState(null)
  const [text, setText] = useState('')
  const [result, setResult] = useState(null)
  const [selected, setSelected] = useState(null) // clicked word index; null = overall map
  const [status, setStatus] = useState(IDLE)
  const [testPattern, setTestPattern] = useState(false)

  const [page, setPage] = useState('viewer') // 'viewer' | 'guide' | 'code' | 'review'
  const showGuide = page === 'guide'
  const showReview = page === 'review'
  const showCode = page === 'code'
  const [run, setRun] = useState(null) // facts about the last model call, for the Inspect code page

  const [mask, setMask] = useState(emptyMask)
  const [tool, setTool] = useState('off') // 'off' | 'draw' | 'erase'
  const [opacity, setOpacity] = useState(0.5)
  const [manifest, setManifest] = useState(null)
  const [domain, setDomain] = useState('cxr')
  const [sampleId, setSampleId] = useState(null)

  // Process file upload
  const onFile = (f, sid = null) => {
    if (!f) return
    if (!/^image\/(png|jpeg)$/.test(f.type)) {
      setStatus({ state: 'error', message: 'Use a PNG or JPEG image.' })
      return
    }
    if (imageUrl) URL.revokeObjectURL(imageUrl)
    setFile(f)
    setSampleId(sid)
    setImageUrl(URL.createObjectURL(f))
    setMask(emptyMask())
    setSelected(null)
    setStatus(IDLE)
  }

    useEffect(() => {
    fetch('/samples/manifest.json')
      .then((r) => (r.ok ? r.json() : null))
      .then(setManifest)
      .catch(() => {})
  }, [])

  const pickImage = async (s) => {
    try {
      const res = await fetch(s.src)
      if (!res.ok || !(res.headers.get('content-type') || '').startsWith('image/')) throw new Error('missing')
      const type = /\.png$/i.test(s.src) ? 'image/png' : 'image/jpeg'
      onFile(new File([await res.blob()], s.src.split('/').pop(), { type }), s.id)
      const t = manifest.texts.find((x) => x.id === s.text)
      if (t) setText(t.text)
    } catch {
      setStatus({ state: 'error', message: 'Could not load that example image.' })
    }
  }

  useEffect(() => {
    if (!file) return
    const ctrl = new AbortController()
    const timer = setTimeout(async () => {
      setStatus({ state: 'running', message: 'Running the model…' })
      const body = new FormData()
      body.append('image', file)
      body.append('text', text)
      body.append('domain', domain)
      body.append('patch_mask', mask.map((m) => (m ? '1' : '0')).join(''))
      try {
        const t0 = performance.now()
        const res = await fetch('/api/predict', { method: 'POST', body, signal: ctrl.signal })
        if (!res.ok) {
          const detail = (await res.json().catch(() => null))?.detail
          throw new Error(
            detail ||
              (res.status >= 500
                ? 'The model server returned an error. Check that the backend is running on port 8000, and read its terminal output.'
                : res.statusText),
          )
        }
        const data = await res.json()
        setResult(data)
        setRun({ ms: Math.round(performance.now() - t0), name: file.name, bytes: file.size, domain, masked: mask.filter(Boolean).length })
        setSelected((s) => (s !== null && s < data.tokens.length ? s : null))
        setStatus(IDLE)
      } catch (e) {
        if (e.name === 'AbortError') return
        const unreachable = /fetch|network/i.test(e.message)
        setStatus({
          state: 'error',
          message: unreachable ? "Can't reach the model server. Start the backend on port 8000, then change anything to retry." : e.message,
        })
      }
    }, 300)
    return () => {
      clearTimeout(timer)
      ctrl.abort()
    }
  }, [file, text, mask, domain])

  const maskedCount = mask.filter(Boolean).length
  const map = result && (selected === null ? result.image_attention : result.token_attention[selected])
  const values = testPattern ? TEST_GRID : map
  const caption = result && (selected === null ? 'Overall attention' : `Where "${result.tokens[selected].token}" looks`)
  const raw = result && {
    ...result,
    image_attention: `[${result.image_attention.length} values]`,
    token_attention: `[${result.token_attention.length} maps]`,
  }

  const filePicker = (className, label) => (
    <label className={className}>
      {label}
      <input
        className="visually-hidden"
        type="file"
        accept="image/png,image/jpeg"
        onChange={(e) => {
          onFile(e.target.files[0])
          e.target.value = '' // allow choosing the same file again
        }}
      />
    </label>
  )

  return (
    <div className="app">
      <header className="masthead">
        <div>
          <h1 className="title">Multimodal Medical Attention Visualizer</h1>
          <p className="lede">
           ECE 425/525 Project by Tatiana Rastoskueva, Kaycee Ridenhour, and Charlotte White.
            Uses BiomedCLIP, a pretrained biomedical image and text model, with a custom fusion head trained on chest
            X-rays (Open-i) and skin lesions (PAD-UFES-20), to demonstrate visual and textual attention when it predicts medical findings.
          </p>
        </div>
        <div className="seg" role="group" aria-label="Page">
          {[['viewer', 'Viewer'], ['guide', 'How it works'], ['code', 'Inspect code'], ['review', 'Linear Algebra & Transformer Review']].map(([id, label]) => (
            <button key={id} className="seg-button" aria-pressed={page === id} onClick={() => setPage(id)}>
              {label}
            </button>
          ))}
        </div>
      </header>

      {showCode ? (
        <CodeView result={result} run={run} />
      ) : showGuide ? (
        <main className="guide">
          <p className="lede">The following are short animations of each stage for the architecture, from the image patches to the final classification.</p>
          {VIDEOS.map(({ title, src }) => (
            <section key={title}>
              <h2 className="section-title">{title}</h2>
              <video className="guide-media" controls playsInline preload="metadata">
                <source src={src} type="video/mp4" />
                Your browser does not support MP4 video.
              </video>
            </section>
          ))}
          <section>
            <h2 className="section-title">Classification</h2>
            <img className="guide-media" src="/classification.png" alt="Diagram of the classification stage" />
          </section>
        </main>
      ) : (  showReview ? (   
        <main className="review">
          <p className="lede">Essential linear algebra and transformer concepts behind how BiomedCLIP encodes and processes data.</p>
          {REVIEW_SECTIONS.map((section) => (
          <section key={section.title}>
            <h2 className="section-title">{section.title}</h2>
            <p>{section.summary}</p>
            <ul>
              {section.items.map(({ term, detail }) => (
                <li key={term} style={{ marginBottom: '0.75rem' }}>
                  <strong>{term}:</strong> {detail}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </main>
    ) : (
        <>
          <main className="workspace">
            <section className="viewer" aria-label="X-ray viewer">
              <div
                className="film"
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault()
                  onFile(e.dataTransfer.files[0])
                }}
              >
                {imageUrl ? (
                  <Heatmap imageUrl={imageUrl} values={values} mask={mask} onMaskChange={setMask} tool={tool} opacity={opacity} />
                ) : (
                  <label className="drop">
                    <span className="drop-title">Add a chest X-ray</span>
                    <span className="drop-hint">Drop a PNG or JPEG here, or choose a file.</span>
                    <input
                      className="visually-hidden"
                      type="file"
                      accept="image/png,image/jpeg"
                      onChange={(e) => {
                        onFile(e.target.files[0])
                        e.target.value = ''
                      }}
                    />
                  </label>
                )}
              </div>

              {imageUrl && (
                <>
                  <div className="toolbar">
                    <div className="seg" role="group" aria-label="Mask tool">
                      {TOOLS.map((t) => (
                        <button key={t.id} className="seg-button" aria-pressed={tool === t.id} onClick={() => setTool(t.id)}>
                          {t.label}
                        </button>
                      ))}
                    </div>
                    <button className="btn" onClick={() => setMask(emptyMask())} disabled={maskedCount === 0}>
                      Clear mask
                    </button>
                    {filePicker('btn', 'Replace image')}
                  </div>
                  <p className="meta">
                    {maskedCount} of 196 cells masked. Masked cells are hidden from the model's attention.
                  </p>

                  <div className="overlay-row">
                    <label htmlFor="overlay">Overlay</label>
                    <input
                      id="overlay"
                      className="overlay-slider"
                      type="range"
                      min="0"
                      max="1"
                      step="0.05"
                      value={opacity}
                      onChange={(e) => setOpacity(+e.target.value)}
                    />
                    <span className="legend">
                      less
                      <span className="ramp" aria-hidden="true" />
                      more attention
                    </span>
                  </div>
                  {caption && <p className="caption">{caption}</p>}
                </>
              )}
            </section>

            <section className="side" aria-label="Inputs and results">
              {result?.mock && <p className="banner">Mock model is on: scores and maps are random.</p>}

              <Samples
                manifest={manifest}
                domain={domain}
                onDomain={setDomain}
                imageId={sampleId}
                onImage={pickImage}
              />

              <div>
                <label className="section-title" htmlFor="indication">
                  Clinical indication
                </label>
                <p className="hint">Enter up to 64 tokens.</p>
                <textarea
                  id="indication"
                  className="field"
                  value={text}
                  onChange={(e) => {
                    setText(e.target.value)
                    setSelected(null)
                  }}
                  placeholder="For example: shortness of breath, decreased breath sounds on the right"
                />
                <p className="status" role="status" data-state={status.state}>
                  {status.message}
                </p>
              </div>

              {result ? (
                <div className="results" data-stale={status.state === 'error'}>
                  <Predictions probs={result.probs} />
                  <div>
                    <h2 className="section-title">Words</h2>
                    <p className="hint">
                      Shading shows how much the model attends to each word. Select a word to see where it looks in the image.
                    </p>
                    <TokenChips tokens={result.tokens} selected={selected} onSelect={setSelected} />
                  </div>
                </div>
              ) : (
                <p className="placeholder">Scores and word attention appear here once an X-ray is added.</p>
              )}
            </section>
          </main>

          <details className="debug">
            <summary className="debug-summary">Debug tools</summary>
            <label className="check">
              <input type="checkbox" checked={testPattern} onChange={(e) => setTestPattern(e.target.checked)} /> Show alignment
              test pattern
            </label>
            {raw && <pre className="raw">{JSON.stringify(raw, null, 2)}</pre>}
          </details>
        </>
      ))}

      <footer className="colophon">ECE 425/525 Project. Tatiana Rastoskueva, Kaycee Ridenhour, and Charlotte White.</footer>
    </div>
  )
}
