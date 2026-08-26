'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

export default function SuperAdminDashboardPage() {
  const router = useRouter();
  const [schools, setSchools] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // form state
  const [name, setName] = useState('');
  const [adminId, setAdminId] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');
  const [newSchoolInfo, setNewSchoolInfo] = useState(null);

  const fetchSchools = async () => {
    try {
      const token = localStorage.getItem('authToken');
      if (!token) {
        router.push('/login/super-admin');
        return;
      }
      const res = await fetch('/api/schools', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Failed to load schools');
      const data = await res.json();
      setSchools(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSchools();
  }, [router]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setCreating(true);
    setCreateError('');
    setNewSchoolInfo(null);
    try {
      const token = localStorage.getItem('authToken');
      const res = await fetch('/api/schools', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ name, adminId, adminPassword })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create school');
      
      setNewSchoolInfo(data);
      setName('');
      setAdminId('');
      setAdminPassword('');
      fetchSchools();
    } catch (err) {
      setCreateError(err.message);
    } finally {
      setCreating(false);
    }
  };

  return (
    <div style={{ padding: '42px', fontFamily: "'Plus Jakarta Sans', system-ui, -apple-system, sans-serif" }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
        <h1 style={{ fontSize: '32px', margin: 0, color: 'var(--text-primary)', letterSpacing: '-0.03em' }}>Super Admin Dashboard</h1>
        <button 
          onClick={() => {
            localStorage.removeItem('authToken');
            localStorage.removeItem('userRole');
            router.push('/login/super-admin');
          }}
          style={{
            padding: '8px 16px',
            borderRadius: '999px',
            border: '1px solid #E5E5E5',
            background: 'transparent',
            cursor: 'pointer',
            fontWeight: '500'
          }}
        >
          Logout
        </button>
      </div>

      {error && <p style={{ color: 'var(--error-red)' }}>{error}</p>}

      <div style={{ display: 'flex', gap: '32px', alignItems: 'flex-start' }}>
        
        {/* Left column: Create School form */}
        <div style={{ flex: '0 0 320px', background: 'var(--card-bg)', borderRadius: 'var(--card-radius)', border: '1px solid #E5E5E5', padding: '24px' }}>
          <h2 style={{ fontSize: '18px', marginTop: 0, marginBottom: '24px' }}>Create New School</h2>
          <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', marginBottom: '6px', color: 'var(--text-secondary)' }}>School Name</label>
              <input value={name} onChange={e => setName(e.target.value)} required style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #E5E5E5', boxSizing: 'border-box' }} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', marginBottom: '6px', color: 'var(--text-secondary)' }}>Admin ID</label>
              <input value={adminId} onChange={e => setAdminId(e.target.value)} required style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #E5E5E5', boxSizing: 'border-box' }} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', marginBottom: '6px', color: 'var(--text-secondary)' }}>Admin Password</label>
              <input type="password" value={adminPassword} onChange={e => setAdminPassword(e.target.value)} required style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #E5E5E5', boxSizing: 'border-box' }} />
            </div>
            
            {createError && <div style={{ color: 'var(--error-red)', fontSize: '12px' }}>{createError}</div>}
            
            <button 
              type="submit" 
              disabled={creating}
              style={{
                marginTop: '8px',
                padding: '12px',
                borderRadius: '999px',
                border: 'none',
                background: '#000',
                color: '#fff',
                fontWeight: '600',
                cursor: creating ? 'not-allowed' : 'pointer',
                opacity: creating ? 0.7 : 1
              }}
            >
              {creating ? 'Creating...' : 'Create School'}
            </button>
          </form>

          {newSchoolInfo && (
            <div style={{ marginTop: '24px', padding: '16px', background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '8px', fontSize: '13px' }}>
              <div style={{ fontWeight: '700', color: '#166534', marginBottom: '8px' }}>School Created!</div>
              <div style={{ color: '#14532d' }}>Code: <strong>{newSchoolInfo.schoolCode}</strong></div>
              <div style={{ color: '#14532d' }}>Admin ID: {newSchoolInfo.adminId}</div>
              <div style={{ color: '#14532d' }}>Pass: {newSchoolInfo.adminPassword}</div>
            </div>
          )}
        </div>

        {/* Right column: School List */}
        <div style={{ flex: '1' }}>
          <h2 style={{ fontSize: '18px', marginTop: 0, marginBottom: '24px' }}>Active Schools</h2>
          {loading ? (
            <p>Loading schools...</p>
          ) : schools.length === 0 ? (
            <p style={{ color: 'var(--text-secondary)' }}>No schools created yet.</p>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '16px' }}>
              {schools.map(school => (
                <div key={school.code} style={{ background: 'var(--card-bg)', borderRadius: 'var(--card-radius)', border: '1px solid #E5E5E5', padding: '20px' }}>
                  <div style={{ fontWeight: '700', fontSize: '16px', marginBottom: '4px' }}>{school.name}</div>
                  <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '16px', fontFamily: 'monospace' }}>Code: {school.code}</div>
                  <div style={{ display: 'inline-block', background: '#f5f5f5', padding: '6px 12px', borderRadius: '999px', fontSize: '12px', fontWeight: '600' }}>
                    {school.studentCount} Student{school.studentCount !== 1 ? 's' : ''}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
