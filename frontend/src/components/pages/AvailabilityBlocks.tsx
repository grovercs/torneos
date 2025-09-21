import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';

// Interfaces
interface Player {
  id: string;
  name: string;
}

interface Court {
  id: string;
  name: string;
}

interface Tournament {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  dailyStartTime: string;
  dailyEndTime: string;
  slotSizeMinutes: number;
  courts: Court[];
  players: Player[];
}

interface PlayerAvailability {
  id: string;
  player: Player;
  date: string;
  timeSlot: string;
}

interface CourtBlock {
  id: string;
  court: Court;
  date: string;
  timeSlot: string;
  reason: string;
}

interface AvailabilityBlocksProps {
  tournamentId: string | undefined;
}

const AvailabilityBlocks: React.FC<AvailabilityBlocksProps> = ({ tournamentId }) => {
  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [players, setPlayers] = useState<Player[]>([]);
  const [courts, setCourts] = useState<Court[]>([]);
  const [playerAvailabilities, setPlayerAvailabilities] = useState<PlayerAvailability[]>([]);
  const [courtBlocks, setCourtBlocks] = useState<CourtBlock[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const timeSlots = useMemo(() => {
    if (!tournament) return [];
    const slots = [];
    const { dailyStartTime, dailyEndTime, slotSizeMinutes } = tournament;
    const [startHour, startMinute] = dailyStartTime.split(':').map(Number);
    const [endHour, endMinute] = dailyEndTime.split(':').map(Number);
    
    let currentTime = new Date();
    currentTime.setHours(startHour, startMinute, 0, 0);
    let endTime = new Date();
    endTime.setHours(endHour, endMinute, 0, 0);

    while (currentTime < endTime) {
      const nextTime = new Date(currentTime.getTime() + slotSizeMinutes * 60000);
      const slotString = `${currentTime.toTimeString().substring(0, 5)}-${nextTime.toTimeString().substring(0, 5)}`;
      slots.push(slotString);
      currentTime = nextTime;
    }
    return slots;
  }, [tournament]);

  const [newPlayerId, setNewPlayerId] = useState('');
  const [newPlayerDate, setNewPlayerDate] = useState('');
  const [newPlayerTimeSlot, setNewPlayerTimeSlot] = useState('');

  const [newCourtId, setNewCourtId] = useState('');
  const [newCourtDate, setNewCourtDate] = useState('');
  const [newCourtTimeSlot, setNewCourtTimeSlot] = useState('');
  const [newCourtReason, setNewCourtReason] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      if (!tournamentId) return;
      setLoading(true);
      try {
        const [tournamentRes, availabilitiesRes, blocksRes] = await Promise.all([
          axios.get(`http://localhost:3000/tournaments/${tournamentId}`),
          axios.get(`http://localhost:3000/tournaments/${tournamentId}/player-availabilities`),
          axios.get(`http://localhost:3000/tournaments/${tournamentId}/court-blocks`),
        ]);
        setTournament(tournamentRes.data);
        setPlayers(tournamentRes.data.players || []);
        setCourts(tournamentRes.data.courts || []);
        setPlayerAvailabilities(availabilitiesRes.data || []);
        setCourtBlocks(blocksRes.data || []);
        if (tournamentRes.data.players?.length > 0) {
          setNewPlayerId(tournamentRes.data.players[0].id);
        }
        if (tournamentRes.data.courts?.length > 0) {
          setNewCourtId(tournamentRes.data.courts[0].id);
        }
      } catch (err) {
        setError('Error al cargar los datos. Por favor, inténtalo de nuevo.');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [tournamentId]);

  useEffect(() => {
    if (timeSlots.length > 0) {
      setNewPlayerTimeSlot(timeSlots[0]);
      setNewCourtTimeSlot(timeSlots[0]);
    }
  }, [timeSlots]);

  const handleAddPlayerAvailability = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlayerId || !newPlayerDate || !newPlayerTimeSlot || !tournamentId) return;

    try {
      const res = await axios.post(`http://localhost:3000/tournaments/${tournamentId}/player-availabilities`, {
        playerId: newPlayerId,
        date: newPlayerDate,
        timeSlot: newPlayerTimeSlot,
      });
      setPlayerAvailabilities([...playerAvailabilities, res.data]);
      setNewPlayerDate('');
    } catch (error) {
      alert('Error al añadir la indisponibilidad.');
      console.error(error);
    }
  };

  const handleDeletePlayerAvailability = async (id: string) => {
    if (window.confirm('¿Estás seguro de que quieres eliminar esta indisponibilidad?')) {
      try {
        await axios.delete(`http://localhost:3000/player-availabilities/${id}`);
        setPlayerAvailabilities(playerAvailabilities.filter(pa => pa.id !== id));
      } catch (error) {
        alert('Error al eliminar la indisponibilidad.');
        console.error(error);
      }
    }
  };

  const handleAddCourtBlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCourtId || !newCourtDate || !newCourtTimeSlot || !newCourtReason || !tournamentId) return;

    try {
      const res = await axios.post(`http://localhost:3000/tournaments/${tournamentId}/court-blocks`, {
        courtId: newCourtId,
        date: newCourtDate,
        timeSlot: newCourtTimeSlot,
        reason: newCourtReason,
      });
      setCourtBlocks([...courtBlocks, res.data]);
      setNewCourtDate('');
      setNewCourtReason('');
    } catch (error) {
      alert('Error al añadir el bloqueo.');
      console.error(error);
    }
  };

  const handleDeleteCourtBlock = async (id: string) => {
    if (window.confirm('¿Estás seguro de que quieres eliminar este bloqueo?')) {
      try {
        await axios.delete(`http://localhost:3000/court-blocks/${id}`);
        setCourtBlocks(courtBlocks.filter(cb => cb.id !== id));
      } catch (error) {
        alert('Error al eliminar el bloqueo.');
        console.error(error);
      }
    }
  };

  if (loading) return <p>Cargando...</p>;
  if (error) return <p className="text-red-500">{error}</p>;

  return (
    <div className="p-6 bg-white rounded-lg shadow-md">
      <h2 className="text-3xl font-bold text-gray-800 mb-6">Gestión de Disponibilidades y Bloqueos</h2>

      {/* Player Availability Management */}
      <div className="mb-8 p-4 border rounded-lg bg-gray-50">
        <h3 className="text-xl font-semibold text-gray-700 mb-4">Indisponibilidad de Jugadores</h3>
        <form onSubmit={handleAddPlayerAvailability} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end mb-6">
          <div>
            <label htmlFor="player-select" className="block text-sm font-medium leading-6 text-gray-900">Jugador</label>
            <select
              id="player-select"
              value={newPlayerId}
              onChange={(e) => setNewPlayerId(e.target.value)}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
            >
              {players.map(player => (
                <option key={player.id} value={player.id}>{player.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="player-date" className="block text-sm font-medium leading-6 text-gray-900">Fecha</label>
            <input
              type="date"
              id="player-date"
              value={newPlayerDate}
              onChange={(e) => setNewPlayerDate(e.target.value)}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
              required
            />
          </div>
          <div>
            <label htmlFor="player-time-slot" className="block text-sm font-medium leading-6 text-gray-900">Franja Horaria</label>
            <select
              id="player-time-slot"
              value={newPlayerTimeSlot}
              onChange={(e) => setNewPlayerTimeSlot(e.target.value)}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
            >
              {timeSlots.map(slot => (
                <option key={slot} value={slot}>{slot}</option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            className="inline-flex justify-center py-2 px-4 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
          >
            Añadir Indisponibilidad
          </button>
        </form>

        {playerAvailabilities.length === 0 ? (
          <p className="text-gray-600">No hay indisponibilidades de jugadores registradas.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Jugador</th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Fecha</th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Franja Horaria</th>
                  <th scope="col" className="relative px-6 py-3"><span className="sr-only">Acciones</span></th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {playerAvailabilities.map((pa) => (
                  <tr key={pa.id}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{pa.player.name}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{new Date(pa.date).toLocaleDateString()}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{pa.timeSlot}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <button
                        onClick={() => handleDeletePlayerAvailability(pa.id)}
                        className="text-red-600 hover:text-red-900 ml-4"
                      >
                        Eliminar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Court Block Management */}
      <div className="p-4 border rounded-lg bg-gray-50">
        <h3 className="text-xl font-semibold text-gray-700 mb-4">Bloqueos de Pistas</h3>
        <form onSubmit={handleAddCourtBlock} className="grid grid-cols-1 md:grid-cols-5 gap-4 items-end mb-6">
          <div>
            <label htmlFor="court-select" className="block text-sm font-medium leading-6 text-gray-900">Pista</label>
            <select
              id="court-select"
              value={newCourtId}
              onChange={(e) => setNewCourtId(e.target.value)}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
            >
              {courts.map(court => (
                <option key={court.id} value={court.id}>{court.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="court-date" className="block text-sm font-medium leading-6 text-gray-900">Fecha</label>
            <input
              type="date"
              id="court-date"
              value={newCourtDate}
              onChange={(e) => setNewCourtDate(e.target.value)}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
              required
            />
          </div>
          <div>
            <label htmlFor="court-time-slot" className="block text-sm font-medium leading-6 text-gray-900">Franja Horaria</label>
            <select
              id="court-time-slot"
              value={newCourtTimeSlot}
              onChange={(e) => setNewCourtTimeSlot(e.target.value)}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
            >
              {timeSlots.map(slot => (
                <option key={slot} value={slot}>{slot}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="court-reason" className="block text-sm font-medium leading-6 text-gray-900">Motivo</label>
            <input
              type="text"
              id="court-reason"
              value={newCourtReason}
              onChange={(e) => setNewCourtReason(e.target.value)}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
              required
            />
          </div>
          <button
            type="submit"
            className="inline-flex justify-center py-2 px-4 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
          >
            Añadir Bloqueo
          </button>
        </form>

        {courtBlocks.length === 0 ? (
          <p className="text-gray-600">No hay bloqueos de pistas registrados.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Pista</th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Fecha</th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Franja Horaria</th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Motivo</th>
                  <th scope="col" className="relative px-6 py-3"><span className="sr-only">Acciones</span></th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {courtBlocks.map((cb) => (
                  <tr key={cb.id}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{cb.court.name}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{new Date(cb.date).toLocaleDateString()}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{cb.timeSlot}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{cb.reason}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <button
                        onClick={() => handleDeleteCourtBlock(cb.id)}
                        className="text-red-600 hover:text-red-900 ml-4"
                      >
                        Eliminar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default AvailabilityBlocks;