import { useState, useEffect } from 'react';
import axios from 'axios';
import ExtensionLayout from '../../components/ExtensionLayout';
import { useToast } from '../../context/ToastContext';
import { useTranslation } from 'react-i18next';
import { useNotifications } from '../../context/NotificationContext';

const ManageQuestions = () => {
  const { t } = useTranslation();
  const toast = useToast();
  const { notifications, markAsRead } = useNotifications();
  const [questions, setQuestions] = useState([]);
  const [selectedQuestion, setSelectedQuestion] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [answerText, setAnswerText] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchQuestions();

    // Auto-clear 'new_question' notification badges when viewing this page
    const unreadNewQs = notifications.filter(n => n.type === 'new_question' && !n.is_read);
    unreadNewQs.forEach(n => markAsRead(n.id));
  }, [notifications]);

  const fetchQuestions = async () => {
    try {
      const response = await axios.get('/api/extension/questions');
      setQuestions(response.data);
    } catch (error) {
      console.error('Error fetching questions:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchAnswers = async (questionId) => {
    try {
      const response = await axios.get(`/api/extension/questions/${questionId}/answers`);
      setAnswers(response.data);
    } catch (error) {
      console.error('Error fetching answers:', error);
    }
  };

  const handleSelectQuestion = (question) => {
    setSelectedQuestion(question);
    fetchAnswers(question.id);
  };

  const handleSubmitAnswer = async (e) => {
    e.preventDefault();
    try {
      await axios.post('/api/extension/answers', {
        question_id: selectedQuestion.id,
        answer: answerText
      });
      setAnswerText('');
      fetchAnswers(selectedQuestion.id);
      fetchQuestions();
      toast.success(t('messages.submitSuccess'));
    } catch (error) {
      toast.error(error.response?.data?.error || t('messages.errorOccurred'));
    }
  };

  const filteredQuestions = questions.filter(question => {
    const matchesSearch = searchTerm === '' || 
      question.question.toLowerCase().includes(searchTerm.toLowerCase()) ||
      question.farmer_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (question.category && question.category.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesStatus = statusFilter === 'all' || question.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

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
        <h1 className="text-3xl font-bold mb-8">{t('questions.farmerQuestions')}</h1>

        {/* Search and Filter */}
        <div className="mb-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-gray-700 mb-2">{t('questions.searchQuestions')}</label>
            <input
              type="text"
              className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder={t('questions.searchPlaceholder2')}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          
          <div>
            <label className="block text-gray-700 mb-2">{t('questions.filterByStatus')}</label>
            <select
              className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">{t('questions.allStatus')}</option>
              <option value="pending">{t('dynamic.status.pending')}</option>
              <option value="answered">{t('dynamic.status.answered')}</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Questions List */}
          <div>
            <h2 className="text-xl font-bold mb-4">{t('questions.allQuestions')}</h2>
            <div className="space-y-4">
              {filteredQuestions.map((question) => (
                <div
                  key={question.id}
                  onClick={() => handleSelectQuestion(question)}
                  className={`bg-white rounded-lg shadow-md p-4 cursor-pointer hover:shadow-lg transition ${
                    selectedQuestion?.id === question.id ? 'ring-2 ring-blue-500' : ''
                  }`}
                >
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <p className="font-semibold">{question.farmer_name}</p>
                      <p className="text-sm text-gray-500">
                        {question.farmer_location ? t(`dynamic.regions.${question.farmer_location.toLowerCase()}`, { defaultValue: question.farmer_location }) : ''}
                      </p>
                    </div>
                    <span className={`px-2 py-1 rounded text-sm ${
                      question.status === 'pending' 
                        ? 'bg-orange-100 text-orange-800' 
                        : 'bg-green-100 text-green-800'
                    }`}>
                      {t(`dynamic.status.${question.status.toLowerCase()}`)}
                    </span>
                  </div>
                  {question.category && (
                    <span className="inline-block bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded mb-2">
                      {t(`dynamic.categories.${question.category.toLowerCase()}`, { defaultValue: question.category })}
                    </span>
                  )}
                  <p className="text-gray-700">{question.question}</p>
                  <p className="text-xs text-gray-500 mt-2">
                    {new Date(question.created_at).toLocaleString()} • {question.answer_count} {t('questions.answers')}
                  </p>
                </div>
              ))}

              {filteredQuestions.length === 0 && (
                <div className="bg-white rounded-lg shadow-md p-6 text-center text-gray-500">
                  {searchTerm || statusFilter !== 'all' 
                    ? t('questions.noMatchingQuestions') 
                    : t('questions.noQuestionsAvailable')}
                </div>
              )}
            </div>
          </div>

          {/* Question Detail & Answer Form */}
          <div>
            {selectedQuestion ? (
              <div>
                <h2 className="text-xl font-bold mb-4">{t('questions.questionDetails')}</h2>
                <div className="bg-white rounded-lg shadow-md p-6 mb-6">
                  <p className="font-semibold mb-1">{selectedQuestion.farmer_name}</p>
                  <p className="text-sm text-blue-600 mb-3">{selectedQuestion.farmer_phone}</p>
                  <p className="text-gray-700 mb-4">{selectedQuestion.question}</p>

                  {/* Media Attachments */}
                  {(selectedQuestion.image_url || selectedQuestion.video_url || selectedQuestion.audio_url) && (
                    <div className="mt-4 pt-4 border-t border-gray-100">
                      <h4 className="text-sm font-semibold text-gray-600 mb-3">{t('questions.attachments')}</h4>
                      <div className="space-y-4">
                        {selectedQuestion.image_url && (
                          <div>
                            <img 
                              src={selectedQuestion.image_url} 
                              alt="Question" 
                              className="max-w-full rounded-lg h-auto shadow-sm"
                            />
                          </div>
                        )}
                        {selectedQuestion.video_url && (
                          <div>
                            <video controls className="max-w-full rounded-lg">
                              <source src={selectedQuestion.video_url} />
                              Your browser does not support the video tag.
                            </video>
                          </div>
                        )}
                        {selectedQuestion.audio_url && (
                          <div>
                            <audio controls className="w-full">
                              <source src={selectedQuestion.audio_url} />
                              Your browser does not support the audio element.
                            </audio>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  <p className="text-sm text-gray-500 mt-4">
                    {t('questions.askedOn')} {new Date(selectedQuestion.created_at).toLocaleString()}
                  </p>
                </div>

                {/* Existing Answers */}
                {answers.length > 0 && (
                  <div className="mb-6">
                    <h3 className="font-bold mb-3">{t('questions.previousAnswers')}</h3>
                    <div className="space-y-3">
                      {answers.map((answer) => (
                        <div key={answer.id} className="bg-gray-50 rounded-lg p-4">
                          <p className="text-sm font-semibold text-gray-600 mb-1">
                            {answer.officer_name}
                          </p>
                          <p className="text-gray-700">{answer.answer}</p>
                          <p className="text-xs text-gray-500 mt-2">
                            {new Date(answer.created_at).toLocaleString()}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Answer Form */}
                <div className="bg-white rounded-lg shadow-md p-6">
                  <h3 className="font-bold mb-4">{t('questions.postYourAnswer')}</h3>
                  <form onSubmit={handleSubmitAnswer}>
                    <textarea
                      className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 mb-4"
                      rows="6"
                      placeholder={t('questions.answerPlaceholder')}
                      value={answerText}
                      onChange={(e) => setAnswerText(e.target.value)}
                      required
                    />
                    <button
                      type="submit"
                      className="bg-blue-600 text-white px-6 py-2 rounded hover:bg-blue-700"
                    >
                      {t('questions.postAnswer')}
                    </button>
                  </form>
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-lg shadow-md p-6 text-center text-gray-500">
                {t('questions.selectQuestionToView')}
              </div>
            )}
          </div>
        </div>
      </div>
    </ExtensionLayout>
  );
};

export default ManageQuestions;
