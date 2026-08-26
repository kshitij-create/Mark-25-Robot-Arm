import LoginPageWrapper from '../../../components/auth/LoginPageWrapper';

export const metadata = {
  title: 'Student Login - Mark25 Block Studio',
};

export default function StudentLoginPage() {
  return <LoginPageWrapper currentRole="student" />;
}
