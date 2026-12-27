import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { login } from '../utils/storage';

const Login = () => {
  const navigate = useNavigate();
  const [credentials, setCredentials] = useState({ username: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setCredentials((prev) => ({ ...prev, [name]: value }));
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await login(credentials);
      navigate('/admin', { replace: true });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <div className="narrow">
      <h1>Admin sign in</h1>
      <form onSubmit={handleLogin} className="card stack">
        {error && <p className="alert" role="alert">{error}</p>}
        <label className="field">
          <span>Username</span>
          <input name="username" type="text" required autoComplete="username" value={credentials.username} onChange={handleChange} />
        </label>
        <label className="field">
          <span>Password</span>
          <input name="password" type="password" required autoComplete="current-password" value={credentials.password} onChange={handleChange} />
        </label>
        <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
    </div>
  );
};

export default Login;
