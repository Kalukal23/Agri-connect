import { useState, useEffect, useMemo } from 'react';
import axios from '../../axios.config';
import ExtensionLayout from '../../components/ExtensionLayout';
import { useToast } from '../../context/ToastContext';
import { useTranslation } from 'react-i18next';
import ConfirmDialog from '../../components/ConfirmDialog';
import { formatDate } from '../../i18n/formatters';

const ManageWeatherAlerts = () => {
  const { t, i18n } = useTranslation();
  const toast = useToast();
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState({ isOpen: false, title: '', message: '', onConfirm: null, type: 'danger' });
  const [locationSuggestions, setLocationSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [filteredLocations, setFilteredLocations] = useState([]);
  
  // Strictly curated list of Ethiopian cities and regions
  const ethiopianLocations = [
    'Addis Ababa', 'Adama', 'Arba Minch', 'Assosa', 'Bahir Dar', 
    'Bishoftu', 'Dessie', 'Dilla', 'Dire Dawa', 'Gambela', 'Gondar', 
    'Harar', 'Hawassa', 'Jijiga', 'Jimma', 'Mekelle', 'Nekemte', 
    'Shashamane', 'Wolaita Sodo'
  ];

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

  const [formData, setFormData] = useState({
    location: '',
    alert_type: 'Heavy Rainfall',
    severity: 'medium',
    message: '',
    expires_at: '',
    notify_all_farmers: false
  });

  useEffect(() => {
    fetchAlerts();
  }, []);

  useEffect(() => {
    if (!showForm) return;
    (async () => {
      try {
        const { data } = await axios.get('/api/weather-alerts/farmer-locations');
        // Normalize active locations: Title Case and filter out nonsense
        const active = (Array.isArray(data) ? data : [])
          .map(loc => loc.trim())
          .filter(loc => loc.length >= 3 && !/^\d+$/.test(loc) && !loc.toLowerCase().includes('region')) // No "Region" names
          // Title Case with robust spacing and canonical mapping
          .map(loc => {
            const raw = loc.split(/\s+/).filter(Boolean).map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ');
            return normalizePlaceName(raw);
          });
        
        // Deduplicate against curated list (prefer canonical name over partials or variations)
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
        
        // Merge with curated list, remove duplicates, and sort
        const combined = Array.from(new Set([...filteredActive, ...ethiopianLocations]))
          .sort((a, b) => a.localeCompare(b));
          
        setLocationSuggestions(combined);
      } catch (e) {
        console.error('Error fetching farmer locations:', e);
        // Fallback to static list if API fails
        setLocationSuggestions([...ethiopianLocations].sort());
      }
    })();
  }, [showForm, ethiopianLocations]);

  // Pre-translate and deduplicate based on localized names
  const uniqueDisplayLocations = useMemo(() => {
    const seen = new Set();
    return locationSuggestions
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
  }, [locationSuggestions, t]);

  const fetchAlerts = async () => {
    try {
      const response = await axios.get('/api/weather-alerts');
      setAlerts(response.data);
    } catch (error) {
      console.error('Error fetching alerts:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const response = await axios.post('/api/weather-alerts', formData);
      setShowForm(false);
      setFormData({
        location: '',
        alert_type: 'Heavy Rainfall',
        severity: 'medium',
        message: '',
        expires_at: '',
        notify_all_farmers: false
      });
      fetchAlerts();
      
      // Show detailed success message with SMS stats (and Twilio / matching hints from API)
      const { notifications } = response.data;
      const sms = notifications?.sms;
      if (sms) {
        const { sent, failed, total, withPhone, hint, errors } = sms;
        const target = withPhone ?? total;
        if (sent > 0) {
          toast.success(t('messages.weatherAlertCreatedWithSms', { sent, total: target }));
        } else {
          toast.success(t('messages.weatherAlertCreated'));
        }
        const twilioMsg = errors?.[0]?.error;
        if (failed > 0) {
          toast.warning(
            `${t('messages.weatherAlertCreatedSmsFailed', { failed })}${twilioMsg ? `: ${twilioMsg}` : ''}`,
            8000
          );
        }
        if (hint && (total === 0 || failed > 0 || (sent === 0 && (withPhone ?? 0) > 0))) {
          toast.warning(hint, 10000);
        }
      } else {
        toast.success(t('messages.weatherAlertCreated'));
      }
    } catch (error) {
      console.error('Error creating alert:', error);
      toast.error(t('messages.failedToCreateWeatherAlert'));
    }
  };

  const handleDelete = async (id) => {
    setConfirmDialog({
      isOpen: true,
      title: t('admin.deleteWeatherAlert'),
      message: t('admin.confirmDeleteWeatherAlert'),
      type: 'danger',
      onConfirm: async () => {
        try {
          await axios.delete(`/api/weather-alerts/${id}`);
          fetchAlerts();
          toast.success(t('messages.weatherAlertDeleted'));
        } catch (error) {
          console.error('Error deleting alert:', error);
          toast.error(t('messages.failedToDeleteWeatherAlert'));
        }
      }
    });
  };

  const getSeverityColor = (severity) => {
    const colors = {
      low: 'bg-blue-100 text-blue-800 border-blue-200',
      medium: 'bg-yellow-100 text-yellow-800 border-yellow-200',
      high: 'bg-orange-100 text-orange-800 border-orange-200',
      critical: 'bg-red-100 text-red-800 border-red-200'
    };
    return colors[severity] || 'bg-gray-100 text-gray-800 border-gray-200';
  };

  const getAlertTypeIcon = (alertType) => {
    const icons = {
      'Heavy Rainfall': (
        <svg className="w-5 h-5 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
        </svg>
      ),
      'Flood Risk': (
        <svg className="w-5 h-5 text-blue-800" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M5 2a1 1 0 011 1v1h1a1 1 0 010 2H6v1a1 1 0 01-2 0V6H3a1 1 0 010-2h1V3a1 1 0 011-1zm0 10a1 1 0 011 1v1h1a1 1 0 110 2H6v1a1 1 0 11-2 0v-1H3a1 1 0 110-2h1v-1a1 1 0 011-1zM12 2a1 1 0 01.967.744L14.146 7.2 17.5 9.134a1 1 0 010 1.732L14.146 12.8l-1.179 4.456a1 1 0 01-1.934 0L9.854 12.8 6.5 10.866a1 1 0 010-1.732L9.854 7.2l1.179-4.456A1 1 0 0112 2z" clipRule="evenodd" />
        </svg>
      ),
      'Drought': (
        <svg className="w-5 h-5 text-orange-600" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M10 2L3 14h14l-7-12zM10 5.99L6.99 12h6.02L10 5.99z" clipRule="evenodd" />
        </svg>
      ),
      'Extreme Heat': (
        <svg className="w-5 h-5 text-red-600" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M10 2a1 1 0 011 1v1a1 1 0 11-2 0V3a1 1 0 011-1zm4 8a4 4 0 11-8 0 4 4 0 018 0zm-.464 4.95l.707.707a1 1 0 001.414-1.414l-.707-.707a1 1 0 00-1.414 1.414zm2.12-10.607a1 1 0 010 1.414l-.706.707a1 1 0 11-1.414-1.414l.707-.707a1 1 0 011.414 0zM17 11a1 1 0 100-2h-1a1 1 0 100 2h1zm-7 4a1 1 0 011 1v1a1 1 0 11-2 0v-1a1 1 0 011-1zM5.05 6.464A1 1 0 106.465 5.05l-.708-.707a1 1 0 00-1.414 1.414l.707.707zm1.414 8.486l-.707.707a1 1 0 01-1.414-1.414l.707-.707a1 1 0 011.414 1.414zM4 11a1 1 0 100-2H3a1 1 0 000 2h1z" clipRule="evenodd" />
        </svg>
      ),
      'Strong Winds': (
        <svg className="w-5 h-5 text-gray-600" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M3 6a3 3 0 013-3h10a1 1 0 01.8 1.6L14.25 8l2.55 3.4A1 1 0 0116 13H6a3 3 0 00-3-3V6z" clipRule="evenodd" />
        </svg>
      )
    };
    return icons[alertType] || (
      <svg className="w-5 h-5 text-gray-600" fill="currentColor" viewBox="0 0 20 20">
        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
      </svg>
    );
  };

  if (loading) {
    return (
      <ExtensionLayout>
        <div className="flex items-center justify-center h-96">
          <div className="flex flex-col items-center space-y-4">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
            <div className="text-xl text-gray-600">{t('admin.loadingWeatherAlerts')}</div>
          </div>
        </div>
      </ExtensionLayout>
    );
  }

  return (
    <ExtensionLayout>
      <div className="min-h-screen bg-gray-50">
        {/* Simple Header Section */}
        <div className="bg-white border-b border-gray-200">
          <div className="container mx-auto px-6 py-6">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold text-gray-900">{t('admin.weatherAlertManagement')}</h1>
                <p className="text-gray-600 mt-1">{t('admin.weatherAlertDescription')}</p>
              </div>
              <button
                onClick={() => setShowForm(!showForm)}
                className="bg-green-600 text-white px-6 py-2 rounded-lg font-medium hover:bg-green-700 transition-colors duration-200"
              >
                {showForm ? t('common.cancel') : t('admin.createAlert')}
              </button>
            </div>
          </div>
        </div>

        <div className="max-w-4xl px-4 py-6">
          {/* Form Section */}
          {showForm && (
            <div className="bg-white rounded-lg shadow-md border border-gray-200 mb-4">
              <div className="px-4 py-3 border-b border-gray-200">
                <h2 className="text-lg font-semibold text-gray-800">{t('admin.createNewWeatherAlert')}</h2>
              </div>
              
              <form onSubmit={handleSubmit} className="p-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin.location')}</label>
                    <div className="relative">
                      <input
                        type="text"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                        placeholder={t('admin.locationPlaceholder')}
                        value={formData.location}
                        onChange={(e) => {
                          const val = e.target.value;
                          setFormData({ ...formData, location: val });
                          if (val.length > 0) {
                            const valLower = val.toLowerCase();
                            const filtered = uniqueDisplayLocations.filter(item =>
                              item.raw.toLowerCase().includes(valLower) || 
                              item.translated.toLowerCase().includes(valLower)
                            );
                            setFilteredLocations(filtered);
                            setShowSuggestions(true);
                          } else {
                            setShowSuggestions(false);
                          }
                        }}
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
                        onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                        required
                        autoComplete="off"
                      />
                      {showSuggestions && filteredLocations.length > 0 && (
                        <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-xl max-h-60 overflow-y-auto">
                          {filteredLocations.map((item, index) => (
                            <div
                              key={index}
                              className="px-4 py-2 hover:bg-green-50 cursor-pointer transition border-b last:border-b-0 text-sm"
                              onClick={() => {
                                setFormData({ ...formData, location: item.raw });
                                setShowSuggestions(false);
                              }}
                            >
                              <span className="text-gray-900">📍 {item.translated}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-gray-500">{t('admin.farmerLocationsHint')}</p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin.alertType')}</label>
                    <select
                      value={formData.alert_type}
                      onChange={(e) => setFormData({ ...formData, alert_type: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    >
                      <option value="Heavy Rainfall">{t('weather.heavyRainfall')}</option>
                      <option value="Flood Risk">{t('weather.floodRisk')}</option>
                      <option value="Drought">{t('weather.drought')}</option>
                      <option value="Extreme Heat">{t('weather.extremeHeat')}</option>
                      <option value="Strong Winds">{t('weather.strongWinds')}</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin.severityLevel')}</label>
                    <select
                      value={formData.severity}
                      onChange={(e) => setFormData({ ...formData, severity: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    >
                      <option value="low">{t('admin.severityLow')}</option>
                      <option value="medium">{t('admin.severityMedium')}</option>
                      <option value="high">{t('admin.severityHigh')}</option>
                      <option value="critical">{t('admin.severityCritical')}</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin.expiresAt')}</label>
                    <input
                      type="datetime-local"
                      value={formData.expires_at}
                      onChange={(e) => setFormData({ ...formData, expires_at: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    />
                  </div>
                </div>

                <div className="mt-3 flex items-start gap-2 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2">
                  <input
                    id="notify-all-farmers"
                    type="checkbox"
                    checked={formData.notify_all_farmers}
                    onChange={(e) =>
                      setFormData({ ...formData, notify_all_farmers: e.target.checked })
                    }
                    className="mt-1 h-4 w-4 rounded border-gray-300 text-green-600 focus:ring-green-500"
                  />
                  <div>
                    <label htmlFor="notify-all-farmers" className="text-sm font-medium text-gray-800 cursor-pointer">
                      {t('admin.notifyAllFarmers')}
                    </label>
                    <p className="text-xs text-gray-600">{t('admin.notifyAllFarmersHelp')}</p>
                  </div>
                </div>

                <div className="mt-3">
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin.alertMessage')}</label>
                  <textarea
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    rows="3"
                    placeholder={t('admin.alertMessagePlaceholder')}
                    required
                  />
                  <p className="mt-1 text-xs text-gray-500">
                    {formData.notify_all_farmers
                      ? t('admin.smsNotificationNoteAll')
                      : t('admin.smsNotificationNote')}
                  </p>
                </div>

                <div className="mt-4 flex justify-end">
                  <button
                    type="submit"
                    className="bg-green-600 text-white px-6 py-2 rounded-lg font-medium hover:bg-green-700 transition-colors duration-200"
                  >
                    {t('admin.createWeatherAlert')}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Table Section */}
          <div className="bg-white rounded-lg shadow-md border border-gray-200">
            {alerts.length === 0 ? (
              <div className="text-center py-8">
                <div className="text-gray-400 mb-4">
                  <svg className="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 10-9.78 2.096A4.001 4.001 0 003 15z" />
                  </svg>
                </div>
                <h3 className="text-lg font-medium text-gray-700 mb-2">{t('admin.noWeatherAlerts')}</h3>
                <p className="text-gray-500 mb-4">{t('admin.noWeatherAlertsDescription')}</p>
                <button
                  onClick={() => setShowForm(true)}
                  className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors duration-200"
                >
                  {t('admin.createFirstAlert')}
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t('admin.location')}</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t('admin.alertType')}</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t('admin.severity')}</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t('admin.message')}</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t('admin.created')}</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t('common.actions')}</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {alerts.map((alert) => (
                      <tr key={alert.id}>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <div className="flex items-center space-x-2">
                            <svg className="w-4 h-4 text-gray-500" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
                            </svg>
                            <span className="font-medium text-gray-900">
                              {t(`dynamic.regions.${alert.location.toLowerCase()}`, { defaultValue: alert.location })}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className="text-gray-700">
                            {(() => {
                              const alertTypeMap = {
                                'Heavy Rainfall': t('weather.heavyRainfall'),
                                'Flood Risk': t('weather.floodRisk'),
                                'Drought': t('weather.drought'),
                                'Extreme Heat': t('weather.extremeHeat'),
                                'Strong Winds': t('weather.strongWinds')
                              };
                              return alertTypeMap[alert.alert_type] || alert.alert_type;
                            })()}
                          </span>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getSeverityColor(alert.severity)}`}>
                            {t(`admin.severity${alert.severity.charAt(0).toUpperCase() + alert.severity.slice(1)}`)}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="max-w-xs">
                            <p className="text-gray-700 truncate" title={alert.message}>
                              {alert.message}
                            </p>
                          </div>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-500">
                          {formatDate(alert.created_at, 'short', true)}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <button
                            onClick={() => handleDelete(alert.id)}
                            className="text-red-600 hover:text-red-800 p-1 rounded transition-colors duration-200"
                            title={t('common.delete')}
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>

      <ConfirmDialog
        isOpen={confirmDialog.isOpen}
        onClose={() => setConfirmDialog({ ...confirmDialog, isOpen: false })}
        onConfirm={confirmDialog.onConfirm}
        title={t('admin.deleteWeatherAlert')}
        message={t('admin.confirmDeleteWeatherAlert')}
        type={confirmDialog.type}
      />
    </ExtensionLayout>
  );
};

export default ManageWeatherAlerts;
