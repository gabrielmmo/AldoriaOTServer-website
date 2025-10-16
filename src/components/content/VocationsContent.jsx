import { useState, useEffect } from 'react'

const SpellTable = ({ spells }) => {
  const [expandedCategory, setExpandedCategory] = useState(null);

  // Group spells by category
  const spellsByCategory = spells.reduce((acc, spell) => {
    if (!acc[spell.category]) {
      acc[spell.category] = [];
    }
    acc[spell.category].push(spell);
    return acc;
  }, {});

  const toggleCategory = (category) => {
    setExpandedCategory(expandedCategory === category ? null : category);
  };

  return (
    <div className="mt-8 mb-12 space-y-4">
      {Object.entries(spellsByCategory).map(([category, categorySpells]) => (
        <div key={category} className="bg-backgroundBeigeDark border-4 border-gray-500 ring-1 ring-black">
          <div 
            className="flex justify-between items-center bg-backgroundDust p-2 cursor-pointer"
            onClick={() => toggleCategory(category)}
          >
            <h2 className="text-white font-bold text-md">{category}</h2>
            <img 
              src="/ui/arrow-up.gif" 
              alt={expandedCategory === category ? "Collapse" : "Expand"} 
              className={`w-6 h-6 transform transition-transform duration-200 ${expandedCategory === category ? '' : 'scale-y-[-1]'}`}
            />
          </div>
          
          <div className={`transition-all duration-300 ease-in-out ${expandedCategory === category ? 'max-h-[1000px] opacity-100' : 'max-h-0 opacity-0 overflow-hidden'}`}>
            <div className="overflow-x-auto p-4 bg-[#F1E0C5]">
              <table className="w-full border-collapse space-y-2 bg-backgroundBeigeDark p-2 border-2 border-[#FAF0D7] ring-2 ring-[#5F4D41] shadow-[5px_8px_4px_rgba(135,96,63,0.9)]">
                  <thead>
                    <tr className="bg-backgroundDust text-white">
                      <th className="py-2 px-4 text-center border border-gray-500"></th> {/*Image*/}
                      <th className="py-2 px-4 text-left border border-gray-500">Nome</th>
                      <th className="py-2 px-4 text-left border border-gray-500">Magia</th>
                      <th className="py-2 px-4 text-center border border-gray-500">Level</th>
                      <th className="py-2 px-4 text-center border border-gray-500">Magic</th>
                      <th className="py-2 px-4 text-center border border-gray-500">Mana</th>
                      <th className="py-2 px-4 text-center border border-gray-500">Preço</th>
                      <th className="py-2 px-4 text-center border border-gray-500">Premium</th>
                    </tr>
                  </thead>
                  <tbody>
                    {categorySpells.map((spell, index) => (
                      <tr key={spell.name} className={index % 2 === 0 ? 'bg-backgroundBeigeDark' : 'bg-backgroundBeige'}>
                        <td className="py-2 px-0 border border-gray-500 text-center">
                          <img 
                            src={`/spells/${spell.name.replace(/ /g, '_')}.gif`}
                            alt="img"
                            className="w-auto h-auto mx-auto"
                          />
                        </td>
                        <td className="py-2 px-4 border border-gray-500 font-bold">{spell.name}</td>
                        <td className="py-2 px-4 border border-gray-500">{spell.words}</td>
                        <td className="py-2 px-4 border border-gray-500 text-center">{spell.level}</td>
                        <td className="py-2 px-4 border border-gray-500 text-center">{spell.magic}</td>
                        <td className="py-2 px-4 border border-gray-500 text-center">{spell.mana}</td>
                        <td className="py-2 px-4 border border-gray-500 text-center">{spell.price} gp</td>
                      <td className="py-2 px-4 border border-gray-500 text-center">
                        {spell.premium === "true" ? (
                          <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" className="mx-auto text-green-600">
                            <path stroke="none" d="M0 0h24v24H0z" fill="none"/>
                            <path d="M17 3.34a10 10 0 1 1 -14.995 8.984l-.005 -.324l.005 -.324a10 10 0 0 1 14.995 -8.336zm-1.293 5.953a1 1 0 0 0 -1.32 -.083l-.094 .083l-3.293 3.292l-1.293 -1.292l-.094 -.083a1 1 0 0 0 -1.403 1.403l.083 .094l2 2l.094 .083a1 1 0 0 0 1.226 0l.094 -.083l4 -4l.083 -.094a1 1 0 0 0 -.083 -1.32z" />
                          </svg>
                        ) : (
                          <svg  width="24"  height="24"  viewBox="0 0 24 24"  fill="none"  stroke="currentColor"  stroke-width="2"  stroke-linecap="round"  stroke-linejoin="round" className="mx-auto text-red-500">
                            <path stroke="none" d="M0 0h24v24H0z" fill="none"/>
                            <path d="M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0 -18 0" />
                            <path d="M10 10l4 4m0 -4l-4 4" />
                          </svg>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

function VocationsContent() {
  const [spells, setSpells] = useState(null);

  useEffect(() => {
    fetch('/spells.json')
      .then(response => response.json())
      .then(data => setSpells(data))
      .catch(error => console.error('Error loading spells:', error));
  }, []);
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
          Classes
        </h1>
      </div>

    <div className="ring-1 ring-fontBrown text-fontBrown p-6 ml-1 mr-1 bg-backgroundBeige">

        {/* Sorcerer */}
        <img src="/assets/title_sorcerer.png" alt="title" className="w-[300px] h-auto mx-auto mb-10" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-6 mb-6">
            <div>
                <img src="/assets/artwork-sorcerer.png" alt="Sorcerer" className="max-w-[300px] h-auto mx-auto" />
            </div>
            <div className="my-auto">
                <i>Mestres arcanos das artes negras, dedicam sua vida ao estudo da magia. Acreditam profundamente que superioridade encontra-se na sabedoria e não na força física.</i> 
                <br/><br/>
                Sorcerer causa dano mágico e, assim como o Druid, ele é capaz de controlar elementos. Neste caso o fogo e a eletricidade.
                <br/><br/>
                Usando seu conhecimento nas artes destrutivas o Sorcerer é o único capaz de criar as poderosas runas de Sudden Death. Também é capaz de atacar múltiplos inimigos de uma vez como nenhuma outra vocação.
                <br/><br/>
                O equipamento de um Sorcerer é classificado como leve, geralmente são usadas wands, mantos ou capas ao invés de armaduras pesadas e spellbooks no lugar de escudos.
            </div>
        </div>

        {/* Sorcerer Spells */}
        <h1 className="text-2xl font-bold mb-4">Magias do Sorcerer</h1>
        {spells && <SpellTable spells={spells.sorcerer.spells} />}

        <div className="mt-20"/>

        {/* Druid */}
        <img src="/assets/title_druid.png" alt="title" className="w-[200px] h-auto mx-auto mb-10" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-6 mb-6">
            
            <div>
                <img src="/assets/artwork-druid.png" alt="Druid" className="max-w-[300px] h-auto mx-auto" />
            </div>
            <div className="my-auto">
                <i>Devotados ao relacionado com a natureza, de onde provém toda a sua força. Praticam o controle sobre elementos da natureza para o benefício de todos os humanos. </i> 
                <br/><br/>
                Druids conhecem a arte da cura, e possuem mais magias curativas do que qualquer outra vocação. O Druid causa danos mágicos. Além de rods, ele pode usar elementos como ice ou earth, por exemplo.
                <br/><br/>
                É capaz de summonar até duas criaturas para lutarem ao seu lado, além de ser a única vocação com grande variedade de runas de cura.
                <br/><br/>
                Seu equipamento é considerado leve, além dos mantos ou capas no lugar de armaduras e spellbooks para sua proteção, ele também faz uso de rods.
            </div>
        </div>

        {/* Druid Spells */}
        <h1 className="text-2xl font-bold mb-4">Magias do Druid</h1>
        {spells && <SpellTable spells={spells.druid.spells} />}

        <div className="mt-20"/>

        {/* Paladin */}
        <img src="/assets/title_paladin.png" alt="title" className="w-[200px] h-auto mx-auto mb-10" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-6 mb-6">
            
            <div>
                <img src="/assets/artwork-paladin.png" alt="Paladin" className="max-w-[300px] h-auto mx-auto" />
            </div>
            <div className="my-auto">
                <i>Uma flecha, um abate.</i> 
                <br/><br/>
                Arqueiros sagrados, rápidos, e infalíveis. Atacam mortalmente seus inimigos à distância com tal velocidade que ele parece ser invisível para seus alvos. Causam dano físico, mas também dominam o dano sagrado, devido a sua força espiritual, e usam algumas magias desse gênero para derrotar rapidamente seus oponentes. Seu potencial mágico é tão equilibrado quanto sua resistência física.
                <br/><br/>
                O equipamento de um Paladin consiste em armas à distância, como bows, crossbows, spears entre outras, também escudo, armadura e armas corpo-a-corpo (espadas, machados e martelos) de uma mão. Paladins podem usar a Assassin Star, uma das armas mais poderosas do Tibia.
            </div>
        </div>

        {/* Paladin Spells */}
        <h1 className="text-2xl font-bold mb-4">Magias do Paladin</h1>
        {spells && <SpellTable spells={spells.paladin.spells} />}

        <div className="mt-20"/>

        {/* Knight */}
        <img src="/assets/title_knight.png" alt="title" className="w-[200px] h-auto mx-auto mb-10" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-6 mb-6">
            
            <div>
                <img src="/assets/artwork-knight.png" alt="Knight" className="max-w-[300px] h-auto  mx-auto" />
            </div>
            <div className="my-auto">
                <i>Guerreiros fortes e sempre prontos para uma batalha. Em combate em grupo, se posicionam sempre na linha de frente para proteger seus aliados. </i> 
                <br/><br/>
                Ele é aquele que leva os maiores hits e não se rende ao ser cercado por muitos inimigos. Assim, as vantagens do knight são um forte escudo e armas. O Knight causa Dano Físico, mas ele também pode fazer um tipo secundário de dano usando armas mágicas encantadas, por exemplo. Devido à sua força e usando certas táticas, um Knight é capaz de matar criaturas muito fortes.
                <br/><br/>
                Seu equipamento é classificado como pesado, e portanto, apenas utilizável por ele, pois ele seria o único com força suficiente para usar essas armaduras e armas. Sua força bruta lhe dá maior capacidade para carregar equipamentos e itens em relação as outras vocações.
            </div>
        </div>

        {/* Knight Spells */}
        <h1 className="text-2xl font-bold mb-4">Magias do Knight</h1>
        {spells && <SpellTable spells={spells.knight.spells} />}

      </div>
      <p>&nbsp;</p>
    </section>
  )
}

export default VocationsContent
