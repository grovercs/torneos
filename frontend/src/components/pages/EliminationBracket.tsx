import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import '../../App.css'; // Import custom CSS for bracket lines

// Interfaces
interface Category {
  id: string;
  name: string;
}

interface Player {
  id: string;
  name: string;
}

interface Pair {
  id: string;
  player1: Player;
  player2: Player;
}

interface Match {
  id: string;
  type: string;
  round: number;
  order: number;
  pair1: Pair | null;
  pair2: Pair | null;
  placeholder1: string | null;
  placeholder2: string | null;
  winnerId: string | null;
  score: string | null;
}

interface EliminationBracketProps {
  tournamentId: string | undefined;
}

const EliminationBracket: React.FC<EliminationBracketProps> = ({ tournamentId }) => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch initial tournament data (categories)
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

  // Fetch bracket data when active category changes
  useEffect(() => {
    const fetchBracketData = async () => {
      if (!tournamentId) return;
      setLoading(true);
      try {
        const res = await axios.get(`http://localhost:3000/tournaments/${tournamentId}/bracket`);
        setMatches(res.data);
      } catch (err) {
        setError('No se pudieron cargar los datos del cuadro.');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchBracketData();
  }, [tournamentId]);

  const handleGenerateBracket = async () => {
    if (!activeCategory) return;
    if (!window.confirm('¿Seguro que quieres generar el cuadro? Esto borrará el cuadro de eliminatorias existente para esta categoría.')) return;
    
    setLoading(true);
    try {
      await axios.post(`http://localhost:3000/tournaments/${tournamentId}/generate-bracket`, {
        categoryId: activeCategory,
        numAdvancing: 2, // Hardcoded for now, can be a user input
      });
      // Refetch data
      const res = await axios.get(`http://localhost:3000/tournaments/${tournamentId}/bracket`);
      setMatches(res.data);
    } catch (err) {
      const errorDetails = err.response?.data?.details || 'Ocurrió un error.';
      alert(`Error al generar el cuadro: ${errorDetails}`);
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const rounds = useMemo(() => {
    if (!matches || !activeCategory) return [];
    const categoryMatches = matches.filter(m => m.categoryId === activeCategory);
    const groupedByRound = categoryMatches.reduce((acc, match) => {
      const round = match.round || 0;
      if (!acc[round]) {
        acc[round] = [];
      }
      acc[round].push(match);
      acc[round].sort((a, b) => a.order - b.order);
      return acc;
    }, {} as { [key: number]: Match[] });

    return Object.entries(groupedByRound).map(([round, matches]) => ({ round: parseInt(round), matches }));
  }, [matches, activeCategory]);

  const getTeamName = (match: Match, team: 'pair1' | 'pair2') => {
    const pair = match[team];
    if (pair) return `${pair.player1.name} / ${pair.player2.name}`;
    return match[team === 'pair1' ? 'placeholder1' : 'placeholder2'] || 'TBD';
  };

  return (
    <div className="p-6 bg-white rounded-lg shadow-md">
      <h2 className="text-3xl font-bold text-gray-800 mb-6">Cuadro de Eliminatorias</h2>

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

      {activeCategory && (
        <div>
          <div className="p-4 border rounded-lg bg-gray-50 mb-8 flex justify-end">
            <button onClick={handleGenerateBracket} className="bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700" disabled={loading}>
              {loading ? 'Generando...' : 'Generar Cuadro (8 equipos)'}
            </button>
          </div>

          {loading && <p>Cargando cuadro...</p>}
          {error && <p className="text-red-500">{error}</p>}
          
          {!loading && !error && (
            <div className="bracket-container flex justify-center items-center overflow-x-auto p-4">
              {rounds.map(({ round, matches }) => (
                <div key={round} className="bracket-round flex flex-col justify-around mx-4 md:mx-8 min-h-full">
                  <h3 className="text-center font-bold mb-4">Ronda {round}</h3>
                  {matches.map(match => (
                    <div key={match.id} className="bracket-match relative my-4">
                      <div className="team p-2 border-b border-gray-300 bg-gray-100 rounded-t-md">
                        {getTeamName(match, 'pair1')}
                      </div>
                      <div className="team p-2 bg-gray-100 rounded-b-md">
                        {getTeamName(match, 'pair2')}
                      </div>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default EliminationBracket;
