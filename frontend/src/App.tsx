import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import Dashboard from './components/pages/Dashboard';
import TournamentSetup from './components/pages/TournamentSetup';
import TournamentDetails from './components/pages/TournamentDetails';

function App() {
  console.log('[App] Component mounted.'); // Early log
  return (
    <Router>
      <div className="min-h-screen bg-gray-100">
        <nav className="bg-gray-800 p-4">
          <ul className="flex space-x-4 text-white">
            <li>
              <Link to="/" className="hover:text-gray-300">Dashboard</Link>
            </li>
            <li>
              <Link to="/tournament-setup" className="hover:text-gray-300">Configuración Torneo</Link>
            </li>
          </ul>
        </nav>

        <main className="p-4">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/tournament-setup" element={<TournamentSetup />} />
            <Route path="/tournament/:id/*" element={<TournamentDetails />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;