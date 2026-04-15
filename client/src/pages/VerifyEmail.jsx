import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api from '../api/axios';

const VerifyEmail = () => {
  const [searchParams] = useSearchParams();
  const [status, setStatus] = useState('verifying'); // verifying | success | error
  const [message, setMessage] = useState('');

  useEffect(() => {
    const token = searchParams.get('token');
    if (!token) {
      setStatus('error');
      setMessage('No token provided.');
      return;
    }
    api
      .get(`/auth/verify-email?token=${token}`)
      .then(({ data }) => {
        setStatus('success');
        setMessage(data.message);
      })
      .catch((err) => {
        setStatus('error');
        setMessage(err.response?.data?.error || 'Verification failed');
      });
  }, [searchParams]);

  return (
    <div className="page">
      <div className="card">
        <div className="stack">
          <h1>Email verification</h1>

          {status === 'verifying' && <p>Verifying your email address…</p>}

          {status === 'success' && (
            <>
              <div className="alert alert-success">{message}</div>
              <Link to="/login" className="btn btn-primary" style={{ textAlign: 'center' }}>
                Go to login
              </Link>
            </>
          )}

          {status === 'error' && (
            <>
              <div className="alert alert-error">{message}</div>
              <Link to="/register" className="btn btn-ghost">
                Back to register
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default VerifyEmail;
