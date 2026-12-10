import './samples.css'

// Example cases: each image loads with its own indication. Everything shown comes from
// public/samples/manifest.json, so adding a domain later only means adding entries there.
export default function Samples({ manifest, domain, onDomain, imageId, onImage }) {
  if (!manifest) return null
  const { domains, images } = manifest
  const shownImages = images.filter((i) => i.domain === domain)

  return (
    <div className="examples">
      <div>
        <h2 className="section-title">Examples</h2>
        <p className="hint">Choose the image type, then pick a case. Each one loads with its own indication, which you can edit. The type decides which labels are scored, including for your own uploads.</p>
      </div>

      {domains.length > 1 && (
        <div className="seg" role="group" aria-label="Example domain">
          {domains.map((d) => (
            <button key={d.id} className="seg-button" aria-pressed={domain === d.id} onClick={() => onDomain(d.id)}>
              {d.label}
            </button>
          ))}
        </div>
      )}

      <div className="thumbs" role="group" aria-label="Example images">
        {shownImages.map((i) => (
          <button key={i.id} className="thumb" aria-pressed={i.id === imageId} onClick={() => onImage(i)}>
            <img src={i.src} alt="" loading="lazy" />
            <span>{i.title}</span>
          </button>
        ))}
      </div>

    </div>
  )
}
