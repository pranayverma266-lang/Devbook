import { useEffect, useState } from 'react';
import { api } from './api.js';
import Login from './components/Login.jsx';
import Feed from './components/Feed.jsx';

export default function App() {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  // On page load, ask the server whether a valid login cookie exists.
  useEffect(() => {
    api.me()
      .then((data) => setUser(data.user))
      .catch(() => setUser(null))
      .finally(() => setReady(true));
  }, []);

  const logout = async () => {
    await api.logout();
    setUser(null);
  };

  if (!ready) return <p className="center">Loading...</p>;

  return (
    <div className="app">
      <header>
        <h1>DevBook</h1>
        {user && (
          <div className="userbar">
            <span>{user.name}</span>
            <button onClick={logout}>Logout</button>
          </div>
        )}
      </header>
      {user ? <Feed /> : <Login onLogin={setUser} />}
    </div>
  );
}
