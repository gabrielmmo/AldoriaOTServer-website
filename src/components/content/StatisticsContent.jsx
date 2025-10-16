import { useState, useEffect } from 'react'
import { supabase } from '../../lib/supabase'
import ItemImage from '../ItemImage'
import { itemsLink, VOCATION_MAP, VOCATION_GROUPS, SEX_MAP, SLOT_NAMES, VOCATION_ICONS } from '../../constants'

function StatisticsContent() {
  const [statistics, setStatistics] = useState({
    genderStats: null,
    vocationStats: null,
    deathStats: null,
    killerStats: null,
    inventoryStats: null,
    mostWantedStats: null,
    richestStats: null
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [selectedServer, setSelectedServer] = useState('New') // Default to New Aldória

  useEffect(() => {
    fetchAllStatistics()
  }, [selectedServer])

  const handleServerChange = (e) => {
    setSelectedServer(e.target.value)
  }

  const fetchAllStatistics = async () => {
    try {
      setLoading(true)
      setError(null)

      // Fetch all statistics in parallel
      const [genderData, vocationData, deathData, killerData, inventoryData, mostWantedData, richestData] = await Promise.all([
        fetchGenderStatistics(),
        fetchVocationStatistics(),
        fetchDeathStatistics(),
        fetchKillerStatistics(),
        fetchInventoryStatistics(),
        fetchMostWantedStatistics(),
        fetchRichestPlayers()
      ])

      setStatistics({
        genderStats: genderData,
        vocationStats: vocationData,
        deathStats: deathData,
        killerStats: killerData,
        inventoryStats: inventoryData,
        mostWantedStats: mostWantedData,
        richestStats: richestData
      })
    } catch (err) {
      console.error('Error fetching statistics:', err)
      setError('Erro ao carregar estatísticas. Tente novamente mais tarde.')
    } finally {
      setLoading(false)
    }
  }

  const fetchGenderStatistics = async () => {
    try {
      const { data, error } = await supabase
        .from('players_v2')
        .select('sex')
        .eq('server', selectedServer)
        .not('sex', 'is', null)
        .lt('access', 3)  // Only players and tutors

      if (error) throw error

      const genderCounts = data.reduce((acc, player) => {
        // Convert sex from text to number since it's stored as text in the DB
        const sexId = parseInt(player.sex, 10)
        const gender = SEX_MAP[sexId] || 'Unknown'
        acc[gender] = (acc[gender] || 0) + 1
        return acc
      }, {})

      return {
        male: genderCounts.Male || 0,
        female: genderCounts.Female || 0,
        total: data.length
      }
    } catch (err) {
      console.error('Error fetching gender statistics:', err)
      return { male: 0, female: 0, total: 0 }
    }
  }

  const fetchVocationStatistics = async () => {
    try {
      const query = supabase
        .from('players_v2')
        .select('vocation')
        .eq('server', selectedServer)
        .not('vocation', 'is', null)
        .lt('access', 3)  // Only players and tutors

      const { data, error } = await query

      if (error) throw error

      const vocationCounts = data.reduce((acc, player) => {
        // Convert vocation from text to number since it's stored as text in the DB
        const vocationId = parseInt(player.vocation, 10)
        let baseVocation = 'Unknown'

        // Find which base vocation group this ID belongs to
        for (const [baseName, ids] of Object.entries(VOCATION_GROUPS)) {
          if (ids.includes(vocationId)) {
            baseVocation = baseName
            break
          }
        }

        acc[baseVocation] = (acc[baseVocation] || 0) + 1
        return acc
      }, {})

      return Object.entries(vocationCounts)
        .map(([vocation, count]) => ({ vocation, count }))
        .sort((a, b) => b.count - a.count)
    } catch (err) {
      console.error('Error fetching vocation statistics:', err)
      return []
    }
  }

  const fetchDeathStatistics = async () => {
    try {
      const { data, error } = await supabase
        .from('players_v2')
        .select('name, deaths')
        .eq('server', selectedServer)
        .not('deaths', 'is', null)
        .lt('access', 3)  // Only players and tutors

      if (error) throw error

      const deathCounts = data
        .map(player => {
          try {
            const deaths = typeof player.deaths === 'string'
              ? JSON.parse(player.deaths)
              : player.deaths

            // Get the total number of deaths
            const deathCount = Array.isArray(deaths) ? deaths.length : 0

            return {
              name: player.name,
              deathCount: deathCount
            }
          } catch (error) {
            console.warn(`Error parsing deaths for player ${player.name}:`, error.message)
            return { name: player.name, deathCount: 0 }
          }
        })
        .filter(player => player.deathCount > 0)
        .sort((a, b) => b.deathCount - a.deathCount)
        .slice(0, 10)

      return deathCounts
    } catch (err) {
      console.error('Error fetching death statistics:', err)
      return []
    }
  }

  const fetchKillerStatistics = async () => {
    try {
      const { data, error } = await supabase
        .from('players_v2')
        .select('deaths')
        .eq('server', selectedServer)
        .not('deaths', 'is', null)
        .lt('access', 3)  // Only players and tutors

      if (error) throw error

      const killerCounts = {}

      data.forEach(player => {
        try {
          let deaths = null

          if (typeof player.deaths === 'string' && player.deaths.trim()) {
            try {
              deaths = JSON.parse(player.deaths)
            } catch (parseError) {
              // Skip this player if deaths is not valid JSON
              return
            }
          } else if (Array.isArray(player.deaths)) {
            deaths = player.deaths
          }

          if (Array.isArray(deaths)) {
            deaths.forEach(death => {
              const killer = death.name || 'Unknown'
              // Convert killer name to title case
              const titleCaseKiller = killer
                .toLowerCase()
                .split(' ')
                .map(word => word.charAt(0).toUpperCase() + word.slice(1))
                .join(' ')
              killerCounts[titleCaseKiller] = (killerCounts[titleCaseKiller] || 0) + 1
            })
          }
        } catch (err) {
          console.warn('Error processing deaths for killer stats:', err)
        }
      })

      return Object.entries(killerCounts)
        .map(([killer, kills]) => ({ killer, kills }))
        .sort((a, b) => b.kills - a.kills)
        .slice(0, 10)
    } catch (err) {
      console.error('Error fetching killer statistics:', err)
      return []
    }
  }

  const fetchMostWantedStatistics = async () => {
    try {
      const { data, error } = await supabase
        .from('pesquisa_player')
        .select('player_name')
        .eq('server', selectedServer)
        .eq('success', true)

      if (error) throw error

      const playerCounts = data.reduce((acc, record) => {
        const playerName = record.player_name
        acc[playerName] = (acc[playerName] || 0) + 1
        return acc
      }, {})

      return Object.entries(playerCounts)
        .map(([playerName, count]) => ({ playerName, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 10)
    } catch (err) {
      console.error('Error fetching most wanted statistics:', err)
      return []
    }
  }

  const fetchRichestPlayers = async () => {
    try {
      const { data, error } = await supabase
        .from('players_v2')
        .select('name, depot')
        .eq('server', selectedServer)
        .not('depot', 'is', null)
        .lt('access', 3)  // Only players and tutors

      if (error) throw error

      const MONEY_ITEMS = {
        2148: { name: 'Gold Coin', multiplier: 1 },        // 1 gold = 1 gp
        2152: { name: 'Platinum Coin', multiplier: 100 },  // 1 platinum = 100 gp
        2160: { name: 'Crystal Coin', multiplier: 10000 }  // 1 crystal = 10,000 gp
      }

      const playerWealth = data.map(player => {
        try {
          let totalGoldPieces = 0
          const depot = typeof player.depot === 'string' ? JSON.parse(player.depot) : player.depot

          if (Array.isArray(depot)) {
            depot.forEach(item => {
              const moneyType = MONEY_ITEMS[item.id]
              if (moneyType) {
                // Convert the coin count to its gold piece equivalent
                totalGoldPieces += item.count * moneyType.multiplier
              }
            })
          }

          return {
            name: player.name,
            money: totalGoldPieces
          }
        } catch (err) {
          console.warn(`Error processing depot for player ${player.name}:`, err)
          return { name: player.name, money: 0 }
        }
      })

      return playerWealth
        .filter(player => player.money > 0)
        .sort((a, b) => b.money - a.money)
        .slice(0, 10)
    } catch (err) {
      console.error('Error fetching richest players:', err)
      return []
    }
  }

  const fetchInventoryStatistics = async () => {
    try {
      const query = supabase
        .from('players_v2')
        .select('inventory, vocation')
        .eq('server', selectedServer)
        .not('inventory', 'is', null)
        .lt('access', 3)  // Only players and tutors

      const { data, error } = await query

      if (error) throw error

      // Inventory slot order (the slots we want to show in the table)
      const INVENTORY_SLOTS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]

      // Initialize data structure: vocationId -> slotId -> itemId -> count
      const vocationSlotCounts = {}

      // Initialize for each vocation in VOCATION_MAP
      Object.keys(VOCATION_MAP).forEach(vocationId => {
        vocationSlotCounts[vocationId] = {}
        INVENTORY_SLOTS.forEach(slotId => {
          vocationSlotCounts[vocationId][slotId] = {}
        })
      })

      // Process each player
      data.forEach(player => {
        try {
          // Parse vocation ID (stored as text in DB)
          const vocationId = player.vocation
          
          if (!VOCATION_MAP[vocationId]) return

          // Parse inventory
          let inventory = null
          if (typeof player.inventory === 'string' && player.inventory.trim()) {
            try {
              inventory = JSON.parse(player.inventory)
            } catch (parseError) {
              return
            }
          } else if (typeof player.inventory === 'object' && player.inventory !== null) {
            inventory = player.inventory
          }

          if (!inventory) return

          // Count items in each slot for this vocation
          INVENTORY_SLOTS.forEach(slotId => {
            const itemId = inventory[slotId]
            if (itemId && itemId !== 0 && itemId !== '0') {
              vocationSlotCounts[vocationId][slotId][itemId] = 
                (vocationSlotCounts[vocationId][slotId][itemId] || 0) + 1
            }
          })
        } catch (err) {
          console.warn('Error processing inventory for stats:', err)
        }
      })

      // For each vocation and slot, find the most common item
      const results = {}
      for (const [vocationId, slots] of Object.entries(vocationSlotCounts)) {
        results[vocationId] = {}
        for (const [slotId, items] of Object.entries(slots)) {
          if (Object.keys(items).length === 0) {
            results[vocationId][slotId] = null
            continue
          }

          // Find most common item in this slot for this vocation
          const mostCommonEntry = Object.entries(items)
            .sort((a, b) => b[1] - a[1])[0]
          
          if (mostCommonEntry) {
            results[vocationId][slotId] = {
              itemId: parseInt(mostCommonEntry[0]),
              count: mostCommonEntry[1]
            }
          } else {
            results[vocationId][slotId] = null
          }
        }
      }

      return results
    } catch (err) {
      console.error('Error fetching inventory statistics:', err)
      return {}
    }
  }

  const StatCard = ({ title, children, className = "" }) => (
    <div className={`bg-backgroundBeigeDark border-4 border-gray-500 ring-1 ring-black ${className}`}>
      <h3 className="bg-backgroundDust p-2 text-white font-bold text-md border-b-4 border-gray-500">
        {title}
      </h3>
      <div className="p-4 bg-[#F1E0C5]">
        {children}
      </div>
    </div>
  )

  if (loading) {
    return (
      <section className="mb-6 bg-backgroundBrown font-fontBrown">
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
          >Estatísticas</h1>
        </div>
        <div className="ring-1 ring-fontBrown text-fontBrown p-6 ml-1 mr-1 bg-backgroundBeige">
          <p className="text-center">Carregando estatísticas...</p>
        </div>
        <p>&nbsp;</p>
      </section>
    )
  }

  if (error) {
    return (
      <section className="mb-6 bg-backgroundBrown font-fontBrown">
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
          >Estatísticas</h1>
        </div>
        <div className="ring-1 ring-fontBrown text-fontBrown p-6 ml-1 mr-1 bg-backgroundBeige">
          <p className="text-center text-red-600">{error}</p>
        </div>
        <p>&nbsp;</p>
      </section>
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
        >Estatísticas</h1>
      </div>
      
      <div className="ring-1 ring-fontBrown text-fontBrown p-6 ml-1 mr-1 bg-backgroundBeige">

        {/* Server Filter Section */}
        <div className="mb-6">
          <div className="bg-backgroundBeigeDark border-4 border-gray-500 ring-1 ring-black">
            <h2 className="bg-backgroundDust p-2 text-white font-bold text-md border-b-4 border-gray-500">Filtros</h2>
            <div className="space-y-4 p-4 bg-[#F1E0C5]">
              <div className="flex flex-col sm:flex-row items-start gap-4">
                <div className="space-y-2">
                  <label className="block text-sm font-medium mb-1">Servidor</label>
                  <div className="space-y-2">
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
            </div>
          </div>
        </div>

        {/* Gender Statistics */}
        <div className="mb-12">
          <h1 className="text-fontBrown font-bold text-xl mb-12">Distribuição por Gênero</h1>
          <div className="grid grid-cols-2 gap-4">
            <div className="text-center">
              <img src="/ui/player-male.gif" alt="Male" className="w-10 h-10 mx-auto mb-2" />
              <div className="text-2xl font-bold">{statistics.genderStats.male}</div>
              <div className="text-sm">Personagens Masculinos</div>
            </div>
            <div className="text-center">
              <img src="/ui/player-female.gif" alt="Female" className="w-10 h-10 mx-auto mb-2" />
              <div className="text-2xl font-bold">{statistics.genderStats.female}</div>
              <div className="text-sm">Personagens Femininos</div>
            </div>
          </div>
        </div>

        {/* Vocation Statistics */}
        <div className="mb-12">
          <h1 className="text-fontBrown font-bold text-xl mb-12">Distribuição por Vocação</h1>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
            {statistics.vocationStats.map(({ vocation, count }) => (
              <div key={vocation} className="text-center">
                <img 
                  src={`/ui/${VOCATION_ICONS[vocation] || 'icon-novocation.png'}`} 
                  alt={vocation} 
                  className="w-14 h-auto mx-auto mb-2" 
                />
                <div className="text-2xl font-bold">{count}</div>
                <div className="text-sm">{vocation === 'None' ? 'Sem Vocação' : vocation}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Death and Killer Statistics - Side by Side on larger screens */}
        <div className="mb-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
          
          {/* Killer Statistics */}
          <div>
          <img src="/ui/icon-killer.gif" alt="Sword" className="w-auto h-auto mx-auto -mb-8 -ml-1" />
          <h1 className="text-fontBrown font-bold text-xl mb-4 ml-6">Quem Mais Matou</h1>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="bg-backgroundDust text-white">
                    <th className="p-2 text-left border border-gray-500">Rank</th>
                    <th className="p-2 text-left border border-gray-500">Assassino</th>
                  </tr>
                </thead>
                <tbody>
                  {statistics.killerStats.map((killer, index) => (
                    <tr key={killer.killer} className={index % 2 === 0 ? 'bg-backgroundBeige' : 'bg-backgroundBeigeDark'}>
                      <td className="p-2 border border-gray-500 text-center font-bold">{index + 1}</td>
                      <td className="p-2 border border-gray-500">{killer.killer}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Death Statistics */}
          <div>
            <img src="/ui/icon-dead-human.gif" alt="Skull" className="w-auto h-auto mx-auto -mb-8 -ml-1" />
            <h1 className="text-fontBrown font-bold text-xl mb-4 ml-10">Quem Mais Morreu</h1>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="bg-backgroundDust text-white">
                    <th className="p-2 text-left border border-gray-500">Jogador</th>
                    <th className="p-2 text-left border border-gray-500">Mortes</th>
                  </tr>
                </thead>
                <tbody>
                  {statistics.deathStats.map((player, index) => (
                    <tr key={player.name} className={index % 2 === 0 ? 'bg-backgroundBeige' : 'bg-backgroundBeigeDark'}>
                      <td className="p-2 border border-gray-500">{player.name}</td>
                      <td className="p-2 border border-gray-500 text-center font-bold text-red-600">{player.deathCount}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Most Wanted and Most Rich Statistics - Side by Side on larger screens */}
        <div className="mb-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Mais Pesquisados */}
          <div>
            <img src="/ui/icon-rod.gif" alt="Wanted" className="w-auto h-auto mx-auto -mb-8 -ml-1" />
            <h1 className="text-fontBrown font-bold text-xl mb-4 ml-8">Mais Pesquisados</h1>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="bg-backgroundDust text-white">
                    <th className="p-2 text-left border border-gray-500">Buscas</th>
                    <th className="p-2 text-left border border-gray-500">Jogador</th>
                  </tr>
                </thead>
                <tbody>
                  {statistics.mostWantedStats.map((player, index) => (
                    <tr key={player.playerName} className={index % 2 === 0 ? 'bg-backgroundBeige' : 'bg-backgroundBeigeDark'}>
                      <td className="p-2 border border-gray-500 text-center font-bold text-blue-600">{player.count}</td>
                      <td className="p-2 border border-gray-500">{player.playerName}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Most Rich */}
          <div>
            <img src="/ui/icon-rich.gif" alt="Rich" className="w-auto h-auto mx-auto -mb-8 -ml-1" />
            <h1 className="text-fontBrown font-bold text-xl mb-2 ml-10">Mais Ricos</h1>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="bg-backgroundDust text-white">
                    <th className="p-2 text-left border border-gray-500">Jogador</th>
                    <th className="p-2 text-left border border-gray-500">Dinheiro</th>
                  </tr>
                </thead>
                <tbody>
                  {statistics.richestStats.length > 0 ? (
                    statistics.richestStats.map((player, index) => (
                      <tr key={player.name} className={index % 2 === 0 ? 'bg-backgroundBeige' : 'bg-backgroundBeigeDark'}>
                        <td className="p-2 border border-gray-500">{player.name}</td>
                        <td className="p-2 border border-gray-500 text-center font-bold">
                          {player.money.toLocaleString('pt-BR')} gp
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr className="bg-backgroundBeige">
                      <td colSpan="2" className="p-2 border border-gray-500 text-center text-gray-600 italic">
                        Nenhum jogador encontrado
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Inventory Statistics */}
        <div className="mb-6">
          <img src="/ui/icon-depot.gif" alt="Backpack" className="w-auto h-auto mx-auto -mb-8 -ml-1" />
          <h1 className="text-fontBrown font-bold text-xl mb-4 ml-10">Itens Mais Comuns por Vocação</h1>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="bg-backgroundDust text-white">
                  <th className="p-2 text-left border border-gray-500 w-[200px]">Vocação</th>
                  {Object.entries(SLOT_NAMES).map(([slotId, slotName]) => (
                    <th key={slotId} className="p-2 text-center border border-gray-500 w-[100px]">
                      {slotName}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {Object.entries(VOCATION_MAP).map(([vocationId, vocationName], index) => (
                  <tr key={vocationId} className={index % 2 === 0 ? 'bg-backgroundBeige' : 'bg-backgroundBeigeDark'}>
                    <td className="p-2 border border-gray-500 font-bold">
                      {vocationName}
                    </td>
                    {Object.keys(SLOT_NAMES).map(slotId => {
                      const itemData = statistics.inventoryStats[vocationId]?.[slotId]
                      return (
                        <td key={slotId} className="p-2 border border-gray-500 text-center">
                          <div className="flex justify-center">
                            <div
                              className="inline-block hover:scale-110 bg-[#D5C0A1] border border-gray-600 shadow-[5px_8px_4px_rgba(135,96,63,0.9)]"
                              style={{
                                width: '40px',
                                height: '40px',
                                minWidth: '32px',
                                minHeight: '32px'
                              }}
                              title={itemData ? `Item ID: ${itemData.itemId}` : 'Empty slot'}
                            >
                              {itemData && (
                                <ItemImage
                                  itemId={itemData.itemId}
                                  alt={`Item ${itemData.itemId}`}
                                  title={`Item ID: ${itemData.itemId}`}
                                  className="w-full h-full p-1 object-contain"
                                />
                              )}
                            </div>
                          </div>
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      <p>&nbsp;</p>
    </section>
  )
}

export default StatisticsContent
