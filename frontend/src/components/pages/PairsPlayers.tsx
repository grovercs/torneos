import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';

// Interfaces
interface Player {
  id: string;
  name: string;
}

interface Category {
  id: string;
  name: string;
}

interface Pair {
  id: string;
  player1: Player;
  player2: Player;
  category: Category;
}

interface PairsPlayersProps {
  tournamentId: string | undefined;
}

const PairsPlayers: React.FC<PairsPlayersProps> = ({ tournamentId }) => {
  const [players, setPlayers] = useState<Player[]>([]);
  const [pairs, setPairs] = useState<Pair[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Form state
  const [newPlayerName, setNewPlayerName] = useState('');
  const [pairPlayer1, setPairPlayer1] = useState('');
  const [pairPlayer2, setPairPlayer2] = useState('');
  const [pairCategory, setPairCategory] = useState('');

  // Fetch initial data
  useEffect(() => {
    console.log('[PairsPlayers] useEffect triggered. tournamentId:', tournamentId);
    const fetchData = async () => {
      if (!tournamentId) {
        console.log('[PairsPlayers] fetchData aborted: no tournamentId');
        return;
      }
      console.log('[PairsPlayers] fetchData started.');
      setLoading(true);
      try {
        const [tournamentRes, pairsRes] = await Promise.all([
          axios.get(`http://localhost:3000/tournaments/${tournamentId}`),
          axios.get(`http://localhost:3000/tournaments/${tournamentId}/pairs`)
        ]);
        console.log('[PairsPlayers] Backend response received:', { tournamentRes: tournamentRes.data, pairsRes: pairsRes.data });
        setPlayers(tournamentRes.data.players || []);
        setCategories(tournamentRes.data.categories || []);
        setPairs(pairsRes.data || []);
        if (tournamentRes.data.categories?.length > 0) {
          setPairCategory(tournamentRes.data.categories[0].id);
        }
      } catch (err) {
        setError('Error al cargar los datos. Por favor, inténtalo de nuevo.');
        console.error('[PairsPlayers] Fetch error:', err);
      } finally {
        console.log('[PairsPlayers] fetchData finished, setting loading to false.');
        setLoading(false);
      }
    };
    fetchData();
  }, [tournamentId]);

  const handleAddPlayer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlayerName.trim() || !tournamentId) return;

    try {
      // 1. Create player globally
      const playerRes = await axios.post('http://localhost:3000/players', { name: newPlayerName });
      const newPlayer = playerRes.data;

      // 2. Associate player with tournament
      await axios.post(`http://localhost:3000/tournaments/${tournamentId}/players`, { playerId: newPlayer.id });

      setPlayers([...players, newPlayer]);
      setNewPlayerName('');
    } catch (error) {
        if (axios.isAxiosError(error) && error.response?.status === 409) {
            alert('Ya existe un jugador con este nombre.');
        } else {
            alert('Error al añadir el jugador.');
        }
        console.error(error);
    }
  };

  const handleDeletePlayer = async (playerId: string) => {
    if (window.confirm('¿Estás seguro de que quieres ELIMINAR PERMANENTEMENTE a este jugador del sistema? Esta acción no se puede deshacer y fallará si el jugador forma parte de alguna pareja.')) {
      try {
        await axios.delete(`http://localhost:3000/players/${playerId}`); // Call global delete endpoint
        setPlayers(players.filter(p => p.id !== playerId));
        // Also remove from pairs if any exist in the current view (though backend prevents deletion if in pairs)
        setPairs(prevPairs => prevPairs.filter(pair => pair.player1.id !== playerId && pair.player2.id !== playerId));
      } catch (error) {
        if (axios.isAxiosError(error) && error.response?.status === 400) {
          alert(error.response.data.error); // Show specific backend error (e.g., "Cannot delete player because they are part of one or more pairs.")
        } else {
          alert('Error al eliminar el jugador globalmente. Consulta la consola para más detalles.');
        }
        console.error(error);
      }
    }
  };

  const handleAddPair = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pairPlayer1 || !pairPlayer2 || !pairCategory || !tournamentId) {
      alert('Por favor, selecciona dos jugadores y una categoría.');
      return;
    }

    try {
      const res = await axios.post(`http://localhost:3000/tournaments/${tournamentId}/pairs`, {
        player1Id: pairPlayer1,
        player2Id: pairPlayer2,
        categoryId: pairCategory,
      });
      setPairs([...pairs, res.data]);
      setPairPlayer1('');
      setPairPlayer2('');
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 409) {
        alert(`Error: ${error.response.data.error}`);
      } else {
        alert('Error al crear la pareja.');
      }
      console.error(error);
    }
  };

  const handleDeletePair = async (pairId: string) => {
    if (window.confirm('¿Estás seguro de que quieres eliminar esta pareja?')) {
      try {
        await axios.delete(`http://localhost:3000/pairs/${pairId}`);
        setPairs(pairs.filter(p => p.id !== pairId));
      } catch (error) {
        alert('Error al eliminar la pareja.');
        console.error(error);
      }
    }
  };

  const availablePlayers = useMemo(() => {
    const pairedPlayerIds = new Set(pairs.flatMap(p => [p.player1.id, p.player2.id]));
    return players.filter(p => !pairedPlayerIds.has(p.id));
  }, [players, pairs]);

  const availablePlayersForP1 = useMemo(() => {
    return availablePlayers;
  }, [availablePlayers]);

  const availablePlayersForP2 = useMemo(() => {
    if (!pairPlayer1) return availablePlayers;
    return availablePlayers.filter(p => p.id !== pairPlayer1);
  }, [availablePlayers, pairPlayer1]);

  if (loading) return <p>Cargando...</p>;
  if (error) return <p className="text-red-500">{error}</p>;

  return (
    <div className="p-6 space-y-8">
      <h2 className="text-3xl font-bold text-gray-800">Gestión de Jugadores y Parejas</h2>

      {/* Player Management */}
      <div className="p-6 bg-white rounded-lg shadow-md">
        <h3 className="text-xl font-semibold text-gray-700 mb-4">Gestionar Jugadores</h3>
        <form onSubmit={handleAddPlayer} className="flex items-end gap-4 mb-6">
          <div className="flex-grow">
            <label htmlFor="player-name" className="block text-sm font-medium text-gray-900">Nombre del Jugador</label>
            <input
              type="text"
              id="player-name"
              value={newPlayerName}
              onChange={(e) => setNewPlayerName(e.target.value)}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
              placeholder="Ej: Juan Pérez"
              required
            />
          </div>
          <button type="submit" className="bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700">Añadir Jugador</button>
        </form>
        
        <div className="space-y-2">
            <h4 className="text-lg font-medium text-gray-800">Jugadores del Torneo</h4>
            {players.length > 0 ? (
                <ul className="divide-y divide-gray-200">
                    {players.map(player => (
                        <li key={player.id} className="py-2 flex justify-between items-center">
                            <span>{player.name}</span>
                            <button onClick={() => handleDeletePlayer(player.id)} className="text-red-600 hover:text-red-800 text-sm">Quitar del torneo</button>
                        </li>
                    ))}
                </ul>
            ) : <p className="text-gray-500">No hay jugadores en este torneo todavía.</p>}
        </div>
      </div>

      {/* Pair Management */}
      <div className="p-6 bg-white rounded-lg shadow-md">
        <h3 className="text-xl font-semibold text-gray-700 mb-4">Gestionar Parejas</h3>
        <form onSubmit={handleAddPair} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end mb-6">
          <div>
            <label htmlFor="player1-select" className="block text-sm font-medium text-gray-900">Jugador 1</label>
            <select id="player1-select" value={pairPlayer1} onChange={e => setPairPlayer1(e.target.value)} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm" required>
              <option value="">Seleccionar...</option>
              {availablePlayersForP1.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="player2-select" className="block text-sm font-medium text-gray-900">Jugador 2</label>
            <select id="player2-select" value={pairPlayer2} onChange={e => setPairPlayer2(e.target.value)} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm" required>
              <option value="">Seleccionar...</option>
              {availablePlayersForP2.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="category-select" className="block text-sm font-medium text-gray-900">Categoría</label>
            <select id="category-select" value={pairCategory} onChange={e => setPairCategory(e.target.value)} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm" required>
              {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <button type="submit" className="bg-indigo-600 text-white py-2 px-4 rounded-md hover:bg-indigo-700">Crear Pareja</button>
        </form>

        <div className="overflow-x-auto">
            <h4 className="text-lg font-medium text-gray-800 mb-2">Parejas Creadas</h4>
            <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                    <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Jugador 1</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Jugador 2</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Categoría</th>
                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Acciones</th>
                    </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                {pairs.length > 0 ? pairs.map(pair => (
                    <tr key={pair.id}>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{pair.player1.name}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{pair.player2.name}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{pair.category.name}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                            <button onClick={() => handleDeletePair(pair.id)} className="text-red-600 hover:text-red-900">Eliminar</button>
                        </td>
                    </tr>
                )) : (
                    <tr>
                        <td colSpan={4} className="px-6 py-4 text-center text-gray-500">No hay parejas creadas.</td>
                    </tr>
                )}
                </tbody>
            </table>
        </div>
      </div>
    </div>
  );
};

export default PairsPlayers;
