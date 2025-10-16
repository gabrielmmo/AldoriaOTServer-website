import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { MONTHS_PT } from '../../constants'

function ExpRankContent() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [expGains, setExpGains] = useState([])
  const [expLosses, setExpLosses] = useState([])
  // Get and format today and yesterday dates
  const today = new Date()
  const yesterday = new Date(today)
  yesterday.setDate(yesterday.getDate() - 1)

  const formatDate = (date) => `${date.getDate().toString().padStart(2, '0')}/${MONTHS_PT[date.getMonth()]}`
  const todayFormatted = formatDate(today)
  const yesterdayFormatted = formatDate(yesterday)

  useEffect(() => {
    fetchPlayerProgress()
  }, [])

  const fetchPlayerProgress = async () => {
    try {
      setLoading(true)
      
      // Fetch all current records
      const { data: currentData, error: currentError } = await supabase
        .from('player_progress')
        .select('*')
        .eq('checkpoint', 'current')

      if (currentError) throw currentError

      // Fetch all dawn records
      const { data: dawnData, error: dawnError } = await supabase
        .from('player_progress')
        .select('*')
        .eq('checkpoint', 'dawn')

      if (dawnError) throw dawnError

      // Process the data to find exp changes
      processExpChanges(currentData, dawnData)
    } catch (error) {
      console.error('Error fetching player progress:', error)
    } finally {
      setLoading(false)
    }
  }

  const processExpChanges = (currentData, dawnData) => {
    if (!currentData || !dawnData || currentData.length === 0 || dawnData.length === 0) {
      console.log('No data to process:', { 
        currentDataLength: currentData?.length, 
        dawnDataLength: dawnData?.length 
      })
      return
    }
    
    console.log('Processing data:', { 
      currentData: currentData.slice(0, 2),  // Log first 2 records as sample
      dawnData: dawnData.slice(0, 2)        // Log first 2 records as sample
    })

    const gains = []
    const losses = []

    // Create a map of dawn records for easy lookup
    const dawnMap = {}
    dawnData.forEach(record => {
      const key = `${record.server}-${record.name}`
      dawnMap[key] = record
    })

    // Process each current record
    currentData.forEach(currentRecord => {
      const key = `${currentRecord.server}-${currentRecord.name}`
      const dawnRecord = dawnMap[key]

      // Only process if we have both dawn and current records
      if (dawnRecord) {
        // Convert experience strings to numbers
        const currentExp = parseInt(currentRecord.experience, 10)
        const dawnExp = parseInt(dawnRecord.experience, 10)
        
        // Check if we have valid numbers
        if (!isNaN(currentExp) && !isNaN(dawnExp)) {
          const expChange = currentExp - dawnExp
          
          if (expChange !== 0) {
            const playerData = {
              name: currentRecord.name,
              server: currentRecord.server,
              expChange: Math.abs(expChange)
            }
          
            if (expChange > 0) {
              gains.push(playerData)
            } else {
              losses.push(playerData)
            }
          }
        }
      }
    })

    // Sort by exp change (highest first)
    gains.sort((a, b) => b.expChange - a.expChange)
    losses.sort((a, b) => b.expChange - a.expChange)

    setExpGains(gains)
    setExpLosses(losses)
  }

  const handlePlayerClick = (playerName, server) => {
    const params = new URLSearchParams()
    params.set('player', playerName)
    if (server !== 'New') {
      params.set('server', server)
    }
    navigate(`/main/jogadores?${params.toString()}`)
  }

  // Separate data by server
  const newAldoriaGains = expGains.filter(player => player.server === 'New')
  const newAldoriaLosses = expLosses.filter(player => player.server === 'New')
  const oldAldoriaGains = expGains.filter(player => player.server === 'Old')
  const oldAldoriaLosses = expLosses.filter(player => player.server === 'Old')

  // Helper function to render experience tables
  const renderExpTables = (gains, losses) => (
    <div className="space-y-4">
      {/* Experience Gains Table */}
      <h2 className="text-xl font-bold">Ganho de Experiência</h2>
      {loading ? (
        <p className="text-center">Carregando...</p>
      ) : gains.length === 0 ? (
        <p>Não há jogadores neste rank.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-backgroundDust text-white">
                <th className="p-2 text-center border border-gray-500 w-16">Rank</th>
                <th className="p-2 text-left border border-gray-500">Nome</th>
                <th className="p-2 text-center border border-gray-500">Experiência Ganha</th>
              </tr>
            </thead>
            <tbody>
              {gains.map((player, index) => (
                <tr key={index} className={index % 2 === 0 ? 'bg-backgroundBeige' : 'bg-backgroundBeigeDark'}>
                  <td className="p-2 border border-gray-500 text-center font-bold">{index + 1}</td>
                  <td className="p-2 border border-gray-500">
                    <div className="min-w-[120px]">
                      <button
                        onClick={() => handlePlayerClick(player.name, player.server)}
                        className="text-blue hover:text-blue-700 hover:underline cursor-pointer font-medium whitespace-nowrap text-left"
                        title={`Ver detalhes de ${player.name}`}
                      >
                        {player.name}
                      </button>
                    </div>
                  </td>
                  <td className="p-2 border border-gray-500 text-center text-green-600 font-bold">{player.expChange.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Experience Losses Table */}
      <h2 className="text-xl font-bold">Perda de Experiência</h2>
      {loading ? (
        <p className="text-center">Carregando...</p>
      ) : losses.length === 0 ? (
        <p>Não há jogadores neste rank.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-backgroundDust text-white">
                <th className="p-2 text-center border border-gray-500 w-16">Rank</th>
                <th className="p-2 text-left border border-gray-500">Nome</th>
                <th className="p-2 text-center border border-gray-500">Experiência Perdida</th>
              </tr>
            </thead>
            <tbody>
              {losses.map((player, index) => (
                <tr key={index} className={index % 2 === 0 ? 'bg-backgroundBeige' : 'bg-backgroundBeigeDark'}>
                  <td className="p-2 border border-gray-500 text-center font-bold">{index + 1}</td>
                  <td className="p-2 border border-gray-500">
                    <div className="min-w-[120px]">
                      <button
                        onClick={() => handlePlayerClick(player.name, player.server)}
                        className="text-blue hover:text-blue-700 hover:underline cursor-pointer font-medium whitespace-nowrap text-left"
                        title={`Ver detalhes de ${player.name}`}
                      >
                        {player.name}
                      </button>
                    </div>
                  </td>
                  <td className="p-2 border border-gray-500 text-center text-red-600 font-bold">{player.expChange.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
  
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
        >Placar de Experiência</h1>
      </div>

      {/* Content Area */}
      <div className="space-y-6 ring-1 ring-fontBrown p-2 ml-1 mr-1 text-fontBrown bg-backgroundBeige">
        
        <div className="bg-backgroundBeigeDark border-4 border-gray-500  px-4 py-2 flex items-center gap-2">
          <img src="/ui/attentionsign.gif" className="w-8" />
          <div>
            <p className="font-bold text-[#EF001A]">Atenção</p>
            <p className="font-regular">O placar é atualizado <b>a cada 30 minutos</b>. É considerada a experiência que o jogador possuia ao amanhecer do dia de hoje, comparado com o momento atual.</p>
            <p className="font-regular">Jogadores criados durante o dia atual só aparecerão no dia seguinte.</p>
          </div>
        </div>

        {/* New Aldória Section */}
        <div className="px-2 space-y-4">
          <img src="/ui/new_aldoria-title.png" className="w-[300px] h-auto" />
          {renderExpTables(newAldoriaGains, newAldoriaLosses)}
        </div>

        {/* Separator */}
        <hr className="border-gray-500" />

        {/* Old Aldória Section */}
        <div className="px-2 space-y-4">
          <img src="/ui/old_aldoria-title.png" className="w-[300px] h-auto" />
          {renderExpTables(oldAldoriaGains, oldAldoriaLosses)}
        </div>

        <p>&nbsp;</p>
      </div>

      <p>&nbsp;</p>
    </section>
  )
}

export default ExpRankContent
