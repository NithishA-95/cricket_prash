import { Link, NavLink } from 'react-router-dom';
import { Trophy } from 'lucide-react';

const Navbar = () => (
  <header className="navbar">
    <nav className="container navbar-inner">
      <Link to="/" className="brand">
        <Trophy size={22} aria-hidden="true" />
        <span>Village Premier League</span>
      </Link>
      <div className="nav-links">
        <NavLink to="/register">Register</NavLink>
        <NavLink to="/admin">Admin</NavLink>
      </div>
    </nav>
  </header>
);

export default Navbar;
