import LoginPageWrapper from '../../../components/auth/LoginPageWrapper';

export const metadata = {
  title: 'School Admin Login - Mark25 Block Studio',
};

export default function SchoolAdminLoginPage() {
  return <LoginPageWrapper currentRole="school-admin" />;
}
