import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import axios from '../../axios.config';
import ExtensionLayout from '../../components/ExtensionLayout';

const SMSLogs = () => {
  const { t, i18n } = useTranslation();
  const dateLocale = i18n.language?.startsWith('am') ? 'am-ET' : 'en-GB';
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLogs();
  }, []);

  const fetchLogs = async () => {
    try {
      const { data } = await axios.get('/api/sms/logs');
      setLogs(Array.isArray(data?.logs) ? data.logs : []);
    } catch (error) {
      console.error('Error:', error);
      setLogs([]);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <ExtensionLayout>
        <div className="flex items-center justify-center h-96">
          <div className="text-xl">{t('common.loading')}</div>
        </div>
      </ExtensionLayout>
    );
  }

  return (
    <ExtensionLayout>
      <div className="container mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold text-gray-900">{t('admin.smsLogs')}</h1>
        <p className="text-gray-600 mt-2 mb-8">{t('extension.smsLogsIntro')}</p>
        <div className="bg-white rounded-lg shadow-md overflow-hidden">
          {logs.length === 0 ? (
            <div className="p-6">
              <p className="text-gray-500">{t('extension.smsLogsNoRecords')}</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead className="bg-gray-50 border-b">
                  <tr>
                    <th className="text-left px-4 py-3 font-medium text-gray-600">{t('extension.smsLogColId')}</th>
                    <th className="text-left px-4 py-3 font-medium text-gray-600">{t('extension.smsLogColPhone')}</th>
                    <th className="text-left px-4 py-3 font-medium text-gray-600">{t('extension.smsLogColIncoming')}</th>
                    <th className="text-left px-4 py-3 font-medium text-gray-600">{t('extension.smsLogColOutgoing')}</th>
                    <th className="text-left px-4 py-3 font-medium text-gray-600">{t('extension.smsLogColStatus')}</th>
                    <th className="text-left px-4 py-3 font-medium text-gray-600">{t('extension.smsLogColCommandType')}</th>
                    <th className="text-left px-4 py-3 font-medium text-gray-600">{t('extension.smsLogColCreated')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {logs.map((row) => (
                    <tr key={row.id} className="hover:bg-gray-50">
                      <td className="px-4 py-2 text-gray-800">{row.id}</td>
                      <td className="px-4 py-2 text-gray-800">{row.phone_number}</td>
                      <td className="px-4 py-2 text-gray-600 max-w-xs truncate" title={row.message_in}>
                        {row.message_in || t('extension.smsLogNoValue')}
                      </td>
                      <td className="px-4 py-2 text-gray-600 max-w-xs truncate" title={row.message_out}>
                        {row.message_out || t('extension.smsLogNoValue')}
                      </td>
                      <td className="px-4 py-2">{row.status}</td>
                      <td className="px-4 py-2">{row.command_type || t('extension.smsLogNoValue')}</td>
                      <td className="px-4 py-2 text-gray-500 whitespace-nowrap">
                        {row.created_at
                          ? new Date(row.created_at).toLocaleString(dateLocale, {
                              dateStyle: 'short',
                              timeStyle: 'short'
                            })
                          : t('extension.smsLogNoValue')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </ExtensionLayout>
  );
};

export default SMSLogs;
