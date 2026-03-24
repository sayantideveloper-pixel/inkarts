import { useState } from 'react';
import { useAuth } from '../context/AuthContext';

const Dashboard = () => {
  const { user, token, logout } = useAuth();
  const [isSigningOut, setIsSigningOut] = useState(false);

  const tokenPreview = token ? `${token.slice(0, 20)}...` : 'N/A';

  const handleLogout = async () => {
    setIsSigningOut(true);
    try {
      await logout();
    } finally {
      setIsSigningOut(false);
    }
  };

  return (
    <div className="dashboard-bg">
      <div className="dashboard-container">
        <header className="dashboard-header">
          <div className="dash-logo">
            <span className="dash-brand">InkArt</span>
          </div>
          <button id="logout-btn" className="btn-logout" onClick={handleLogout} disabled={isSigningOut}>
            {isSigningOut ? 'Signing out...' : 'Sign Out'}
          </button>
        </header>

        <div className="dash-welcome">
          <div className="avatar">{user?.name ? user.name[0].toUpperCase() : '?'}</div>
          <div>
            <h2 className="dash-heading">
              Welcome back, <span className="dash-name">{user?.name ?? 'User'}</span>
            </h2>
            <p className="dash-subtext">{user?.email}</p>
          </div>
        </div>

        <div className="dash-cards">
          <div className="dash-card">
            <div className="card-icon">TOKEN</div>
            <div>
              <p className="card-label">Access Token</p>
              <p className="card-value">{tokenPreview}</p>
            </div>
          </div>

          <div className="dash-card">
            <div className="card-icon">USER</div>
            <div>
              <p className="card-label">User ID</p>
              <p className="card-value">{user?.id ?? '-'}</p>
            </div>
          </div>

          <div className="dash-card">
            <div className="card-icon">OK</div>
            <div>
              <p className="card-label">Status</p>
              <p className="card-value" style={{ color: 'var(--clr-success)' }}>
                Authenticated
              </p>
            </div>
          </div>
        </div>

        <div className="dash-cta">
          <p>You are authenticated and ready to explore InkArt.</p>
          <button className="btn-primary" style={{ width: 'auto', padding: '0.72rem 1.8rem' }}>
            Browse Products
          </button>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
