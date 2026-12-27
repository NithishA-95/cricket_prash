import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { getPlayerCount } from '../utils/storage';

const DETAILS = [
  ['Player fee', '₹400, jersey included'],
  ['Team fee', '₹4,500'],
  ['Format', '6 teams in two pools, 2 matches per team'],
  ['Man of the match', '₹500 and a trophy, every match'],
  ['Best batter', '₹1,000'],
  ['Best bowler', '₹1,000']
];

const Home = () => {
  const [count, setCount] = useState(null);

  useEffect(() => {
    // The count is a nice extra, so the page simply leaves it out if it can't load.
    getPlayerCount().then(setCount).catch((error) => console.error(error));
  }, []);

  return (
    <div className="home">
      <section className="hero">
        <h1>GPL Cricket League</h1>
        <p className="hero-date">13, 14 &amp; 15 January 2027</p>
        <p>Celebrate Sankranti with three days of cricket. Open to Gowrapuram cricketers only.</p>
        <div className="actions">
          <Link to="/register" className="btn btn-large">
            Register as a player <ArrowRight size={20} aria-hidden="true" />
          </Link>
          <Link to="/register/team" className="btn btn-large btn-outline">Register a team</Link>
        </div>
        {count > 0 && (
          <p className="hero-count"><strong>{count}</strong> {count === 1 ? 'player' : 'players'} registered so far</p>
        )}
      </section>

      <a href="/poster.jpg" target="_blank" rel="noreferrer" className="poster">
        <img src="/poster.jpg" width="1024" height="1536" alt="GPL Cricket League poster, 13 to 15 January 2027. Opens full size." />
      </a>

      <section className="details">
        <h2>Tournament details</h2>
        <dl>
          {DETAILS.map(([label, value]) => (
            <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
          ))}
        </dl>
      </section>
    </div>
  );
};

export default Home;
