import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { getPlayerCount } from '../utils/storage';

const Home = () => {
  const [count, setCount] = useState(null);

  useEffect(() => {
    // The count is a nice extra, so the page simply leaves it out if it can't load.
    getPlayerCount().then(setCount).catch((error) => console.error(error));
  }, []);

  return (
    <section className="hero">
      <h1>Village Premier League</h1>
      <p>Play for your village. Add your details, pick your jersey number and join the player list.</p>
      <Link to="/register" className="btn btn-primary btn-large">
        Register as a player <ArrowRight size={20} aria-hidden="true" />
      </Link>
      {count > 0 && (
        <p className="hero-count"><strong>{count}</strong> {count === 1 ? 'player' : 'players'} registered so far</p>
      )}
    </section>
  );
};

export default Home;
