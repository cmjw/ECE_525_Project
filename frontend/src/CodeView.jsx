import './code.css'

const KIND = {
  image: 'Frozen vision encoder',
  embedding: 'Fusion projection',
  text: 'Frozen text encoder',
  fusion: 'Trained by us',
  readout: 'Inference',
}

const PIPELINE_SEGMENTS = [
  {
    id: 'image',
    title: '1. Vision Transformer Patches',
    what: 'The image is padded and preprocessed before the pretrained vision transformer turns it into a sequence of image tokens. The patch splitting itself happens inside the BiomedCLIP vision trunk.',
    src: '/videos/vision_transformer_patches.mp4',
    file: 'backend/features.py · Extractor.image_tokens',
    code: `def pad_square(img):
    img = img.convert("RGB")
    return ImageOps.pad(img, (max(img.size),) * 2)

@torch.no_grad()
def image_tokens(self, data: bytes):  # (1, 197, 768)
    x = self.preprocess(pad_square(Image.open(io.BytesIO(data)))).unsqueeze(0)
    return self.model.visual.trunk.forward_features(x)`,
  },
  {
    id: 'embedding',
    title: '2. Vision Transformer Embeddings',
    what: 'The vision trunk returns one class token and 196 patch embeddings, each with 768 features. The fusion head projects those embeddings to its working dimension and adds an image-modality embedding.',
    src: '/videos/vision_transformer_embedding.mp4',
    file: 'backend/fusion.py · FusionClassifier.__init__',
    code: `self.img_proj = nn.Linear(d_in, d)
self.mod = nn.Embedding(2, d)  # 0 = image, 1 = text
self.cls = nn.Parameter(torch.randn(1, 1, d) * 0.02)`,
  },
  {
    id: 'text',
    title: '3. Text Tokenization and Embeddings',
    what: 'The indication is cleaned, split into a fixed sequence of word-piece token IDs, and passed through BiomedCLIP’s text transformer to produce contextual token embeddings.',
    src: '/videos/tokenization.mp4',
    file: 'backend/features.py · Extractor.text_tokens',
    code: `TXT_LEN = 64

def text_tokens(self, text: str):  # (1, 64, 768), ids (1, 64)
    ids = self.tokenizer([clean(text)], context_length=TXT_LEN)
    out = self.model.text.transformer(
        input_ids=ids,
        attention_mask=(ids != 0).long(),
    ).last_hidden_state
    return out, ids`,
  },
  {
    id: 'fusion',
    title: '4. Multimodal Transformer',
    what: 'The fusion head projects and concatenates image and text tokens. Each layer then applies self-attention across the joint sequence, allowing information from either modality to interact.',
    src: '/videos/multimodal_transformer.mp4',
    file: 'backend/fusion.py · FusionClassifier.forward and FusionLayer.forward',
    code: `x = torch.cat([
    self.cls.expand(B, -1, -1),
    self.img_proj(img.float()) + self.mod.weight[0],
    self.txt_proj(txt.float()) + self.mod.weight[1],
], 1)

h = self.n1(x)
a, w = self.attn(
    h, h, h,
    key_padding_mask=pad,
    need_weights=True,
    average_attn_weights=True,
)
x = x + a
return x + self.mlp(self.n2(x)), w`,
  },
  {
    id: 'readout',
    title: '5. Classification',
    what: 'The fusion token summarizes the combined sequence. The classification head maps it to one score per finding.',
    src: '/classification.png',
    file: 'backend/fusion.py · FusionClassifier.forward',
    code: `logits = self.head(x[:, 0])
return (logits, attns) if return_attn else logits`,
    image: true,
  },
]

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
    case 'fusion':
      return [
        ['Sequence', '1 + 197 + 64 = 262 tokens'],
        ['Patches hidden', String(run.masked)],
      ]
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
  return (
    <main className="code">
      <p className="lede">
        Each video is paired with the relevant code excerpt from this project. The excerpts are included here directly,
        so this page does not need to fetch source code from the backend.
      </p>
      {!run && <p className="hint">Run an example in the Viewer to see live values for the input, tokens, and predictions.</p>}
      {PIPELINE_SEGMENTS.map((segment) => {
        const rows = facts(segment.id, result, run)
        return (
          <section key={segment.id} className="stage">
            <h2 className="section-title">{segment.title}</h2>
            <p className="stage-meta">
              {KIND[segment.id]}, {segment.file}
            </p>
            <p className="hint">{segment.what}</p>
            {rows.length > 0 && (
              <dl className="facts">
                {rows.map(([key, value]) => (
                  <div key={key}>
                    <dt>{key}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
            )}
            <div className="stage-content">
              <div>
                {segment.image ? (
                  <img className="guide-media" src={segment.src} alt="Diagram of the model classification stage" />
                ) : (
                  <video className="guide-media" controls playsInline preload="metadata">
                    <source src={segment.src} type="video/mp4" />
                    Your browser does not support MP4 video.
                  </video>
                )}
              </div>
              <pre className="src">
                <code>{segment.code}</code>
              </pre>
            </div>
          </section>
        )
      })}
    </main>
  )
}
