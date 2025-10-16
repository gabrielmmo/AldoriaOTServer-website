import { useState, useEffect } from 'react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../contexts/AuthContext'

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif']
const MAX_TITLE_LENGTH = 70
const STORAGE_BUCKET = 'public_external'
const STORAGE_FOLDER = 'articles'

const CATEGORIES = [
  { value: 'community', label: 'Comunidade', icon: '/ui/news_community.gif' },
  { value: 'dev', label: 'Desenvolvimento', icon: '/ui/news_dev.gif' },
  { value: 'support', label: 'Suporte', icon: '/ui/news_support.gif' },
]

function NewArticleDialog({ isOpen, onClose, onSuccess, editingArticle = null }) {
  const { user } = useAuth()
  
  // Form state
  const [title, setTitle] = useState('')
  const [htmlBody, setHtmlBody] = useState('')
  const [category, setCategory] = useState('community')
  
  // UI state
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [success, setSuccess] = useState(false)
  const [activeTab, setActiveTab] = useState('code') // 'code' or 'preview'
  
  // Image upload state
  const [uploadedImages, setUploadedImages] = useState([])
  const [imageUploading, setImageUploading] = useState(false)
  const [showImageUpload, setShowImageUpload] = useState(false)

  // Generate unique filename for uploaded images
  const generateFileName = (originalName) => {
    const timestamp = Date.now()
    const randomId = Math.random().toString(36).substring(2)
    const fileExt = originalName.split('.').pop()
    return `${timestamp}-${randomId}.${fileExt}`
  }

  // Handle image file selection and upload
  const handleImageUpload = async (e) => {
    const files = Array.from(e.target.files || [])
    if (files.length === 0) return

    setImageUploading(true)
    setError(null)

    try {
      const uploadPromises = files.map(async (file) => {
        // Validate file type
        if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
          throw new Error(`Arquivo ${file.name} não é uma imagem válida`)
        }

        const fileName = generateFileName(file.name)
        const filePath = `${STORAGE_FOLDER}/${fileName}`

        const { error: uploadError } = await supabase.storage
          .from(STORAGE_BUCKET)
          .upload(filePath, file, {
            cacheControl: '3600',
            upsert: false
          })

        if (uploadError) {
          throw new Error(`Erro ao fazer upload de ${file.name}: ${uploadError.message}`)
        }

        const { data: urlData } = supabase.storage
          .from(STORAGE_BUCKET)
          .getPublicUrl(filePath)

        return {
          id: Date.now() + Math.random(),
          fileName: file.name,
          url: urlData.publicUrl
        }
      })

      const results = await Promise.all(uploadPromises)
      setUploadedImages(prev => [...prev, ...results])
    } catch (err) {
      setError(err.message)
    } finally {
      setImageUploading(false)
    }
  }

  // Copy image tag to clipboard
  const copyToClipboard = async (url, fileName) => {
    const imgTag = `<img src="${url}" alt="${fileName}" />`
    try {
      await navigator.clipboard.writeText(imgTag)
      alert('Tag copiado para a área de transferência!')
    } catch (err) {
      // Fallback for older browsers
      const textArea = document.createElement('textarea')
      textArea.value = imgTag
      document.body.appendChild(textArea)
      textArea.select()
      document.execCommand('copy')
      document.body.removeChild(textArea)
      alert('Tag copiado para a área de transferência!')
    }
  }

  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!user) {
      setError('Você precisa estar logado para criar um artigo.')
      return
    }

    setError(null)
    setSuccess(false)
    setLoading(true)

    try {
      // Save article to database
      const articleData = {
        title,
        category,
        html_body: htmlBody,
        author: user.id
      }

      let result
      if (editingArticle) {
        result = await supabase
          .from('news_article')
          .update(articleData)
          .eq('id', editingArticle.id)
      } else {
        result = await supabase
          .from('news_article')
          .insert([articleData])
      }

      if (result.error) throw result.error

      // Success - clean up and close
      setSuccess(true)
      resetForm()
      onSuccess()

      setTimeout(() => {
        onClose()
      }, 1500)

    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  // Reset form to initial state
  const resetForm = () => {
    setTitle('')
    setHtmlBody('')
    setCategory('community')
    setUploadedImages([])
    setActiveTab('code')
    setShowImageUpload(false)
    setError(null)
    setSuccess(false)
    setLoading(false)
  }

  // Initialize form when dialog opens
  useEffect(() => {
    if (isOpen) {
      if (editingArticle) {
        setTitle(editingArticle.title || '')
        setHtmlBody(editingArticle.html_body || '')
        setCategory(editingArticle.category || 'community')
      } else {
        resetForm()
      }
      setUploadedImages([])
      setActiveTab('code')
      setShowImageUpload(false)
      setError(null)
      setSuccess(false)
      setLoading(false)
    }
  }, [isOpen, editingArticle])

  // Clean up when dialog closes
  useEffect(() => {
    if (!isOpen) {
      resetForm()
    }
  }, [isOpen])

  if (!isOpen) return null

  return (
    <div className="fixed -inset-6 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="new-article-dialog bg-backgroundBeige border-4 border-gray-500 ring-1 ring-black max-w-2xl w-full max-h-[90vh] flex flex-col relative">
        
        {/* Header */}
        <div 
          className="px-4 py-0 flex justify-between items-center"
          style={{
            backgroundImage: 'url("/ui/title-blue.jpg")',
            backgroundRepeat: 'repeat-x',
            backgroundPosition: 'left top'
          }}
        >
          <h1 
            className="text-fontBeige font-martel text-2xl flex items-center"
            style={{
              textShadow: '-1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000, 1px 1px 0 #000'
            }}
          >
            {editingArticle ? 'Editar Artigo' : 'Adicionar Artigo'}
          </h1>
          <button 
            onClick={onClose}
            className="text-blue hover:text-red-500 transition-colors"
            aria-label="Fechar"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
              <path stroke="none" d="M0 0h24v24H0z" fill="none"/>
              <path d="M19 2h-14a3 3 0 0 0 -3 3v14a3 3 0 0 0 3 3h14a3 3 0 0 0 3 -3v-14a3 3 0 0 0 -3 -3zm-9.387 6.21l.094 .083l2.293 2.292l2.293 -2.292a1 1 0 0 1 1.497 1.32l-.083 .094l-2.292 2.293l2.292 2.293a1 1 0 0 1 -1.32 1.497l-.094 -.083l-2.293 -2.292l-2.293 2.292a1 1 0 0 1 -1.497 -1.32l.083 -.094l2.292 -2.293l-2.292 -2.293a1 1 0 0 1 1.32 -1.497z" />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="p-4 space-y-4 overflow-y-auto flex-1">
          
          {/* Error Message */}
          {error && (
            <div className="bg-backgroundBeigeDark border-4 border-gray-500 text-[#EF001A] px-4 py-2 flex items-center gap-2">
              <img src="/ui/attentionsign.gif" className="w-8" alt="Erro" />
              <div>
                <p className="font-bold">O seguinte erro ocorreu:</p>
                <p>{error}</p>
              </div>
            </div>
          )}
          
          {/* Success Message */}
          {success && (
            <div className="bg-backgroundBeigeDark border-4 border-gray-500 text-green-700 px-4 py-2 flex items-center gap-2">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
              <p className="font-bold">
                {editingArticle ? 'Artigo atualizado com sucesso!' : 'Artigo publicado com sucesso!'}
              </p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            
            {/* Category Selection */}
            <div className="space-y-2">
              <label className="block text-[#5A2800] font-bold mb-2">
                Categoria:
              </label>
              <div className="bg-backgroundBeigeDark p-3 border-2 border-[#FAF0D7] ring-2 ring-[#5F4D41] shadow-[5px_8px_4px_rgba(135,96,63,0.9)] space-y-2">
                {CATEGORIES.map(cat => (
                  <label key={cat.value} className="flex items-center gap-3 cursor-pointer hover:bg-[#E6D5B9] p-1 rounded transition-colors">
                    <input
                      type="radio"
                      name="category"
                      value={cat.value}
                      checked={category === cat.value}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-4 h-4 cursor-pointer"
                      required
                    />
                    <img src={cat.icon} alt="" className="w-4 h-4" />
                    <span className="text-[#5A2800]">{cat.label}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Title Input */}
            <div className="space-y-2">
              <label className="block text-[#5A2800] font-bold">Título</label>
              
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full bg-white text-black font-regular text-lg p-2 focus:outline placeholder-gray-300"
                placeholder="Digite o título do artigo..."
                required
                maxLength={MAX_TITLE_LENGTH}
              />
              <p className="text-xs text-gray-600">
                {title.length}/{MAX_TITLE_LENGTH} caracteres
              </p>
            </div>

            {/* HTML Body Editor */}
            <div className="space-y-2">
              <label className="block text-[#5A2800] font-bold">Corpo</label>
              <div className="flex items-center justify-start gap-2">
                
                <button
                  type="button"
                  onClick={() => window.open('https://html5-editor.net/', '_blank')}
                  className="text-xs bg-blue text-white px-3 py-1 rounded hover:bg-blue-700 transition-colors flex items-center gap-1"
                >
                  Editor HTML 
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path stroke="none" d="M0 0h24v24H0z" fill="none"/>
                    <path d="M12 6h-6a2 2 0 0 0 -2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2 -2v-6" />
                    <path d="M11 13l9 -9" />
                    <path d="M15 4h5v5" />
                  </svg>
                </button>
                  
                <button
                  type="button"
                  onClick={() => setShowImageUpload(!showImageUpload)}
                  className="text-xs bg-blue text-white px-3 py-1 rounded hover:bg-blue-700 transition-colors"
                >
                  {showImageUpload ? 'Esconder Imagens' : 'Incluir Imagens'}
                </button>
              </div>

              {/* Image Upload Section */}
              {showImageUpload && (
                <div className="bg-backgroundBeigeDark p-3 border-2 border-[#FAF0D7] ring-2 ring-[#5F4D41] space-y-2">
                  <div className="flex items-center gap-2">
                    <label className="cursor-pointer bg-blue text-white px-4 py-2 rounded hover:bg-blue-700 transition-colors text-sm">
                      {imageUploading ? 'Fazendo Upload...' : 'Selecionar Imagens'}
                      <input
                        type="file"
                        accept={ALLOWED_IMAGE_TYPES.join(',')}
                        multiple
                        onChange={handleImageUpload}
                        disabled={imageUploading}
                        className="hidden"
                      />
                    </label>
                    <span className="text-xs text-gray-600">
                      {uploadedImages.length} imagem(ns) enviada(s)
                    </span>
                  </div>

                  {/* Uploaded Images List */}
                  {uploadedImages.length > 0 && (
                    <div className="space-y-2 max-h-40 overflow-y-auto">
                      {uploadedImages.map((img) => (
                        <div key={img.id} className="bg-backgroundBeige p-2 rounded flex items-center justify-between gap-2">
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-bold text-[#5A2800] truncate">{img.fileName}</p>
                            <p className="text-xs text-gray-600 truncate font-mono">{img.url}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => copyToClipboard(img.url, img.fileName)}
                            className="flex-shrink-0 bg-green-600 text-white px-3 py-1 rounded text-xs hover:bg-green-700 transition-colors"
                          >
                            Copiar Tag
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Tabs */}
              <div className="flex border-b-2 border-[#5F4D41]">
                <button
                  type="button"
                  onClick={() => setActiveTab('code')}
                  className={`px-4 py-2 font-bold transition-colors ${
                    activeTab === 'code'
                      ? 'bg-[#5F4D41] text-white'
                      : 'bg-backgroundBeigeDark text-[#5A2800] hover:bg-[#E6D5B9]'
                  }`}
                >
                  Código
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('preview')}
                  className={`px-4 py-2 font-bold transition-colors ${
                    activeTab === 'preview'
                      ? 'bg-[#5F4D41] text-white'
                      : 'bg-backgroundBeigeDark text-[#5A2800] hover:bg-[#E6D5B9]'
                  }`}
                >
                  Preview
                </button>
              </div>

              {/* Code Tab */}
              {activeTab === 'code' && (
                <textarea
                  value={htmlBody}
                  onChange={(e) => setHtmlBody(e.target.value)}
                  className="w-full h-64 p-3 font-mono text-sm border-2 border-[#5F4D41] bg-white text-[#5A2800] focus:outline-none focus:ring-2 focus:ring-blue"
                  placeholder="Cole seu código HTML aqui...&#10;&#10;Exemplo:&#10;<p>Texto do artigo</p>&#10;<img src='URL_DA_IMAGEM' alt='descrição' />&#10;<ul>&#10;  <li>Item 1</li>&#10;  <li>Item 2</li>&#10;</ul>"
                  required
                />
              )}

              {/* Preview Tab */}
              {activeTab === 'preview' && (
                <div className="w-full min-h-[16rem] p-3 border-2 border-[#5F4D41] bg-white overflow-auto">
                  {htmlBody ? (
                    <div
                      className="text-[#5A2800] text-sm leading-relaxed article-content"
                      dangerouslySetInnerHTML={{ __html: htmlBody }}
                    />
                  ) : (
                    <p className="text-gray-400 text-sm">Nenhum conteúdo para visualizar</p>
                  )}
                </div>
              )}
            </div>

            {/* Submit Button */}
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={loading || success || !title.trim() || !htmlBody.trim()}
                className="
                  bg-[#0010CB] hover:bg-[#005EEE] text-[#FCD954] font-martel px-12 py-1 border-2 border-black rounded-md 
                  [background:linear-gradient(180deg,#0a2bb8_0%,#0b42ff_38%,#0b4bff_50%,#0b35e2_62%,#08259d_100%)]
                  disabled:opacity-50 disabled:cursor-not-allowed transition-all
                "
                style={{
                  textShadow: '-1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000, 1px 1px 0 #000',
                  boxShadow: 'inset 0 1px 0 rgba(255,255,255,.35), inset 0 -2px 0 rgba(0, 0, 0, 0.45), inset 0 0 0 1px #0a1f86'
                }}
              >
                {loading ? 'Processando' : success ? (editingArticle ? 'Atualizado' : 'Publicado') : (editingArticle ? 'Atualizar' : 'Publicar')}
              </button>
            </div>

          </form>
        </div>
      </div>
    </div>
  )
}

export default NewArticleDialog