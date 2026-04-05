import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import { landingFeaturePath } from '../utils/landingRoutes';

const Footer = () => {
  const { t } = useTranslation();
  const { isAuthenticated, user } = useAuth();
  const role = user?.role;
  const fp = (key) => landingFeaturePath(key, role, isAuthenticated);
  return (
    <footer className="bg-gray-900 text-white">
      <div className="max-w-6xl mx-auto px-5 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          
          {/* Company Info */}
          <div className="space-y-4">
            <Link to="/" className="flex items-center space-x-2 group">
              <span className="text-2xl transform group-hover:scale-110 transition-transform">🌾</span>
              <h3 className="text-xl font-bold group-hover:text-green-400 transition-colors">{t('home.title')}</h3>
            </Link>
            <p className="text-gray-300 text-sm leading-relaxed">
              {t('home.subtitle')}
            </p>
            <div className="flex space-x-4">
              {/* Optional: Add active social links here in the future */}
            </div>
          </div>

          {/* Quick Links */}
          <div className="space-y-4">
            <h4 className="text-lg font-semibold">{t('footer.about')}</h4>
            <ul className="space-y-2 text-sm">
              <li><Link to="/" className="text-gray-300 hover:text-white transition-colors">{t('nav.home')}</Link></li>
              {!isAuthenticated && (
                <>
                  <li><Link to="/register" className="text-gray-300 hover:text-white transition-colors">{t('nav.getStarted')}</Link></li>
                  <li><Link to="/login" className="text-gray-300 hover:text-white transition-colors">{t('nav.login')}</Link></li>
                </>
              )}
              <li><Link to="/contact" className="text-gray-300 hover:text-white transition-colors">{t('footer.contact')}</Link></li>
              <li>
                <Link
                  to={{ pathname: '/', hash: 'about' }}
                  className="text-gray-300 hover:text-white transition-colors"
                >
                  {t('footer.about')}
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-4">
            <h4 className="text-lg font-semibold">{t('footer.services')}</h4>
            <ul className="space-y-2 text-sm">
              <li><Link to={fp('marketPrices')} className="text-gray-300 hover:text-white transition-colors">{t('nav.marketPrices')}</Link></li>
              <li><Link to={fp('weather')} className="text-gray-300 hover:text-white transition-colors">{t('nav.weather')}</Link></li>
              <li><Link to={fp('advice')} className="text-gray-300 hover:text-white transition-colors">{t('nav.advice')}</Link></li>
              <li><Link to={fp('forum')} className="text-gray-300 hover:text-white transition-colors">{t('nav.forum')}</Link></li>
              <li><Link to={fp('sms')} className="text-gray-300 hover:text-white transition-colors">{t('home.features.sms')}</Link></li>
            </ul>
          </div>

          {/* Contact Info */}
          <div className="space-y-4">
            <h4 className="text-lg font-semibold">{t('footer.contact')}</h4>
            <div className="space-y-3 text-sm">
              <div className="flex items-start space-x-3">
                <svg className="w-4 h-4 mt-0.5 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                <span className="text-gray-300">{t('footer.location')}</span>
              </div>
              <div className="flex items-center space-x-3">
                <svg className="w-4 h-4 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                </svg>
                <span className="text-gray-300">{t('footer.phone')}</span>
              </div>
              <div className="flex items-center space-x-3">
                <svg className="w-4 h-4 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 4.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
                <span className="text-gray-300">{t('footer.email')}</span>
              </div>
              <div className="flex items-center space-x-3">
                <svg className="w-4 h-4 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span className="text-gray-300">{t('footer.hours')}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Section */}
        <div className="border-t border-gray-800 mt-12 pt-8">
          <div className="flex flex-col md:flex-row justify-between items-center space-y-4 md:space-y-0">
            <div className="text-sm text-gray-400">
              {t('footer.copyright')}
            </div>
            <div className="flex space-x-6 text-sm">
              <Link to="/contact" className="text-gray-400 hover:text-white transition-colors">{t('footer.contact')}</Link>
              <Link to="/contact" className="text-gray-400 hover:text-white transition-colors">{t('footer.privacy')}</Link>
              <Link to="/contact" className="text-gray-400 hover:text-white transition-colors">{t('footer.terms')}</Link>
              <Link to="/contact" className="text-gray-400 hover:text-white transition-colors">{t('footer.support')}</Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;