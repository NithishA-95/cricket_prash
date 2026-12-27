import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import Register from './pages/Register';
import RegisterTeam from './pages/RegisterTeam';
import Admin from './pages/Admin';

const NotFound = () => (
  <div className="narrow center">
    <h1>Page not found</h1>
    <Link to="/" className="btn btn-primary">Go home</Link>
  </div>
);

function App() {
  return (
    <Router>
      <Navbar />
      <main className="container">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/register" element={<Register />} />
          <Route path="/register/team" element={<RegisterTeam />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
    </Router>
  );
}

export default App;
