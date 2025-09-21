import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';

// Interfaces
interface Tournament {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  dailyStartTime: string;
  dailyEndTime: string;
  slotSizeMinutes: number;
  courts: Court[];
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
interface Category { id: string; name: string; }
interface Court { id: string; name: string; }
interface Match {
  id: string;
  time: string;
  court: Court;
  pair1: Pair;
  pair2: Pair;
  category: Category;
}

interface CalendarGridProps {
  tournamentId: string | undefined;
}

interface CourtBlock {
  id: string;
  court: Court;
  date: string;
  timeSlot: string;
  reason: string;
}

const CalendarGrid: React.FC<CalendarGridProps> = ({ tournamentId }) => {
  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [matches, setMatches] = useState<Match[]>([]);
  const [courtBlocks, setCourtBlocks] = useState<CourtBlock[]>([]);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = async () => {
    if (!tournamentId) return;
    setLoading(true);
    try {
      console.log('[CalendarGrid] Fetching tournament and matches...');
      const [tournRes, matchRes, blocksRes] = await Promise.all([
        axios.get(`http://localhost:3000/tournaments/${tournamentId}`),
        axios.get(`http://localhost:3000/tournaments/${tournamentId}/matches`),
        axios.get(`http://localhost:3000/tournaments/${tournamentId}/court-blocks`)
      ]);
      console.log('[CalendarGrid] Tournament data fetched:', tournRes.data);
      console.log('[CalendarGrid] Raw Matches data fetched:', matchRes.data); // Log raw matches
      console.log('[CalendarGrid] Court blocks data fetched:', blocksRes.data);
      setTournament(tournRes.data);
      setMatches(matchRes.data);
      setCourtBlocks(blocksRes.data);

      if (tournRes.data.startDate) {
        const tournamentStartDate = new Date(tournRes.data.startDate).toISOString().split('T')[0];
        let initialSelectedDate = tournamentStartDate;

        // Find all unique dates from the fetched matches
        const uniqueMatchDates = Array.from(new Set(matchRes.data.map((match: Match) => new Date(match.time).toISOString().split('T')[0]))).sort();
        console.log('[CalendarGrid] Unique match dates:', uniqueMatchDates);

        // Find the first match date that is on or after the tournament start date
        const firstAvailableMatchDate = uniqueMatchDates.find(date => date >= tournamentStartDate);

        if (firstAvailableMatchDate) {
          initialSelectedDate = firstAvailableMatchDate;
          console.log('[CalendarGrid] Setting selectedDate to first available match date:', initialSelectedDate);
        } else {
          console.log('[CalendarGrid] No matches found on or after tournament start date. Defaulting to tournament startDate:', initialSelectedDate);
        }
        setSelectedDate(initialSelectedDate);
      }
    } catch (err) {
      setError('Error al cargar los datos.');
      console.error('[CalendarGrid] Fetch error:', err);
    } finally {
      setLoading(false);
      console.log('[CalendarGrid] FetchData finished, loading set to false.');
    }
  };

  useEffect(() => {
    console.log('[CalendarGrid] useEffect triggered. tournamentId:', tournamentId);
    fetchData();
  }, [tournamentId]);


  const timeSlots = useMemo(() => {
    if (!tournament) return [];
    const slots = [];
    const { dailyStartTime, dailyEndTime, slotSizeMinutes } = tournament;
    const [startHour, startMinute] = dailyStartTime.split(':').map(Number);
    const [endHour, endMinute] = dailyEndTime.split(':').map(Number);
    
    let currentTime = new Date();
    currentTime.setUTCHours(startHour, startMinute, 0, 0); // Use setUTCHours
    let endTime = new Date();
    endTime.setUTCHours(endHour, endMinute, 0, 0); // Use setUTCHours

    // Handle end time extending to next day in UTC context
    if (endHour < startHour || (endHour === startHour && endMinute < startMinute)) {
      endTime.setUTCDate(endTime.getUTCDate() + 1);
    }

    while (currentTime < endTime) {
      slots.push(currentTime.toISOString().substring(11, 16)); // Format as HH:MM UTC
      currentTime.setUTCMinutes(currentTime.getUTCMinutes() + slotSizeMinutes);
    }
    console.log('[CalendarGrid] Generated time slots:', slots);
    return slots;
  }, [tournament]);

  const filteredMatches = useMemo(() => {
    console.log('[CalendarGrid Filter] All matches received:', matches);
    console.log('[CalendarGrid Filter] Selected date for filtering:', selectedDate);
    const filtered = matches.filter(match => {
      // Match time is a UTC ISO string 'YYYY-MM-DDTHH:mm:ss.sssZ'.
      // SelectedDate is a string 'YYYY-MM-DD'.
      // We can safely check if the UTC date string starts with the selected date string.
      // This avoids all timezone-related issues when creating Date objects in the browser.
      const matchDate = match.time ? match.time.substring(0, 10) : null;
      console.log(`[CalendarGrid Filter] Match ID: ${match.id}, Match Time: ${match.time}, Processed Date: ${matchDate}, Selected Date: ${selectedDate}, Match: ${matchDate === selectedDate}`);
      return matchDate === selectedDate;
    });
    console.log('[CalendarGrid] Filtering matches for date:', selectedDate, 'Result:', filtered); // Log filtered matches
    return filtered;
  }, [matches, selectedDate]);

  if (loading && !tournament) return <p>Cargando calendario...</p>;
  if (error) return <p className="text-red-500 p-4">{error}</p>;
  if (!tournament) return <p>No se encontró el torneo.</p>;

  return (
    <div className="p-6 bg-white rounded-lg shadow-md">
      <h2 className="text-3xl font-bold text-gray-800 mb-4">Cuadrícula de Calendario</h2>
      
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6 p-4 bg-gray-50 rounded-lg border">
        <div className="flex items-center gap-4">
            <button 
                onClick={() => setSelectedDate(new Date(new Date(selectedDate).setDate(new Date(selectedDate).getDate() - 1)).toISOString().split('T')[0])}
                className="bg-gray-200 text-gray-700 py-2 px-4 rounded-md hover:bg-gray-300"
            >Día Anterior</button>
            <label htmlFor="date-selector" className="font-medium">Seleccionar Fecha:</label>
            <input 
                type="date" 
                id="date-selector"
                value={selectedDate}
                onChange={e => setSelectedDate(e.target.value)}
                className="rounded-md border-gray-300 shadow-sm"
            />
            <button 
                onClick={() => setSelectedDate(new Date(new Date(selectedDate).setDate(new Date(selectedDate).getDate() + 1)).toISOString().split('T')[0])}
                className="bg-gray-200 text-gray-700 py-2 px-4 rounded-md hover:bg-gray-300"
            >Día Siguiente</button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200 border">
          <thead className="bg-gray-100">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase w-24 border-r">Hora</th>
              {tournament.courts.map(court => (
                <th key={court.id} className="px-6 py-3 text-center text-xs font-semibold text-gray-600 uppercase">
                  {court.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {timeSlots.map(slot => (
              <tr key={slot}>
                <td className="px-4 py-4 whitespace-nowrap text-sm font-medium text-gray-800 bg-gray-50 w-24 border-r">{slot}</td>
                {tournament.courts.map(court => {
                  const block = courtBlocks.find(b => b.court.id === court.id && new Date(b.date).toISOString().split('T')[0] === selectedDate && b.timeSlot.startsWith(slot));
                  const match = filteredMatches.find(m => m.court?.id === court.id && new Date(m.time).toISOString().substring(11, 16) === slot);
                  console.log(`[CalendarGrid Render] Slot: ${slot}, Court: ${court.name}, Match Found:`, match ? match.id : 'None');
                  return (
                    <td key={court.id} className="px-2 py-2 align-top text-sm border-l border-r min-h-[80px]">
                      {block ? (
                        <div className="p-2 rounded-lg bg-red-200 text-red-800 text-xs">
                          <p className="font-bold">BLOQUEADO</p>
                          <p>{block.reason}</p>
                        </div>
                      ) : match ? (
                        <div className="p-2 rounded-lg bg-indigo-100 text-indigo-800 text-xs">
                          <p className="font-bold">{match.category.name}</p>
                          <p className="text-xs">{match.pair1.player1.name.split(' ')[0]}/{match.pair1.player2.name.split(' ')[0]}</p>
                          <p className="font-semibold text-center">vs</p>
                          <p className="text-xs">{match.pair2.player1.name.split(' ')[0]}/{match.pair2.player2.name.split(' ')[0]}</p>
                        </div>
                      ) : <div className="h-full w-full"></div>}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default CalendarGrid;
