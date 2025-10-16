import { useState } from 'react'

/**
 * ItemImage component with fallback support for different item sprite versions
 * Tries version 800 first, then falls back to 860 if not found
 */
function ItemImage({ itemId, alt, className, style, title, showFallbackText = true }) {
  const [currentVersion, setCurrentVersion] = useState('800')
  const [imageError, setImageError] = useState(false)

  const handleImageError = (e) => {
    if (currentVersion === '800') {
      // Try version 860
      setCurrentVersion('860')
      setImageError(false)
    } else {
      // Both versions failed, show fallback
      setImageError(true)
      if (showFallbackText) {
        e.target.style.display = 'none'
        e.target.parentElement.textContent = '?'
      }
    }
  }

  if (imageError && !showFallbackText) {
    return null
  }

  return (
    <img 
      src={`https://item-images.ots.me/${currentVersion}/${itemId}.gif`}
      alt={alt || `Item ${itemId}`}
      title={title || `Item: ${itemId}`}
      className={className}
      style={style}
      onError={handleImageError}
    />
  )
}

export default ItemImage

