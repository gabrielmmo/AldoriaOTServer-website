import { useState, useEffect } from 'react'
import { useAuth } from '../../contexts/AuthContext'
import { supabase } from '../../lib/supabase'
import { VOCATION_MAP } from '../../constants'
import CreateNewCharDialog from '../dialogs/CreateNewCharDialog'

function ManageAccContent({ onContentChange }) {
  const { user, signOut, refreshAccessLevel } = useAuth()
  const [syncLoading, setSyncLoading] = useState(false)
  const [syncError, setSyncError] = useState(null)
  const [syncSuccess, setSyncSuccess] = useState(false)
  const [accountId, setAccountId] = useState('')
  const [accountPassword, setAccountPassword] = useState('')
  const [syncedAccounts, setSyncedAccounts] = useState([])
  const [loadingAccounts, setLoadingAccounts] = useState(true)
  const [selectedServer, setSelectedServer] = useState('New') // Default to New Aldoria
  const [characters, setCharacters] = useState([])
  const [loadingCharacters, setLoadingCharacters] = useState(true)
  const [isCreateCharDialogOpen, setIsCreateCharDialogOpen] = useState(false)

  // Server badge color mapping
  const SERVER_COLORS = {
    'New': 'bg-pink-500',
    'Old': 'bg-purple-600'
  }

  const handleUnsync = async (accountId) => {
    try {
      setSyncError(null)
      setSyncLoading(true)

      const { error } = await supabase
        .from('accounts')
        .update({ email: null })
        .eq('account_id', accountId)

      if (error) throw error

      // Refresh the accounts list
      await fetchSyncedAccounts()

    } catch (error) {
      setSyncError('Erro ao desvincular conta: ' + error.message)
    } finally {
      setSyncLoading(false)
    }
  }

  useEffect(() => {
    if (user?.email) {
      fetchSyncedAccounts()
    }

    // Add click handler to close tooltips when clicking outside
    const handleClickOutside = (event) => {
      if (!event.target.closest('button')) {
        const tooltips = document.querySelectorAll('.status-tooltip')
        tooltips.forEach(tooltip => tooltip.classList.add('hidden'))
      }
    }

    document.addEventListener('click', handleClickOutside)
    return () => document.removeEventListener('click', handleClickOutside)
  }, [user])

  // Auto-hide success message after 10 seconds
  useEffect(() => {
    if (syncSuccess) {
      const timer = setTimeout(() => {
        setSyncSuccess(false)
      }, 10000) // 10 seconds

      return () => clearTimeout(timer)
    }
  }, [syncSuccess])

  const fetchSyncedAccounts = async () => {
    try {
      setLoadingAccounts(true)
      const { data, error } = await supabase
        .from('accounts')
        .select('account_id, access_level, prem_days, server')
        .eq('email', user.email)

      if (error) throw error

      setSyncedAccounts(data || [])
      
      // After getting accounts, fetch characters for these accounts
      if (data?.length > 0) {
        await fetchCharacters(data)
      } else {
        setCharacters([])
      }
    } catch (error) {
      console.error('Error fetching synced accounts:', error)
    } finally {
      setLoadingAccounts(false)
    }
  }

  const fetchCharacters = async (accounts) => {
    try {
      setLoadingCharacters(true)
      
      // Create an array of OR conditions for each account's ID and server combination
      const accountFilters = accounts.map(account => ({
        account_id: account.account_id,
        server: account.server
      }))

      // Get characters from players_v2
      const { data: playersData, error: playersError } = await supabase
        .from('players_v2')
        .select('name, level, vocation, server')
        .or(accountFilters.map(filter => 
          `and(account_id.eq.${filter.account_id},server.eq.${filter.server})`
        ).join(','))
        .order('server', { ascending: false })

      if (playersError) throw playersError

      // Get characters from new_players
      const { data: newPlayersData, error: newPlayersError } = await supabase
        .from('new_players')
        .select('player_name, server, status')
        .or(accountFilters.map(filter => 
          `and(account_id.eq.${filter.account_id},server.eq.${filter.server})`
        ).join(','))

      if (newPlayersError) throw newPlayersError

      // Combine and process the data
      const processedData = (playersData || []).map(player => ({
        ...player,
        status: 'done'
      }))

      // Add new players with their status from database
      const newPlayers = (newPlayersData || []).map(player => ({
        name: player.player_name,
        server: player.server,
        level: '1',
        vocation: 'Sem vocação',
        status: player.status || 'to-do'
      }))

      // Combine and sort by server (Old first, then New)
      const data = [...processedData, ...newPlayers].sort((a, b) => {
        if (a.server === b.server) return 0
        return a.server === 'Old' ? -1 : 1
      })

      setCharacters(data || [])
    } catch (error) {
      console.error('Error fetching characters:', error)
    } finally {
      setLoadingCharacters(false)
    }
  }

  const handleSyncAccount = async (e) => {
    e.preventDefault()
    try {
      setSyncError(null)
      setSyncSuccess(false)
      setSyncLoading(true)

      // First, check if account exists with matching credentials
      const { data: accountData, error: fetchError } = await supabase
        .from('accounts')
        .select('account_id, email')
        .eq('account_id', accountId)
        .eq('account_password', accountPassword)
        .eq('server', selectedServer)
        .maybeSingle()

      if (fetchError) throw fetchError

      if (!accountData) {
        throw new Error('Account ID ou senha incorretos')
      }

      // Check if account is already synced
      if (accountData.email && accountData.email.trim() !== '') {
        throw new Error('Esta conta já está vinculada a outro email')
      }

      // Update the account with the user's email
      const { error: updateError } = await supabase
        .from('accounts')
        .update({ email: user.email })
        .eq('account_id', accountId)
        .eq('account_password', accountPassword)
        .eq('server', selectedServer)

      if (updateError) throw updateError

      // Success!
      setSyncSuccess(true)
      setAccountId('')
      setAccountPassword('')
      
      // Refresh the synced accounts list
      await fetchSyncedAccounts()
      
      // Refresh access level in case this account has staff privileges
      if (refreshAccessLevel) {
        await refreshAccessLevel()
      }

    } catch (error) {
      setSyncError(error.message)
    } finally {
      setSyncLoading(false)
    }
  }

  const handleLogout = async () => {
    await signOut()
    // Redirect to news page after logout
    onContentChange('news')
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
        >
          Gerenciar Conta
        </h1>
      </div>

      {/* Content Area */}
      <div className="space-y-6 ring-1 ring-fontBrown p-2 ml-1 mr-1 bg-backgroundBeige">
        
        {/* Not Authenticated Error */}
        {!user ? (
          <div className="bg-backgroundBeigeDark border-4 border-gray-500 text-[#EF001A] px-4 py-6 flex items-center gap-2">
            <img src="/ui/attentionsign.gif" className="w-8" alt="Attention" />
            <div>
              <p className="font-bold text-lg">Acesso Negado!</p>
              <p className="mt-2">You must be logged in to access this page.</p>
              <button
                onClick={() => onContentChange('login')}
                className="
                mt-4 hover:brightness-110
                bg-[#0010CB] hover:bg-[#005EEE] text-[#FCD954] font-martel px-6 py-1 border-2 border-black rounded-md 
                [background:linear-gradient(180deg,#0a2bb8_0%,#0b42ff_38%,#0b4bff_50%,#0b35e2_62%,#08259d_100%)]
                " 
                style={{
                  textShadow: '-1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000, 1px 1px 0 #000',
                  boxShadow: 'inset 0 1px 0 rgba(255,255,255,.35), inset 0 -2px 0 rgba(0, 0, 0, 0.45), inset 0 0 0 1px #0a1f86'
                }}
              >
                Ir para Login
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Account Information */}
            
            <div className="p-2">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-backgroundDust text-white border border-gray-500">
                    <th className="p-2 text-left">Informações da Conta</th>
                    <th className="p-2 text-left"></th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="bg-backgroundBeige text-fontBrown">
                    <td className="p-2 border border-gray-500 font-bold">Email</td>
                    <td className="p-2 border border-gray-500">{user.email}</td>
                  </tr>
                  <tr className="bg-backgroundBeigeDark text-fontBrown">
                    <td className="p-2 border border-gray-500 font-bold">Membro desde</td>
                    <td className="p-2 border border-gray-500">
                      {new Date(user.created_at).toLocaleDateString('pt-BR')}
                    </td>
                  </tr>
                  <tr className="bg-backgroundBeige text-fontBrown">
                    <td className="p-2 border border-gray-500 font-bold">Último login (website)</td>
                    <td className="p-2 border border-gray-500">
                      {user.last_sign_in_at 
                        ? new Date(user.last_sign_in_at).toLocaleString('pt-BR')
                        : 'N/A'
                      }
                    </td>
                  </tr>
                </tbody>
              </table>

              {/* Logout Button */}
              <div className="flex justify-end mt-6">
                <button
                  onClick={handleLogout}
                  className="
                  hover:brightness-110
                  bg-gradient-to-b from-red-500 to-red-700 text-[#FCD954] font-martel px-12 py-2 border-2 border-black rounded-md 
                  " 
                  style={{
                    textShadow: '-1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000, 1px 1px 0 #000',
                    boxShadow: 'inset 0 1px 0 rgba(255,255,255,.35), inset 0 -2px 0 rgba(0, 0, 0, 0.45), inset 0 0 0 1px #860a0a'
                  }}
                >
                  Sair da Conta
                </button>
              </div>
            </div>

            {/* Game Accounts - Combined Section */}
            <div className="bg-backgroundBeigeDark border-4 border-gray-500 ring-1 ring-black">
              <h2 className="bg-backgroundDust p-2 text-white font-bold text-md border-b-4 border-gray-500">
                Contas do Jogo
              </h2>
              
              <div className="p-4 bg-[#F1E0C5]">
                {/* Grid Container */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  
                  {/* Synced Accounts Display */}
                  <div className="space-y-4">
                    <h3 className="font-bold text-[#5A2800] text-xl">Contas Vinculadas</h3>
                    <div className="space-y-3 bg-backgroundBeigeDark p-4 border-2 border-[#FAF0D7] ring-2 ring-[#5F4D41] shadow-[5px_8px_4px_rgba(135,96,63,0.9)]">
                      
                      {loadingAccounts ? (
                        <p className="text-fontBrown text-center">Carregando contas...</p>
                      ) : syncedAccounts.length === 0 ? (
                        <p className="text-fontBrown text-center">Nenhuma conta do jogo vinculada ainda.</p>
                      ) : (
                        <div className="space-y-3">
                          {syncedAccounts.map((account) => (
                            <div 
                              key={account.account_id}
                              className="flex flex-col gap-2 p-3 bg-transparent border-b border-gray-500"
                            >
                              {/* Row 1: Server badge and Staff badge */}
                              <div className="flex items-center justify-between">
                                <span className={`text-xs px-2 py-1 rounded font-bold text-white ${SERVER_COLORS[account.server]}`}>
                                  {account.server === 'New' ? 'New Aldória' : 'Old Aldória'}
                                </span>
                                {account.access_level >= 1 && (
                                  <span className="text-xs bg-blue text-white px-2 py-1 rounded font-bold flex items-center gap-1">
                                    STAFF <svg width="15" height="15" viewBox="0 0 24 24" fill="white"><path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M8.243 7.34l-6.38 .925l-.113 .023a1 1 0 0 0 -.44 1.684l4.622 4.499l-1.09 6.355l-.013 .11a1 1 0 0 0 1.464 .944l5.706 -3l5.693 3l.1 .046a1 1 0 0 0 1.352 -1.1l-1.091 -6.355l4.624 -4.5l.078 -.085a1 1 0 0 0 -.633 -1.62l-6.38 -.926l-2.852 -5.78a1 1 0 0 0 -1.794 0l-2.853 5.78z" /></svg>
                                  </span>
                                )}
                              </div>

                              {/* Row 2: Account Number */}
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-gray-800">Account Number:</span>
                                <span className="text-gray-600">{account.account_id}</span>
                              </div>

                              {/* Row 3: Status da Conta */}
                              <div className="flex flex-col gap-1">
                                <span className="font-bold text-gray-800">Status da Conta:</span>
                                <span className="text-gray-600">
                                  {(() => {
                                    const premTimestamp = Number(account.prem_days)
                                    if (premTimestamp > 0) {
                                      // Convert timestamp (in seconds) to milliseconds
                                      const premDate = new Date(premTimestamp * 1000)
                                      const now = new Date()
                                      
                                      // Calculate days remaining
                                      const diffTime = premDate - now
                                      const daysRemaining = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
                                      
                                      // Format the date
                                      const formattedDate = premDate.toLocaleDateString('pt-BR', {
                                        day: '2-digit',
                                        month: '2-digit',
                                        year: 'numeric'
                                      })
                                      
                                      // Check if premium is expired or still valid
                                      if (daysRemaining <= 0) {
                                        return <span className="text-gray-600">Free (expirou)</span>
                                      }
                                      
                                      return (
                                        <>
                                          <span className="text-green-600 font-semibold">Premium</span>
                                          <span className={`${daysRemaining < 7 ? 'text-red-600 font-bold' : 'text-gray-600'}`}>
                                            {' '}({daysRemaining} {daysRemaining === 1 ? 'dia' : 'dias'} - até {formattedDate})
                                          </span>
                                        </>
                                      )
                                    }
                                    return <span className="text-gray-600">Free</span>
                                  })()}
                                </span>
                              </div>

                              {/* Row 4: Desvincular button (right-aligned) */}
                              <div className="flex justify-end">
                                <button
                                  onClick={() => handleUnsync(account.account_id)}
                                  disabled={syncLoading}
                                  className="text-xs bg-red-500 hover:bg-red-600 text-white px-3 py-1 rounded font-bold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                  Desvincular
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                    </div>
                  </div>

                  {/* Sync New Account Form */}
                  <div className="space-y-4">
                    <h3 className="font-bold text-[#5A2800] text-xl md:mt-0">Vincular Conta</h3>
                    
                    {/* Success Message */}
                    {syncSuccess && (
                      <div className="bg-green-50 border-4 border-green-500 text-green-800 px-4 py-3">
                        <p className="font-bold">Conta vinculada com sucesso!</p>
                        <p className="text-sm mt-1">Sua conta do jogo agora está vinculada ao seu email.</p>
                      </div>
                    )}

                    {/* Error Message */}
                    {syncError && (
                      <div className="bg-backgroundBeigeDark border-4 border-gray-500 text-[#EF001A] px-4 py-2 flex items-center gap-2">
                        <img src="/ui/attentionsign.gif" className="w-8" alt="Error" />
                        <div>
                          <p className="font-bold">Erro ao vincular:</p>
                          {syncError}
                        </div>
                      </div>
                    )}
                    
                    <form onSubmit={handleSyncAccount}>
                      <div className="space-y-3 bg-backgroundBeigeDark p-4 border-2 border-[#FAF0D7] ring-2 ring-[#5F4D41] shadow-[5px_8px_4px_rgba(135,96,63,0.9)]">
                        
                      <p className="text-fontBrown text-sm mb-4">
                        Vincule sua conta do jogo Aldória ao seu email do site.
                      </p>

                      {/* Server Selection */}
                      <div className="flex items-center gap-4 mb-4">
                        <span className="font-bold text-[#5A2800] whitespace-nowrap">Servidor:</span>
                        <div className="flex gap-4">
                          <label className="flex items-center gap-2">
                            <input
                              type="radio"
                              value="New"
                              checked={selectedServer === 'New'}
                              onChange={(e) => setSelectedServer(e.target.value)}
                              className="text-blue-500"
                            />
                            <span className="text-gray-800">New Aldoria</span>
                          </label>
                          <label className="flex items-center gap-2">
                            <input
                              type="radio"
                              value="Old"
                              checked={selectedServer === 'Old'}
                              onChange={(e) => setSelectedServer(e.target.value)}
                              className="text-blue-500"
                            />
                            <span className="text-gray-800">Old Aldoria</span>
                          </label>
                        </div>
                      </div>

                      {/* Account ID */}
                        <div className="flex items-center justify-between gap-4">
                          <label htmlFor="account-id" className="font-bold text-[#5A2800] whitespace-nowrap">
                            Account Number:
                          </label>
                          <input
                            id="account-id"
                            type="text"
                            value={accountId}
                            onChange={(e) => setAccountId(e.target.value)}
                            className="flex-1 px-2 py-1 border border-gray-500 bg-white text-black"
                            required
                            disabled={syncLoading}
                            placeholder="Ex: 123456"
                          />
                        </div>

                        {/* Account Password */}
                        <div className="flex items-center justify-between gap-4">
                          <label htmlFor="account-password" className="font-bold text-[#5A2800] whitespace-nowrap">
                            Account Password:
                          </label>
                          <input
                            id="account-password"
                            type="password"
                            value={accountPassword}
                            onChange={(e) => setAccountPassword(e.target.value)}
                            className="flex-1 px-2 py-1 border border-gray-500 bg-white text-black"
                            required
                            disabled={syncLoading}
                          />
                        </div>

                        {/* Sync Button */}
                        <div className="flex justify-start">
                          <button
                            type="submit"
                            disabled={syncLoading}
                            className="
                            hover:brightness-110
                            bg-[#0010CB] hover:bg-[#005EEE] text-[#FCD954] font-martel px-8 py-1 border-2 border-black rounded-md 
                            bg-gradient-to-b from-green-500 to-green-700
                            disabled:opacity-50 disabled:cursor-not-allowed
                            " 
                            style={{
                              textShadow: '-1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000, 1px 1px 0 #000',
                              boxShadow: 'inset 0 1px 0 rgba(255,255,255,.35), inset 0 -2px 0 rgba(0, 0, 0, 0.45), inset 0 0 0 1px #0a1f86'
                            }}
                          >
                            {syncLoading ? 'Aguarde' : 'Vincular'}
                          </button>
                        </div>

                      </div>
                    </form>
                  </div>

                </div>
              </div>
            </div>

            {/* Characters Section */}
            <div className="mt-6 p-2">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-4">
                <h2 className="text-fontBrown font-bold text-xl">Meus Personagens</h2>
                <button
                  onClick={() => setIsCreateCharDialogOpen(true)}
                  disabled={syncedAccounts.length === 0}
                  title={syncedAccounts.length === 0 ? "Você precisa ter pelo menos uma conta vinculada para criar um personagem" : ""}
                  className="
                  mt-2 md:mt-0
                  hover:brightness-110
                  bg-[#0010CB] hover:bg-[#005EEE] text-[#FCD954] font-martel px-8 py-2 border-2 border-black rounded-md 
                  disabled:opacity-50 disabled:cursor-not-allowed
                  " 
                  style={{
                    textShadow: '-1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000, 1px 1px 0 #000',
                    boxShadow: 'inset 0 1px 0 rgba(255,255,255,.35), inset 0 -2px 0 rgba(0, 0, 0, 0.45), inset 0 0 0 1px #0a1f86'
                  }}
                >
                  Novo Personagem
                </button>
              </div>
            
              {loadingCharacters ? (
                <p className="text-fontBrown text-center">Carregando personagens...</p>
              ) : characters.length === 0 ? (
                <p className="text-fontBrown text-center">Nenhum personagem encontrado.</p>
              ) : (
                <div className="overflow-hidden">
                  <table className="w-full border border-gray-500">
                    <thead>
                      <tr className="bg-backgroundDust text-white">
                         <th className="p-2 text-left">Servidor</th>
                         <th className="p-2 text-left">Nome</th>
                         <th className="p-2 text-left">Level</th>
                         <th className="p-2 text-left">Vocação</th>
                         <th className="p-2 text-left">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {characters.map((char, index) => (
                        <tr 
                          key={char.name}
                          className={index % 2 === 0 ? 'bg-transparent' : 'bg-backgroundBeigeDark'}
                        >
                           <td className="p-2 text-gray-800">
                             <span className={`text-xs px-2 py-1 rounded font-bold text-white inline-block ${SERVER_COLORS[char.server]}`}>
                               {char.server === 'New' ? 'New Aldória' : 'Old Aldória'}
                             </span>
                           </td>
                           <td className="p-2 text-gray-800">{char.name}</td>
                           <td className="p-2 text-gray-800">{char.level}</td>
                           <td className="p-2 text-gray-800">{VOCATION_MAP[char.vocation] || char.vocation}</td>
                           <td className="p-2 text-gray-800 text-center relative group">
                             <button 
                               className="relative inline-block"
                               onClick={(e) => {
                                 // Stop event from bubbling up to parent elements
                                 e.stopPropagation()
                                 const tooltip = e.currentTarget.nextElementSibling
                                 const allTooltips = document.querySelectorAll('.status-tooltip')
                                 // Hide all other tooltips
                                 allTooltips.forEach(t => {
                                   if (t !== tooltip) t.classList.add('hidden')
                                 })
                                 // Toggle current tooltip
                                 tooltip.classList.toggle('hidden')
                               }}
                             >
                               {char.status === 'to-do' ? (
                                 <svg 
                                   xmlns="http://www.w3.org/2000/svg" 
                                   width="24" 
                                   height="24" 
                                   viewBox="0 0 24 24" 
                                   fill="currentColor" 
                                   className="mx-auto text-orange-500"
                                 >
                                   <path stroke="none" d="M0 0h24v24H0z" fill="none"/>
                                   <path d="M12 1.67c.955 0 1.845 .467 2.39 1.247l.105 .16l8.114 13.548a2.914 2.914 0 0 1 -2.307 4.363l-.195 .008h-16.225a2.914 2.914 0 0 1 -2.582 -4.2l.099 -.185l8.11 -13.538a2.914 2.914 0 0 1 2.491 -1.403zm.01 13.33l-.127 .007a1 1 0 0 0 0 1.986l.117 .007l.127 -.007a1 1 0 0 0 0 -1.986l-.117 -.007zm-.01 -7a1 1 0 0 0 -.993 .883l-.007 .117v4l.007 .117a1 1 0 0 0 1.986 0l.007 -.117v-4l-.007 -.117a1 1 0 0 0 -.993 -.883z" />
                                 </svg>
                               ) : char.status === 'error' ? (
                                 <svg 
                                   xmlns="http://www.w3.org/2000/svg" 
                                   width="24" 
                                   height="24" 
                                   viewBox="0 0 24 24" 
                                   fill="currentColor" 
                                   className="mx-auto text-red-600"
                                 >
                                   <path stroke="none" d="M0 0h24v24H0z" fill="none"/>
                                   <path d="M17 3.34a10 10 0 1 1 -14.995 8.984l-.005 -.324l.005 -.324a10 10 0 0 1 14.995 -8.336zm-6.489 5.8a1 1 0 0 0 -1.218 1.567l1.292 1.293l-1.292 1.293l-.083 .094a1 1 0 0 0 1.497 1.32l1.293 -1.292l1.293 1.292l.094 .083a1 1 0 0 0 1.32 -1.497l-1.292 -1.293l1.292 -1.293l.083 -.094a1 1 0 0 0 -1.497 -1.32l-1.293 1.292l-1.293 -1.292z" />
                                 </svg>
                               ) : (
                                 <svg 
                                   width="24" 
                                   height="24" 
                                   viewBox="0 0 24 24" 
                                   fill="currentColor" 
                                   className="mx-auto text-green-600"
                                 >
                                   <path stroke="none" d="M0 0h24v24H0z" fill="none"/>
                                   <path d="M17 3.34a10 10 0 1 1 -14.995 8.984l-.005 -.324l.005 -.324a10 10 0 0 1 14.995 -8.336zm-1.293 5.953a1 1 0 0 0 -1.32 -.083l-.094 .083l-3.293 3.292l-1.293 -1.292l-.094 -.083a1 1 0 0 0 -1.403 1.403l.083 .094l2 2l.094 .083a1 1 0 0 0 1.226 0l.094 -.083l4 -4l.083 -.094a1 1 0 0 0 -.083 -1.32z" />
                                 </svg>
                               )}
                             </button>
                             <div className="status-tooltip hidden absolute z-50 w-64 p-2 bg-white border-2 border-gray-500 rounded-lg shadow-lg right-full -mr-16 top-1/2 -translate-y-1/2">
                               <div className="text-sm">
                                 {char.status === 'to-do' ? (
                                   <p className="text-orange-600">Este personagem ainda está sendo criado e estará disponível em breve. Por favor aguarde.</p>
                                 ) : char.status === 'error' ? (
                                   <p className="text-red-600">Ocorreu um erro ao criar este personagem. Por favor, contate um Game Master.</p>
                                 ) : (
                                   <p className="text-green-600">Ok</p>
                                 )}
                               </div>
                             </div>
                           </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                </div>
              )}
            </div>
          </>
        )}

      </div>
      
      <p>&nbsp;</p>

      {/* Create Character Dialog */}
      <CreateNewCharDialog
        isOpen={isCreateCharDialogOpen}
        onClose={() => {
          setIsCreateCharDialogOpen(false)
          fetchSyncedAccounts() // Refresh characters list
        }}
        syncedAccounts={syncedAccounts}
      />
    </section>
  )
}

export default ManageAccContent

