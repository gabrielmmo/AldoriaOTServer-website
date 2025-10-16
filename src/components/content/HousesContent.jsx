import { useState, useEffect } from "react";
import { supabase } from "../../lib/supabase";
import { TOWN_MAPPING } from "../../constants";

const HouseTable = ({ houses, showOnlyAvailable }) => {
  const [expandedCity, setExpandedCity] = useState(null);

  // Group houses by city
  const housesByCity = houses.reduce((acc, house) => {
    const cityName = TOWN_MAPPING[house.town_id] || house.town_id;
    if (!acc[cityName]) {
      acc[cityName] = [];
    }
    // Only add the house if we're showing all houses or if it's available
    if (!showOnlyAvailable || !house.owner_id || house.owner_id === "0") {
      acc[cityName].push(house);
    }
    return acc;
  }, {});

  // Filter out cities with no houses after availability filter
  const filteredHousesByCity = Object.entries(housesByCity)
    .filter(([_, houses]) => houses.length > 0)
    .reduce((acc, [city, houses]) => {
      acc[city] = houses;
      return acc;
    }, {});

  const toggleCity = (city) => {
    setExpandedCity(expandedCity === city ? null : city);
  };

  return (
    <div className="mt-8 mb-12 space-y-4">
      {Object.entries(filteredHousesByCity).map(([city, cityHouses]) => {
        const availableHouses = cityHouses.filter(
          (h) => !h.owner_id || h.owner_id === "0",
        ).length;

        return (
          <div
            key={city}
            className="bg-backgroundBeigeDark border-4 border-gray-500 ring-1 ring-black"
          >
            <div
              className="flex justify-between items-center bg-backgroundDust p-2 cursor-pointer"
              onClick={() => toggleCity(city)}
            >
              <h2 className="text-white font-bold text-md">{city}</h2>
              <div className="flex items-center gap-4">
                <span className="text-white">
                  {cityHouses.length}{" "}
                  {cityHouses.length === 1 ? "Casa" : "Casas"},{" "}
                  {availableHouses}{" "}
                  {availableHouses === 1 ? "Disponível" : "Disponíveis"}
                </span>
                <img
                  src="/ui/arrow-up.gif"
                  alt={expandedCity === city ? "Collapse" : "Expand"}
                  className={`w-6 h-6 transform transition-transform duration-200 ${expandedCity === city ? "" : "scale-y-[-1]"}`}
                />
              </div>
            </div>

            <div
              className={`transition-opacity duration-300 ease-in-out ${expandedCity === city ? "opacity-100 visible" : "opacity-0 invisible h-0"}`}
            >
              <div className="overflow-x-auto p-4 bg-[#F1E0C5]">
                <table className="w-full border-collapse space-y-2 bg-backgroundBeigeDark p-2 border-2 border-[#FAF0D7] ring-2 ring-[#5F4D41] shadow-[5px_8px_4px_rgba(135,96,63,0.9)]">
                  <thead>
                    <tr className="bg-backgroundDust text-white">
                      <th className="py-2 px-4 text-left border border-gray-500">
                        Nome
                      </th>
                      <th className="py-2 px-4 text-center border border-gray-500">
                        IPTU/Semana
                      </th>
                      <th className="py-2 px-4 text-center border border-gray-500">
                        Tamanho
                      </th>
                      <th className="py-2 px-4 text-left border border-gray-500">
                        Proprietário
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {cityHouses.map((house, index) => (
                      <tr
                        key={house.house_id}
                        className={
                          index % 2 === 0
                            ? "bg-backgroundBeigeDark"
                            : "bg-backgroundBeige"
                        }
                      >
                        <td className="py-2 px-4 border border-gray-500 font-bold">
                          {house.name}
                        </td>
                        <td className="py-2 px-4 border border-gray-500 text-center">
                          {house.rent} gp
                        </td>
                        <td className="py-2 px-4 border border-gray-500 text-center">
                          {house.size} sqm
                        </td>
                        <td className="py-2 px-4 border border-gray-500">
                          {house.owner_name || '-'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

function HousesContent() {
  const [houses, setHouses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showOnlyAvailable, setShowOnlyAvailable] = useState(false);
  const [selectedServer, setSelectedServer] = useState('New');

  useEffect(() => {
    fetchHouses();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedServer]);

  const fetchHouses = async () => {
    try {
      setLoading(true);
      
      // Fetch houses for the selected server
      const { data: housesData, error: housesError } = await supabase
        .from("houses")
        .select("*")
        .eq("server", selectedServer)
        .order("house_id", { ascending: true });

      if (housesError) throw housesError;

      // For each house with an owner, fetch the owner's name
      const housesWithOwners = await Promise.all(
        (housesData || []).map(async (house) => {
          if (house.owner_id && house.owner_id !== "0") {
            const { data: playerData, error: playerError } = await supabase
              .from("players_v2")
              .select("name")
              .eq("player_id", house.owner_id)
              .eq("server", selectedServer)
              .single();

            return {
              ...house,
              owner_name: playerError ? null : playerData?.name
            };
          }
          return { ...house, owner_name: null };
        })
      );

      setHouses(housesWithOwners);
    } catch (error) {
      console.error("Error fetching houses:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="mb-6 bg-backgroundBrown font-fontBrown">
      {/* Header */}
      <div
        className="px-4 py-0"
        style={{
          backgroundImage: 'url("/ui/title-green.gif")',
          backgroundRepeat: "repeat-x",
          backgroundPosition: "left top",
        }}
      >
        <h1
          className="text-fontBeige font-martel text-2xl flex items-center"
          style={{
            textShadow:
              "-1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000, 1px 1px 0 #000",
          }}
        >
          Casas
        </h1>
      </div>

      <div className="ring-1 ring-fontBrown text-fontBrown p-6 ml-1 mr-1 bg-backgroundBeige">
        <div className="flex flex-col md:flex-row gap-8 mb-6">
          <div className="flex-1">
            <p className="text-left text-md">
              Em Aldória, cada personagem pode comprar apenas <b>uma</b> casa por
              vez, utilizando um comando na frente da porta de entrada.
              <br />O primeiro IPTU é pago 15 minutos após a compra da casa, e os
              demais são pagos semanalmente.
              <br />
              <br />
              <b>Importante:</b> Para se ter mais de uma casa por personagem, há um
              custo fixo de <i>R$0,40 por SQM</i> que deverá ser pago em dinheiro à
              Equipe Aldória.
            </p>
          </div>
          <div className="md:w-[300px] flex-shrink-0">
            <img 
              src="/assets/houses-art.png" 
              alt="Houses artwork" 
              className="w-full h-auto"
            />
          </div>
        </div>

        {/* Attention Message */}
        <div className="bg-backgroundBeigeDark border-4 border-gray-500 text-[#EF001A] px-4 py-2 flex items-center gap-2 mb-8">
          <img src="/ui/attentionsign.gif" className="w-8" />
          <div>
            <p className="font-bold">Atenção:</p>
            <p>
              O IPTU é pago semanalmente, e o custo é debitado em gold direto do
              depot da cidade a qual a casa está localizada.
            </p>
            <p>
              Exemplo: se a casa alugada pertence à cidade de Thais, o gold
              deverá estar dentro do depot de Thais.
            </p>
          </div>
        </div>

        {/* Commands Table */}
        <div className="mb-8">
          <h2 className="text-xl font-bold mb-4">Comandos:</h2>
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-backgroundDust text-white border border-gray-500">
                <th className="p-2 text-left w-48">Comando</th>
                <th className="p-2 text-left">Descrição</th>
              </tr>
            </thead>
            <tbody>
              <tr className="bg-backgroundBeige">
                <td className="p-2 border border-gray-500 font-mono">!buyhouse</td>
                <td className="p-2 border border-gray-500">Use estando de frente para a porta de entrada de uma casa para comprá-la. A casa não pode ter dono.</td>
              </tr>
              <tr className="bg-backgroundBeige">
                <td className="p-2 border border-gray-500 font-mono">/sellhouse</td>
                <td className="p-2 border border-gray-500">Venda sua casa a qualquer momento. Os itens dentro da casa serão movidos automaticamente para o depot da cidade.</td>
              </tr>
              <tr className="bg-backgroundBeige">
                <td className="p-2 border border-gray-500 font-mono">aleta sio</td>
                <td className="p-2 border border-gray-500">Permite editar a lista de convidados da casa.</td>
              </tr>
              <tr className="bg-backgroundBeige">
                <td className="p-2 border border-gray-500 font-mono">aleta som</td>
                <td className="p-2 border border-gray-500">Define um sub-dono da casa.</td>
              </tr>
              <tr className="bg-backgroundBeige">
                <td className="p-2 border border-gray-500 font-mono">aleta grav</td>
                <td className="p-2 border border-gray-500">Olhando para um porta, defina quem poderá abrir ou fecha-la.</td>
              </tr>
              <tr className="bg-backgroundBeige">
                <td className="p-2 border border-gray-500 font-mono">alana sio</td>
                <td className="p-2 border border-gray-500">Expulse alguém que estiver dentro da casa imediatamente para a porta de entrada.</td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Filters section */}
        <div className="bg-backgroundBeigeDark border-4 border-gray-500 ring-1 ring-black">
          <h2 className="bg-backgroundDust p-2 text-white font-bold text-md border-b-4 border-gray-500">
            Filtros
          </h2>
          <div className="p-4 bg-[#F1E0C5]">
            <div className="flex flex-col lg:flex-row lg:justify-between lg:items-start gap-6">
              {/* Left side - Inputs */}
              <div className="space-y-4">
                <div>
                  <h3 className="text-fontBrown font-bold mb-2">Servidor:</h3>
                  <div className="space-y-2 ml-2">
                    <label className="flex items-center cursor-pointer">
                      <input
                        type="radio"
                        name="server"
                        value="New"
                        checked={selectedServer === 'New'}
                        onChange={(e) => setSelectedServer(e.target.value)}
                        className="form-radio h-4 w-4 text-blue-600"
                      />
                      <span className="ml-2 text-fontBrown">New Aldória</span>
                    </label>
                    <label className="flex items-center cursor-pointer">
                      <input
                        type="radio"
                        name="server"
                        value="Old"
                        checked={selectedServer === 'Old'}
                        onChange={(e) => setSelectedServer(e.target.value)}
                        className="form-radio h-4 w-4 text-blue-600"
                      />
                      <span className="ml-2 text-fontBrown">Old Aldória</span>
                    </label>
                  </div>
                </div>

                {/* Availability filter */}
                <label className="flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showOnlyAvailable}
                    onChange={(e) => setShowOnlyAvailable(e.target.checked)}
                    className="form-checkbox h-5 w-5 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                  />
                  <span className="ml-2 font-bold text-fontBrown">
                    Mostrar apenas casas disponíveis
                  </span>
                </label>
              </div>

              {/* Right side - Statistics */}
              <div className="min-w-[300px]">
                <h3 className="text-fontBrown font-bold mb-2">Estatísticas:</h3>
                <div className="space-y-2">
                  <p className="text-fontBrown">
                    Número de casas total: {houses.length}
                  </p>
                  <p className="text-fontBrown">
                    Número de casas disponíveis:{" "}
                    {houses.filter((h) => !h.owner_id || h.owner_id === "0").length}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="text-center mt-4">Carregando casas...</div>
        ) : (
          <HouseTable houses={houses} showOnlyAvailable={showOnlyAvailable} />
        )}
      </div>
      <p>&nbsp;</p>
    </section>
  );
}

export default HousesContent;
