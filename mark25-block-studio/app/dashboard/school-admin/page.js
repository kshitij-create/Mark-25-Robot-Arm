'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function SchoolAdminDashboardPage() {
  const router = useRouter();
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchStudents = async () => {
      try {
        const token = localStorage.getItem('authToken');
        if (!token) {
          router.push('/login/school-admin');
          return;
        }

        // We can parse the token to get schoolCode, or hit a generic "me" route if we had one.
        // But wait, the route is /api/schools/[schoolCode]/students.
        // We can extract schoolCode from the token payload.
        const payloadBase64 = token.split('.')[1];
        const decoded = JSON.parse(atob(payloadBase64));
        const schoolCode = decoded.schoolCode;

        const res = await fetch(`/api/schools/${schoolCode}/students`, {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });

        if (!res.ok) {
          throw new Error('Failed to load roster');
        }

        const data = await res.json();
        setStudents(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchStudents();
  }, [router]);

  return (
    <div style={{ padding: '42px', fontFamily: "'Plus Jakarta Sans', system-ui, -apple-system, sans-serif" }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
        <h1 style={{ fontSize: '32px', margin: 0, color: 'var(--text-primary)', letterSpacing: '-0.03em' }}>Student Roster</h1>
        <button 
          onClick={async () => {
            const token = localStorage.getItem('authToken');
            await fetch('/api/auth/logout', { method: 'POST', headers: { 'Authorization': `Bearer ${token}` }});
            localStorage.removeItem('authToken');
            localStorage.removeItem('userRole');
            router.push('/login/school-admin');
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

      {loading ? (
        <p>Loading roster...</p>
      ) : (
        <div style={{ background: 'var(--card-bg)', borderRadius: 'var(--card-radius)', border: '1px solid #E5E5E5', overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #E5E5E5', color: 'var(--text-secondary)', fontSize: '13px' }}>
                <th style={{ padding: '16px 24px', fontWeight: '600' }}>Student ID</th>
                <th style={{ padding: '16px 24px', fontWeight: '600' }}>Name</th>
                <th style={{ padding: '16px 24px', fontWeight: '600' }}>Status</th>
                <th style={{ padding: '16px 24px', fontWeight: '600' }}>Logins</th>
                <th style={{ padding: '16px 24px', fontWeight: '600' }}>Activity</th>
                <th style={{ padding: '16px 24px', fontWeight: '600' }}>Runs</th>
                <th style={{ padding: '16px 24px', fontWeight: '600' }}>Program</th>
                <th style={{ padding: '16px 24px', fontWeight: '600' }}>Last Login</th>
              </tr>
            </thead>
            <tbody>
              {students.map((student) => (
                <tr 
                  key={student.studentId}
                  style={{ borderBottom: '1px solid #f0f0f0', cursor: 'pointer', transition: 'background-color 0.2s' }}
                  onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#f9f9f9'}
                  onMouseOut={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                  onClick={() => router.push(`/dashboard/school-admin/student/${student.studentId}`)}
                >
                  <td style={{ padding: '16px 24px', fontWeight: '500', color: 'var(--text-primary)' }}>{student.studentId}</td>
                  <td style={{ padding: '16px 24px', color: 'var(--text-secondary)' }}>{student.name}</td>
                  <td style={{ padding: '16px 24px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px', color: student.status === 'Online' ? 'var(--text-primary)' : 'var(--text-secondary)' }}>
                      <div style={{
                        width: '8px', height: '8px', borderRadius: '50%',
                        backgroundColor: student.status === 'Online' ? 'var(--accent-lime)' : 'transparent',
                        border: student.status === 'Online' ? 'none' : '1px solid #ccc'
                      }} />
                      {student.status}
                    </div>
                  </td>
                  <td style={{ padding: '16px 24px', color: 'var(--text-secondary)' }}>{student.loginCount}</td>
                  <td style={{ padding: '16px 24px', color: 'var(--text-secondary)' }}>{student.activity}</td>
                  <td style={{ padding: '16px 24px', color: 'var(--text-secondary)' }}>{student.runs}</td>
                  <td style={{ padding: '16px 24px' }}>
                    <div style={{
                        width: '8px', height: '8px', borderRadius: '50%',
                        backgroundColor: student.hasProgram ? '#000' : 'transparent',
                        border: student.hasProgram ? 'none' : '1px solid #ccc',
                        margin: 'auto'
                      }} />
                  </td>
                  <td style={{ padding: '16px 24px', color: 'var(--text-secondary)' }}>
                    {student.lastLogin ? new Date(student.lastLogin).toLocaleString() : 'Never'}
                  </td>
                </tr>
              ))}
              {students.length === 0 && (
                <tr>
                  <td colSpan="8" style={{ padding: '32px', textAlign: 'center', color: 'var(--text-secondary)' }}>
                    No students found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
