import React, { useState } from 'react';
import axios from 'axios';

const TournamentSetup: React.FC = () => {
  const [tournamentName, setTournamentName] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [dailyStartTime, setDailyStartTime] = useState('');
  const [dailyEndTime, setDailyEndTime] = useState('');
  const [slotSize, setSlotSize] = useState('60');
  const [numCourts, setNumCourts] = useState(1);
  const [courtNames, setCourtNames] = useState<string[]>(['Pista 1']);
  const [categories, setCategories] = useState<{
    name: string;
    numPairs: number;
  }[]>([
    { name: 'Oro', numPairs: 0 },
    { name: 'Plata A', numPairs: 0 },
    { name: 'Plata B', numPairs: 0 },
    { name: 'Bronce', numPairs: 0 },
  ]);
  const [gameRules, setGameRules] = useState('Partidos al mejor de 3 sets con Punto de Oro; 3er set Tie-break a 11 sin diferencia de 2; victoria = 3 puntos; desde semifinales, a 3 sets con Punto de Oro.');
  const [tieBreakCriteria, setTieBreakCriteria] = useState('enfrentamiento directo → diferencia de sets → diferencia de juegos → suma de juegos a favor.');
  const [feedbackMessage, setFeedbackMessage] = useState<{ type: 'success' | 'error'; message: string } | null>(null);


  const handleNumCourtsChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const num = parseInt(e.target.value) || 0;
    setNumCourts(num);
    const newCourtNames = Array.from({ length: num }, (_, i) => courtNames[i] || `Pista ${i + 1}`);
    setCourtNames(newCourtNames);
  };

  const handleCourtNameChange = (index: number, name: string) => {
    const newCourtNames = [...courtNames];
    newCourtNames[index] = name;
    setCourtNames(newCourtNames);
  };

  const handleCategoryNumPairsChange = (index: number, num: number) => {
    const newCategories = [...categories];
    newCategories[index].numPairs = num;
    setCategories(newCategories);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedbackMessage(null);

    const tournamentData = {
      name: tournamentName,
      startDate,
      endDate,
      dailyStartTime,
      dailyEndTime,
      slotSizeMinutes: parseInt(slotSize),
      gameRules,
      tieBreakCriteria,
      numCourts,
      courtNames: courtNames.slice(0, numCourts), // Ensure we only send the correct number of court names
      categories: categories.filter(c => c.numPairs > 0), // Only send categories with pairs
    };

    try {
      const response = await axios.post('http://localhost:3000/tournaments', tournamentData);
      console.log('Tournament created successfully:', response.data);
      setFeedbackMessage({ type: 'success', message: '¡Torneo creado con éxito!' });
      // Optionally, reset the form or redirect the user
    } catch (error) {
      console.error('Error creating tournament:', error);
      const errorMessage = (error.response?.data?.details as string) || (error.response?.data?.error as string) || 'Ocurrió un error al crear el torneo.';
      setFeedbackMessage({ type: 'error', message: errorMessage });
    }
  };

  return (
    <div className="p-6 bg-white rounded-lg shadow-md">
      <h2 className="text-3xl font-bold text-gray-800 mb-6">Asistente de Configuración de Torneo</h2>

      <form onSubmit={handleSubmit} className="space-y-6">
        {feedbackMessage && (
          <div
            className={`p-4 rounded-md ${
              feedbackMessage.type === 'success' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
            }`}
          >
            {feedbackMessage.message}
          </div>
        )}
        {/* Información General */}
        <div className="border-b border-gray-900/10 pb-12">
          <h3 className="text-base font-semibold leading-7 text-gray-900">Información General del Torneo</h3>
          <p className="mt-1 text-sm leading-6 text-gray-600">Define los detalles básicos de tu torneo de pádel.</p>

          <div className="mt-10 grid grid-cols-1 gap-x-6 gap-y-8 sm:grid-cols-6">
            <div className="sm:col-span-4">
              <label htmlFor="tournament-name" className="block text-sm font-medium leading-6 text-gray-900">Nombre del Torneo</label>
              <div className="mt-2">
                <input
                  type="text"
                  name="tournament-name"
                  id="tournament-name"
                  autoComplete="off"
                  value={tournamentName}
                  onChange={(e) => setTournamentName(e.target.value)}
                  className="block w-full rounded-md border-0 py-1.5 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:ring-indigo-600 sm:text-sm sm:leading-6"
                />
              </div>
            </div>

            <div className="sm:col-span-3">
              <label htmlFor="start-date" className="block text-sm font-medium leading-6 text-gray-900">Fecha de Inicio</label>
              <div className="mt-2">
                <input
                  type="date"
                  name="start-date"
                  id="start-date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="block w-full rounded-md border-0 py-1.5 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:ring-indigo-600 sm:text-sm sm:leading-6"
                />
              </div>
            </div>

            <div className="sm:col-span-3">
              <label htmlFor="end-date" className="block text-sm font-medium leading-6 text-gray-900">Fecha de Fin</label>
              <div className="mt-2">
                <input
                  type="date"
                  name="end-date"
                  id="end-date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="block w-full rounded-md border-0 py-1.5 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:ring-indigo-600 sm:text-sm sm:leading-6"
                />
              </div>
            </div>

            <div className="sm:col-span-3">
              <label htmlFor="daily-start-time" className="block text-sm font-medium leading-6 text-gray-900">Hora de Inicio Diaria</label>
              <div className="mt-2">
                <input
                  type="time"
                  name="daily-start-time"
                  id="daily-start-time"
                  value={dailyStartTime}
                  onChange={(e) => setDailyStartTime(e.target.value)}
                  className="block w-full rounded-md border-0 py-1.5 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:ring-indigo-600 sm:text-sm sm:leading-6"
                />
              </div>
            </div>

            <div className="sm:col-span-3">
              <label htmlFor="daily-end-time" className="block text-sm font-medium leading-6 text-gray-900">Hora de Fin Diaria</label>
              <div className="mt-2">
                <input
                  type="time"
                  name="daily-end-time"
                  id="daily-end-time"
                  value={dailyEndTime}
                  onChange={(e) => setDailyEndTime(e.target.value)}
                  className="block w-full rounded-md border-0 py-1.5 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:ring-indigo-600 sm:text-sm sm:leading-6"
                />
              </div>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="slot-size" className="block text-sm font-medium leading-6 text-gray-900">Tamaño del Slot (minutos)</label>
              <div className="mt-2">
                <input
                  type="number"
                  name="slot-size"
                  id="slot-size"
                  value={slotSize}
                  onChange={(e) => setSlotSize(e.target.value)}
                  className="block w-full rounded-md border-0 py-1.5 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:ring-indigo-600 sm:text-sm sm:leading-6"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Pistas */}
        <div className="border-b border-gray-900/10 pb-12">
          <h3 className="text-base font-semibold leading-7 text-gray-900">Configuración de Pistas</h3>
          <p className="mt-1 text-sm leading-6 text-gray-600">Define el número y nombre de las pistas disponibles.</p>

          <div className="mt-10 grid grid-cols-1 gap-x-6 gap-y-8 sm:grid-cols-6">
            <div className="sm:col-span-2">
              <label htmlFor="num-courts" className="block text-sm font-medium leading-6 text-gray-900">Número de Pistas</label>
              <div className="mt-2">
                <input
                  type="number"
                  name="num-courts"
                  id="num-courts"
                  value={numCourts}
                  onChange={handleNumCourtsChange}
                  min="1"
                  className="block w-full rounded-md border-0 py-1.5 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:ring-indigo-600 sm:text-sm sm:leading-6"
                />
              </div>
            </div>

            {numCourts > 0 && (
              <div className="sm:col-span-6">
                <label className="block text-sm font-medium leading-6 text-gray-900">Nombres de las Pistas</label>
                <div className="mt-2 space-y-2">
                  {Array.from({ length: numCourts }).map((_, index) => (
                    <input
                      key={index}
                      type="text"
                      value={courtNames[index] || `Pista ${index + 1}`}
                      onChange={(e) => handleCourtNameChange(index, e.target.value)}
                      className="block w-full rounded-md border-0 py-1.5 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:ring-indigo-600 sm:text-sm sm:leading-6"
                      placeholder={`Nombre de Pista ${index + 1}`}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Categorías */}
        <div className="border-b border-gray-900/10 pb-12">
          <h3 className="text-base font-semibold leading-7 text-gray-900">Categorías y Parejas</h3>
          <p className="mt-1 text-sm leading-6 text-gray-600">Define las categorías del torneo y el número de parejas por categoría.</p>

          <div className="mt-10 grid grid-cols-1 gap-x-6 gap-y-8 sm:grid-cols-6">
            {categories.map((category, index) => (
              <div key={category.name} className="sm:col-span-3">
                <label htmlFor={`category-${category.name}`} className="block text-sm font-medium leading-6 text-gray-900">{`Parejas en ${category.name}`}</label>
                <div className="mt-2">
                  <input
                    type="number"
                    name={`category-${category.name}`}
                    id={`category-${category.name}`}
                    value={category.numPairs}
                    onChange={(e) => handleCategoryNumPairsChange(index, parseInt(e.target.value))}
                    min="0"
                    className="block w-full rounded-md border-0 py-1.5 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:ring-indigo-600 sm:text-sm sm:leading-6"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Reglas de Juego */}
        <div className="border-b border-gray-900/10 pb-12">
          <h3 className="text-base font-semibold leading-7 text-gray-900">Reglas de Juego y Desempate</h3>
          <p className="mt-1 text-sm leading-6 text-gray-600">Configura las reglas específicas del torneo.</p>

          <div className="mt-10 grid grid-cols-1 gap-x-6 gap-y-8 sm:grid-cols-6">
            <div className="col-span-full">
              <label htmlFor="game-rules" className="block text-sm font-medium leading-6 text-gray-900">Reglas del Juego</label>
              <div className="mt-2">
                <textarea
                  id="game-rules"
                  name="game-rules"
                  rows={3}
                  value={gameRules}
                  onChange={(e) => setGameRules(e.target.value)}
                  className="block w-full rounded-md border-0 py-1.5 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:ring-indigo-600 sm:text-sm sm:leading-6"
                />
              </div>
            </div>

            <div className="col-span-full">
              <label htmlFor="tie-break-criteria" className="block text-sm font-medium leading-6 text-gray-900">Criterios de Desempate (Fase de Grupos)</label>
              <div className="mt-2">
                <textarea
                  id="tie-break-criteria"
                  name="tie-break-criteria"
                  rows={3}
                  value={tieBreakCriteria}
                  onChange={(e) => setTieBreakCriteria(e.target.value)}
                  className="block w-full rounded-md border-0 py-1.5 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:ring-indigo-600 sm:text-sm sm:leading-6"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-x-6">
          <button type="button" className="text-sm font-semibold leading-6 text-gray-900">Cancelar</button>
          <button
            type="submit"
            className="rounded-md bg-indigo-600 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
          >
            Guardar Configuración
          </button>
        </div>
      </form>
    </div>
  );
};

export default TournamentSetup;