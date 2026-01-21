import { useState, useEffect } from 'react';
import { papersService } from '../services/papers';
import { useToast } from '../context/ToastContext';
import PaperCard from '../components/PaperCard';
import Loading from '../components/Loading';
import EmptyState from '../components/EmptyState';
import { FileText, Search } from 'lucide-react';

const BrowsePapersPage = () => {
  const [papers, setPapers] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const { error } = useToast();

  useEffect(() => {
    const fetchPapers = async () => {
      try {
        const data = await papersService.getAllPapers();
        setPapers(Array.isArray(data) ? data : []);
      } catch (err) {
        error('Failed to load papers');
      } finally {
        setLoading(false);
      }
    };

    fetchPapers();
  }, [error]);

  const filteredPapers = papers.filter((paper) => {
    const matchesSearch = paper.title.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'all' || paper.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  if (loading) {
    return <Loading />;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Browse Research Papers</h1>
            <p className="text-gray-600">
              Explore our collection of research papers
            </p>
          </div>
          <div className="flex gap-4 flex-col md:flex-row w-full md:w-auto">
            <div className="w-full md:w-48">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm rounded-lg border bg-white"
              >
                <option value="all">All Statuses</option>
                <option value="submitted">Submitted</option>
                <option value="under_review">Under Review</option>
                <option value="reviewed">Reviewed</option>
                <option value="accepted">Accepted</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
            <div className="relative w-full md:w-96">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Search className="h-5 w-5 text-gray-400" />
              </div>
              <input
                type="text"
                placeholder="Search papers by title..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-1 focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
              />
            </div>
          </div>
        </div>

        {filteredPapers.length === 0 ? (
          <div className="bg-white rounded-lg border border-gray-200 p-12">
            <EmptyState
              icon={FileText}
              title={searchQuery ? 'No matching papers' : 'No papers available'}
              description={searchQuery ? `No papers found matching "${searchQuery}"` : 'There are no papers to display at this time.'}
            />
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredPapers.map((paper) => (
              <PaperCard key={paper._id} paper={paper} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default BrowsePapersPage;
