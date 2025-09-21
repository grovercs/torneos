import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';

// Interface for the tournament data
interface Tournament {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  createdAt: string;
}

const Dashboard: React.FC = () => {
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchTournaments = async () => {
      try {
        const response = await axios.get('http://localhost:3000/tournaments');
        setTournaments(response.data);
        setLoading(false);
      } catch (err) {
        setError('No se pudieron cargar los torneos. Asegúrate de que el servidor backend esté funcionando.');
        setLoading(false);
        console.error(err);
      }
    };

    fetchTournaments();
  }, []);

  const getTournamentStatus = (startDate: string, endDate: string): string => {
    const now = new Date();
    const start = new Date(startDate);
    const end = new Date(endDate);

    if (now < start) return "Próximamente";
    if (now >= start && now <= end) return "En Curso";
    return "Finalizado";
  };

  return (
    <div className="p-6">
      <h2 className="text-3xl font-bold text-gray-800 mb-6">Panel de Control</h2>

      {/* Tournament List */}
      <div className="mb-8">
        <h3 className="text-xl font-semibold text-gray-700 mb-3">Mis Torneos</h3>
        {loading && <p className="text-gray-600">Cargando torneos...</p>}
        {error && <p className="text-red-500 bg-red-100 p-4 rounded-lg">{error}</p>}
        {!loading && !error && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {tournaments.length > 0 ? (
              tournaments.map(tournament => (
                <div key={tournament.id} className="bg-white p-6 rounded-lg shadow-md border border-gray-200 hover:shadow-lg transition-shadow">
                  <h4 className="text-lg font-bold text-gray-800 truncate mb-2">{tournament.name}</h4>
                  <p className="text-sm text-gray-600 mb-1">
                    <span className="font-semibold">Fechas:</span> {new Date(tournament.startDate).toLocaleDateString()} - {new Date(tournament.endDate).toLocaleDateString()}
                  </p>
                  <p className="text-sm text-gray-600 mb-4">
                    <span className="font-semibold">Estado:</span>
                    <span
                      className={`ml-2 inline-block px-2 py-1 text-xs font-semibold rounded-full ${
                        getTournamentStatus(tournament.startDate, tournament.endDate) === 'En Curso'
                          ? 'bg-green-200 text-green-800'
                          : getTournamentStatus(tournament.startDate, tournament.endDate) === 'Próximamente'
                          ? 'bg-yellow-200 text-yellow-800'
                          : 'bg-gray-200 text-gray-800'
                      }`}>
                      {getTournamentStatus(tournament.startDate, tournament.endDate)}
                    </span>
                  </p>
                  <div className="border-t border-gray-200 pt-4">
                     <Link to={`/tournament/${tournament.id}`} className="text-indigo-600 hover:text-indigo-800 font-semibold">Ver Detalles →</Link>
                  </div>
                </div>
              ))
            ) : (
              <div className="col-span-full text-center py-10 bg-gray-50 rounded-lg">
                <p className="text-gray-600 mb-4">No has creado ningún torneo todavía.</p>
                <Link to="/tournament-setup" className="bg-indigo-600 text-white py-2 px-4 rounded-lg shadow-md hover:bg-indigo-700 transition duration-300">
                  Crear mi Primer Torneo
                </Link>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Accesos Rápidos */}
      <div>
        <h3 className="text-xl font-semibold text-gray-700 mb-3">Accesos Rápidos</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Link to="/calendar-grid" className="bg-purple-600 text-white p-4 rounded-lg shadow-md hover:bg-purple-700 transition duration-300 text-center">
            <p className="text-lg font-bold">Cuadrícula de Calendario</p>
          </Link>
          <Link to="/pairs-players" className="bg-purple-600 text-white p-4 rounded-lg shadow-md hover:bg-purple-700 transition duration-300 text-center">
            <p className="text-lg font-bold">Gestión de Parejas y Jugadores</p>
          </Link>
          <Link to="/groups-classification" className="bg-purple-600 text-white p-4 rounded-lg shadow-md hover:bg-purple-700 transition duration-300 text-center">
            <p className="text-lg font-bold">Grupos y Clasificación</p>
          </Link>
          <Link to="/elimination-bracket" className="bg-purple-600 text-white p-4 rounded-lg shadow-md hover:bg-purple-700 transition duration-300 text-center">
            <p className="text-lg font-bold">Cuadro de Eliminatorias</p>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;