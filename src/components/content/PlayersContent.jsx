import { useState, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../contexts/AuthContext'
import SearchHistoryDialog from '../dialogs/SearchHistoryDialog'
import ItemImage from '../ItemImage'
import { itemsLink, VOCATION_MAP, POSITION_MAP, SEX_MAP, INVENTORY_SLOT_ORDER } from '../../constants'

function PlayersContent() {
  const { user } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const [players, setPlayers] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [searchedPlayer, setSearchedPlayer] = useState(null)
  const [isHistoryDialogOpen, setIsHistoryDialogOpen] = useState(false)
  const [selectedServer, setSelectedServer] = useState('New')  // Default to New Aldória

  const handleServerChange = (e) => {
    const newServer = e.target.value
    setSelectedServer(newServer)
    setSearchedPlayer(null) // Clear previous search when server changes
    
    // Update URL parameters
    updateURLParams(searchTerm, newServer)
  }

  // Function to update URL parameters
  const updateURLParams = (player, server) => {
    const params = new URLSearchParams()
    if (player && player.trim()) {
      params.set('player', player.trim())
    }
    if (server && server !== 'New') { // Only add server param if it's not the default
      params.set('server', server)
    }
    setSearchParams(params)
  }

  // Initialize from URL parameters
  useEffect(() => {
    const playerParam = searchParams.get('player')
    const serverParam = searchParams.get('server')
    
    if (playerParam) {
      setSearchTerm(playerParam)
    }
    
    if (serverParam && (serverParam === 'Old' || serverParam === 'New')) {
      setSelectedServer(serverParam)
    }
    
    // Auto-search if player parameter is provided
    if (playerParam && playerParam.trim()) {
      // Set a small delay to ensure states are updated
      setTimeout(() => {
        handleSearchWithParams(playerParam.trim(), serverParam || 'New')
      }, 100)
    }
  }, []) // Only run on mount

  useEffect(() => {
    fetchPlayers()
  }, [])

  const fetchPlayers = async () => {
    try {
      // Query the players table
      const { data, error } = await supabase
        .from('players_v2')
        .select('*')
        .eq('access', 0)
        .order('level', { ascending: false })
      
      if (error) throw error
      
      // Process the data
      const processedData = data.map(player => ({
        ...player,
        vocation_name: VOCATION_MAP[player.vocation] || 'Unknown'
      }))
      
      setPlayers(processedData)
    } catch (error) {
      console.error('Error fetching players:', error)
    } finally {
      setLoading(false)
    }
  }

  // Search function that can be called with parameters (for URL initialization)
  const handleSearchWithParams = async (playerName, server) => {
    const cleanedSearch = playerName.trim().toLowerCase()
    
    if (!cleanedSearch) {
      setSearchedPlayer(null)
      return
    }

    try {
      // Get client IP address
      const ipResponse = await fetch('https://api.ipify.org?format=json')
      const { ip } = await ipResponse.json()

      // First, try to find the player
      const { data: playerData, error: playerError } = await supabase
        .from('players_v2')
        .select('*')
        .ilike('name', cleanedSearch)
        .eq('server', server)
        .single()
      
      // If player found, fetch their houses separately
      let houses = []
      if (playerData && !playerError) {
        const { data: housesData, error: housesError } = await supabase
          .from('houses')
          .select('name, paid_until')
          .eq('owner_id', playerData.player_id)
          .eq('server', server)
        
        if (!housesError && housesData) {
          houses = housesData
        }
      }

      // Log the search attempt
      const { error: logError } = await supabase
        .from('pesquisa_player')
        .insert({
          player_name: cleanedSearch,
          ip: ip,
          success: playerError ? false : true,
          server: server
        })
      
      // Continue with player search handling
      if (playerError) {
        if (playerError.code === 'PGRST116') {
          setSearchedPlayer('not_found')
        } else {
          console.error('Error searching for player:', playerError)
          setSearchedPlayer('not_found')
        }
        return
      }

      // Process the found player data
      const processedPlayer = {
        ...playerData,
        vocation_name: VOCATION_MAP[playerData.vocation] || 'Unknown',
        houses: houses
      }

      // Log the status of the search logging
      if (logError) {
        console.log('Failed to save search:', logError.message)
      } else {
        console.log('Successfully logged search for:', cleanedSearch, '(Found:', !playerError ? 'Yes' : 'No', ')')
      }
      
      setSearchedPlayer(processedPlayer)
    } catch (error) {
      console.error('Error searching for player:', error)
      setSearchedPlayer('not_found')
    }
  }

  const handleSearch = async () => {
    const cleanedSearch = searchTerm.trim().toLowerCase()
    
    if (!cleanedSearch) {
      setSearchedPlayer(null)
      // Clear URL parameters when search is empty
      updateURLParams('', selectedServer)
      return
    }

    // Update URL parameters
    updateURLParams(searchTerm, selectedServer)

    try {
      // Get client IP address
      const ipResponse = await fetch('https://api.ipify.org?format=json')
      const { ip } = await ipResponse.json()

      // First, try to find the player
      const { data: playerData, error: playerError } = await supabase
        .from('players_v2')
        .select('*')
        .ilike('name', cleanedSearch)
        .eq('server', selectedServer)
        .single()
      
      // If player found, fetch their houses separately
      let houses = []
      if (playerData && !playerError) {
        const { data: housesData, error: housesError } = await supabase
          .from('houses')
          .select('name, paid_until')
          .eq('owner_id', playerData.player_id)
          .eq('server', selectedServer)
        
        if (!housesError && housesData) {
          houses = housesData
        }
      }

      // Log the search attempt
      const { error: logError } = await supabase
        .from('pesquisa_player')
        .insert({
          player_name: cleanedSearch,
          ip: ip,
          success: playerError ? false : true,
          server: selectedServer
        })
      
      // Continue with player search handling
      if (playerError) {
        if (playerError.code === 'PGRST116') {
          setSearchedPlayer('not_found')
        } else {
          console.error('Error searching for player:', playerError)
          setSearchedPlayer('not_found')
        }
        return
      }

      // Process the found player data
      const processedPlayer = {
        ...playerData,
        vocation_name: VOCATION_MAP[playerData.vocation] || 'Unknown',
        houses: houses
      }

      // Log the status of the search logging
      if (logError) {
        console.log('Failed to save search:', logError.message)
      } else {
        console.log('Successfully logged search for:', cleanedSearch, '(Found:', !playerError ? 'Yes' : 'No', ')')
      }
      
      setSearchedPlayer(processedPlayer)
    } catch (error) {
      console.error('Error searching for player:', error)
      setSearchedPlayer('not_found')
    }
  }

  const handleInputChange = (e) => {
    const newValue = e.target.value
    setSearchTerm(newValue)
    // Clear previous search when input changes
    setSearchedPlayer(null)
    
    // Update URL parameters as user types (debounced effect will be handled by the search)
    // For now, we'll only update URL on actual search to avoid too many URL changes
  }

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      handleSearch()
    }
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
        >Busca de Jogadores</h1>
      </div>
      
      <div className="ring-1 ring-fontBrown text-fontBrown p-6 ml-1 mr-1 bg-backgroundBeige">
        
        {/* Filter Section */}
        <div className="bg-backgroundBeigeDark border-4 border-gray-500 ring-1 ring-black">

          <h2 className="bg-backgroundDust p-2 text-white font-bold text-md border-b-4 border-gray-500">Pesquisar</h2>
          <div className="space-y-4 p-4 bg-[#F1E0C5]">
            <div className="flex flex-col gap-4">
              <div className="flex flex-col sm:flex-row items-start gap-2">
                <label className="text-sm font-medium sm:w-1/4 pt-2">Nome do jogador</label>
                <div className="w-full">
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={handleInputChange}
                    onKeyPress={handleKeyPress}
                    placeholder="Digite o nome exato do jogador"
                    className="w-full p-2 border border-gray-400 bg-white"
                  />
                  <div className="mt-2 space-y-2">
                    <div className="flex items-center">
                      <input
                        type="radio"
                        id="novo-servidor"
                        name="server"
                        value="New"
                        checked={selectedServer === 'New'}
                        onChange={handleServerChange}
                        className="mr-2"
                      />
                      <label htmlFor="novo-servidor" className="text-sm">New Aldória</label>
                    </div>
                    <div className="flex items-center">
                      <input
                        type="radio"
                        id="antigo-servidor"
                        name="server"
                        value="Old"
                        checked={selectedServer === 'Old'}
                        onChange={handleServerChange}
                        className="mr-2"
                      />
                      <label htmlFor="antigo-servidor" className="text-sm">Old Aldória</label>
                    </div>
                  </div>
                </div>
              </div>
                <button
                  onClick={handleSearch}
                  className="
                  w-32 sm:self-end hover:brightness-110
                  bg-[#0010CB] hover:bg-[#005EEE] text-[#FCD954] font-martel py-2 sm:py-1 border-2 border-black rounded-md 
                  [background:linear-gradient(180deg,#0a2bb8_0%,#0b42ff_38%,#0b4bff_50%,#0b35e2_62%,#08259d_100%)]
                  " style={{
                  textShadow: '-1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000, 1px 1px 0 #000',
                  boxShadow: 'inset 0 1px 0 rgba(255,255,255,.35), inset 0 -2px 0 rgba(0, 0, 0, 0.45), inset 0 0 0 1px #0a1f86'
                  }}>
                  Buscar
                </button>
            </div>
          </div>
        </div>

        {/* Player Information Section */}
        {searchedPlayer && (
          <div className="bg-backgroundBeigeDark border-4 border-gray-500 ring-1 ring-black mt-4">
            <h2 className="bg-backgroundDust p-2 text-white font-bold text-md border-b-4 border-gray-500">
              Informação do Jogador
            </h2>
            <div className="p-4 bg-[#F1E0C5]">
              {searchedPlayer === 'not_found' ? (
                <p className="text-red-600 font-medium">Jogador não encontrado.</p>
              ) : (
                <div className="space-y-4">
                {/* Row 1: Visão Geral and Inventory */}
                <div className="grid grid-cols-1 xl:grid-cols-[2fr_1fr] gap-6">
                  {/* Section 1: Basic Information */}
                  <div className="flex flex-col h-full">
                    <div className="bg-backgroundDust text-white border border-gray-500 p-2 flex-shrink-0">
                      <th className="p-0 text-left">Visão Geral</th>
                    </div>
                    <div className="flex-1 bg-[#F1E0C5] border-t-0">
                      <table className="w-full h-full border-collapse">
                        <tbody>
                          {(() => {
                            // Build rows array with all possible rows
                            const rows = [];
                            let rowIndex = 0;

                            // Add Name row
                            rows.push(
                              <tr key="name" className={rowIndex++ % 2 === 0 ? "bg-backgroundBeige" : "bg-backgroundBeigeDark"}>
                                <td className="p-2 border border-gray-500 font-bold">Nome</td>
                                <td className="p-2 border border-gray-500">{searchedPlayer.name}</td>
                              </tr>
                            );

                            // Add Level row
                            rows.push(
                              <tr key="level" className={rowIndex++ % 2 === 0 ? "bg-backgroundBeige" : "bg-backgroundBeigeDark"}>
                                <td className="p-2 border border-gray-500 font-bold">Level</td>
                                <td className="p-2 border border-gray-500">{searchedPlayer.level}</td>
                              </tr>
                            );

                            // Add Vocation row
                            rows.push(
                              <tr key="vocation" className={rowIndex++ % 2 === 0 ? "bg-backgroundBeige" : "bg-backgroundBeigeDark"}>
                                <td className="p-2 border border-gray-500 font-bold">Vocação</td>
                                <td className="p-2 border border-gray-500">{searchedPlayer.vocation_name}</td>
                              </tr>
                            );

                            // Add Sex row
                            rows.push(
                              <tr key="sex" className={rowIndex++ % 2 === 0 ? "bg-backgroundBeige" : "bg-backgroundBeigeDark"}>
                                <td className="p-2 border border-gray-500 font-bold">Sexo</td>
                                <td className="p-2 border border-gray-500">{SEX_MAP[searchedPlayer.sex] || '?'}</td>
                              </tr>
                            );

                            // Add Guild row if exists
                            try {
                              const guildData = typeof searchedPlayer.guild === 'string' 
                                ? JSON.parse(searchedPlayer.guild) 
                                : searchedPlayer.guild;
                              
                              if (guildData && guildData.name) {
                                rows.push(
                                  <tr key="guild" className={rowIndex++ % 2 === 0 ? "bg-backgroundBeige" : "bg-backgroundBeigeDark"}>
                                    <td className="p-2 border border-gray-500 font-bold">Guilda</td>
                                    <td Guildaame="p-2 border border-gray-500">
                                      &nbsp;&nbsp;<b>{guildData.rank}</b> da <b>{guildData.name}</b>
                                      {guildData.nick && ` (${guildData.nick})`}
                                    </td>
                                  </tr>
                                );
                              }
                            } catch {}

                            // Add Last Login row
                            rows.push(
                              <tr key="lastLogin" className={rowIndex++ % 2 === 0 ? "bg-backgroundBeige" : "bg-backgroundBeigeDark"}>
                                <td className="p-2 border border-gray-500 font-bold">Último Login</td>
                                <td className="p-2 border border-gray-500">{searchedPlayer.last_login || 'Never'}</td>
                              </tr>
                            );

                            // Add Server row
                            rows.push(
                              <tr key="server" className={rowIndex++ % 2 === 0 ? "bg-backgroundBeige" : "bg-backgroundBeigeDark"}>
                                <td className="p-2 border border-gray-500 font-bold">Servidor</td>
                                <td className="p-2 border border-gray-500">{searchedPlayer.server === 'New' ? 'New Aldória' : 'Old Aldória'}</td>
                              </tr>
                            );

                            // Add Status row
                            rows.push(
                              <tr key="status" className={rowIndex++ % 2 === 0 ? "bg-backgroundBeige" : "bg-backgroundBeigeDark"}>
                                <td className="p-2 border border-gray-500 font-bold">Status</td>
                                <td className="p-2 border border-gray-500">
                                  {searchedPlayer.premium ? (
                                    <span className="text-green-600 font-bold">Premium Account</span>
                                  ) : (
                                    'Free Account'
                                  )}
                                </td>
                              </tr>
                            );

                            // Add Position row if applicable
                            if (searchedPlayer.access > 0) {
                              rows.push(
                                <tr key="position" className={rowIndex++ % 2 === 0 ? "bg-backgroundBeige" : "bg-backgroundBeigeDark"}>
                                  <td className="p-2 border border-gray-500 font-bold">Posição</td>
                                  <td className="p-2 border border-gray-500">
                                    {POSITION_MAP[searchedPlayer.access] || 'Player'}
                                  </td>
                                </tr>
                              );
                            }

                            return rows;
                          })()}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Section 2: Player Inventory */}
                  <div className="flex flex-col h-full">
                    <div className="bg-backgroundDust text-white border border-gray-500 p-2 flex-shrink-0">
                      <th className="p-0 text-left">Inventário</th>
                    </div>
                    <div className="flex-1 bg-[#F1E0C5] border border-gray-500 border-t-0 p-4 flex items-center justify-center">
                      <div className="grid grid-cols-3 gap-4 w-fit">
                        {(() => {
                          // Parse inventory data
                          let inventoryData = {};
                          try {
                            inventoryData = typeof searchedPlayer.inventory === 'string' 
                              ? JSON.parse(searchedPlayer.inventory) 
                              : searchedPlayer.inventory || {};
                          } catch (error) {
                            console.error('Error parsing inventory:', error);
                          }

                          return INVENTORY_SLOT_ORDER.map(slotNumber => {
                            const itemId = inventoryData[slotNumber];

                             return (
                               <div
                                 key={slotNumber}
                                 className={`aspect-square ${slotNumber === 0 ? 'invisible' : 'hover:scale-110 bg-[#D5C0A1] border border-gray-600 shadow-[5px_8px_4px_rgba(135,96,63,0.9)]'} flex items-center justify-center text-lg font-bold`}
                                 style={{
                                   width: '60px',
                                   height: '60px',
                                   minWidth: '40px',
                                   minHeight: '40px'
                                 }}
                                 title={slotNumber !== 0 ? (itemId ? `Item: ${itemId}` : 'Vazio') : ''}
                               >
                                 {slotNumber !== 0 && (itemId ? (
                                   <ItemImage
                                     itemId={itemId}
                                     alt={`Item ${itemId}`}
                                     title={`Item: ${itemId}`}
                                     className="w-full h-full p-2 object-contain"
                                   />
                                 ) : '')}
                               </div>
                            );
                          });
                        })()}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Collection Section */}
                <div className="mt-6">
                  <div className="flex flex-col h-full">
                    <div className="bg-backgroundDust text-white border border-gray-500 p-2 flex-shrink-0">
                      <th className="p-0 text-left">Coleção</th>
                    </div>
                    <div className="bg-[#F1E0C5] border border-gray-500 border-t-0 p-4 overflow-y-auto max-h-[320px]">
                        {(() => {
                        try {
                          const depot = typeof searchedPlayer.depot === 'string'
                            ? JSON.parse(searchedPlayer.depot)
                            : searchedPlayer.depot;
                          
                          if (!depot || !Array.isArray(depot) || depot.length === 0) {
                            return (
                              <div className="text-center text-gray-600 italic">
                                Nenhum item na coleção
                              </div>
                            );
                          }

                          return (
                            <div className="flex flex-wrap gap-2 content-start">
                              {depot.map((item, index) => (
                                <div
                                  key={`${item.id}-${index}`}
                                  className="aspect-square hover:scale-110 bg-[#D5C0A1] border border-gray-600 shadow-[5px_8px_4px_rgba(135,96,63,0.9)] flex items-center justify-center relative"
                                  style={{
                                    width: '60px',
                                    height: '60px',
                                    minWidth: '40px',
                                    minHeight: '40px'
                                  }}
                                  title={`Item: ${item.id} (${item.count}x)`}
                                >
                                  <ItemImage
                                    itemId={item.id}
                                    alt={`Item ${item.id}`}
                                    title={`Item: ${item.id} (${item.count}x)`}
                                    className="w-full h-full p-2 object-contain"
                                  />
                                  <span 
                                    className="absolute bottom-0 right-0 bg-transparent text-white font-bold text-xs px-1"
                                    style={{
                                      textShadow: '-1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000, 1px 1px 0 #000'
                                    }}
                                  >
                                    {item.count}
                                  </span>
                                </div>
                              ))}
                            </div>
                          );
                        } catch (error) {
                          console.error('Error displaying depot items:', error);
                          return (
                            <div className="text-center text-red-600">
                              Erro ao carregar itens
                            </div>
                          );
                        }
                      })()}
                    </div>
                  </div>
                </div>

                {/* Row 2: Skills and Spells - Only shown for players and tutors */}
                {searchedPlayer.access < 3 && (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Skills Section */}
                    <div>
                      <table className="w-full border-collapse mb-2">
                      <thead>
                        <tr className="bg-backgroundDust text-white">
                          <th className="p-2 text-left border border-gray-500">Skill</th>
                          <th className="p-2 text-left border border-gray-500">Valor</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr className="bg-backgroundBeige">
                          <td className="p-2 border border-gray-500 font-bold">Magic</td>
                          <td className="p-2 border border-gray-500">{searchedPlayer.magic_level || 0}</td>
                        </tr>
                        <tr className="bg-backgroundBeigeDark">
                          <td className="p-2 border border-gray-500 font-bold">Fist</td>
                          <td className="p-2 border border-gray-500">{searchedPlayer.fist || 0}</td>
                        </tr>
                        <tr className="bg-backgroundBeige">
                          <td className="p-2 border border-gray-500 font-bold">Club</td>
                          <td className="p-2 border border-gray-500">{searchedPlayer.club || 0}</td>
                        </tr>
                        <tr className="bg-backgroundBeigeDark">
                          <td className="p-2 border border-gray-500 font-bold">Sword</td>
                          <td className="p-2 border border-gray-500">{searchedPlayer.sword || 0}</td>
                        </tr>
                        <tr className="bg-backgroundBeige">
                          <td className="p-2 border border-gray-500 font-bold">Axe</td>
                          <td className="p-2 border border-gray-500">{searchedPlayer.axe || 0}</td>
                        </tr>
                        <tr className="bg-backgroundBeigeDark">
                          <td className="p-2 border border-gray-500 font-bold">Distance</td>
                          <td className="p-2 border border-gray-500">{searchedPlayer.distance || 0}</td>
                        </tr>
                        <tr className="bg-backgroundBeige">
                          <td className="p-2 border border-gray-500 font-bold">Shielding</td>
                          <td className="p-2 border border-gray-500">{searchedPlayer.shielding || 0}</td>
                        </tr>
                        <tr className="bg-backgroundBeigeDark">
                          <td className="p-2 border border-gray-500 font-bold">Fishing</td>
                          <td className="p-2 border border-gray-500">{searchedPlayer.fishing || 0}</td>
                        </tr>
                      </tbody>
                    </table>
                    </div>

                     {/* Known Spells Section */}
                     <div>
                       <table className="w-full border-collapse mb-2">
                         <thead>
                           <tr className="bg-backgroundDust text-white">
                             <th className="p-2 text-left border border-gray-500">Magias Aprendidas</th>
                           </tr>
                         </thead>
                         <tbody className="block max-h-[328px] overflow-y-auto">
                           {(() => {
                             try {
                              const spells = typeof searchedPlayer.known_spells === 'string'
                                ? JSON.parse(searchedPlayer.known_spells)
                                : searchedPlayer.known_spells;

                               if (!spells || !Array.isArray(spells) || spells.length === 0) {
                                 return (
                                   <tr className="bg-backgroundBeige block w-full">
                                     <td colSpan="2" className="p-2 border border-gray-500 text-center text-gray-600 italic block">
                                       Este jogador ainda não aprendeu nenhuma magia
                                     </td>
                                   </tr>
                                 );
                               }

                               return spells.map((spell, index) => (
                                 <tr key={spell} className={`${index % 2 === 0 ? 'bg-backgroundBeige' : 'bg-backgroundBeigeDark'} block w-full flex`}>
                                   <td className="p-2 border-b border-l border-gray-500 w-12 flex-shrink-0 flex items-center justify-center">
                                     <img 
                                       src={`/spells/${spell.replace(/ /g, '_')}.gif`}
                                       alt={spell}
                                       className="w-auto h-auto"
                                       onError={(e) => {
                                         e.target.style.display = 'none';
                                       }}
                                     />
                                   </td>
                                   <td className="p-2 border-b border-gray-500 flex-grow">
                                     {spell}
                                   </td>
                                 </tr>
                               ));
                             } catch (error) {
                               console.error('Error parsing spells:', error);
                               return (
                                 <tr className="bg-backgroundBeige block w-full">
                                   <td colSpan="2" className="p-2 border border-gray-500 text-center text-gray-600 italic block">
                                     Este jogador ainda não aprendeu nenhuma magia
                                   </td>
                                 </tr>
                               );
                             }
                           })()}
                         </tbody>
                       </table>
                     </div>
                  </div>
                )}

                  {/* Houses Section (if any) */}
                  {(() => {
                    try {
                      const houses = searchedPlayer.houses;
                      if (Array.isArray(houses) && houses.length > 0) {
                        return (
                          <div className="mb-4">
                            <table className="w-full border-collapse">
                              <thead>
                                <tr className="bg-backgroundDust text-white border border-gray-500">
                                  <th className="p-2 text-left">Casas</th>
                                  <th className="p-2 text-left">Pago Até</th>
                                </tr>
                              </thead>
                              <tbody>
                                {houses.map((house, index) => (
                                  <tr key={index} className={index % 2 === 0 ? "bg-backgroundBeige" : "bg-backgroundBeigeDark"}>
                                    <td className="p-2 border border-gray-500">
                                      {house.name}
                                    </td>
                                    <td className="p-2 border border-gray-500">
                                      {house.paid_until || 'N/A'}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        );
                      }
                    } catch (error) {
                      console.error('Error displaying houses:', error);
                    }
                    return null;
                  })()}

                  {/* Deaths Section (if any) */}
                  {(() => {
                    try {
                      const deathsData = typeof searchedPlayer.deaths === 'string' ? JSON.parse(searchedPlayer.deaths) : searchedPlayer.deaths;
                      if (Array.isArray(deathsData) && deathsData.length > 0) {
                        // Sort deaths by time in descending order (most recent first) and take top 20
                        const sortedDeaths = [...deathsData]
                          .sort((a, b) => new Date(b.time) - new Date(a.time))
                          .slice(0, 20);
                        
                        return (
                          <div>
                            <table className="w-full border-collapse">
                              <thead>
                                <tr className="bg-backgroundDust text-white border border-gray-500">
                                  <th className="p-2 text-left">Mortes Recentes</th>
                                  <th className="p-2 text-left"></th>
                                </tr>
                              </thead>
                              <tbody>
                                {sortedDeaths.map((death, index) => (
                                  <tr key={index} className={index % 2 === 0 ? "bg-backgroundBeige" : "bg-backgroundBeigeDark"}>
                                    <td className="p-2 border border-gray-500 w-48">
                                      {new Date(death.time).toLocaleString('pt-BR')}
                                    </td>
                                    <td className="p-2 border border-gray-500">
                                      Morreu no level {death.level} para <strong>{death.name.toLowerCase()}</strong>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        );
                      }
                    } catch {
                      // If there's an error parsing deaths data, don't show the section
                    }
                    return null;
                  })()}
                </div>
              )}
            </div>
          </div>
        )}

      </div>
      <p>&nbsp;</p>

      {/* Search History Dialog */}
      <SearchHistoryDialog
        isOpen={isHistoryDialogOpen}
        onClose={() => setIsHistoryDialogOpen(false)}
      />
    </section>
  )
}

export default PlayersContent
