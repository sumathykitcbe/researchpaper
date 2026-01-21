import { useState, useEffect } from 'react';
import { adminService } from '../../services/admin';
import { papersService } from '../../services/papers';
import { useToast } from '../../context/ToastContext';
import Loading from '../../components/Loading';
import Modal from '../../components/Modal';
import { ClipboardList, UserPlus } from 'lucide-react';

const AssignReviewersPage = () => {
  const [papers, setPapers] = useState([]);
  const [users, setUsers] = useState([]);
  const [selectedPaper, setSelectedPaper] = useState(null);
  const [selectedReviewer, setSelectedReviewer] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const { error, success } = useToast();

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [papersData, usersData] = await Promise.all([
          papersService.getAllPapers(),
          adminService.getUsers(),
        ]);
        setPapers(Array.isArray(papersData) ? papersData : []);
        setUsers((Array.isArray(usersData) ? usersData : usersData.users || []).filter((u) => u.role !== 'admin'));
      } catch (err) {
        error('Failed to load data');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [error]);

  const handleOpenModal = (paper) => {
    setSelectedPaper(paper);
    setSelectedReviewer('');
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedPaper(null);
    setSelectedReviewer('');
  };

  const handleAssign = async () => {
    if (!selectedReviewer) {
      error('Please select a reviewer');
      return;
    }

    setSubmitting(true);

    try {
      await adminService.assignPaper(selectedPaper._id, {
        reviewerId: selectedReviewer,
      });
      success('Reviewer assigned successfully!');
      handleCloseModal();
    } catch (err) {
      error(err.response?.data?.message || 'Failed to assign reviewer');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <Loading />;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Assign Reviewers</h1>
          <p className="text-gray-600">Assign reviewers to papers for peer review</p>
        </div>

        {papers.length === 0 ? (
          <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
            <ClipboardList className="w-12 h-12 mx-auto text-gray-400 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No papers available</h3>
            <p className="text-sm text-gray-600">There are no papers to assign reviewers to.</p>
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Title
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Author
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {papers.map((paper) => (
                    <tr key={paper._id} className="hover:bg-gray-50">
                      <td className="px-6 py-4">
                        <div className="text-sm font-medium text-gray-900 line-clamp-1">
                          {paper.title}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                        {typeof paper.ownerId === 'object' ? paper.ownerId.name : 'Unknown'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                          {paper.status?.toUpperCase()}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <button
                          onClick={() => handleOpenModal(paper)}
                          className="px-4 py-2 bg-gray-900 text-white text-sm rounded-lg hover:bg-gray-800 transition-colors flex items-center gap-2"
                        >
                          <UserPlus className="w-4 h-4" />
                          Assign Reviewer
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <Modal
          isOpen={isModalOpen}
          onClose={handleCloseModal}
          title="Assign Reviewer"
        >
          {selectedPaper && (
            <div className="space-y-4">
              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="font-medium text-gray-900 mb-1">{selectedPaper.title}</h3>
                <p className="text-sm text-gray-600 line-clamp-2">{selectedPaper.abstract}</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Select Reviewer
                </label>
                <select
                  value={selectedReviewer}
                  onChange={(e) => setSelectedReviewer(e.target.value)}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent outline-none transition-all"
                >
                  <option value="">Choose a reviewer...</option>
                  {users.map((user) => (
                    <option key={user._id} value={user._id}>
                      {user.name} ({user.email})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  onClick={handleAssign}
                  disabled={submitting || !selectedReviewer}
                  className="flex-1 py-2.5 bg-gray-900 text-white rounded-lg font-medium hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {submitting ? 'Assigning...' : 'Assign Reviewer'}
                </button>
                <button
                  onClick={handleCloseModal}
                  className="px-6 py-2.5 border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </Modal>
      </div>
    </div>
  );
};

export default AssignReviewersPage;
