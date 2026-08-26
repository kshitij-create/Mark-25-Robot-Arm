'use client';

import { useRouter, usePathname } from 'next/navigation';
import { useState } from 'react';
import TabSwitcher from './TabSwitcher';
import LoginForm from './LoginForm';
import styles from './LoginPageWrapper.module.css';

/**
 * Wrapper component for login pages with tab switching and role-specific forms
 *
 * @param {Object} props
 * @param {'super-admin' | 'school-admin' | 'student'} props.currentRole - Current login role
 */
export default function LoginPageWrapper({ currentRole }) {
  const router = useRouter();
  const pathname = usePathname();
  const [isRegisterMode, setIsRegisterMode] = useState(false);

  const handleTabChange = (newRole) => {
    if (newRole === currentRole) return;
    router.push(`/login/${newRole}`);
  };

  const handleRegisterToggle = () => {
    setIsRegisterMode(!isRegisterMode);
  };

  // Render the appropriate form based on role
  const renderForm = () => {
    if (currentRole === 'super-admin') {
      return (
        <LoginForm
          key="super-admin"
          role="super-admin"
          heading="Welcome back"
          headingIcon={<span>🔐</span>}
          fields={[
            { label: 'Username', name: 'username', placeholder: 'Enter your username' },
            {
              label: 'Password',
              name: 'password',
              type: 'password',
              placeholder: 'Enter your password',
            },
          ]}
          submitLabel="Sign In"
          apiEndpoint="/api/auth/super-admin"
          getRequestBody={(data) => ({
            username: data.username,
            password: data.password,
          })}
          redirectPath="/dashboard/super-admin"
        />
      );
    }

    if (currentRole === 'school-admin') {
      return (
        <LoginForm
          key="school-admin"
          role="school-admin"
          heading="Welcome back, Educator"
          headingIcon={<span>🏫</span>}
          fields={[
            { label: 'School Code', name: 'schoolCode', placeholder: 'Enter school code' },
            { label: 'Admin ID', name: 'adminId', placeholder: 'Enter your admin ID' },
            {
              label: 'Password',
              name: 'password',
              type: 'password',
              placeholder: 'Enter your password',
            },
          ]}
          submitLabel="Sign In"
          apiEndpoint="/api/auth/school-admin"
          getRequestBody={(data) => ({
            schoolCode: data.schoolCode,
            adminId: data.adminId,
            password: data.password,
          })}
          redirectPath="/dashboard/school-admin"
        />
      );
    }

    if (currentRole === 'student') {
      if (isRegisterMode) {
        return (
          <LoginForm
            key="student-register"
            role="student"
            heading="Let's Build Something"
            headingIcon={<span>🤖</span>}
            fields={[
              { label: 'Name', name: 'name', placeholder: 'Enter your full name' },
              { label: 'School Code', name: 'schoolCode', placeholder: 'Enter school code' },
              { label: 'Student ID', name: 'studentId', placeholder: 'Enter your student ID' },
              {
                label: 'Password',
                name: 'password',
                type: 'password',
                placeholder: 'Create a password',
              },
            ]}
            submitLabel="Create Account"
            showRegisterToggle={true}
            registerToggleLabel="← Back to Login"
            onRegisterToggle={handleRegisterToggle}
            apiEndpoint="/api/auth/student"
            getRequestBody={(data) => ({
              action: 'register',
              name: data.name,
              schoolCode: data.schoolCode,
              studentId: data.studentId,
              password: data.password,
            })}
            redirectPath="/studio"
          />
        );
      }

      return (
        <LoginForm
          key="student-login"
          role="student"
          heading="Let's Build Something"
          headingIcon={<span>🤖</span>}
          fields={[
            { label: 'School Code', name: 'schoolCode', placeholder: 'Enter school code' },
            { label: 'Student ID', name: 'studentId', placeholder: 'Enter your student ID' },
            {
              label: 'Password',
              name: 'password',
              type: 'password',
              placeholder: 'Enter your password',
            },
          ]}
          submitLabel="Sign In"
          showRegisterToggle={true}
          registerToggleLabel="Don't have an account? Register instead →"
          onRegisterToggle={handleRegisterToggle}
          apiEndpoint="/api/auth/student"
          getRequestBody={(data) => ({
            action: 'login',
            schoolCode: data.schoolCode,
            studentId: data.studentId,
            password: data.password,
          })}
          redirectPath="/studio"
        />
      );
    }
  };

  return (
    <div className={styles.pageContainer}>
      <TabSwitcher activeTab={currentRole} onTabChange={handleTabChange} />
      {renderForm()}
    </div>
  );
}
