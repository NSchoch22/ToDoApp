import { useState, useEffect } from 'react';
import TodoApp from './TodoApp.jsx';
import AuthForm from './AuthForm.jsx';

const API = 'http://localhost:3001/api';

export default function App() {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);

  // On page load, ask the server whether we're already logged in
  useEffect(() => {
    fetch(`${API}/auth/me`, { credentials: 'include' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => setUser(data))
      .catch(() => setUser(null))
      .finally(() => setChecking(false));
  }, []);

  async function logout() {
    await fetch(`${API}/auth/logout`, {
      method: 'POST',
      credentials: 'include',
    });
    setUser(null);
  }

  if (checking) return <p className="empty">Loading...</p>;
  if (!user) return <AuthForm onAuth={setUser} />;
  return <TodoApp user={user} onLogout={logout} />;
}