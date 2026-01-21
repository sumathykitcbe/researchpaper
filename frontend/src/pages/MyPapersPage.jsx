import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { papersService } from '../services/papers';
import { useToast } from '../context/ToastContext';
import PaperCard from '../components/PaperCard';
import Loading from '../components/Loading';
import EmptyState from '../components/EmptyState';
import { FileText } from 'lucide-react';

const MyPapersPage = () => {
  const [papers, setPapers] = useState([]);
  const [loading, setLoading] = useState(true);
  const { error } = useToast();

  useEffect(() => {
    const fetchPapers = async () => {
      try {
        const data = await papersService.getMyPapers();
        setPapers(Array.isArray(data) ? data : []);
      } catch (err) {
        error('Failed to load your papers');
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
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">My Papers</h1>
            <p className="text-gray-600">Manage your submitted research papers</p>
          </div>
          <Link
            to="/upload"
            className="px-6 py-2.5 bg-gray-900 text-white rounded-lg font-medium hover:bg-gray-800 transition-colors"
          >
            Upload New Paper
          </Link>
        </div>

        {papers.length === 0 ? (
          <div className="bg-white rounded-lg border border-gray-200 p-12">
            <EmptyState
              icon={FileText}
              title="No papers yet"
              description="You haven't uploaded any papers yet. Start by uploading your first research paper."
              action={
                <Link
                  to="/upload"
                  className="px-6 py-2.5 bg-gray-900 text-white rounded-lg font-medium hover:bg-gray-800 transition-colors inline-block"
                >
                  Upload Paper
                </Link>
              }
            />
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {papers.map((paper) => (
              <PaperCard key={paper._id} paper={paper} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default MyPapersPage;
