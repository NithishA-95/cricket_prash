import { NavLink } from 'react-router-dom';

const RegisterTabs = () => (
  <nav className="tabs" aria-label="Registration type">
    <NavLink to="/register" end className="btn">Player</NavLink>
    <NavLink to="/register/team" className="btn">Team</NavLink>
  </nav>
);

export default RegisterTabs;
