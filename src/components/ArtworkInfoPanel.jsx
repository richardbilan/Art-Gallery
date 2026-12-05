import { useEffect } from 'react'
import './ArtworkInfoPanel.css'

function ArtworkInfoPanel({ artwork, onClose }) {
  useEffect(() => {
    if (!artwork) return undefined

    const handleEscape = (event) => {
      if (event.code === 'Escape') onClose()
    }

    window.addEventListener('keydown', handleEscape)
    return () => window.removeEventListener('keydown', handleEscape)
  }, [artwork, onClose])

  if (!artwork) return null

  return (
    <div className="artwork-panel-backdrop" onPointerDown={(event) => event.stopPropagation()}>
      <article className="artwork-info-panel" role="dialog" aria-modal="true" aria-labelledby="artwork-panel-title">
        <button type="button" className="artwork-panel-close" aria-label="Close artwork details" onClick={onClose}>
          X
        </button>

        <div className="artwork-panel-content">
          <div className="artwork-panel-copy">
            <div className="artwork-panel-image-wrap">
              <img className="artwork-panel-image" src={artwork.image} alt={`${artwork.title} artwork`} />
            </div>

            <p className="artwork-panel-eyebrow">Artwork {String(artwork.id).padStart(2, '0')}</p>
            <h2 id="artwork-panel-title">{artwork.title}</h2>
            <p className="artwork-panel-artist">{artwork.artist}</p>

            <dl className="artwork-panel-meta">
              <div><dt>Year</dt><dd>{artwork.year}</dd></div>
              <div><dt>Category</dt><dd>{artwork.category}</dd></div>
              <div><dt>Medium</dt><dd>{artwork.medium}</dd></div>
            </dl>

            <p className="artwork-panel-description">{artwork.description}</p>
          </div>
        </div>
      </article>
    </div>
  )
}

export default ArtworkInfoPanel
