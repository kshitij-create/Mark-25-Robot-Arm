import LoginPageWrapper from '../../../components/auth/LoginPageWrapper';

export const metadata = {
  title: 'Super Admin Login - Mark25 Block Studio',
};

export default function SuperAdminLoginPage() {
  return <LoginPageWrapper currentRole="super-admin" />;
}
