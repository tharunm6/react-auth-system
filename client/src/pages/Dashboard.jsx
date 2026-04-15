import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Dashboard = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="dashboard">
      <header>
        <div>
          <h2>Dashboard</h2>
          <p style={{ marginTop: '.2rem' }}>Welcome back, {user?.name}!</p>
        </div>
        <button className="btn btn-danger" onClick={handleLogout}>
          Sign out
        </button>
      </header>

      <div className="card">
        <h2 style={{ marginBottom: '1rem' }}>Your account</h2>

        <div className="info-grid">
          <div className="info-item">
            <div className="label">Name</div>
            <div className="value">{user?.name}</div>
          </div>

          <div className="info-item">
            <div className="label">Email</div>
            <div className="value">{user?.email}</div>
          </div>

          <div className="info-item">
            <div className="label">Email verified</div>
            <div className="value">
              {user?.isEmailVerified ? (
                <span className="badge badge-green">Verified</span>
              ) : (
                <span className="badge badge-yellow">Pending</span>
              )}
            </div>
          </div>

          <div className="info-item">
            <div className="label">Member since</div>
            <div className="value">
              {user?.createdAt
                ? new Date(user.createdAt).toLocaleDateString()
                : '—'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
