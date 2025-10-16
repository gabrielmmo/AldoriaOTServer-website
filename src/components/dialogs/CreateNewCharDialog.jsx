import { useState, useEffect } from 'react'
import { supabase } from '../../lib/supabase'

function CreateNewCharDialog({ isOpen, onClose, syncedAccounts }) {
  const [server, setServer] = useState('New')
  const [playerName, setPlayerName] = useState('')
  const [gender, setGender] = useState(1) // 1 = Masculino (default), 0 = Feminino
  const [selectedAccountId, setSelectedAccountId] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState(null)
  const [showConfirmClose, setShowConfirmClose] = useState(false)
  const [agreedToWait, setAgreedToWait] = useState(false)

  // Set initial account selection when dialog opens
  // Reset account selection when server changes
  useEffect(() => {
    setSelectedAccountId('')
  }, [server])

  // Reset form when dialog opens
  useEffect(() => {
    if (isOpen) {
      setServer('New')
      setPlayerName('')
      setGender(1) // Reset to Masculino
      setError(null)
      setShowConfirmClose(false)
      setAgreedToWait(false)
    }
  }, [isOpen])

  const handleClose = () => {
    if (playerName.trim()) {
      setShowConfirmClose(true)
    } else {
      onClose()
    }
  }

  const handleConfirmClose = () => {
    setShowConfirmClose(false)
    onClose()
  }

  const generatePlayerId = async (server) => {
    // Start from base ID 3000 for all new players
    let candidateId = 3000

    // Keep trying until we find an available ID
    while (true) {
      // Check if this ID exists in players_v2
      const { data: existingPlayer, error: checkPlayerError } = await supabase
        .from('players_v2')
        .select('player_id')
        .eq('server', server)
        .eq('player_id', candidateId)
        .maybeSingle()

      if (checkPlayerError) {
        console.error('Error checking player_id:', checkPlayerError)
        throw checkPlayerError
      }

      // Check if this ID exists in new_players
      const { data: existingNewPlayer, error: checkNewPlayerError } = await supabase
        .from('new_players')
        .select('player_id')
        .eq('server', server)
        .eq('player_id', candidateId)
        .maybeSingle()

      if (checkNewPlayerError) {
        console.error('Error checking new_players player_id:', checkNewPlayerError)
        throw checkNewPlayerError
      }

      // If ID is not found in either table, it's available
      if (!existingPlayer && !existingNewPlayer) {
        return candidateId
      }

      // Otherwise, try the next ID
      candidateId++
    }
  }

  const FORBIDDEN_WORDS = ['gm', 'cm', 'god', 'tutor', 'gamemaster', 'game', 'admin', 'administrator', 'moderator', 'staff','jogador','player','players','oi','ola','sim','nao','tchau','comprar','vender']

  const validatePlayerName = (name) => {
    // Convert to lowercase for validation
    const lowerName = name.toLowerCase()
    
    // Check maximum length (20 characters including spaces)
    if (name.length > 20) {
      return 'O nome não pode ter mais de 20 caracteres'
    }
    
    // Check for numbers
    if (/\d/.test(name)) {
      return 'O nome não pode conter números'
    }
    
    // Check for special characters (allow only letters and single spaces)
    if (!/^[a-zA-Z\s]+$/.test(name)) {
      return 'O nome não pode conter caracteres especiais'
    }
    
    // Check for double spaces
    if (/\s\s/.test(name)) {
      return 'O nome não pode conter espaços duplos'
    }
    
    // Check for leading/trailing spaces
    if (name !== name.trim()) {
      return 'O nome não pode começar ou terminar com espaços'
    }

    // Check for forbidden words
    for (const word of FORBIDDEN_WORDS) {
      if (lowerName.includes(word)) {
        return `O nome não pode conter a palavra "${word}"`
      }
    }
    
    return null
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(null)
    setIsLoading(true)

    try {
      // Validate player name
      const validationError = validatePlayerName(playerName)
      if (validationError) {
        setError(validationError)
        setIsLoading(false)
        return
      }
      // Check if name exists in either players_v2 or new_players (case insensitive)
      const trimmedName = playerName.trim()
      const [{ data: existingPlayers, error: checkError }, { data: existingNewPlayers, error: checkNewError }] = await Promise.all([
        supabase
          .from('players_v2')
          .select('name')
          .eq('server', server),
        supabase
          .from('new_players')
          .select('player_name')
          .eq('server', server)
      ])

      if (checkError || checkNewError) {
        throw checkError || checkNewError
      }

      // Case-insensitive name comparison
      const nameExists = existingPlayers?.some(player => 
        player.name.toLowerCase() === trimmedName.toLowerCase()
      ) || existingNewPlayers?.some(player => 
        player.player_name.toLowerCase() === trimmedName.toLowerCase()
      )

      if (nameExists) {
        setError('Este nome já está em uso')
        return
      }

      // Generate player_id
      const player_id = await generatePlayerId(server)

      // Insert into new_players
      const { error: insertError } = await supabase
        .from('new_players')
        .insert({
          server,
          player_id,
          player_name: playerName.trim(),
          account_id: selectedAccountId,
          gender,
          status: 'to-do'
        })

      if (insertError) {
        // Check if it's a unique constraint violation
        if (insertError.code === '23505' && insertError.details?.includes('player_id')) {
          setError('Ocorreu um erro ao criar o personagem. Por favor, aguarde alguns segundos e tente novamente.')
        } else {
          throw insertError
        }
        return
      }

      onClose()
    } catch (err) {
      console.error('Error creating character:', err)
      setError('Erro ao criar personagem. Por favor, tente novamente.')
    } finally {
      setIsLoading(false)
    }
  }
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

  if (!isOpen) return null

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
            Criar Novo Personagem
          </h2>
          
          {/* Close Button */}
          <button
            onClick={handleClose}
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
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Server Selection */}
            <div className="space-y-2">
              <label className="block font-bold text-[#5A2800]">Servidor:</label>
              <div className="flex gap-4">
                <label className="flex items-center gap-2">
                  <input
                    type="radio"
                    value="New"
                    checked={server === 'New'}
                    onChange={(e) => setServer(e.target.value)}
                    className="text-blue-500"
                  />
                  <span className="text-gray-800">New Aldória</span>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="radio"
                    value="Old"
                    checked={server === 'Old'}
                    onChange={(e) => setServer(e.target.value)}
                    className="text-blue-500"
                  />
                  <span className="text-gray-800">Old Aldória</span>
                </label>
              </div>
            </div>

            {/* Account Selection */}
            <div className="space-y-2">
              <label htmlFor="accountId" className="block font-bold text-[#5A2800]">
                Conta:
              </label>
              <select
                id="accountId"
                value={selectedAccountId}
                onChange={(e) => setSelectedAccountId(e.target.value)}
                className="w-full px-3 py-2 border border-gray-500 bg-white text-black"
                required
                disabled={isLoading}
              >
                <option value="">Selecione uma conta</option>
                {syncedAccounts
                  ?.filter(acc => acc.server === server)
                  .map(acc => (
                    <option key={acc.account_id} value={acc.account_id}>{acc.account_id}</option>
                  ))
                }
              </select>
            </div>

            {/* Character Name */}
            <div className="space-y-2">
              <label htmlFor="playerName" className="block font-bold text-[#5A2800]">
                Nome do Personagem:
              </label>
              <input
                id="playerName"
                type="text"
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                className="w-full px-3 py-2 border border-gray-500 bg-white text-black"
                required
                disabled={isLoading}
                maxLength={20}
              />
              <p className="text-xs text-gray-600">Máximo de 20 caracteres</p>
            </div>

            {/* Gender Selection */}
            <div className="space-y-2">
              <label htmlFor="gender" className="block font-bold text-[#5A2800]">
                Gênero:
              </label>
              <select
                id="gender"
                value={gender}
                onChange={(e) => setGender(Number(e.target.value))}
                className="w-full px-3 py-2 border border-gray-500 bg-white text-black"
                required
                disabled={isLoading}
              >
                <option value={1}>Masculino</option>
                <option value={0}>Feminino</option>
              </select>
            </div>

            {/* Error Message */}
            {error && (
              <div className="bg-red-50 border-2 border-red-500 text-red-700 p-3 rounded">
                {error}
              </div>
            )}

            {/* Agreement Checkbox */}
            <div className="flex items-start gap-2 pt-4 border-t border-gray-300">
              <input
                type="checkbox"
                id="agreeWait"
                checked={agreedToWait}
                onChange={(e) => setAgreedToWait(e.target.checked)}
                className="mt-1"
              />
              <label htmlFor="agreeWait" className="text-red-600 text-sm font-medium">
                Estou ciente que esta função está em fase de TESTES e o personagem pode levar diversos minutos para estar disponível no jogo.
                <br/>
                O personagem pode ser excluído ou renomeado sem aviso prévio caso viole alguma regra do jogo.
              </label>
            </div>

            {/* Submit Button */}
            <div className="flex justify-center pt-4">
              <button
                type="submit"
                disabled={isLoading || !agreedToWait}
                className="
                hover:brightness-110
                bg-[#0010CB] hover:bg-[#005EEE] text-[#FCD954] font-martel px-8 py-2 border-2 border-black rounded-md 
                disabled:opacity-50 disabled:cursor-not-allowed
                " 
                style={{
                  textShadow: '-1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000, 1px 1px 0 #000',
                  boxShadow: 'inset 0 1px 0 rgba(255,255,255,.35), inset 0 -2px 0 rgba(0, 0, 0, 0.45), inset 0 0 0 1px #0a1f86'
                }}
              >
                {isLoading ? 'Criando...' : 'Criar Personagem'}
              </button>
            </div>
          </form>

          {/* Confirmation Dialog */}
          {showConfirmClose && (
            <div className="fixed inset-0 bg-black bg-opacity-90 z-50 flex items-center justify-center">
              <div className="bg-white p-6 rounded-xl border-4 border-red-500 max-w-md mx-4">
                <h3 className="text-xl font-bold text-red-600 mb-4">Confirmar Cancelamento</h3>
                <p className="text-black mb-6">
                  Tem certeza que deseja cancelar a criação do personagem? Todas as informações serão perdidas.
                </p>
                <div className="flex justify-end gap-4">
                  <button
                    onClick={() => setShowConfirmClose(false)}
                    className="px-4 py-2 border border-gray-500 rounded hover:bg-gray-100"
                  >
                    Voltar
                  </button>
                  <button
                    onClick={handleConfirmClose}
                    className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
                  >
                    Confirmar
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

export default CreateNewCharDialog
