import { useState, useEffect } from 'react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../contexts/AuthContext'

function ManageStoreCategoriesDialog({ isOpen, onClose, onSuccess }) {
  const { user } = useAuth()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [success, setSuccess] = useState(false)
  const [categories, setCategories] = useState([])
  const [editingCategory, setEditingCategory] = useState(null)
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false)
  const [formData, setFormData] = useState({
    category_name: '',
    category_order: ''
  })

  useEffect(() => {
    if (isOpen) {
      fetchCategories()
      resetForm()
    }
  }, [isOpen])

  const fetchCategories = async () => {
    try {
      setLoading(true)
      const { data, error } = await supabase
        .from('categoria_store')
        .select('*')
        .order('category_order', { ascending: true })

      if (error) {
        throw error
      }

      setCategories(data || [])
    } catch (err) {
      console.error('Error fetching categories:', err)
      setError('Erro ao carregar categorias')
    } finally {
      setLoading(false)
    }
  }

  const resetForm = () => {
    setFormData({
      category_name: '',
      category_order: ''
    })
    setEditingCategory(null)
    setError(null)
    setSuccess(false)
    setHasUnsavedChanges(false)
  }

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }))
  }

  const handleEdit = (category) => {
    setEditingCategory(category)
    setFormData({
      category_name: category.category_name,
      category_order: category.category_order
    })
  }

  const handleSubmit = async () => {
    if (!user) {
      setError('Você precisa estar logado para gerenciar categorias')
      return
    }

    if (!formData.category_name || !formData.category_order) {
      setError('Por favor, preencha todos os campos')
      return
    }

    try {
      setLoading(true)
      setError(null)

      const categoryData = {
        category_name: formData.category_name,
        category_order: parseInt(formData.category_order)
      }

      let result
      if (editingCategory) {
        // Update existing category
        result = await supabase
          .from('categoria_store')
          .update(categoryData)
          .eq('id', editingCategory.id)
      } else {
        // Create new category
        result = await supabase
          .from('categoria_store')
          .insert([categoryData])
      }

      if (result.error) {
        throw result.error
      }

      setSuccess(true)
      resetForm()
      await fetchCategories()
      
      if (onSuccess) {
        onSuccess()
      }

      setTimeout(() => {
        setSuccess(false)
      }, 2000)

    } catch (err) {
      console.error('Error saving category:', err)
      setError(err.message || 'Erro ao salvar categoria')
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (categoryId) => {
    if (!user) return
    
    if (!confirm('Tem certeza que deseja excluir esta categoria? Isso pode afetar os itens da loja.')) return

    try {
      setLoading(true)
      setError(null)

      const { error } = await supabase
        .from('categoria_store')
        .delete()
        .eq('id', categoryId)

      if (error) {
        throw error
      }

      setSuccess(true)
      await fetchCategories()
      
      if (onSuccess) {
        onSuccess()
      }

      setTimeout(() => {
        setSuccess(false)
      }, 2000)

    } catch (err) {
      console.error('Error deleting category:', err)
      setError(err.message || 'Erro ao excluir categoria')
    } finally {
      setLoading(false)
    }
  }

  const handleMoveCategory = (categoryIndex, direction) => {
    const targetIndex = direction === 'up' ? categoryIndex - 1 : categoryIndex + 1

    // Check if move is valid
    if (targetIndex < 0 || targetIndex >= categories.length) {
      return
    }

    // Create a new array with swapped positions
    const newCategories = [...categories]
    const temp = newCategories[categoryIndex]
    newCategories[categoryIndex] = newCategories[targetIndex]
    newCategories[targetIndex] = temp

    setCategories(newCategories)
    setHasUnsavedChanges(true)
  }

  const handleSaveOrder = async () => {
    if (!user) return

    try {
      setLoading(true)
      setError(null)

      // Recalculate order values sequentially (1, 2, 3, etc.)
      const updates = categories.map((category, index) => 
        supabase
          .from('categoria_store')
          .update({ category_order: index + 1 })
          .eq('id', category.id)
      )

      const results = await Promise.all(updates)

      // Check for errors
      const hasError = results.some(result => result.error)
      if (hasError) {
        const errorResult = results.find(result => result.error)
        throw errorResult.error
      }

      setSuccess(true)
      setHasUnsavedChanges(false)
      await fetchCategories()
      
      if (onSuccess) {
        onSuccess()
      }

      setTimeout(() => {
        setSuccess(false)
      }, 2000)

    } catch (err) {
      console.error('Error saving category order:', err)
      setError(err.message || 'Erro ao salvar ordem das categorias')
    } finally {
      setLoading(false)
    }
  }

  const handleDiscardChanges = async () => {
    setHasUnsavedChanges(false)
    await fetchCategories()
  }

  const handleClose = () => {
    if (hasUnsavedChanges) {
      if (confirm('Você tem alterações não salvas. Deseja descartar essas alterações?')) {
        setHasUnsavedChanges(false)
        onClose()
      }
    } else {
      onClose()
    }
  }

  if (!isOpen) return null

  return (
    <section className="fixed -inset-6 bg-black bg-opacity-50 z-50 flex items-center justify-center">
      <div className="bg-backgroundBeige border-4 border-gray-500 ring-1 ring-black max-w-2xl w-full mx-4 max-h-[90vh] flex flex-col">
        
        {/* Header */}
        <div 
          className="px-4 flex items-center justify-between"
          style={{
            backgroundImage: 'url("/ui/title-green.gif")',
            backgroundRepeat: 'repeat-x',
            backgroundPosition: 'left top'
          }}
        >
          <h2 className="text-fontBeige font-martel text-xl font-bold"
          style={{
            textShadow: '-1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000, 1px 1px 0 #000'
          }}
          >
            Gerenciar Categorias
          </h2>
          
          {/* Close/Cancel Button */}
          <button
            onClick={handleClose}
            disabled={loading}
            className="text-fontBeige hover:text-white transition-colors duration-200 p-1"
            title="Fechar"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="white" className="icon icon-tabler icons-tabler-filled icon-tabler-square-x">
              <path stroke="none" d="M0 0h24v24H0z" fill="none"/>
              <path d="M19 2h-14a3 3 0 0 0 -3 3v14a3 3 0 0 0 3 3h14a3 3 0 0 0 3 -3v-14a3 3 0 0 0 -3 -3zm-9.387 6.21l.094 .083l2.293 2.292l2.293 -2.292a1 1 0 0 1 1.497 1.32l-.083 .094l-2.292 2.293l2.292 2.293a1 1 0 0 1 -1.32 1.497l-.094 -.083l-2.293 -2.292l-2.293 2.292a1 1 0 0 1 -1.497 -1.32l.083 -.094l2.292 -2.293l-2.292 -2.293a1 1 0 0 1 1.32 -1.497z" />
            </svg>
          </button>
        </div>

        <div className="p-6 overflow-y-auto flex-1">
          {/* Success Message */}
          {success && (
            <div className="mb-4 p-3 bg-green-100 border border-green-400 text-green-700 rounded">
              ✓ Operação realizada com sucesso!
            </div>
          )}

          {/* Error Message */}
          {error && (
            <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
              {error}
            </div>
          )}

          {/* Form */}
          <div className="mb-6 p-4 bg-white rounded-lg border-2 border-fontBrown">
            <h3 className="text-fontBrown font-bold mb-4">
              {editingCategory ? 'Editar Categoria' : 'Nova Categoria'}
            </h3>
            
            <div className="space-y-4">
              {/* Category Name */}
              <div>
                <label className="block text-fontBrown font-bold mb-2">
                  Nome da Categoria *
                </label>
                <input
                  type="text"
                  value={formData.category_name}
                  onChange={(e) => handleInputChange('category_name', e.target.value)}
                  className="w-full p-2 border border-fontBrown rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Ex: Premium, Itens, Boost..."
                  disabled={loading}
                />
              </div>

              {/* Category Order */}
              <div>
                <label className="block text-fontBrown font-bold mb-2">
                  Ordem de Exibição *
                </label>
                <input
                  type="number"
                  value={formData.category_order}
                  onChange={(e) => handleInputChange('category_order', e.target.value)}
                  className="w-full p-2 border border-fontBrown rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Ex: 1, 2, 3..."
                  disabled={loading}
                  min="1"
                />
                <p className="text-sm text-gray-600 mt-1">
                  Categorias com números menores aparecem primeiro
                </p>
              </div>

              {/* Buttons */}
              <div className="flex gap-3">
                <button
                  onClick={handleSubmit}
                  disabled={loading}
                  className="flex-1 bg-green-600 hover:bg-green-700 disabled:bg-gray-400 text-white py-2 px-4 rounded transition-colors duration-200"
                >
                  {loading ? 'Salvando...' : (editingCategory ? 'Atualizar' : 'Criar Categoria')}
                </button>
                
                {editingCategory && (
                  <button
                    onClick={resetForm}
                    disabled={loading}
                    className="bg-gray-500 hover:bg-gray-600 disabled:bg-gray-400 text-white py-2 px-4 rounded transition-colors duration-200"
                  >
                    Cancelar
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Save/Discard Changes Banner */}
          {hasUnsavedChanges && (
            <div className="mb-4 p-4 bg-yellow-100 border-2 border-yellow-500 rounded-lg">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path>
                    <line x1="12" y1="9" x2="12" y2="13"></line>
                    <line x1="12" y1="17" x2="12.01" y2="17"></line>
                  </svg>
                  <span className="font-bold text-yellow-800">
                    Você tem alterações não salvas na ordem das categorias
                  </span>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={handleDiscardChanges}
                    disabled={loading}
                    className="bg-gray-500 hover:bg-gray-600 disabled:bg-gray-400 text-white py-2 px-4 rounded transition-colors duration-200"
                  >
                    Descartar
                  </button>
                  <button
                    onClick={handleSaveOrder}
                    disabled={loading}
                    className="bg-green-600 hover:bg-green-700 disabled:bg-gray-400 text-white py-2 px-4 rounded transition-colors duration-200"
                  >
                    {loading ? 'Salvando...' : 'Salvar Ordem'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Categories List */}
          <div>
            <h3 className="text-fontBrown font-bold mb-3">Categorias Existentes</h3>
            
            {loading && categories.length === 0 ? (
              <div className="text-center py-4">
                <div className="inline-block animate-spin rounded-full h-6 w-6 border-b-2 border-fontBrown"></div>
              </div>
            ) : categories.length === 0 ? (
              <p className="text-gray-500 text-center py-4">Nenhuma categoria cadastrada</p>
            ) : (
              <div className="space-y-2">
                {categories.map((category, index) => (
                  <div 
                    key={category.id} 
                    className={`flex items-center justify-between p-3 rounded border-2 ${
                      editingCategory?.id === category.id 
                        ? 'bg-blue-50 border-blue-400' 
                        : 'bg-white border-fontBrown'
                    }`}
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-fontBrown">{category.category_name}</span>
                        <span className="text-sm text-gray-500">(Posição: {index + 1})</span>
                      </div>
                    </div>
                    
                    <div className="flex gap-2">
                      {/* Arrow Up Button */}
                      <button
                        onClick={() => handleMoveCategory(index, 'up')}
                        disabled={loading || index === 0}
                        className="bg-gray-600 hover:bg-gray-700 disabled:bg-gray-400 disabled:opacity-50 text-white p-2 rounded transition-colors duration-200"
                        title="Mover para cima"
                      >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <polyline points="18 15 12 9 6 15"></polyline>
                        </svg>
                      </button>

                      {/* Arrow Down Button */}
                      <button
                        onClick={() => handleMoveCategory(index, 'down')}
                        disabled={loading || index === categories.length - 1}
                        className="bg-gray-600 hover:bg-gray-700 disabled:bg-gray-400 disabled:opacity-50 text-white p-2 rounded transition-colors duration-200"
                        title="Mover para baixo"
                      >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <polyline points="6 9 12 15 18 9"></polyline>
                        </svg>
                      </button>
                      
                      <button
                        onClick={() => handleEdit(category)}
                        disabled={loading}
                        className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white p-2 rounded transition-colors duration-200"
                        title="Editar"
                      >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                          <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                        </svg>
                      </button>
                      
                      <button
                        onClick={() => handleDelete(category.id)}
                        disabled={loading}
                        className="bg-red-600 hover:bg-red-700 disabled:bg-gray-400 text-white p-2 rounded transition-colors duration-200"
                        title="Excluir"
                      >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <polyline points="3 6 5 6 21 6"></polyline>
                          <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                          <line x1="10" y1="11" x2="10" y2="17"></line>
                          <line x1="14" y1="11" x2="14" y2="17"></line>
                        </svg>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

export default ManageStoreCategoriesDialog

