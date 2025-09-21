import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import PairsPlayers from './PairsPlayers';
import AvailabilityBlocks from './AvailabilityBlocks';
import CalendarGrid from './CalendarGrid';
import GroupsClassification from './GroupsClassification';
import EliminationBracket from './EliminationBracket';

// Interfaces for the tournament data
interface Court {
  id: string;
  name: string;
}

interface Category {
  id: string;
  name: string;
  numPairs: number;
}

interface Tournament {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  dailyStartTime: string;
  dailyEndTime: string;
  slotSizeMinutes: number;
  gameRules: string;
  tieBreakCriteria: string;
  courts: Court[];
  categories: Category[];
}

type Tab = 'summary' | 'pairs' | 'availability' | 'calendar' | 'groups' | 'bracket';

const TournamentDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  console.log('[TournamentDetails] Component mounted with ID:', id); // Early log
  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>('summary');

  useEffect(() => {
    const fetchTournament = async () => {
      try {
        const response = await axios.get(`http://localhost:3000/tournaments/${id}`);
        setTournament(response.data);
        setLoading(false);
      } catch (err) {
        setError('No se pudo cargar el torneo. Asegúrate de que la URL sea correcta.');
        setLoading(false);
        console.error(err);
      }
    };

    if (id) {
      fetchTournament();
    }
  }, [id]);

  const renderContent = () => {
    switch (activeTab) {
      case 'summary':
        return <TournamentSummary tournament={tournament} />;
      case 'pairs':
        return <PairsPlayers tournamentId={id} />;
      case 'availability':
        return <AvailabilityBlocks tournamentId={id} />;
      case 'calendar':
        return <CalendarGrid tournamentId={id} />;
      case 'groups':
        return <GroupsClassification tournamentId={id} />;
      case 'bracket':
        return <EliminationBracket tournamentId={id} />;
      default:
        return null;
    }
  };

  if (loading) return <p className="text-center mt-8">Cargando detalles del torneo...</p>;
  if (error) return <p className="text-red-500 bg-red-100 p-4 rounded-lg text-center mt-8">{error}</p>;
  if (!tournament) return <p className="text-center mt-8">No se encontró el torneo.</p>;

  return (
    <div className="p-6">
      <h2 className="text-3xl font-bold text-gray-800 mb-4">{tournament.name}</h2>
      
      <div className="border-b border-gray-200 mb-4">
        <nav className="-mb-px flex space-x-8" aria-label="Tabs">
          <button onClick={() => setActiveTab('summary')} className={`whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm ${activeTab === 'summary' ? 'border-indigo-500 text-indigo-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}>Resumen</button>
          <button onClick={() => setActiveTab('pairs')} className={`whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm ${activeTab === 'pairs' ? 'border-indigo-500 text-indigo-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}>Parejas y Jugadores</button>
          <button onClick={() => setActiveTab('availability')} className={`whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm ${activeTab === 'availability' ? 'border-indigo-500 text-indigo-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}>Disponibilidad</button>
          <button onClick={() => setActiveTab('calendar')} className={`whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm ${activeTab === 'calendar' ? 'border-indigo-500 text-indigo-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}>Calendario</button>
          <button onClick={() => setActiveTab('groups')} className={`whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm ${activeTab === 'groups' ? 'border-indigo-500 text-indigo-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}>Grupos</button>
          <button onClick={() => setActiveTab('bracket')} className={`whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm ${activeTab === 'bracket' ? 'border-indigo-500 text-indigo-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}>Eliminatorias</button>
        </nav>
      </div>

      <div>
        {renderContent()}
      </div>
    </div>
  );
};

const TournamentSummary: React.FC<{ tournament: Tournament | null }> = ({ tournament }) => {
  if (!tournament) return null;

  return (
    <div className="p-6 bg-white rounded-lg shadow-md max-w-4xl mx-auto">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4 mb-6">
        <div>
          <p className="text-sm text-gray-500">Fechas</p>
          <p className="text-lg text-gray-800">{new Date(tournament.startDate).toLocaleDateString()} - {new Date(tournament.endDate).toLocaleDateString()}</p>
        </div>
        <div>
          <p className="text-sm text-gray-500">Horario Diario</p>
          <p className="text-lg text-gray-800">{tournament.dailyStartTime} - {tournament.dailyEndTime}</p>
        </div>
      </div>

      <div className="space-y-6">
        <div>
          <h3 className="text-xl font-semibold text-gray-700 border-b pb-2 mb-3">Configuración</h3>
          <ul className="list-disc list-inside space-y-2 text-gray-700">
            <li><span className="font-semibold">Duración de Partido:</span> {tournament.slotSizeMinutes} minutos</li>
            <li>
              <span className="font-semibold">Reglas:</span> {tournament.gameRules}
            </li>
            <li>
              <span className="font-semibold">Criterios de Desempate:</span> {tournament.tieBreakCriteria}
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-xl font-semibold text-gray-700 border-b pb-2 mb-3">Pistas</h3>
          <div className="flex flex-wrap gap-3">
            {tournament.courts.map(court => (
              <span key={court.id} className="bg-blue-100 text-blue-800 text-sm font-medium px-3 py-1 rounded-full">{court.name}</span>
            ))}
          </div>
        </div>

        <div>
          <h3 className="text-xl font-semibold text-gray-700 border-b pb-2 mb-3">Categorías</h3>
          <ul className="list-none space-y-2">
            {tournament.categories.map(category => (
              <li key={category.id} className="bg-gray-100 p-3 rounded-md flex justify-between items-center">
                <span className="font-semibold text-gray-800">{category.name}</span>
                <span className="text-gray-600">{category.numPairs} parejas</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

export default TournamentDetails;
