import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import RegisterTabs from '../components/RegisterTabs';
import { Camera, CircleCheck } from 'lucide-react';
import PlayerFields from '../components/PlayerFields';
import { addPlayer } from '../utils/storage';
import { preparePhoto } from '../utils/photo';

const EMPTY_FORM = {
  fullName: '',
  mobileNumber: '',
  playingRole: 'Batsman',
  battingStyle: 'Right Hand',
  bowlingStyle: 'None',
  jerseyNumber: '',
  jerseySize: 'M',
  photoBase64: ''
};

const Register = () => {
  const fileInputRef = useRef(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [registeredName, setRegisteredName] = useState('');

  const setField = (name, value) => setForm((prev) => ({ ...prev, [name]: value }));

  const handlePhoto = async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    setError('');
    try {
      setField('photoBase64', await preparePhoto(file));
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.photoBase64) {
      setError('Please add a player photo.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await addPlayer(form);
      setRegisteredName(form.fullName.trim());
      setForm(EMPTY_FORM);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (registeredName) {
    return (
      <div className="narrow center" role="status">
        <CircleCheck size={56} className="success-icon" aria-hidden="true" />
        <h1>You're registered</h1>
        <p className="muted">Thanks, {registeredName}. The organisers have your details.</p>
        <div className="actions">
          <button type="button" className="btn btn-primary" onClick={() => setRegisteredName('')}>Register another player</button>
          <Link to="/" className="btn">Back to home</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="medium">
      <h1>Player registration</h1>
      <RegisterTabs />
      <form onSubmit={handleSubmit} className="card stack">
        <div className="photo-picker">
          {form.photoBase64
            ? <img src={form.photoBase64} alt="Your selected player" />
            : <div className="photo-empty"><Camera size={28} aria-hidden="true" /></div>}
          <div>
            <button type="button" className="btn" onClick={() => fileInputRef.current.click()}>
              {form.photoBase64 ? 'Change photo' : 'Add player photo'}
            </button>
            <p className="muted small">Required. A clear photo of the player's face.</p>
          </div>
          <input ref={fileInputRef} type="file" accept="image/*" hidden onChange={handlePhoto} aria-label="Player photo" />
        </div>
        <PlayerFields values={form} onChange={setField} />
        {error && <p className="alert" role="alert">{error}</p>}
        <button type="submit" className="btn btn-primary btn-large" disabled={busy}>{busy ? 'Registering…' : 'Register player'}</button>
      </form>
    </div>
  );
};

export default Register;
