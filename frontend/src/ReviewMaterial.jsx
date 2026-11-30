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
  
  export default function ReviewMaterial() {
    return (
      <main className="guide">
        <p className="lede">
          Essential linear algebra and transformer concepts behind how BiomedCLIP encodes chest X-rays, processes clinical indications, and computes attention maps.
        </p>
  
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
    )
  }
  