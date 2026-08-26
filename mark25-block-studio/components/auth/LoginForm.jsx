'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import styles from './LoginForm.module.css';

/**
 * Shared login form component for three role types.
 *
 * @param {Object} props
 * @param {'super-admin' | 'school-admin' | 'student'} props.role - Role type
 * @param {string} props.heading - Main heading text
 * @param {React.ReactNode} props.headingIcon - Icon/badge to display inline with heading
 * @param {Array<{label: string, name: string, placeholder?: string, type?: string}>} props.fields - Form fields
 * @param {string} props.submitLabel - Submit button text
 * @param {boolean} props.showRegisterToggle - Show register toggle (student only)
 * @param {React.ReactNode} props.registerToggleLabel - Register toggle label
 * @param {Function} props.onRegisterToggle - Callback for register toggle
 * @param {string} props.apiEndpoint - API endpoint (e.g., '/api/auth/super-admin')
 * @param {Function} props.getRequestBody - Function to build request body from form data
 * @param {string} props.redirectPath - Path to redirect on successful login
 */
export default function LoginForm({
  role,
  heading,
  headingIcon,
  fields,
  submitLabel,
  showRegisterToggle = false,
  registerToggleLabel,
  onRegisterToggle,
  apiEndpoint,
  getRequestBody,
  redirectPath,
}) {
  const router = useRouter();
  const [formData, setFormData] = useState(() => {
    const initial = {};
    fields.forEach((field) => {
      initial[field.name] = '';
    });
    return initial;
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    // Clear error when user starts typing
    if (error) {
      setError('');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const requestBody = getRequestBody(formData);

      const response = await fetch(apiEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || 'Operation failed. Please try again.');
        setLoading(false);
        return;
      }

      // Handle registration success (no token, just redirect)
      if (data.message && !data.token) {
        // For registration, show success then redirect
        localStorage.setItem('userRole', role);
        router.push(redirectPath);
        return;
      }

      // Store JWT in localStorage (for login)
      if (data.token) {
        localStorage.setItem('authToken', data.token);
        localStorage.setItem('userRole', role);

        // Redirect to appropriate dashboard
        router.push(redirectPath);
      }
    } catch (err) {
      setError('An error occurred. Please try again.');
      console.error(err);
      setLoading(false);
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.card}>
        <h1 className={styles.heading}>
          {heading}
          {headingIcon && <span className={styles.headingIcon}>{headingIcon}</span>}
        </h1>

        <form onSubmit={handleSubmit} className={styles.form}>
          {fields.map((field) => (
            <div key={field.name} className={styles.formGroup}>
              <label htmlFor={field.name} className={styles.label}>
                {field.label}
              </label>
              <input
                id={field.name}
                name={field.name}
                type={field.type || 'text'}
                placeholder={field.placeholder || ''}
                value={formData[field.name]}
                onChange={handleChange}
                className={styles.input}
                required
              />
            </div>
          ))}

          {error && <div className={styles.error}>{error}</div>}

          <button type="submit" className={styles.submitButton} disabled={loading}>
            {loading ? 'Signing in...' : submitLabel}
          </button>
        </form>

        {showRegisterToggle && (
          <div className={styles.toggleContainer}>
            <button
              type="button"
              onClick={onRegisterToggle}
              className={styles.registerToggle}
            >
              {registerToggleLabel}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
