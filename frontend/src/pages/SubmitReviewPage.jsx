import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { papersService } from '../services/papers';
import { useToast } from '../context/ToastContext';
import Loading from '../components/Loading';
import { Star, FileText } from 'lucide-react';

const SubmitReviewPage = () => {
  const { id } = useParams();
  const [paper, setPaper] = useState(null);
  const [formData, setFormData] = useState({
    rating: 5,
    comments: '',
  });
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const { error, success } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    const fetchPaper = async () => {
      try {
        const data = await papersService.getPaperById(id);
        setPaper(data);
      } catch (err) {
        error('Failed to load paper details');
      } finally {
        setLoading(false);
      }
    };

    fetchPaper();
  }, [id, error]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      await papersService.submitReview(id, formData);
      success('Review submitted successfully!');
      navigate('/assigned-papers');
    } catch (err) {
      error(err.response?.data?.message || 'Failed to submit review');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <Loading />;
  }

  if (!paper) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-semibold text-gray-900 mb-2">Paper not found</h2>
          <p className="text-gray-600">The paper you're looking for doesn't exist.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8 mb-6">
          <div className="flex items-center gap-3 mb-6">
            <FileText className="w-6 h-6 text-gray-600" />
            <div>
              <h1 className="text-2xl font-bold text-gray-900">{paper.title}</h1>
              <p className="text-sm text-gray-600 mt-1">{paper.abstract}</p>
            </div>
          </div>

          {paper.pdfUrl && (
            <div className="mb-6 pb-6 border-b border-gray-200">
              <a
                href={`${import.meta.env.VITE_API_BASE || 'http://localhost:5000'}${paper.pdfUrl}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-gray-900 hover:underline text-sm font-medium"
              >
                View PDF →
              </a>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-3">
                Rating (1-5 Stars)
              </label>
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((rating) => (
                  <button
                    key={rating}
                    type="button"
                    onClick={() => setFormData({ ...formData, rating })}
                    className="transition-colors"
                  >
                    <Star
                      className={`w-8 h-8 ${rating <= formData.rating
                        ? 'text-yellow-500 fill-yellow-500'
                        : 'text-gray-300'
                        }`}
                    />
                  </button>
                ))}
                <span className="ml-3 text-lg font-medium text-gray-900">
                  {formData.rating}/5
                </span>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Review Comments
              </label>
              <textarea
                required
                rows={8}
                value={formData.comments}
                onChange={(e) => setFormData({ ...formData, comments: e.target.value })}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent outline-none transition-all resize-none"
                placeholder="Provide detailed feedback on the research paper..."
              />
            </div>

            <div className="flex gap-3">
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 py-2.5 bg-gray-900 text-white rounded-lg font-medium hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {submitting ? 'Submitting...' : 'Submit Review'}
              </button>
              <button
                type="button"
                onClick={() => navigate('/assigned-papers')}
                className="px-6 py-2.5 border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default SubmitReviewPage;
