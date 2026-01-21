import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { papersService } from '../services/papers';
import { useToast } from '../context/ToastContext';
import PaperCard from '../components/PaperCard';
import Loading from '../components/Loading';
import EmptyState from '../components/EmptyState';
import { ClipboardList } from 'lucide-react';

const AssignedPapersPage = () => {
  const [papers, setPapers] = useState([]);
  const [loading, setLoading] = useState(true);
  const { error } = useToast();

  useEffect(() => {
    const fetchPapers = async () => {
      try {
        const data = await papersService.getAssignedPapers();
        setPapers(Array.isArray(data) ? data : []);
      } catch (err) {
        error('Failed to load assigned papers');
      } finally {
        setLoading(false);
      }
    };

    fetchPapers();
  }, [error]);

  if (loading) {
    return <Loading />;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Assigned Papers</h1>
          <p className="text-gray-600">
            Papers assigned to you for peer review
          </p>
        </div>

        {papers.length === 0 ? (
          <div className="bg-white rounded-lg border border-gray-200 p-12">
            <EmptyState
              icon={ClipboardList}
              title="No assigned papers"
              description="You don't have any papers assigned for review at this time."
            />
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {papers.map((paper) => (
              <div key={paper._id} className="relative">
                <PaperCard paper={paper} />
                <Link
                  to={`/review/${paper._id}`}
                  className="absolute bottom-4 right-4 px-4 py-2 bg-gray-900 text-white text-sm rounded-lg hover:bg-gray-800 transition-colors"
                >
                  Submit Review
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default AssignedPapersPage;
