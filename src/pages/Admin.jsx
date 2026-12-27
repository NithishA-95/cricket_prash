import { useEffect, useRef, useState } from 'react';
import { LogOut, User } from 'lucide-react';
import { getPhotos, getPlayers, isSignedIn, signIn, signOut } from '../utils/storage';

const PHOTOS_PER_REQUEST = 8;

const SignIn = ({ notice, onSignedIn }) => {
  const [password, setPassword] = useState('');
  const [error, setError] = useState(notice);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await signIn(password);
      onSignedIn();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <div className="narrow">
      <h1>Admin sign in</h1>
      <form onSubmit={handleSubmit} className="card stack">
        {error && <p className="alert" role="alert">{error}</p>}
        <label className="field">
          <span>Password</span>
          <input type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
    </div>
  );
};

const PhotoDialog = ({ player, src, onClose }) => {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog ref={ref} onCancel={(e) => { e.preventDefault(); onClose(); }} aria-labelledby="photo-title">
      <div className="stack">
        <h2 id="photo-title">{player.fullName}</h2>
        <img src={src} alt={player.fullName} />
        <button type="button" className="btn" onClick={onClose}>Close</button>
      </div>
    </dialog>
  );
};

const Players = ({ onSignOut }) => {
  const [players, setPlayers] = useState(null);
  const [photos, setPhotos] = useState({});
  const [error, setError] = useState('');
  const [open, setOpen] = useState(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const list = await getPlayers();
        if (!active) return;
        setPlayers(list);
        const ids = list.map((p) => p.photoId).filter(Boolean);
        for (let i = 0; active && i < ids.length; i += PHOTOS_PER_REQUEST) {
          const batch = await getPhotos(ids.slice(i, i + PHOTOS_PER_REQUEST));
          if (active) setPhotos((prev) => ({ ...prev, ...batch }));
        }
      } catch (err) {
        if (!active) return;
        if (err.signedOut) onSignOut(err.message);
        else setError(err.message);
      }
    };
    load();
    return () => { active = false; };
  }, [onSignOut]);

  return (
    <>
      <div className="page-head">
        <h1>Players {players && <span className="muted">({players.length})</span>}</h1>
        <button type="button" className="btn" onClick={() => onSignOut('')}><LogOut size={16} aria-hidden="true" /> Sign out</button>
      </div>
      {error && <p className="alert" role="alert">{error}</p>}
      {!players && !error && <p className="muted" role="status">Loading players…</p>}
      {players?.length === 0 && <p className="card center muted">No players have registered yet.</p>}
      {players?.length > 0 && (
        <ul className="player-list">
          {players.map((player, i) => (
            <li key={player.photoId || i} className="player">
              {photos[player.photoId]
                ? (
                  <button type="button" className="player-photo" aria-label={`View photo of ${player.fullName}`} onClick={() => setOpen(player)}>
                    <img src={photos[player.photoId]} alt="" />
                  </button>
                )
                : <div className="photo-empty"><User size={24} aria-hidden="true" /></div>}
              <div className="player-main">
                <h2>{player.fullName}</h2>
                <a href={`tel:${player.mobileNumber}`}>{player.mobileNumber}</a>
              </div>
              <div className="player-style">
                <strong>{player.playingRole}</strong>
                <span>{player.battingStyle} bat{player.bowlingStyle !== 'None' && `, ${player.bowlingStyle}`}</span>
              </div>
              <div className="player-jersey">
                <strong>#{player.jerseyNumber}</strong>
                <span>Size {player.jerseySize}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
      {open && <PhotoDialog player={open} src={photos[open.photoId]} onClose={() => setOpen(null)} />}
    </>
  );
};

const Admin = () => {
  const [signedIn, setSignedIn] = useState(isSignedIn);
  const [notice, setNotice] = useState('');
  const [handleSignOut] = useState(() => (message) => {
    signOut();
    setNotice(message);
    setSignedIn(false);
  });

  return signedIn
    ? <Players onSignOut={handleSignOut} />
    : <SignIn notice={notice} onSignedIn={() => setSignedIn(true)} />;
};

export default Admin;
