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
      check: {
        question: 'What does a token embedding represent?',
        options: [
          'A vector of learned features for that token',
          'A probability distribution over the final diagnoses',
          'A single pixel from the input image',
        ],
        answer: 0,
        explanation: 'An embedding is a vector representation. The model learns features in those vector dimensions.',
      },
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
      check: {
        question: 'Why are query-key dot products divided by √dₖ?',
        options: [
          'To keep scores at a useful scale before softmax',
          'To make every attention weight equal',
          'To reduce the number of input tokens',
        ],
        answer: 0,
        explanation: 'Scaling helps prevent large dot products from making softmax overly peaked and gradients tiny.',
      },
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
      check: {
        question: 'In cross-attention, where do the keys and values come from?',
        options: [
          'The other modality from the one providing the queries',
          'Always the same token as the query',
          'Only from the final classification scores',
        ],
        answer: 0,
        explanation: 'Cross-attention connects modalities: queries come from one side and keys/values from the other.',
      },
    },
  ]

const QUIZ_QUESTIONS = [
  {
    question: 'If X contains token embeddings, what does XWQ produce?',
    options: ['Attention probabilities', 'Queries', 'The final class labels'],
    answer: 1,
    explanation: 'The learned projection WQ maps input embeddings to query vectors.',
  },
  {
    question: 'What shape does QKᵀ conceptually capture?',
    options: [
      'One score for the entire input',
      'The pixel dimensions of the image',
      'A score for each query-key pair',
    ],
    answer: 2,
    explanation: 'Each entry compares one query with one key, forming a pairwise score matrix.',
  },
  {
    question: 'What does softmax do to a row of attention scores?',
    options: [
      'Converts it into image patches',
      'Turns it into nonnegative weights that sum to 1',
      'Adds more query tokens',
    ],
    answer: 1,
    explanation: 'Softmax normalizes the scores into weights over the keys.',
  },
  {
    question: 'What is the key distinction between self-attention and cross-attention?',
    options: [
      'Self-attention only works on images',
      'Cross-attention does not use queries',
      'Cross-attention takes keys and values from a different sequence or modality',
    ],
    answer: 2,
    explanation: 'Self-attention relates elements within a sequence; cross-attention lets one sequence attend to another.',
  },
  {
    question: 'A vision transformer splits an image into patches. What happens next?',
    options: [
      'The patches are immediately converted to words',
      'Each patch is embedded as a vector, then used in attention',
      'Only the brightest patch is kept',
    ],
    answer: 1,
    explanation: 'Patch embeddings become the sequence of vectors processed by vision transformer layers.',
  },
]

const ATTENTION_TYPES = [
  {
    id: 'text',
    title: 'Text attention',
    label: 'Within the clinical indication',
    description:
      'Self-attention in the text encoder compares every word or subword token with every other token in the indication. A token can update its representation by gathering context from the rest of the sentence.',
    flow: 'Text tokens → Qₜ, Kₜ, Vₜ → softmax(QₜKₜᵀ / √d) Vₜ',
    example:
      'In “right pleural effusion,” attention can connect “right” with “pleural effusion,” helping the model preserve the location and clinical finding as one meaning.',
  },
  {
    id: 'vision',
    title: 'Vision attention',
    label: 'Within the X-ray',
    description:
      'The Vision Transformer divides the X-ray into a grid of image patches. Self-attention compares each patch with every other patch, allowing distant regions to contribute context to one patch.',
    flow: 'Image patches → Qᵥ, Kᵥ, Vᵥ → softmax(QᵥKᵥᵀ / √d) Vᵥ',
    example:
      'A patch near the lung apex can relate to a patch in the opposite lower lung, while later layers combine these relationships into anatomical and disease features.',
  },
  {
    id: 'cross',
    title: 'Cross attention',
    label: 'Between text and vision',
    description:
      'Cross attention uses queries from one modality and keys and values from the other. It aligns a word with the image regions or a patch with the words most likely to describe it.',
    flow: 'Text Q → vision K, V, or vision Q → text K, V',
    example:
      'The text token “effusion” can serve as a query and assign higher weight to patch keys in the lung base, while the overall fusion head produces a medical finding score.',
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

function QuickCheck({ check, id, selected, onAnswer }) {
  const isCorrect = selected === check.answer

  return (
    <fieldset className="quick-check">
      <legend>{check.question}</legend>
      <div className="question-options">
        {check.options.map((option, index) => (
          <label className="question-option" key={option}>
            <input
              type="radio"
              name={`quick-${id}`}
              checked={selected === index}
              onChange={() => onAnswer(index)}
            />
            {option}
          </label>
        ))}
      </div>
      {selected !== undefined && (
        <p className="question-feedback" data-correct={isCorrect}>
          {isCorrect ? 'That’s right. ' : 'Not quite. '}
          {check.explanation}
        </p>
      )}
    </fieldset>
  )
}

export default function App() {
  const [file, setFile] = useState(null)
  const [imageUrl, setImageUrl] = useState(null)
  const [text, setText] = useState('')
  const [result, setResult] = useState(null)
  const [selected, setSelected] = useState(null) // clicked word index; null = overall map
  const [status, setStatus] = useState(IDLE)
  const [testPattern, setTestPattern] = useState(false)

  const [page, setPage] = useState('viewer') // 'viewer' | 'guide' | 'code' | 'learn'
  const showGuide = page === 'guide'
  const showCode = page === 'code'
  const showLearn = page === 'learn'
  const [run, setRun] = useState(null) // facts about the last model call, for the Inspect code page
  const [attentionIndex, setAttentionIndex] = useState(0)
  const [attentionPlaying, setAttentionPlaying] = useState(true)
  const [quickAnswers, setQuickAnswers] = useState({})
  const [quizAnswers, setQuizAnswers] = useState({})
  const [quizSubmitted, setQuizSubmitted] = useState(false)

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

    useEffect(() => {
      if (!attentionPlaying || page !== 'learn') return undefined
      const timer = setInterval(() => {
        setAttentionIndex((index) => (index + 1) % ATTENTION_TYPES.length)
      }, 7000)
      return () => clearInterval(timer)
    }, [attentionPlaying, page])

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
  const activeAttention = ATTENTION_TYPES[attentionIndex]
  const quizScore = QUIZ_QUESTIONS.reduce(
    (score, question, index) => score + (quizAnswers[index] === question.answer ? 1 : 0),
    0,
  )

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
          {[
            ['viewer', 'Viewer'],
            ['learn', 'Learn & quiz'],
            ['guide', 'How it works'],
            ['code', 'Inspect code'],
          ].map(([id, label]) => (
            <button key={id} className="seg-button" aria-pressed={page === id} onClick={() => setPage(id)}>
              {label}
            </button>
          ))}
        </div>
      </header>

      {showCode ? (
        <CodeView result={result} run={run} />
      ) : showLearn ? (
        <main className="attention-page">
          <header className="attention-intro">
            <p className="attention-eyebrow">Learn and practice</p>
            <h2>Linear algebra and attention</h2>
            <p className="lede">
              Build the math foundation, explore how attention works across text and images, and check your
              understanding as you go.
            </p>
          </header>

          <section className="learning-foundations">
            {REVIEW_SECTIONS.map((section, sectionIndex) => (
              <article className="learning-section" key={section.title}>
                <h2 className="section-title">{section.title}</h2>
                <p>{section.summary}</p>
                <ul>
                  {section.items.map(({ term, detail }) => (
                    <li key={term} className="learning-item">
                      <strong>{term}:</strong> {detail}
                    </li>
                  ))}
                </ul>
                <QuickCheck
                  check={section.check}
                  id={sectionIndex}
                  selected={quickAnswers[sectionIndex]}
                  onAnswer={(answer) => setQuickAnswers((answers) => ({ ...answers, [sectionIndex]: answer }))}
                />
              </article>
            ))}
          </section>

          <section className="learning-attention">
            <header className="learning-section-heading">
              <p className="attention-eyebrow">Three ways attention connects information</p>
              <h2>Text, vision, and cross attention</h2>
              <p>
                Attention uses learned query, key, and value vectors to decide what information to combine.
                Use the controls to compare how that works within text, within an image, and between modalities.
              </p>
            </header>

          <div className="attention-tabs" role="tablist" aria-label="Attention type">
            {ATTENTION_TYPES.map(({ id, title, label }, index) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={attentionIndex === index}
                className="attention-tab"
                onClick={() => {
                  setAttentionIndex(index)
                  setAttentionPlaying(false)
                }}
              >
                <span className="attention-number" aria-hidden="true">{index + 1}</span>
                <span>
                  <span className="attention-kicker">{label}</span>
                  <strong>{title}</strong>
                </span>
              </button>
            ))}
          </div>

          <section className="attention-demo" aria-live="polite">
            <div className="attention-demo-heading">
              <div>
                <p className="attention-kicker">{activeAttention.label}</p>
                <h3>{activeAttention.title}</h3>
              </div>
              <div className="attention-controls">
                <button
                  type="button"
                  className="btn"
                  onClick={() => {
                    setAttentionIndex((attentionIndex - 1 + ATTENTION_TYPES.length) % ATTENTION_TYPES.length)
                    setAttentionPlaying(false)
                  }}
                  aria-label="Previous attention type"
                >
                  ←
                </button>
                <button
                  type="button"
                  className="btn"
                  onClick={() => setAttentionPlaying((playing) => !playing)}
                  aria-pressed={attentionPlaying}
                >
                  {attentionPlaying ? 'Pause' : 'Play'}
                </button>
                <button
                  type="button"
                  className="btn"
                  onClick={() => {
                    setAttentionIndex((attentionIndex + 1) % ATTENTION_TYPES.length)
                    setAttentionPlaying(false)
                  }}
                  aria-label="Next attention type"
                >
                  →
                </button>
              </div>
            </div>

            <div className="attention-stage" data-mode={activeAttention.id} key={activeAttention.id}>
              {activeAttention.id === 'text' && (
                <div className="text-matrix-demo" aria-label="Query tokens multiplied by key tokens">
                  <div className="matrix-side">
                    <span className="matrix-label">Q · tokens</span>
                    <div className="query-vector">
                      {['right', 'pleural', 'effusion'].map((token, index) => (
                        <span key={token} style={{ '--item-index': index }}>{token}</span>
                      ))}
                    </div>
                  </div>
                  <span className="matrix-symbol" aria-hidden="true">×</span>
                  <div className="matrix-side">
                    <span className="matrix-label">Kᵀ · tokens</span>
                    <div className="key-vector">
                      {['right', 'pleural', 'effusion'].map((token, index) => (
                        <span key={token} style={{ '--item-index': index }}>{token}</span>
                      ))}
                    </div>
                  </div>
                  <span className="matrix-arrow" aria-hidden="true">→</span>
                  <div className="score-matrix-wrap">
                    <span className="matrix-label">QKᵀ · similarity matrix</span>
                    <div className="score-matrix">
                      {Array.from({ length: 9 }, (_, index) => (
                        <span key={index} style={{ '--cell-index': index }}>
                          {((index * 17 + 28) % 91) / 100}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {activeAttention.id === 'vision' && (
                <div className="vision-pipeline" aria-label="Image patches flattened into query vectors">
                  <div className="image-patches-wrap">
                    <span className="pipeline-label">Split image</span>
                    <div className="patch-attention">
                      {Array.from({ length: 16 }, (_, index) => (
                        <span className="attention-patch" key={index} style={{ '--patch-index': index }} />
                      ))}
                    </div>
                  </div>
                  <span className="pipeline-arrow" aria-hidden="true">→</span>
                  <div className="flattened-patches">
                    <span className="pipeline-label">Flatten patches</span>
                    {Array.from({ length: 8 }, (_, index) => (
                      <span key={index} style={{ '--item-index': index }}>p{index + 1}</span>
                    ))}
                  </div>
                  <span className="pipeline-arrow" aria-hidden="true">→</span>
                  <div className="projection-block">
                    <span className="pipeline-label">Linear projections</span>
                    <span className="projection q-projection">Q</span>
                    <span className="projection k-projection">K</span>
                    <span className="projection v-projection">V</span>
                  </div>
                </div>
              )}

              {activeAttention.id === 'cross' && (
                <div className="cross-pipeline" aria-label="Image patches and text vectors mixed by cross attention">
                  <div className="cross-image-side">
                    <span className="pipeline-label">Image patches → vectors</span>
                    <div className="cross-patch-grid">
                      {Array.from({ length: 9 }, (_, index) => (
                        <span key={index} style={{ '--item-index': index }} />
                      ))}
                    </div>
                    <div className="cross-flat-vector">
                      {['p1', 'p2', 'p3', 'p4'].map((patch, index) => (
                        <span key={patch} style={{ '--item-index': index }}>{patch}</span>
                      ))}
                    </div>
                  </div>
                  <div className="cross-mixing" aria-hidden="true">
                    <span className="mix-arrow vision-mix">→ Q</span>
                    <span className="mix-arrow text-mix">← K, V</span>
                  </div>
                  <div className="cross-text-side">
                    <span className="pipeline-label">Text → vectors</span>
                    <div className="cross-text-vector">
                      {['right', 'pleural', 'effusion'].map((token, index) => (
                        <span key={token} style={{ '--item-index': index }}>{token}</span>
                      ))}
                    </div>
                  </div>
                  <div className="cross-output">
                    <span className="pipeline-label">Cross-attention output</span>
                    <span className="fusion-node">aligned features</span>
                  </div>
                </div>
              )}
            </div>

            <div className="attention-demo-copy">
              <p>{activeAttention.description}</p>
              <div className="attention-flow">{activeAttention.flow}</div>
              <p className="attention-example"><strong>Example:</strong> {activeAttention.example}</p>
            </div>
          </section>

          <aside className="attention-summary">
            <h3>How the three types work together</h3>
            <ol>
              <li>Text attention builds context between the clinical-indication tokens.</li>
              <li>Vision attention relates image patches across the X-ray.</li>
              <li>Cross attention and the fusion head align text and vision, then produce the finding scores.</li>
            </ol>
          </aside>

          <QuickCheck
            check={{
              question: 'Which attention type lets text tokens and image patches exchange information?',
              options: ['Text self-attention', 'Vision self-attention', 'Cross-attention'],
              answer: 2,
              explanation: 'Cross-attention connects queries from one modality with keys and values from another.',
            }}
            id="attention"
            selected={quickAnswers.attention}
            onAnswer={(answer) => setQuickAnswers((answers) => ({ ...answers, attention: answer }))}
          />
          </section>

          <section className="quiz-section" aria-labelledby="quiz-title">
            <p className="attention-eyebrow">Final check</p>
            <h2 id="quiz-title">Test your understanding</h2>
            <p>Choose an answer for each question, then submit to see your score and explanations.</p>
            <form
              onSubmit={(event) => {
                event.preventDefault()
                setQuizSubmitted(true)
              }}
            >
              {QUIZ_QUESTIONS.map((question, questionIndex) => (
                <fieldset className="quiz-question" key={question.question}>
                  <legend>{questionIndex + 1}. {question.question}</legend>
                  <div className="question-options">
                    {question.options.map((option, optionIndex) => (
                      <label className="question-option" key={option}>
                        <input
                          type="radio"
                          name={`quiz-${questionIndex}`}
                          checked={quizAnswers[questionIndex] === optionIndex}
                          onChange={() => {
                            setQuizAnswers((answers) => ({ ...answers, [questionIndex]: optionIndex }))
                            setQuizSubmitted(false)
                          }}
                        />
                        {option}
                      </label>
                    ))}
                  </div>
                  {quizSubmitted && (
                    <p className="question-feedback" data-correct={quizAnswers[questionIndex] === question.answer}>
                      {quizAnswers[questionIndex] === question.answer ? 'Correct. ' : 'Review this one. '}
                      {question.explanation}
                    </p>
                  )}
                </fieldset>
              ))}
              <div className="quiz-actions">
                <button className="btn quiz-submit" type="submit" disabled={Object.keys(quizAnswers).length !== QUIZ_QUESTIONS.length}>
                  Check answers
                </button>
                {quizSubmitted && (
                  <>
                    <strong className="quiz-score" role="status">
                      You scored {quizScore} of {QUIZ_QUESTIONS.length}.
                    </strong>
                    <button
                      className="btn"
                      type="button"
                      onClick={() => {
                        setQuizAnswers({})
                        setQuizSubmitted(false)
                      }}
                    >
                      Try again
                    </button>
                  </>
                )}
              </div>
            </form>
          </section>
        </main>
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
      )}

      <footer className="colophon">ECE 425/525 Project. Tatiana Rastoskueva, Kaycee Ridenhour, and Charlotte White.</footer>
    </div>
  )
}
