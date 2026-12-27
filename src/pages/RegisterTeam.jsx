import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CircleCheck } from 'lucide-react';
import RegisterTabs from '../components/RegisterTabs';
import { addTeam } from '../utils/storage';

const TEAM_NAMES = ['Team Strikers', 'Team Titans', 'Team Warriors', 'Team Explorers', 'Team Royals', 'Team Legends'];
const EMPTY_FORM = { teamName: '', captainName: '', mobileNumber: '', players: '' };

const RegisterTeam = () => {
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [registeredTeam, setRegisteredTeam] = useState('');

  const bind = (name) => ({
    name,
    value: form[name],
    onChange: (e) => setForm((prev) => ({ ...prev, [name]: e.target.value }))
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    const players = form.players.split('\n').map((name) => name.trim()).filter(Boolean);
    if (players.length > 20) {
      setError('Please list up to 20 players, one name per line.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await addTeam({ ...form, players });
      setRegisteredTeam(form.teamName.trim());
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (registeredTeam) {
    return (
      <div className="narrow center" role="status">
        <CircleCheck size={56} className="success-icon" aria-hidden="true" />
        <h1>{registeredTeam} is registered</h1>
        <p className="muted">The organisers have your team's details. Each player also needs to register with their photo and jersey size.</p>
        <div className="actions">
          <Link to="/register" className="btn btn-primary">Register a player</Link>
          <Link to="/" className="btn">Back to home</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="medium">
      <h1>Team registration</h1>
      <RegisterTabs />
      <form onSubmit={handleSubmit} className="card stack">
        <p className="muted">The team fee is ₹4,500, paid to the organisers.</p>
        <label className="field">
          <span>Team name</span>
          <input {...bind('teamName')} type="text" required maxLength={60} list="team-names" />
          <datalist id="team-names">{TEAM_NAMES.map((name) => <option key={name} value={name} />)}</datalist>
        </label>
        <div className="form-grid">
          <label className="field">
            <span>Captain's name</span>
            <input {...bind('captainName')} type="text" required maxLength={80} autoComplete="name" />
          </label>
          <label className="field">
            <span>Captain's mobile number</span>
            <input {...bind('mobileNumber')} type="tel" required inputMode="numeric" pattern="[0-9]{10}" title="Enter a 10 digit mobile number" placeholder="10 digits" autoComplete="tel-national" />
          </label>
        </div>
        <label className="field">
          <span>Players (optional)</span>
          <textarea {...bind('players')} rows={6} placeholder="One name per line" />
        </label>
        {error && <p className="alert" role="alert">{error}</p>}
        <button type="submit" className="btn btn-primary btn-large" disabled={busy}>{busy ? 'Registering…' : 'Register team'}</button>
      </form>
    </div>
  );
};

export default RegisterTeam;
