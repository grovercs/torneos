import React, { useState, useEffect } from 'react';
import axios from 'axios';

// Interfaces
interface Player {
  id: string;
  name: string;
}

interface Pair {
  id: string;
  player1: Player;
  player2: Player;
}

interface Category {
  id: string;
  name: string;
}

interface GroupStanding {
  id: string;
  pair: Pair;
  matchesPlayed: number;
  matchesWon: number;
  matchesLost: number;
  setsDifference: number;
  gamesDifference: number;
  points: number;
}

interface Group {
  id: string;
  name: string;
  standings: GroupStanding[];
}

interface GroupsClassificationProps {
  tournamentId: string | undefined;
}

const GroupsClassification: React.FC<GroupsClassificationProps> = ({ tournamentId }) => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [groups, setGroups] = useState<{ [categoryId: string]: Group[] }>({});
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [numGroups, setNumGroups] = useState<number>(2);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [isGlobalLoading, setIsGlobalLoading] = useState(false);

  useEffect(() => {
    const fetchTournamentData = async () => {
      if (!tournamentId) return;
      try {
        const res = await axios.get(`http://localhost:3000/tournaments/${tournamentId}`);
        const fetchedCategories = res.data.categories || [];
        setCategories(fetchedCategories);
        if (fetchedCategories.length > 0) {
          setActiveCategory(fetchedCategories[0].id);
        }
      } catch (err) {
        setError('No se pudo cargar la información del torneo.');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchTournamentData();
  }, [tournamentId]);

  useEffect(() => {
    const fetchGroupsForCategory = async () => {
      if (!activeCategory || groups[activeCategory]) return; // Don't refetch if already loaded

      try {
        setLoading(true);
        const res = await axios.get(`http://localhost:3000/categories/${activeCategory}/groups`);
        setGroups(prev => ({ ...prev, [activeCategory]: res.data }));
      } catch (err) {
        setError(`No se pudieron cargar los grupos para la categoría seleccionada.`);
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchGroupsForCategory();
  }, [activeCategory]);

  const handleGenerateGroups = async () => {
    if (!activeCategory || numGroups <= 0) {
      alert('Por favor, selecciona una categoría y un número de grupos válido.');
      return;
    }
    try {
      setLoading(true);
      const res = await axios.post(`http://localhost:3000/categories/${activeCategory}/groups`, { numGroups });
      setGroups(prev => ({ ...prev, [activeCategory]: res.data }));
    } catch (err) {
      alert('Error al generar los grupos.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateAllMatches = async () => {
    if (!tournamentId) {
      alert('ID del torneo no encontrado.');
      return;
    }
    try {
      setIsGlobalLoading(true);
      await axios.post(`http://localhost:3000/tournaments/${tournamentId}/generate-matches`);
      alert('Todos los partidos del torneo han sido generados/reseteados con éxito.');
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.data?.details) {
        alert(`Error al generar los partidos: ${err.response.data.details}`);
      } else {
        alert('Error al generar los partidos del torneo.');
      }
      console.error(err);
    } finally {
      setIsGlobalLoading(false);
    }
  };

  const handleScheduleAllMatches = async () => {
    if (!tournamentId) {
      alert('ID del torneo no encontrado.');
      return;
    }
    try {
      setIsGlobalLoading(true);
      await axios.post(`http://localhost:3000/tournaments/${tournamentId}/schedule-matches`);
      alert('Todos los partidos del torneo han sido programados con éxito.');
    } catch (err) {
      alert('Error al programar los partidos del torneo.');
      console.error(err);
    } finally {
      setIsGlobalLoading(false);
    }
  };

  if (loading && categories.length === 0) return <p>Cargando...</p>;
  if (error) return <p className="text-red-500 p-4">{error}</p>;

  return (
    <div className="p-6 bg-white rounded-lg shadow-md">
      <h2 className="text-3xl font-bold text-gray-800 mb-6">Grupos y Clasificación</h2>

      {/* Global Tournament Actions */}
      <div className="p-4 border-2 border-dashed rounded-lg bg-gray-50 mb-8">
        <h3 className="text-xl font-semibold text-gray-800 mb-3">Acciones Globales del Torneo</h3>
        <div className="flex items-center gap-4">
          <button onClick={handleGenerateAllMatches} className="bg-green-600 text-white py-2 px-5 rounded-md hover:bg-green-700 disabled:bg-gray-400">
            {isGlobalLoading ? 'Generando...' : '1. Generar Partidos (Todo el Torneo)'}
          </button>
          <button onClick={handleScheduleAllMatches} className="bg-purple-600 text-white py-2 px-5 rounded-md hover:bg-purple-700 disabled:bg-gray-400">
            {isGlobalLoading ? 'Programando...' : '2. Programar Partidos (Todo el Torneo)'}
          </button>
        </div>
        <p className="text-sm text-gray-600 mt-3">
          <strong>Importante:</strong> Primero genera los grupos para cada categoría individualmente. Luego, usa estos botones para generar y programar todos los partidos del torneo de una sola vez.
        </p>
      </div>

      {/* Category Tabs */}
      <div className="border-b border-gray-200 mb-6">
        <nav className="-mb-px flex space-x-8" aria-label="Tabs">
          {categories.map(cat => (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.id)}
              className={`whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm ${
                activeCategory === cat.id
                  ? 'border-indigo-500 text-indigo-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </nav>
      </div>

      {/* Content for active category */}
      {activeCategory && (
        <div>
          {/* Group Generation UI */}
          <div className="p-4 border rounded-lg bg-gray-50 mb-8">
            <h3 className="text-lg font-semibold text-gray-700 mb-2">Acciones de Categoría: <span className="text-indigo-600">{categories.find(c => c.id === activeCategory)?.name}</span></h3>
            <div className="flex items-center gap-4">
              <div>
                <label htmlFor="num-groups" className="text-sm font-medium text-gray-900 mr-2">Número de grupos:</label>
                <input
                  type="number"
                  id="num-groups"
                  value={numGroups}
                  onChange={e => setNumGroups(parseInt(e.target.value, 10))}
                  className="w-20 rounded-md border-gray-300 shadow-sm"
                  min="1"
                />
              </div>
              <button onClick={handleGenerateGroups} className="bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700">
                {loading ? 'Generando...' : 'Generar Grupos para esta Categoría'}
              </button>
            </div>
             <p className="text-xs text-gray-500 mt-2">Aviso: Si los grupos ya existen para esta categoría, se eliminarán y se volverán a crear.</p>
          </div>

          {/* Display Groups */}
          {loading && <p>Cargando grupos...</p>}
          {!loading && groups[activeCategory] && groups[activeCategory].length > 0 ? (
            groups[activeCategory].map(group => (
              <div key={group.id} className="mb-6">
                <h4 className="text-lg font-medium text-gray-800 mb-2">{group.name}</h4>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Pareja</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">PJ</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">PG</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">PP</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Puntos</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {group.standings.sort((a, b) => b.points - a.points).map(standing => (
                        <tr key={standing.id}>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                            {`${standing.pair.player1.name} / ${standing.pair.player2.name}`}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{standing.matchesPlayed}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{standing.matchesWon}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{standing.matchesLost}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-gray-800">{standing.points}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))
          ) : (
            !loading && <p className="text-gray-600">No hay grupos definidos para esta categoría. Usa el generador para crearlos.</p>
          )}
        </div>
      )}
    </div>
  );
};

export default GroupsClassification;
