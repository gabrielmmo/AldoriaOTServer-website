import { useEffect } from 'react'
import { linkStore } from '../../constants'
import { useAuth } from '../../contexts/AuthContext'

function StoreItemInfoDialog({ isOpen, onClose, item }) {
  const { user } = useAuth()
  // Handle escape key to close dialog
  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === 'Escape') {
        onClose()
      }
    }

    if (isOpen) {
      document.addEventListener('keydown', handleEscape)
      // Prevent body scroll when dialog is open
      document.body.style.overflow = 'hidden'
    }

    return () => {
      document.removeEventListener('keydown', handleEscape)
      document.body.style.overflow = 'unset'
    }
  }, [isOpen, onClose])

  if (!isOpen || !item) return null

  return (
    <section className="fixed -inset-6 bg-black bg-opacity-70 z-50 flex items-center justify-center">
      <div className="bg-backgroundBeige border-4 border-gray-500 ring-1 ring-black max-w-md w-full mx-4 max-h-[80vh] flex flex-col">
        {/* Header */}
        <div 
          className="px-4 flex items-center justify-between"
          style={{
            backgroundImage: 'url("/ui/title-blue.jpg")',
            backgroundRepeat: 'repeat-x',
            backgroundPosition: 'left top'
          }}
        >
          <h2 
            className="text-white font-belwe text-xl font-bold"
            style={{
              textShadow: '-1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000, 1px 1px 0 #000'
            }}
          >
            {item.service_name}
          </h2>
          
          {/* Close Button */}
          <button
            onClick={onClose}
            className="text-fontBeige hover:text-white transition-colors duration-200 p-1"
            title="Fechar"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="white">
              <path stroke="none" d="M0 0h24v24H0z" fill="none"/>
              <path d="M19 2h-14a3 3 0 0 0 -3 3v14a3 3 0 0 0 3 3h14a3 3 0 0 0 3 -3v-14a3 3 0 0 0 -3 -3zm-9.387 6.21l.094 .083l2.293 2.292l2.293 -2.292a1 1 0 0 1 1.497 1.32l-.083 .094l-2.292 2.293l2.292 2.293a1 1 0 0 1 -1.32 1.497l-.094 -.083l-2.293 -2.292l-2.293 2.292a1 1 0 0 1 -1.497 -1.32l.083 -.094l2.292 -2.293l-2.292 -2.293a1 1 0 0 1 1.32 -1.497z" />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="p-6 flex flex-col overflow-y-auto">
          {/* Image */}
          {item.image && (
            <div className="flex justify-center mb-6">
              <img 
                src={item.image} 
                alt={item.service_name}
                className="w-1/2 h-auto object-contain"
              />
            </div>
          )}
          
          {/* Description */}
          <div className="flex-grow mb-6 mx-auto">
            <p className="text-fontBrown whitespace-pre-wrap">{item.service_description || 'Nenhuma descrição disponível.'}</p>
          </div>

          {/* Purchase Button or Login Message */}
          <div className="flex justify-center">
            {user ? (
              <button
                onClick={() => window.open(linkStore, '_blank')}
                className="
                  w-64 text-3xl font-belwe py-3
                  border-2 border-black rounded-md
                  transition-all duration-200
                  hover:brightness-110
                  bg-gradient-to-b from-green-500 to-green-700
                  text-white
                "
                style={{
                  textShadow: '-1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000, 2px 2px 0 #000',
                  boxShadow: 'inset 0 1px 0 rgba(255,255,255,.35), inset 0 -2px 0 rgba(0, 0, 0, 0.45), inset 0 0 0 1px #B8860B'
                }}
              >
                {item.price ? `R$ ${item.price}` : 'Consultar Preço'}
              </button>
            ) : (
              <div className="text-lg text-fontBrown italic">
                Faça login para ver o preço
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

export default StoreItemInfoDialog
