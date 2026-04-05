import { useState, useEffect, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useTranslation } from 'react-i18next';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import axios from '../axios.config';

const Register = () => {
  const { t } = useTranslation();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '+251',
    password: '',
    location: '',
    role: 'farmer',
    verification_document: null
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [filteredLocations, setFilteredLocations] = useState([]);
  const [passwordStrength, setPasswordStrength] = useState('');
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [ethiopianLocations, setEthiopianLocations] = useState([
    'Addis Ababa', 'Adama', 'Arba Minch', 'Assosa', 'Bahir Dar', 
    'Bishoftu', 'Dessie', 'Dilla', 'Dire Dawa', 'Gambela', 'Gondar', 
    'Harar', 'Hawassa', 'Jijiga', 'Jimma', 'Mekelle', 'Nekemte', 
    'Shashamane', 'Wolaita Sodo'
  ]);

  // Helper to map variations to canonical names
  const normalizePlaceName = (name) => {
    const mapping = {
      'addis abeba': 'Addis Ababa',
      'addisabeba': 'Addis Ababa',
      'adis': 'Addis Ababa',
      'bahirdar': 'Bahir Dar',
      'diredawa': 'Dire Dawa',
      'mekele': 'Mekelle'
    };
    return mapping[name.toLowerCase()] || name;
  };
  
  useEffect(() => {
    (async () => {
      try {
        const { data } = await axios.get('/api/weather-alerts/farmer-locations');
        // Normalize active locations (same logic as weather-alerts)
        const active = (Array.isArray(data) ? data : [])
          .map(loc => loc.trim())
          .filter(loc => loc.length >= 3 && !/^\d+$/.test(loc) && !loc.toLowerCase().includes('region')) // No "Region" names
          // Title Case with robust spacing and canonical mapping
          .map(loc => {
            const raw = loc.split(/\s+/).filter(Boolean).map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ');
            return normalizePlaceName(raw);
          });
        
        // Deduplicate against static list (prefer canonical name over partials or variations)
        const filteredActive = active.filter(loc => {
          // If the location is already represented by a static one (exactly, or by prefix/substring)
          const isRedundant = ethiopianLocations.some(staticLoc => {
            const locL = loc.toLowerCase();
            const staticL = staticLoc.toLowerCase();
            return (
              locL === staticL || 
              locL.startsWith(staticL + ',') || 
              locL.startsWith(staticL + ' ') ||
              staticL.startsWith(locL + ',') ||
              staticL.startsWith(locL + ' ')
            );
          });
          return !isRedundant;
        });
        
        // Merge with initial list, remove duplicates, and sort
        setEthiopianLocations(prev => {
          const combined = Array.from(new Set([...filteredActive, ...prev]))
            .sort((a, b) => a.localeCompare(b));
          return combined;
        });
      } catch (e) {
        console.error('Error fetching farmer locations:', e);
      }
    })();
  }, []);

  // Pre-translate and deduplicate based on localized names
  const uniqueDisplayLocations = useMemo(() => {
    const seen = new Set();
    return ethiopianLocations
      .map(loc => ({
        raw: loc,
        translated: t(`dynamic.regions.${loc.toLowerCase()}`, { defaultValue: loc })
      }))
      .filter(item => {
        const transLower = item.translated.toLowerCase();
        if (seen.has(transLower)) return false;
        seen.add(transLower);
        return true;
      });
  }, [ethiopianLocations, t]);

  const handleLocationChange = (e) => {
    const value = e.target.value;
    setFormData({ ...formData, location: value });

    if (value.length > 0) {
      const valLower = value.toLowerCase();
      const filtered = uniqueDisplayLocations.filter(item =>
        item.raw.toLowerCase().includes(valLower) || 
        item.translated.toLowerCase().includes(valLower)
      );
      setFilteredLocations(filtered);
      setShowSuggestions(true);
    } else {
      setShowSuggestions(false);
    }
  };

  const selectLocation = (location) => {
    setFormData({ ...formData, location });
    setShowSuggestions(false);
  };

  const checkPasswordStrength = (password) => {
    if (password.length === 0) {
      setPasswordStrength('');
      return;
    }

    let strength = 0;
    
    // Length check
    if (password.length >= 8) strength++;
    if (password.length >= 12) strength++;
    
    // Character variety checks
    if (/[a-z]/.test(password)) strength++; // lowercase
    if (/[A-Z]/.test(password)) strength++; // uppercase
    if (/[0-9]/.test(password)) strength++; // numbers
    if (/[^a-zA-Z0-9]/.test(password)) strength++; // special chars

    if (strength <= 2) {
      setPasswordStrength('weak');
    } else if (strength <= 4) {
      setPasswordStrength('medium');
    } else {
      setPasswordStrength('strong');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    // Validate email format
    if (!formData.email.includes('@')) {
      setError(t('auth.emailAtError'));
      toast.error(t('auth.invalidEmailFormat'));
      return;
    }

    // Validate phone number format
    const phoneRegex = /^\+251\d{9}$/;
    if (formData.phone && !phoneRegex.test(formData.phone)) {
      setError(t('auth.phoneFormatError'));
      toast.error(t('auth.invalidPhoneFormat'));
      return;
    }

    // For extension officer, document is required
    if (formData.role === 'extension_officer' && !formData.verification_document) {
      setError(t('auth.documentRequiredError'));
      toast.error(t('auth.idDocumentRequired'));
      return;
    }

    setLoading(true);

    try {
      const data = new FormData();
      Object.keys(formData).forEach(key => {
        if (formData[key] !== null) {
          data.append(key, formData[key]);
        }
      });

      await register(data);
      toast.success(t('auth.registrationSuccess'));
      navigate('/login');
    } catch (err) {
      const errorMsg = err.response?.data?.error || t('auth.registrationFailed');
      setError(errorMsg);
      toast.error(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-blue-50 to-purple-50">
      <Navbar />
      
      <div className="container mx-auto px-4 py-12">
        <div className="max-w-2xl mx-auto">
          <div className="bg-white rounded-2xl shadow-lg p-8 border border-gray-100">
            <div className="text-center mb-8">
              <div className="text-5xl mb-3">🌾</div>
              <h2 className="text-3xl font-bold text-gray-800 mb-2">{t('home.title')}</h2>
              <p className="text-gray-600">{t('auth.registerButton')}</p>
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
                <div className="flex items-center">
                  <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                  </svg>
                  <span>{error}</span>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid md:grid-cols-2 gap-5">
                <div>
                  <label className="block text-gray-700 font-medium mb-2 text-sm">{t('auth.name')}</label>
                  <input
                    type="text"
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-green-500 focus:outline-none transition-colors"
                    placeholder={t('auth.namePlaceholder')}
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    autoComplete="new-password"
                    onFocus={(e) => e.target.removeAttribute('readonly')}
                    readOnly
                    required
                  />
                </div>

                <div>
                  <label className="block text-gray-700 font-medium mb-2 text-sm">{t('auth.email')}</label>
                  <input
                    type="email"
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-green-500 focus:outline-none transition-colors"
                    placeholder={t('auth.emailPlaceholder')}
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    autoComplete="new-password"
                    onFocus={(e) => e.target.removeAttribute('readonly')}
                    readOnly
                    required
                  />
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-5">
                <div>
                  <label className="block text-gray-700 font-medium mb-2 text-sm">{t('auth.phone')}</label>
                  <input
                    type="tel"
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-green-500 focus:outline-none transition-colors"
                    placeholder="+251911234567"
                    value={formData.phone}
                    onChange={(e) => {
                      const value = e.target.value;
                      // Always keep +251 at the start
                      if (!value.startsWith('+251')) {
                        setFormData({ ...formData, phone: '+251' });
                      } else {
                        setFormData({ ...formData, phone: value });
                      }
                    }}
                    onKeyDown={(e) => {
                      // Prevent deleting +251
                      if (e.key === 'Backspace' && formData.phone === '+251') {
                        e.preventDefault();
                      }
                    }}
                    pattern="\+251\d{9}"
                    title={t('auth.phoneFormatError')}
                    maxLength={13}
                    autoComplete="new-password"
                    onFocus={(e) => e.target.removeAttribute('readonly')}
                    readOnly
                  />
                  <p className="text-xs text-gray-500 mt-1">{t('auth.phoneFormatHint')}</p>
                </div>

                <div>
                  <label className="block text-gray-700 font-medium mb-2 text-sm">{t('auth.role')}</label>
                  <select
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-green-500 focus:outline-none transition-colors bg-white"
                    value={formData.role}
                    onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                    required
                  >
                    <option value="farmer">🌾 {t('auth.farmer')}</option>
                    <option value="extension_officer">👨‍🌾 {t('auth.extensionOfficer')}</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-gray-700 font-medium mb-2 text-sm">{t('auth.location')}</label>
                <div className="relative">
                  <input
                    type="text"
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-green-500 focus:outline-none transition-colors"
                    placeholder={t('auth.locationPlaceholder')}
                    value={formData.location}
                    onChange={handleLocationChange}
                    onFocus={() => {
                      if (formData.location.length > 0) {
                        const valLower = formData.location.toLowerCase();
                        const filtered = uniqueDisplayLocations.filter(item =>
                          item.raw.toLowerCase().includes(valLower) || 
                          item.translated.toLowerCase().includes(valLower)
                        );
                        setFilteredLocations(filtered);
                        setShowSuggestions(true);
                      }
                    }}
                    autoComplete="off"
                  />
                  {showSuggestions && filteredLocations.length > 0 && (
                    <div className="absolute z-10 w-full mt-1 bg-white border-2 border-gray-200 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                      {filteredLocations.map((item, index) => (
                        <div
                          key={index}
                          className="px-4 py-3 hover:bg-green-50 cursor-pointer transition border-b last:border-b-0"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            setFormData({ ...formData, location: item.raw });
                            setShowSuggestions(false);
                          }}
                        >
                          <span className="text-gray-800">📍 {item.translated}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <p className="text-xs text-gray-500 mt-1">{t('auth.locationHint')}</p>
              </div>

              <div>
                <label className="block text-gray-700 font-medium mb-2 text-sm">{t('auth.password')}</label>
                <input
                  type="password"
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-green-500 focus:outline-none transition-colors"
                  placeholder="••••••••"
                  value={formData.password}
                  onChange={(e) => {
                    setFormData({ ...formData, password: e.target.value });
                    checkPasswordStrength(e.target.value);
                  }}
                  autoComplete="new-password"
                  onFocus={(e) => e.target.removeAttribute('readonly')}
                  readOnly
                  required
                  minLength={8}
                />
                <div className="flex items-center justify-between mt-2">
                  <p className="text-sm text-gray-500">{t('auth.minPasswordHint')}</p>
                  {passwordStrength && (
                    <span className={`text-xs ${
                      passwordStrength === 'weak' ? 'text-red-600' :
                      passwordStrength === 'medium' ? 'text-yellow-600' :
                      'text-green-600'
                    }`}>
                      {passwordStrength === 'weak' ? t('auth.weak') :
                       passwordStrength === 'medium' ? t('auth.medium') :
                       t('auth.strong')}
                    </span>
                  )}
                </div>
              </div>

              {formData.role === 'extension_officer' && (
                <div className="space-y-4">
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <div className="flex items-start gap-2">
                      <span className="text-xl">ℹ️</span>
                      <div>
                        <p className="text-sm text-blue-800 font-medium">{t('auth.extensionOfficerNote')}</p>
                        <p className="text-xs text-blue-700 mt-1">{t('auth.extensionOfficerPending')} {t('auth.uploadCredentialsHint')}</p>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-gray-700 font-medium mb-2 text-sm">{t('auth.verificationDocumentLabel')}</label>
                    <input
                      type="file"
                      className="w-full px-4 py-3 border-2 border-dashed border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none transition-colors"
                      accept=".pdf,.jpg,.jpeg,.png"
                      onChange={(e) => setFormData({ ...formData, verification_document: e.target.files[0] })}
                      required
                    />
                    <p className="text-xs text-gray-500 mt-1">{t('auth.verificationDocumentHint')}</p>
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-green-600 text-white py-3 rounded-lg font-semibold shadow-md hover:bg-green-700 hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
              >
                {loading ? `${t('common.loading')}` : t('auth.registerButton')}
              </button>
            </form>

            <div className="mt-6 text-center">
              <p className="text-gray-600 text-sm">
                {t('auth.haveAccount')}{' '}
                <Link to="/login" className="text-green-600 hover:text-green-700 font-semibold">
                  {t('auth.signIn')}
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
};

export default Register;
