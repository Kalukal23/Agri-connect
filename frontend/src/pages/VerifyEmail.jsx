import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useToast } from '../context/ToastContext';
import axios from 'axios';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';

const VerifyEmail = () => {
  const { t } = useTranslation();
  const { token } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [status, setStatus] = useState('verifying'); // verifying, success, error
  const calledRef = useRef(false);

  useEffect(() => {
    if (!token) {
      console.log('--- NO TOKEN FOUND IN URL PARAMS');
      setStatus('error');
      return;
    }

    // Resilience for React 18 double-mount in dev mode
    const sessionKey = `verified_${token}`;
    if (sessionStorage.getItem(sessionKey)) {
      setStatus('success');
      return;
    }

    if (calledRef.current) return;
    calledRef.current = true;

    const verifyToken = async () => {
      try {
        const response = await axios.post('/api/auth/verify-email', { token });
        if (response.data) {
          sessionStorage.setItem(sessionKey, 'true');
          setStatus('success');
          toast.success(t('auth.emailVerifiedSuccess') || 'Email verified successfully!');
          setTimeout(() => navigate('/login'), 3000);
        }
      } catch (error) {
        console.error('Verification error:', error);
        setStatus('error');
        toast.error(error.response?.data?.error || t('auth.emailVerificationFailed') || 'Verification failed');
      }
    };

    verifyToken();
  }, [token, navigate, toast, t]);

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Navbar />
      
      <div className="flex-1 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-xl p-10 text-center border border-gray-100">
          {status === 'verifying' && (
            <div className="space-y-6">
              <div className="inline-block animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-green-600"></div>
              <h2 className="text-2xl font-bold text-gray-900">{t('auth.verifyingEmail') || 'Verifying your email...'}</h2>
              <p className="text-gray-600">{t('auth.pleaseWaitMoment') || 'Please wait a moment.'}</p>
            </div>
          )}

          {status === 'success' && (
            <div className="space-y-6">
              <div className="inline-flex items-center justify-center w-20 h-20 bg-green-100 rounded-full mb-4">
                <svg className="w-10 h-10 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <h2 className="text-3xl font-bold text-gray-900">{t('auth.congratulations') || 'Congratulations!'}</h2>
              <p className="text-lg text-gray-600 leading-relaxed">
                {t('auth.emailVerifiedSuccess') || 'Your email has been successfully verified.'}
              </p>
              <p className="text-sm text-gray-500">
                {t('auth.redirectingToLogin') || 'Redirecting you to the login page...'}
              </p>
              <div className="pt-4">
                <Link to="/login" className="text-green-600 font-bold hover:text-green-700 transition">
                  {t('auth.clickHereToLogin') || 'Click here if you are not redirected'}
                </Link>
              </div>
            </div>
          )}

          {status === 'error' && (
            <div className="space-y-6">
              <div className="inline-flex items-center justify-center w-20 h-20 bg-red-100 rounded-full mb-4">
                <svg className="w-10 h-10 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </div>
              <h2 className="text-2xl font-bold text-gray-800">{t('auth.verificationFailed') || 'Verification Failed'}</h2>
              <p className="text-gray-600">
                {t('auth.invalidOrExpiredToken') || 'The verification link is invalid or has expired.'}
              </p>
              <div className="pt-6 space-y-4">
                <Link to="/register" className="block w-full bg-green-600 text-white font-bold py-3 rounded-lg hover:bg-green-700 transition shadow-md">
                  {t('auth.tryRegisteringAgain') || 'Try Registering Again'}
                </Link>
                <Link to="/" className="block text-gray-500 hover:text-gray-700 font-medium">
                  {t('auth.backToHome') || 'Back to Home'}
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>

      <Footer />
    </div>
  );
};

export default VerifyEmail;
