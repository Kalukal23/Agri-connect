import { useState, useEffect } from 'react';
import axios from '../../axios.config';
import { useToast } from '../../context/ToastContext';
import { useTranslation } from 'react-i18next';
import AdminLayout from '../../components/AdminLayout';
import ConfirmDialog from '../../components/ConfirmDialog';

const ManageOfficers = () => {
  const { t } = useTranslation();
  const [officers, setOfficers] = useState([]);
  const [loading, setLoading] = useState(true);
  const toast = useToast();
  const [confirmDialog, setConfirmDialog] = useState({ isOpen: false, title: '', message: '', onConfirm: null, type: 'danger' });
  const [selectedDoc, setSelectedDoc] = useState(null); // Document to preview in modal

  useEffect(() => {
    fetchOfficers();
  }, []);

  const fetchOfficers = async () => {
    try {
      const response = await axios.get('/api/users');
      const extensionOfficers = response.data.filter(u => u.role === 'extension_officer');
      setOfficers(extensionOfficers);
    } catch (error) {
      console.error('Fetch error:', error);
      toast.error(t('messages.failedToLoadOfficers'));
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (id) => {
    try {
      console.log('Approving officer:', id);
      const response = await axios.patch(`/api/users/${id}/approve`);
      console.log('Approve response:', response.data);
      toast.success(t('messages.officerApproved'));
      await fetchOfficers();
    } catch (error) {
      console.error('Approve error:', error);
      toast.error(error.response?.data?.error || t('messages.failedToApproveOfficer'));
    }
  };

  const handleBan = async (id) => {
    try {
      console.log('Banning officer:', id);
      const response = await axios.patch(`/api/users/${id}/ban`);
      console.log('Ban response:', response.data);
      toast.success(t('messages.officerBanned'));
      await fetchOfficers();
    } catch (error) {
      console.error('Ban error:', error);
      toast.error(error.response?.data?.error || t('messages.failedToBanOfficer'));
    }
  };

  const handleUnban = async (id) => {
    try {
      console.log('Unbanning officer:', id);
      const response = await axios.patch(`/api/users/${id}/unban`);
      console.log('Unban response:', response.data);
      toast.success(t('messages.officerUnbanned'));
      await fetchOfficers();
    } catch (error) {
      console.error('Unban error:', error);
      toast.error(error.response?.data?.error || t('messages.failedToUnbanOfficer'));
    }
  };

  const handleDelete = async (id) => {
    setConfirmDialog({
      isOpen: true,
      title: t('admin.deleteOfficer'),
      message: t('admin.confirmDeleteOfficer'),
      type: 'danger',
      onConfirm: async () => {
        try {
          console.log('Deleting officer:', id);
          const response = await axios.delete(`/api/users/${id}`);
          console.log('Delete response:', response.data);
          toast.success(t('messages.officerDeleted'));
          await fetchOfficers();
          setConfirmDialog({ ...confirmDialog, isOpen: false });
        } catch (error) {
          console.error('Delete error:', error);
          toast.error(error.response?.data?.error || t('messages.failedToDeleteOfficer'));
          setConfirmDialog({ ...confirmDialog, isOpen: false });
        }
      }
    });
  };

  const getStatusBadge = (status) => {
    const styles = {
      pending: 'bg-yellow-100 text-yellow-800',
      approved: 'bg-green-100 text-green-800',
      banned: 'bg-red-100 text-red-800'
    };
    return (
      <span className={`px-3 py-1 rounded-full text-sm font-medium ${styles[status]}`}>
        {t(`dynamic.status.${status}`)}
      </span>
    );
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="p-6">{t('common.loading')}</div>
      </AdminLayout>
    );
  }

  const pendingOfficers = officers.filter(o => o.approval_status === 'pending');
  const approvedOfficers = officers.filter(o => o.approval_status === 'approved');
  const bannedOfficers = officers.filter(o => o.approval_status === 'banned');

  return (
    <AdminLayout>
      <div className="p-6">
        <h1 className="text-3xl font-bold mb-6 text-gray-800">{t('admin.manageOfficers')}</h1>

        {pendingOfficers.length > 0 && (
          <div className="mb-8">
            <h2 className="text-xl font-semibold mb-4 text-gray-700">{t('admin.pendingApprovals')} ({pendingOfficers.length})</h2>
            <div className="bg-white rounded-lg shadow overflow-x-auto">
              <table className="min-w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('admin.name')}</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('admin.email')}</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('admin.verificationDocument')}</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('admin.phone')}</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('admin.location')}</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('admin.actions')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {pendingOfficers.map(officer => (
                    <tr key={officer.id}>
                      <td className="px-6 py-4 text-sm text-gray-900">{officer.name}</td>
                      <td className="px-6 py-4 text-sm text-gray-600">{officer.email}</td>
                      <td className="px-6 py-4 text-sm">
                        {officer.verification_document ? (
                          <button 
                            onClick={() => setSelectedDoc(officer.verification_document)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 text-blue-700 rounded-md hover:bg-blue-100 transition-colors font-medium border border-blue-200"
                          >
                            <span>📄</span> {t('admin.viewDoc')}
                          </button>
                        ) : (
                          <span className="text-gray-400 italic px-3 py-1.5">{t('admin.noDocument')}</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">{officer.phone}</td>
                      <td className="px-6 py-4 text-sm text-gray-600">{officer.location ? t(`dynamic.regions.${officer.location.toLowerCase()}`) : ''}</td>
                      <td className="px-6 py-4 text-sm">
                        <div className="flex items-center gap-2 whitespace-nowrap">
                          <button
                            onClick={() => handleApprove(officer.id)}
                            className="bg-green-600 text-white px-3 py-1.5 rounded hover:bg-green-700 transition-colors text-sm font-medium"
                          >
                            {t('admin.approve')}
                          </button>
                          <button
                            onClick={() => handleDelete(officer.id)}
                            className="bg-red-600 text-white px-3 py-1.5 rounded hover:bg-red-700 transition-colors text-sm font-medium"
                          >
                            {t('common.delete')}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <div className="mb-8">
          <h2 className="text-xl font-semibold mb-4 text-gray-700">{t('admin.approvedOfficers')} ({approvedOfficers.length})</h2>
          <div className="bg-white rounded-lg shadow overflow-x-auto">
            <table className="min-w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('admin.name')}</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('admin.email')}</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('admin.verificationDocument')}</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('admin.phone')}</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('admin.location')}</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('admin.status')}</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('admin.actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {approvedOfficers.map(officer => (
                  <tr key={officer.id}>
                    <td className="px-6 py-4 text-sm text-gray-900">{officer.name}</td>
                    <td className="px-6 py-4 text-sm text-gray-600">{officer.email}</td>
                    <td className="px-6 py-4 text-sm">
                      {officer.verification_document ? (
                        <button 
                          onClick={() => setSelectedDoc(officer.verification_document)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 text-blue-700 rounded-md hover:bg-blue-100 transition-colors font-medium border border-blue-200"
                        >
                          <span>📄</span> {t('admin.viewDoc')}
                        </button>
                      ) : (
                        <span className="text-gray-400 italic">{t('admin.noDocument')}</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">{officer.phone}</td>
                    <td className="px-6 py-4 text-sm text-gray-600">{officer.location ? t(`dynamic.regions.${officer.location.toLowerCase()}`) : ''}</td>
                    <td className="px-6 py-4 text-sm">{getStatusBadge(officer.approval_status)}</td>
                    <td className="px-6 py-4 text-sm">
                      <div className="flex items-center gap-2 whitespace-nowrap">
                        <button
                          onClick={() => handleBan(officer.id)}
                          className="bg-orange-600 text-white px-3 py-1.5 rounded hover:bg-orange-700 transition-colors text-sm font-medium"
                        >
                          {t('admin.ban')}
                        </button>
                        <button
                          onClick={() => handleDelete(officer.id)}
                          className="bg-red-600 text-white px-3 py-1.5 rounded hover:bg-red-700 transition-colors text-sm font-medium"
                        >
                          {t('common.delete')}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {bannedOfficers.length > 0 && (
          <div>
            <h2 className="text-xl font-semibold mb-4 text-gray-700">{t('admin.bannedOfficers')} ({bannedOfficers.length})</h2>
            <div className="bg-white rounded-lg shadow overflow-x-auto">
              <table className="min-w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('admin.name')}</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('admin.email')}</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('admin.phone')}</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('admin.location')}</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('admin.status')}</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('admin.actions')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {bannedOfficers.map(officer => (
                    <tr key={officer.id}>
                      <td className="px-6 py-4 text-sm text-gray-900">{officer.name}</td>
                      <td className="px-6 py-4 text-sm text-gray-600">{officer.email}</td>
                      <td className="px-6 py-4 text-sm text-gray-600">{officer.phone}</td>
                      <td className="px-6 py-4 text-sm text-gray-600">{t(`dynamic.regions.${officer.location.toLowerCase()}`)}</td>
                      <td className="px-6 py-4 text-sm">{getStatusBadge(officer.approval_status)}</td>
                      <td className="px-6 py-4 text-sm">
                        <div className="flex items-center gap-2 whitespace-nowrap">
                          <button
                            onClick={() => handleUnban(officer.id)}
                            className="bg-green-600 text-white px-3 py-1.5 rounded hover:bg-green-700 transition-colors text-sm font-medium"
                          >
                            {t('admin.unban')}
                          </button>
                          <button
                            onClick={() => handleDelete(officer.id)}
                            className="bg-red-600 text-white px-3 py-1.5 rounded hover:bg-red-700 transition-colors text-sm font-medium"
                          >
                            {t('common.delete')}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      <ConfirmDialog
        isOpen={confirmDialog.isOpen}
        onClose={() => setConfirmDialog({ ...confirmDialog, isOpen: false })}
        onConfirm={confirmDialog.onConfirm}
        title={confirmDialog.title}
        message={confirmDialog.message}
        type={confirmDialog.type}
      />

      {/* Document Preview Modal */}
      {selectedDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black bg-opacity-75 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-white sticky top-0 z-10">
              <div className="flex items-center gap-3">
                <div className="bg-blue-100 p-2 rounded-lg">
                  <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                </div>
                <h3 className="text-lg font-bold text-gray-900">{t('admin.verificationDocument')}</h3>
              </div>
              <button 
                onClick={() => setSelectedDoc(null)}
                className="p-2 hover:bg-gray-100 rounded-full text-gray-500 hover:text-gray-700 transition-colors"
                title={t('common.close')}
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-auto p-2 bg-gray-100 flex items-center justify-center min-h-[500px]">
              {selectedDoc.toLowerCase().endsWith('.pdf') ? (
                <iframe 
                  src={`${axios.defaults.baseURL || ''}/api/uploads/verifications/${selectedDoc}#toolbar=0`} 
                  className="w-full h-full min-h-[70vh] rounded-lg shadow-inner bg-white"
                  title="PDF Preview"
                />
              ) : (
                <img 
                  src={`${axios.defaults.baseURL || ''}/api/uploads/verifications/${selectedDoc}`} 
                  alt="Verification Document" 
                  className="max-w-full max-h-full object-contain rounded-lg shadow-lg bg-white"
                />
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 flex justify-end">
              <button 
                onClick={() => setSelectedDoc(null)}
                className="px-6 py-2.5 bg-gray-900 text-white rounded-xl font-bold hover:bg-gray-800 transition-all active:scale-95 shadow-lg"
              >
                {t('common.close')}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
};

export default ManageOfficers;
