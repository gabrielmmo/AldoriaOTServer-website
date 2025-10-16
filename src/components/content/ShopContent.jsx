import { useState, useEffect } from 'react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../contexts/AuthContext'
import NewStoreItemDialog from '../dialogs/NewStoreItemDialog'
import StoreItemInfoDialog from '../dialogs/StoreItemInfoDialog'
import ManageStoreCategoriesDialog from '../dialogs/ManageStoreCategoriesDialog'

function ShopContent() {
  const { user, isStaff } = useAuth()
  const [storeItems, setStoreItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [isStoreDialogOpen, setIsStoreDialogOpen] = useState(false)
  const [editingItem, setEditingItem] = useState(null)
  const [selectedItem, setSelectedItem] = useState(null)
  const [isInfoDialogOpen, setIsInfoDialogOpen] = useState(false)
  const [isCategoriesDialogOpen, setIsCategoriesDialogOpen] = useState(false)
  useEffect(() => {
    fetchStoreItems()
  }, [])

  const fetchStoreItems = async () => {
    try {
      setLoading(true)
      const { data, error } = await supabase
        .from('store')
        .select(`
          *,
          categoria_store (
            id,
            category_name,
            category_order
          )
        `)
        .order('service_name', { ascending: true })

      if (error) {
        throw error
      }

      setStoreItems(data || [])
    } catch (err) {
      console.error('Error fetching store items:', err)
      setError('Erro ao carregar itens da loja')
    } finally {
      setLoading(false)
    }
  }

  const handleDialogSuccess = () => {
    fetchStoreItems() // Refresh the items list
    setEditingItem(null)
  }

  const handleEditItem = (item) => {
    setEditingItem(item)
    setIsStoreDialogOpen(true)
  }

  // Group all items by category
  const groupedItems = storeItems.reduce((groups, item) => {
    const categoryName = item.categoria_store?.category_name || 'Outros'
    const categoryOrder = item.categoria_store?.category_order ?? 999
    
    if (!groups[categoryName]) {
      groups[categoryName] = {
        items: [],
        order: categoryOrder
      }
    }
    groups[categoryName].items.push(item)
    return groups
  }, {})

  // Card style constants
  const CARD_STYLES = {
    dimensions: "w-full max-w-4xl min-h-[10px]", // Minimum height, can grow
    base: "bg-backgroundBeigeDark p-4 transition-all duration-300 border-2 ring-2",
    hover: "hover:bg-opacity-90", // Subtle hover effect
    regular: {
      border: "border-[#FAF0D7] ring-[#5F4D41]",
      shadow: "shadow-[5px_8px_4px_rgba(135,96,63,0.9)]",
      text: "text-fontBrown",
      button: "[background:linear-gradient(180deg,#0a2bb8_0%,#0b42ff_38%,#0b4bff_50%,#0b35e2_62%,#08259d_100%)] text-[#FCD954]",
      buttonShadow: "inset 0 1px 0 rgba(255,255,255,.35), inset 0 -2px 0 rgba(0, 0, 0, 0.45), inset 0 0 0 1px #0a1f86"
    },
    highlighted: {
      border: "border-[#FFD700] ring-[#B8860B]",
      shadow: "shadow-[5px_8px_4px_rgba(135,96,63,0.9)]",
      text: "text-amber-800",
      button: "[background:linear-gradient(180deg,#FFB347_0%,#FFD700_38%,#FFD700_50%,#FFB347_62%,#B8860B_100%)] text-white",
      buttonShadow: "inset 0 1px 0 rgba(255,255,255,.35), inset 0 -2px 0 rgba(0, 0, 0, 0.45), inset 0 0 0 1px #B8860B"
    }
  }

  const StoreItemCard = ({ item }) => {
    const isHighlighted = item.highlight === true
    const styles = isHighlighted ? CARD_STYLES.highlighted : CARD_STYLES.regular
    
    return (
      <div className={`relative mx-auto ${CARD_STYLES.dimensions} ${CARD_STYLES.base} ${CARD_STYLES.hover} ${styles.border} ${styles.shadow}`}>
        {/* Edit button */}
        {isStaff && (
          <button
            onClick={(e) => {
              e.stopPropagation()
              handleEditItem(item)
            }}
            className="absolute top-0 right-0 bg-blue-600 hover:bg-blue-700 text-white p-1.5 rounded-md z-10"
            title="Editar item"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
            </svg>
          </button>
        )}
        
        {/* Main Container - Horizontal Layout */}
        <div className="flex h-full gap-2">
          {/* Image Section */}
          <div className="flex-shrink-0 w-[50px] flex items-center justify-center relative">
            {isHighlighted && (
              <div className="absolute inset-0 bg-amber-400 opacity-10 animate-pulse rounded-full filter blur-xl"></div>
            )}
            {item.image ? (
              <img 
                src={item.image} 
                alt={item.service_name}
                className="max-h-[140px] w-auto object-contain relative z-10"
                onError={(e) => {
                  e.target.style.display = 'none'
                  e.target.nextSibling.style.display = 'flex'
                }}
              />
            ) : (
              <div className={`flex items-center justify-center ${styles.text}`}>
                <svg width="48" height="48" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5z"/>
                </svg>
              </div>
            )}
          </div>
          
          {/* Title and Button Section - Both vertically centered */}
          <div className="flex items-center flex-grow gap-6">
            {/* Title */}
            <h3 className={`text-xl font-bold ${styles.text} flex-grow`}>
              {item.service_name}
            </h3>

            {/* Button */}
            <button
              onClick={() => {
                setSelectedItem(item)
                setIsInfoDialogOpen(true)
              }}
              className={`
                w-auto px-4 flex-shrink-0
                text-lg font-belwe py-2 
                border-2 border-black rounded-md 
                transition-all duration-200
                hover:brightness-110
                ${styles.button}
              `}
              style={{
                textShadow: '-1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000, 1px 1px 0 #000',
                boxShadow: styles.buttonShadow
              }}>
              <span className="md:hidden">Ver</span>
              <span className="hidden md:inline">Informações</span>
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <section className="mb-6 bg-backgroundBrown font-fontBrown">
      
      {/* Header */}
      <div 
        className="px-4 py-0"
        style={{
          backgroundImage: 'url("/ui/title-green.gif")',
          backgroundRepeat: 'repeat-x',
          backgroundPosition: 'left top'
        }}
      >
        <h1 className="text-fontBeige font-martel text-2xl flex items-center"
        style={{
          textShadow: '-1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000, 1px 1px 0 #000'
        }}
        >Loja Aldória</h1>
        {/* Only visible for staff users */}
        {isStaff && (
          <div className="flex items-center gap-4 mt-1 mb-4">
            <div className="flex items-center gap-1">
              <svg className="text-blue" width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M4.929 4.929a10 10 0 1 1 14.141 14.141a10 10 0 0 1 -14.14 -14.14zm8.071 4.071a1 1 0 1 0 -2 0v2h-2a1 1 0 1 0 0 2h2v2a1 1 0 1 0 2 0v-2h2a1 1 0 1 0 0 -2h-2v-2z" /></svg>
              <a onClick={() => {
                setEditingItem(null)
                setIsStoreDialogOpen(true)
              }} className="text-blue text-sm hover:underline cursor-pointer">Adicionar itens à loja</a>
            </div>
            <div className="flex items-center gap-1">
              <svg className="text-blue" width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M4.929 4.929a10 10 0 1 1 14.141 14.141a10 10 0 0 1 -14.14 -14.14zm8.071 4.071a1 1 0 1 0 -2 0v2h-2a1 1 0 1 0 0 2h2v2a1 1 0 1 0 2 0v-2h2a1 1 0 1 0 0 -2h-2v-2z" /></svg>              
              <a onClick={() => {
                setIsCategoriesDialogOpen(true)
              }} className="text-blue text-sm hover:underline cursor-pointer">Editar Categorias</a>
            </div>
          </div>
        )}
      </div>
      
      <div className="ring-1 ring-fontBrown text-fontBrown p-6 ml-1 mr-1 bg-backgroundBeige">
        
        {loading ? (
          <div className="text-center py-8">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-fontBrown"></div>
            <p className="mt-2 text-fontBrown">Carregando itens da loja...</p>
          </div>
        ) : error ? (
          <div className="text-center py-8">
            <p className="text-red-600 text-lg">{error}</p>
            <button 
              onClick={fetchStoreItems}
              className="mt-4 bg-fontBrown hover:bg-opacity-80 text-backgroundBeige px-4 py-2 rounded"
            >
              Tentar novamente
            </button>
          </div>
        ) : Object.keys(groupedItems).length === 0 ? (
          <div className="text-center py-8">
            <h2 className="text-2xl font-bold mb-4">Loja em construção</h2>
            <p className="text-lg">
              Em breve você poderá adquirir itens especiais, premium points e muito mais!
            </p>
          </div>
        ) : (
          <div className="space-y-8">
            {/* Categories */}
            {Object.entries(groupedItems)
              .sort(([, categoryDataA], [, categoryDataB]) => categoryDataA.order - categoryDataB.order)
              .map(([categoryName, categoryData]) => (
              <div key={categoryName} className="bg-[#F1E0C5] border-4 border-gray-500 ring-1 ring-black">
                {/* Category Header */}
                 <div className="bg-backgroundDust p-2 border-b-4 border-gray-500 flex justify-between items-center">
                   <h2 className="text-white font-bold text-md">{categoryName}</h2>
                   <img 
                     src="/ui/arrow-up.gif" 
                     alt="Voltar ao topo" 
                     className="cursor-pointer w-6 h-6"
                     onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                   />
                 </div>
                {/* Items Grid */}
                <div className="grid grid-cols-1 gap-4 py-4 px-4 sm:px-6 md:px-8">
                  {[...categoryData.items]
                    .sort((a, b) => {
                      // First sort by highlight (highlighted items first)
                      if (a.highlight && !b.highlight) return -1;
                      if (!a.highlight && b.highlight) return 1;
                      // Then sort by name
                      return a.service_name.localeCompare(b.service_name);
                    })
                    .map((item, index) => (
                      <StoreItemCard key={`${item.service_name}-${index}`} item={{...item, id: item.id || `${item.service_name}-${index}`}} />
                    ))
                  }
                </div>
              </div>
            ))}
          </div>
        )}
        
      </div>
      <p>&nbsp;</p>

      {/* Store Item Dialog */}
      <NewStoreItemDialog
        isOpen={isStoreDialogOpen}
        onClose={() => {
          setIsStoreDialogOpen(false)
          setEditingItem(null)
        }}
        onSuccess={handleDialogSuccess}
        editingItem={editingItem}
      />

      {/* Store Item Info Dialog */}
      <StoreItemInfoDialog
        isOpen={isInfoDialogOpen}
        onClose={() => {
          setIsInfoDialogOpen(false)
          setSelectedItem(null)
        }}
        item={selectedItem}
      />

      {/* Manage Categories Dialog */}
      <ManageStoreCategoriesDialog
        isOpen={isCategoriesDialogOpen}
        onClose={() => {
          setIsCategoriesDialogOpen(false)
        }}
        onSuccess={handleDialogSuccess}
      />
    </section>
  )
}

export default ShopContent
