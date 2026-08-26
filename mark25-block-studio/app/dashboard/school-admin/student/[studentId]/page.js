'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function StudentDetailPage({ params }) {
  const { studentId } = params;
  const router = useRouter();
  
  const [runs, setRuns] = useState([]);
  const [calibrations, setCalibrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchDetails = async () => {
      try {
        const token = localStorage.getItem('authToken');
        if (!token) {
          router.push('/login/school-admin');
          return;
        }

        const [runsRes, calsRes] = await Promise.all([
          fetch(`/api/runs?studentId=${encodeURIComponent(studentId)}`, { headers: { 'Authorization': `Bearer ${token}` } }),
          fetch(`/api/calibration?studentId=${encodeURIComponent(studentId)}`, { headers: { 'Authorization': `Bearer ${token}` } })
        ]);

        if (!runsRes.ok || !calsRes.ok) throw new Error('Failed to load logs');

        const runsData = await runsRes.json();
        const calsData = await calsRes.json();

        setRuns(runsData);
        setCalibrations(calsData);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchDetails();
  }, [studentId, router]);

  const sourceColors = {
    block: { bg: '#e0e7ff', color: '#3730a3' },
    manual: { bg: '#fef3c7', color: '#4338ca' },
    hardware: { bg: '#dcfce7', color: '#065f46' }
  };

  const effectorNames = ['None', 'Suction Cup', '2-Finger Gripper', 'Screwdriver Bit', 'Vacuum Nozzle'];

  return (
    <div style={{ padding: '42px', fontFamily: "'Plus Jakarta Sans', system-ui, -apple-system, sans-serif" }}>
      <div style={{ marginBottom: '32px' }}>
        <Link href="/dashboard/school-admin" style={{ color: 'var(--text-secondary)', textDecoration: 'none', fontSize: '14px', marginBottom: '8px', display: 'inline-block' }}>
          ← Back to Roster
        </Link>
        <h1 style={{ fontSize: '32px', margin: 0, color: 'var(--text-primary)', letterSpacing: '-0.03em' }}>
          Student Detail: {studentId}
        </h1>
      </div>

      {error && <p style={{ color: 'var(--error-red)' }}>{error}</p>}

      {loading ? (
        <p>Loading details...</p>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '32px' }}>
          
          {/* Program Run History */}
          <div style={{ background: 'var(--card-bg)', borderRadius: 'var(--card-radius)', border: '1px solid #E5E5E5', padding: '24px' }}>
            <h2 style={{ fontSize: '18px', marginTop: 0, marginBottom: '24px' }}>Program Run History</h2>
            {runs.length === 0 ? (
              <p style={{ color: 'var(--text-secondary)' }}>No runs logged yet.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {runs.map((run, i) => (
                  <div key={i} style={{ padding: '16px', border: '1px solid #E5E5E5', borderRadius: '12px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
                      <span style={{ fontWeight: '600', fontSize: '14px' }}>{new Date(run.timestamp).toLocaleString()}</span>
                      {!run.completed && (
                        <span style={{ background: '#fffbeb', color: '#b45309', padding: '4px 8px', borderRadius: '4px', fontSize: '12px', fontWeight: '600' }}>
                          Stopped early — {run.stepsExecuted} of {run.totalSteps} steps
                        </span>
                      )}
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '13px', color: 'var(--text-secondary)' }}>
                      {(run.steps || []).map((step, idx) => (
                        <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', borderBottom: idx < run.steps.length - 1 ? '1px solid #f0f0f0' : 'none', paddingBottom: '4px' }}>
                          <span>
                            {step.type === 'move' && `Move Joint ${step.joint} to ${step.degrees}°`}
                            {step.type === 'home' && `Home Position`}
                            {step.type === 'effector' && `Set Effector to ${effectorNames[step.id] || step.id}`}
                            {step.type === 'grip' && `Gripper: ${step.state}`}
                            {step.type === 'wait' && `Wait ${step.ms}ms`}
                          </span>
                          <span style={{ color: '#999' }}>+{step.elapsedMs}ms</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Effector Calibration History */}
          <div style={{ background: 'var(--card-bg)', borderRadius: 'var(--card-radius)', border: '1px solid #E5E5E5', padding: '24px' }}>
            <h2 style={{ fontSize: '18px', marginTop: 0, marginBottom: '24px' }}>End Effector Calibrations</h2>
            {calibrations.length === 0 ? (
              <p style={{ color: 'var(--text-secondary)' }}>No calibrations logged yet.</p>
            ) : (
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '14px' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid #E5E5E5', color: 'var(--text-secondary)' }}>
                    <th style={{ padding: '12px 8px', fontWeight: '500' }}>Time</th>
                    <th style={{ padding: '12px 8px', fontWeight: '500' }}>Effector</th>
                    <th style={{ padding: '12px 8px', fontWeight: '500' }}>Source</th>
                  </tr>
                </thead>
                <tbody>
                  {calibrations.map((cal, i) => {
                    const src = sourceColors[cal.source] || { bg: '#eee', color: '#333' };
                    return (
                      <tr key={i} style={{ borderBottom: '1px solid #f0f0f0' }}>
                        <td style={{ padding: '12px 8px', color: 'var(--text-secondary)' }}>
                          {new Date(cal.timestamp).toLocaleString()}
                        </td>
                        <td style={{ padding: '12px 8px', fontWeight: '500' }}>
                          {effectorNames[cal.effectorId] || cal.effectorId}
                        </td>
                        <td style={{ padding: '12px 8px' }}>
                          <span style={{
                            background: src.bg, color: src.color,
                            padding: '4px 8px', borderRadius: '4px', fontSize: '12px', fontWeight: '600'
                          }}>
                            {cal.source.toUpperCase()}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>

        </div>
      )}
    </div>
  );
}
