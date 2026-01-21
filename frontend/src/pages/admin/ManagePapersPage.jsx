import { Link } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { papersService } from '../../services/papers';
import { useToast } from '../../context/ToastContext';
import PaperCard from '../../components/PaperCard';
import Loading from '../../components/Loading';
import EmptyState from '../../components/EmptyState';
import { FileText, Eye, Users, UserCheck } from 'lucide-react';
import { adminService } from '../../services/admin';
import Modal from '../../components/Modal';

const ManagePapersPage = () => {
  const [papers, setPapers] = useState([]);
  const [loading, setLoading] = useState(true);
  const { error, success } = useToast();
  useEffect(() => {
    const fetchData = async () => {
      try {
        const papersData = await adminService.getAllPapers();
        setPapers(Array.isArray(papersData) ? papersData : []);
      } catch (err) {
        error('Failed to load data');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [error]);

  if (loading) {
    return <Loading />;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Manage Papers</h1>
          <p className="text-gray-600">View and manage all submitted research papers</p>
        </div>

        {papers.length === 0 ? (
          <div className="bg-white rounded-lg border border-gray-200 p-12">
            <EmptyState
              icon={FileText}
              title="No papers found"
              description="No papers have been submitted yet."
            />
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Paper Details
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Authors
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Reviewers
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {papers.map((paper) => (
                    <tr key={paper._id} className="hover:bg-gray-50">
                      <td className="px-6 py-4">
                        <div className="flex items-center">
                          <div className="flex-shrink-0 h-10 w-10 bg-gray-100 rounded-lg flex items-center justify-center">
                            <FileText className="h-5 w-5 text-gray-500" />
                          </div>
                          <div className="ml-4">
                            <div className="text-sm font-medium text-gray-900 line-clamp-1">{paper.title}</div>
                            <div className="text-sm text-gray-500 line-clamp-1">{paper.abstract}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-col gap-1">
                          <div className="flex items-center gap-1.5 text-sm font-medium text-gray-900">
                            <span className="w-1.5 h-1.5 bg-gray-900 rounded-full"></span>
                            {typeof paper.ownerId === 'object' ? paper.ownerId.name : 'Unknown'}
                          </div>
                          {paper.collaborators?.map((collab) => (
                            <div key={typeof collab === 'object' ? collab._id : collab} className="flex items-center gap-1.5 text-sm text-gray-600 pl-3">
                              <span className="w-1 h-1 bg-gray-400 rounded-full"></span>
                              {typeof collab === 'object' ? collab.name : 'Unknown'}
                            </div>
                          ))}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-col gap-2">
                          {paper.assignedReviewers && paper.assignedReviewers.length > 0 ? (
                            <div className="flex flex-col gap-1">
                              {paper.assignedReviewers.map((reviewer) => (
                                <div key={typeof reviewer === 'object' ? reviewer._id : reviewer} className="flex items-center gap-1.5 text-sm text-gray-600">
                                  <UserCheck className="w-3.5 h-3.5 text-gray-400" />
                                  {typeof reviewer === 'object' ? reviewer.name : 'Unknown'}
                                </div>
                              ))}
                            </div>
                          ) : (
                            <span className="text-sm text-gray-400 italic">No reviewers assigned</span>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span
                          className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium 
                            ${paper.status === 'accepted' ? 'bg-green-100 text-green-800' :
                              paper.status === 'rejected' ? 'bg-red-100 text-red-800' :
                                paper.status === 'reviewed' ? 'bg-purple-100 text-purple-800' :
                                  paper.status === 'under_review' ? 'bg-yellow-100 text-yellow-800' :
                                    'bg-gray-100 text-gray-800'}`}
                        >
                          {paper.status ? paper.status.replace('_', ' ').toUpperCase() : 'SUBMITTED'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <Link
                          to={`/papers/${paper._id}`}
                          className="text-blue-600 hover:text-blue-900 flex items-center gap-1"
                        >
                          <Eye className="w-4 h-4" />
                          View Paper
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};

export default ManagePapersPage;
