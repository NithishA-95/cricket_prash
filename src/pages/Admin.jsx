import { useEffect, useRef, useState } from 'react';
import { LogOut, Trash2, User } from 'lucide-react';
import { deletePlayer, deleteTeam, getPhotos, getRegistrations, isSignedIn, signIn, signOut } from '../utils/storage';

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

const formatDate = (iso) =>
  iso ? new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : 'Not recorded';

const Details = ({ rows }) => (
  <dl className="detail-list">
    {rows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
  </dl>
);

const Phone = ({ number }) => <a href={`tel:${number}`}>{number}</a>;

const DeleteButton = ({ name, busy, onClick }) => (
  <button type="button" className="btn btn-danger" aria-label={`Delete ${name}`} disabled={busy} onClick={onClick}>
    <Trash2 size={16} aria-hidden="true" /> {busy ? 'Deleting…' : 'Delete'}
  </button>
);

const TeamList = ({ teams, deleting, onDelete }) => (
  <ul className="player-list">
    {teams.map((team) => (
      <li key={team.teamName} className="team">
        <div className="team-head">
          <h3>{team.teamName}</h3>
          {onDelete && <DeleteButton name={team.teamName} busy={deleting === team} onClick={() => onDelete(team)} />}
        </div>
        <Details rows={[
          ['Captain', team.captainName],
          ['Mobile number', <Phone key="phone" number={team.mobileNumber} />],
          [`Players (${team.players.length})`, team.players.join(', ') || 'Not given'],
          ['Registered', formatDate(team.registeredAt)]
        ]} />
      </li>
    ))}
  </ul>
);

const PlayerDialog = ({ player, src, onClose }) => {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog ref={ref} onCancel={(e) => { e.preventDefault(); onClose(); }} aria-labelledby="player-title">
      <div className="stack">
        <h2 id="player-title">{player.fullName}</h2>
        {src && <img src={src} alt={player.fullName} />}
        <Details rows={[
          ['Mobile number', <Phone key="phone" number={player.mobileNumber} />],
          ['Playing role', player.playingRole],
          ['Batting style', player.battingStyle],
          ['Bowling style', player.bowlingStyle],
          ['Jersey number', player.jerseyNumber],
          ['Jersey size', player.jerseySize],
          ['Registered', formatDate(player.registeredAt)]
        ]} />
        <button type="button" className="btn" onClick={onClose}>Close</button>
      </div>
    </dialog>
  );
};

const Registrations = ({ onSignOut }) => {
  const [players, setPlayers] = useState(null);
  const [teams, setTeams] = useState([]);
  const [photos, setPhotos] = useState({});
  const [error, setError] = useState('');
  const [open, setOpen] = useState(null);
  const [canDelete, setCanDelete] = useState(false);
  const [deleting, setDeleting] = useState(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const { players: list, teams: teamList, canDelete: allowed } = await getRegistrations();
        if (!active) return;
        setPlayers(list);
        setTeams(teamList);
        setCanDelete(allowed);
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

  const handleDelete = async (record, name, remove, setList) => {
    if (!window.confirm(`Delete ${name}? This removes them from the Google Sheet too.`)) return;
    setDeleting(record);
    setError('');
    try {
      await remove(record);
      setList((prev) => prev.filter((item) => item !== record));
    } catch (err) {
      if (err.signedOut) onSignOut(err.message);
      else setError(err.message);
    } finally {
      setDeleting(null);
    }
  };

  const handleDeleteTeam = (team) => handleDelete(team, team.teamName, deleteTeam, setTeams);

  return (
    <>
      <div className="page-head">
        <h1>Registrations</h1>
        <button type="button" className="btn" onClick={() => onSignOut('')}><LogOut size={16} aria-hidden="true" /> Sign out</button>
      </div>
      {error && <p className="alert admin-alert" role="alert">{error}</p>}
      {!players && !error && <p className="muted" role="status">Loading registrations…</p>}
      {players && (
        <section className="admin-section">
          <h2>Teams <span className="muted">({teams.length})</span></h2>
          {teams.length ? <TeamList teams={teams} deleting={deleting} onDelete={canDelete ? handleDeleteTeam : null} /> : <p className="muted">No teams have registered yet.</p>}
        </section>
      )}
      {players && <h2 className="list-title">Players <span className="muted">({players.length})</span></h2>}
      {players?.length === 0 && <p className="muted">No players have registered yet.</p>}
      {players?.length > 0 && (
        <ul className="player-list">
          {players.map((player, i) => (
            <li key={player.photoId || i} className="player">
              {photos[player.photoId]
                ? (
                  <button type="button" className="player-photo" aria-label={`Photo of ${player.fullName}, view details`} onClick={() => setOpen(player)}>
                    <img src={photos[player.photoId]} alt="" />
                  </button>
                )
                : <div className="photo-empty"><User size={24} aria-hidden="true" /></div>}
              <div className="player-main">
                <h3>{player.fullName}</h3>
                <Phone number={player.mobileNumber} />
              </div>
              <div className="player-style">
                <strong>{player.playingRole}</strong>
                <span>{player.battingStyle} bat{player.bowlingStyle !== 'None' && `, ${player.bowlingStyle}`}</span>
              </div>
              <div className="player-jersey">
                <strong>#{player.jerseyNumber}</strong>
                <span>Size {player.jerseySize}</span>
              </div>
              <div className="player-more actions">
                <button type="button" className="btn" aria-label={`Full details of ${player.fullName}`} onClick={() => setOpen(player)}>Full details</button>
                {canDelete && <DeleteButton name={player.fullName} busy={deleting === player} onClick={() => handleDelete(player, player.fullName, deletePlayer, setPlayers)} />}
              </div>
            </li>
          ))}
        </ul>
      )}
      {open && <PlayerDialog player={open} src={photos[open.photoId]} onClose={() => setOpen(null)} />}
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
    ? <Registrations onSignOut={handleSignOut} />
    : <SignIn notice={notice} onSignedIn={() => setSignedIn(true)} />;
};

export default Admin;
