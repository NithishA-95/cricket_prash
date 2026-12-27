import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Download, LogOut, Pencil, Trash2, User } from 'lucide-react';
import PlayerFields from '../components/PlayerFields';
import { getPlayers, deletePlayer, updatePlayer, logout, photoUrl } from '../utils/storage';
import { exportCsv, exportJson } from '../utils/exportPlayers';

const EditDialog = ({ player, onSave, onClose }) => {
  const dialogRef = useRef(null);
  const [values, setValues] = useState(player);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await onSave(values);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <dialog ref={dialogRef} onCancel={(e) => { e.preventDefault(); onClose(); }} aria-labelledby="edit-title">
      <form onSubmit={handleSubmit} className="stack">
        <h2 id="edit-title">Edit player</h2>
        <PlayerFields values={values} onChange={(name, value) => setValues((prev) => ({ ...prev, [name]: value }))} />
        {error && <p className="alert" role="alert">{error}</p>}
        <div className="actions actions-end">
          <button type="button" className="btn" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button>
        </div>
      </form>
    </dialog>
  );
};

const Admin = () => {
  const navigate = useNavigate();
  const [players, setPlayers] = useState(null);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');

  const handleError = useCallback((err) => {
    if (err.status === 401) navigate('/login', { replace: true });
    else setError(err.message);
  }, [navigate]);

  useEffect(() => {
    getPlayers().then(setPlayers).catch(handleError);
  }, [handleError]);

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/login');
    } catch (err) {
      handleError(err);
    }
  };

  const handleDelete = async (player) => {
    if (!window.confirm(`Delete ${player.fullName}? This can't be undone.`)) return;
    setError('');
    try {
      await deletePlayer(player.id);
      setPlayers((prev) => prev.filter((p) => p.id !== player.id));
    } catch (err) {
      handleError(err);
    }
  };

  const handleSave = async (values) => {
    try {
      const saved = await updatePlayer(values.id, values);
      setPlayers((prev) => prev.map((p) => (p.id === saved.id ? saved : p)));
      setEditing(null);
    } catch (err) {
      if (err.status === 401) navigate('/login', { replace: true });
      throw err;
    }
  };

  return (
    <>
      <div className="page-head">
        <h1>Players {players && <span className="muted">({players.length})</span>}</h1>
        <div className="actions">
          <button type="button" className="btn" disabled={!players?.length} onClick={() => exportCsv(players)}><Download size={16} aria-hidden="true" /> CSV</button>
          <button type="button" className="btn" disabled={!players?.length} onClick={() => exportJson(players)}><Download size={16} aria-hidden="true" /> JSON</button>
          <button type="button" className="btn" onClick={handleLogout}><LogOut size={16} aria-hidden="true" /> Sign out</button>
        </div>
      </div>

      {error && <p className="alert" role="alert">{error}</p>}
      {!players && !error && <p className="muted">Loading players…</p>}
      {players?.length === 0 && <p className="card center muted">No players have registered yet.</p>}

      {players?.length > 0 && (
        <ul className="player-list">
          {players.map((player) => (
            <li key={player.id} className="player">
              {player.hasPhoto
                ? <img src={photoUrl(player.id)} alt="" loading="lazy" />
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
              <div className="player-actions">
                <button type="button" className="btn btn-icon" aria-label={`Edit ${player.fullName}`} onClick={() => setEditing(player)}><Pencil size={16} /></button>
                <button type="button" className="btn btn-icon btn-danger" aria-label={`Delete ${player.fullName}`} onClick={() => handleDelete(player)}><Trash2 size={16} /></button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {editing && <EditDialog player={editing} onSave={handleSave} onClose={() => setEditing(null)} />}
    </>
  );
};

export default Admin;
