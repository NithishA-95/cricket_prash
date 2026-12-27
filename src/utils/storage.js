const request = async (path, { method = 'GET', body } = {}) => {
  let response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined
    });
  } catch {
    throw new Error('Could not reach the server. Check your connection and try again.');
  }
  const data = await response.json().catch(() => null);
  if (!response.ok || data === null) {
    const error = new Error(data?.message || 'Something went wrong. Please try again.');
    error.status = response.status;
    throw error;
  }
  return data;
};

export const login = (credentials) => request('/login', { method: 'POST', body: credentials });
export const logout = () => request('/logout', { method: 'POST' });

export const getPlayerCount = async () => (await request('/players/count')).count;
export const getPlayers = () => request('/players');
export const addPlayer = (player) => request('/players', { method: 'POST', body: player });
export const updatePlayer = (id, player) => request(`/players/${id}`, { method: 'PUT', body: player });
export const deletePlayer = (id) => request(`/players/${id}`, { method: 'DELETE' });
export const photoUrl = (id) => `/api/players/${id}/photo`;
