import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { papersService } from '../services/papers';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import { authService } from '../services/auth';
import Loading from '../components/Loading';
import StatusBadge from '../components/StatusBadge';
import { adminService } from '../services/admin';
import Modal from '../components/Modal';
import { FileText, User, Users, Calendar, Download, Trash2, Star, UserPlus, UserCheck, Search, Plus, X, Upload, History } from 'lucide-react';

const PaperDetailsPage = () => {
  const { id } = useParams();
  const [paper, setPaper] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [users, setUsers] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedReviewer, setSelectedReviewer] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);

  // Collaborator Management State
  const [isCollaboratorModalOpen, setIsCollaboratorModalOpen] = useState(false);
  const [collaboratorUsers, setCollaboratorUsers] = useState([]);
  const [collaboratorSearchTerm, setCollaboratorSearchTerm] = useState('');
  const [selectedNewCollaborators, setSelectedNewCollaborators] = useState([]);

  const { error, success } = useToast();
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const isOwner = user && paper?.ownerId && String(user.id || user._id) === String(paper.ownerId._id || paper.ownerId);
  const isCollaborator = user && paper?.collaborators && paper.collaborators.some(c => String(c._id || c) === String(user.id || user._id));
  const isReviewer = user && paper?.assignedReviewers && paper.assignedReviewers.some(r => String(r._id || r) === String(user.id || user._id));
  const canSeeVersions = isOwner || isCollaborator || isReviewer || isAdmin;
  const canUploadVersion = isOwner || isCollaborator;

  const handleVersionUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.type !== 'application/pdf') {
      error('Only PDF files are allowed');
      return;
    }

    if (!window.confirm('Upload new version? This will become the current version.')) {
      e.target.value = null;
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('paper', file);
      const updated = await papersService.uploadNewVersion(paper._id, formData);
      setPaper(updated);
      success('New version uploaded successfully');
    } catch (err) {
      error(err.response?.data?.msg || 'Failed to upload version');
    } finally {
      setSubmitting(false);
      e.target.value = null;
    }
  };

  // ... (useEffect remains same) ...

  const handleOpenCollaboratorModal = async () => {
    setIsCollaboratorModalOpen(true);
    setCollaboratorSearchTerm('');
    setSelectedNewCollaborators([]);
    if (collaboratorUsers.length === 0) {
      try {
        const data = await authService.getAllUsers();
        setCollaboratorUsers(data);
      } catch (err) {
        console.error('Failed to load users');
      }
    }
  };

  const handleAddCollaborators = async () => {
    if (selectedNewCollaborators.length === 0) return;
    setSubmitting(true);
    try {
      const ids = selectedNewCollaborators.map(u => u._id);
      const updatedPaper = await papersService.addCollaborators(paper._id, ids);
      setPaper(updatedPaper);
      success('Collaborators added successfully');
      setIsCollaboratorModalOpen(false);
    } catch (err) {
      error(err.response?.data?.message || 'Failed to add collaborators');
    } finally {
      setSubmitting(false);
    }
  };

  const filteredCollaboratorUsers = collaboratorUsers.filter(u => {
    // Exclude current owner
    if (String(u._id) === String(paper?.ownerId?._id || paper?.ownerId)) return false;
    // Exclude existing collaborators
    const existingIds = (paper?.collaborators || []).map(c => String(c._id || c));
    if (existingIds.includes(String(u._id))) return false;
    // Filter by search
    const term = collaboratorSearchTerm.toLowerCase();
    return u.name.toLowerCase().includes(term) || u.email.toLowerCase().includes(term);
  });

  useEffect(() => {
    const fetchData = async () => {
      try {
        const data = await papersService.getPaperById(id);
        setPaper(data);

        try {
          const reviewsData = await papersService.getPaperReviews(id);
          setReviews(Array.isArray(reviewsData) ? reviewsData : []);
        } catch (err) {
          setReviews([]);
        }
        if (isAdmin) {
          try {
            const usersData = await adminService.getUsers();
            setUsers((Array.isArray(usersData) ? usersData : usersData.users || []).filter((u) => u.role !== 'admin'));
          } catch (err) {
            console.error('Failed to load users for assignment', err);
          }
        }
      } catch (err) {
        error('Failed to load paper details');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [id, error, isAdmin]);

  const handleOpenModal = () => {
    setSelectedReviewer('');
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedReviewer('');
  };

  const handleAssign = async () => {
    if (!selectedReviewer) {
      error('Please select a reviewer');
      return;
    }

    setSubmitting(true);

    try {
      await adminService.assignPaper(paper._id, {
        reviewerId: selectedReviewer,
      });
      success('Reviewer assigned successfully!');

      // Refresh paper data
      const updatedPaper = await papersService.getPaperById(id);
      setPaper(updatedPaper);

      handleCloseModal();
    } catch (err) {
      error(err.response?.data?.message || 'Failed to assign reviewer');
    } finally {
      setSubmitting(false);
    }
  };

  const getAvailableReviewers = () => {
    if (!paper) return [];

    const ownerId = typeof paper.ownerId === 'object' ? paper.ownerId._id : paper.ownerId;
    const collaboratorIds = (paper.collaborators || []).map(c => typeof c === 'object' ? c._id : c);
    const assignedIds = (paper.assignedReviewers || []).map(r => typeof r === 'object' ? r._id : r);

    return users.filter(user => {
      // Filter out admins (already done in fetch but good to doublcheck)
      if (user.role === 'admin') return false;

      // Filter out owner
      if (String(user._id) === String(ownerId)) return false;

      // Filter out collaborators
      if (collaboratorIds.some(id => String(id) === String(user._id))) return false;

      // Filter out already assigned reviewers
      if (assignedIds.some(id => String(id) === String(user._id))) return false;

      return true;
    });
  };

  const getPdfUrl = (url) => {
    if (!url) return '';
    if (url.startsWith('http')) return url;
    const baseUrl = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/api$/, '');
    return `${baseUrl}${url}`;
  };

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this paper?')) return;

    try {
      await papersService.deletePaper(id);
      success('Paper deleted successfully');
      navigate('/dashboard');
    } catch (err) {
      error('Failed to delete paper');
    }
  };

  const getOwnerName = () => {
    if (typeof paper.ownerId === 'object' && paper.ownerId?.name) {
      return paper.ownerId.name;
    }
    return 'Unknown';
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const canDelete = () => {
    if (isAdmin) return true;
    const userId = user?.id || user?._id;
    const paperOwnerId = paper.ownerId?._id || paper.ownerId;
    return userId && paperOwnerId && String(userId) === String(paperOwnerId);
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
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8 mb-6">
          <div className="mb-6">
            <div className="flex items-center gap-3 mb-4">
              <FileText className="w-6 h-6 text-gray-600" />
              <h1 className="text-3xl font-bold text-gray-900">{paper.title}</h1>
              <span className="bg-gray-100 text-gray-800 text-xs px-2 py-1 rounded-full font-medium ml-2 self-center">v{paper.version || 1}</span>
            </div>

            <div className="mb-6">
              {isAdmin ? (
                <div className="flex items-center gap-3">
                  <span className="text-sm font-medium text-gray-700">Status:</span>
                  <select
                    value={paper.status || 'submitted'}
                    onChange={async (e) => {
                      try {
                        const newStatus = e.target.value;
                        await adminService.updatePaperStatus(paper._id, newStatus);
                        success(`Status updated to ${newStatus.replace('_', ' ')}`);

                        // Update local state
                        setPaper(prev => ({ ...prev, status: newStatus }));

                        // If status became reviewed, we need a full refresh to potentially show the new reviewer (admin)
                        if (newStatus === 'reviewed') {
                          const updatedPaperFull = await papersService.getPaperById(id);
                          setPaper(updatedPaperFull);
                        }
                      } catch (err) {
                        error('Failed to update status');
                      }
                    }}
                    className={`text-xs font-medium rounded-full px-3 py-1.5 border-none cursor-pointer focus:ring-2 focus:ring-offset-1 focus:ring-indigo-500 outline-none appearance-none pr-8 relative bg-no-repeat bg-[right_0.5rem_center] bg-[length:1em_1em]
                      ${paper.status === 'accepted' ? 'bg-green-100 text-green-800' :
                        paper.status === 'rejected' ? 'bg-red-100 text-red-800' :
                          paper.status === 'reviewed' ? 'bg-purple-100 text-purple-800' :
                            paper.status === 'under_review' ? 'bg-yellow-100 text-yellow-800' :
                              'bg-gray-100 text-gray-800'}`}
                    style={{ backgroundImage: `url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%236b7280' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='M6 8l4 4 4-4'/%3e%3c/svg%3e")` }}
                  >
                    <option value="submitted">SUBMITTED</option>
                    <option value="under_review">UNDER REVIEW</option>
                    <option value="reviewed">REVIEWED</option>
                    <option value="accepted">ACCEPTED</option>
                    <option value="rejected">REJECTED</option>
                  </select>
                </div>
              ) : (
                paper.status && <StatusBadge status={paper.status} />
              )}
            </div>

            {user && (canDelete() || isAdmin || canUploadVersion) && (
              <div className="flex flex-wrap gap-2 pt-4 border-t border-gray-100">
                {isAdmin && (
                  <button
                    onClick={handleOpenModal}
                    className="px-4 py-2 bg-gray-900 text-white rounded-lg hover:bg-gray-800 transition-colors flex items-center gap-2"
                  >
                    <UserPlus className="w-4 h-4" />
                    Assign Reviewer
                  </button>
                )}
                {/* Owner: Add Collaborators */}
                {user && !isAdmin && String(user.id || user._id) === String(paper.ownerId?._id || paper.ownerId) && (
                  <button
                    onClick={handleOpenCollaboratorModal}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
                  >
                    <Users className="w-4 h-4" />
                    Manage Collaborators
                  </button>
                )}

                {canUploadVersion && (
                  <>
                    <input
                      type="file"
                      ref={fileInputRef}
                      className="hidden"
                      accept="application/pdf"
                      onChange={handleVersionUpload}
                    />
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors flex items-center gap-2"
                    >
                      <Upload className="w-4 h-4" />
                      Update PDF
                    </button>
                  </>
                )}

                {canDelete() && (
                  <button
                    onClick={handleDelete}
                    className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors flex items-center gap-2"
                  >
                    <Trash2 className="w-4 h-4" />
                    Delete
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center gap-6 text-sm text-gray-600 mb-6 pb-6 border-b border-gray-200">
            <div className="flex items-center gap-2">
              <User className="w-4 h-4" />
              <span>
                Owner: {(() => {
                  const ownerName = getOwnerName();
                  const isMe = user && paper.ownerId && String(user.id) === String(paper.ownerId._id || paper.ownerId);
                  return isMe ? (
                    <span className="bg-blue-100 text-blue-800 px-1.5 py-0.5 rounded font-medium">{ownerName}</span>
                  ) : ownerName;
                })()}
              </span>
            </div>
            {paper.collaborators?.length > 0 && (
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4" />
                <span>
                  Collaborators: {paper.collaborators.map((c, idx) => {
                    const name = c.name || c;
                    const isMe = user && String(user.id) === String(c._id || c);
                    return (
                      <span key={idx}>
                        {isMe ? (
                          <span className="bg-blue-100 text-blue-800 px-1.5 py-0.5 rounded font-medium">{name}</span>
                        ) : name}
                        {idx < paper.collaborators.length - 1 && ', '}
                      </span>
                    );
                  })}
                </span>
              </div>
            )}
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4" />
              <span>{formatDate(paper.uploadedAt || paper.createdAt)}</span>
            </div>
          </div>

          <div className="mb-8">
            <h2 className="text-lg font-semibold text-gray-900 mb-3">Abstract</h2>
            <p className="text-gray-700 leading-relaxed">{paper.abstract}</p>
          </div>

          {isAdmin && (
            <div className="mb-8">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-lg font-semibold text-gray-900">Assigned Reviewers</h2>
                <span className="text-sm font-medium text-gray-500 bg-gray-100 px-3 py-1 rounded-full">
                  {reviews.filter(r => paper.assignedReviewers?.some(ar => String(ar._id || ar) === String(r.reviewerId._id || r.reviewerId))).length} / {paper.assignedReviewers?.length || 0} Reviewed
                </span>
              </div>
              {paper.assignedReviewers && paper.assignedReviewers.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                  {paper.assignedReviewers.map((reviewer) => {
                    const reviewerId = typeof reviewer === 'object' ? reviewer._id : reviewer;
                    const reviewerDetails = typeof reviewer === 'object' ? reviewer : users.find(u => u._id === reviewerId);
                    const isReviewed = reviews.some(r => String(r.reviewerId._id || r.reviewerId) === String(reviewerId));
                    return (
                      <div key={reviewerId} className="flex flex-col gap-2 p-3 bg-gray-50 rounded-lg border border-gray-100">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-medium text-sm">
                            {reviewerDetails ? reviewerDetails.name.charAt(0).toUpperCase() : 'U'}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-gray-900 truncate">
                              {reviewerDetails ? reviewerDetails.name : 'Unknown'}
                            </p>
                            {reviewerDetails && reviewerDetails.email && (
                              <p className="text-xs text-gray-500 truncate">{reviewerDetails.email}</p>
                            )}
                          </div>
                        </div>
                        <div className={`text-xs font-medium px-2 py-1 rounded w-fit self-end ${isReviewed ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>
                          {isReviewed ? 'Review Submitted' : 'Pending Review'}
                        </div>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <p className="text-gray-500 italic text-sm">No reviewers assigned yet.</p>
              )}
            </div>
          )}

          {paper.pdfUrl && (
            <div className="mb-8">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-gray-900">Paper Document</h2>
                <a
                  href={getPdfUrl(paper.pdfUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors flex items-center gap-2 text-sm font-medium"
                >
                  <Download className="w-4 h-4" />
                  Download PDF
                </a>
              </div>

              <div className="w-full h-[800px] bg-gray-100 rounded-xl border border-gray-200 overflow-hidden">
                <iframe
                  src={getPdfUrl(paper.pdfUrl)}
                  className="w-full h-full"
                  title="Paper Preview"
                />
              </div>
            </div>
          )}

          {canSeeVersions && paper.versions && paper.versions.length > 0 && (
            <div className="mb-8 border-t border-gray-200 pt-8">
              <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <History className="w-5 h-5 text-gray-600" />
                Version History
              </h2>
              <div className="space-y-3">
                {paper.versions.slice().reverse().map((ver, idx) => (
                  <div key={idx} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-100">
                    <div className="flex items-center gap-3">
                      <span className="bg-gray-200 text-gray-700 text-xs px-2 py-1 rounded font-medium">v{ver.version}</span>
                      <span className="text-sm text-gray-600">{formatDate(ver.uploadedAt)}</span>
                    </div>
                    <a
                      href={getPdfUrl(ver.pdfUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:text-blue-800 text-sm font-medium flex items-center gap-1"
                    >
                      <Download className="w-4 h-4" />
                      Download
                    </a>
                  </div>
                ))}
              </div>
            </div>
          )}

          {reviews.length > 0 && (
            <div>
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Reviews</h2>
              <div className="space-y-4">
                {reviews.map((review) => (
                  <div key={review._id} className="border border-gray-200 rounded-lg p-6">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <User className="w-4 h-4 text-gray-600" />
                        <span className="font-medium text-gray-900">
                          {typeof review.reviewerId === 'object'
                            ? review.reviewerId.name
                            : 'Reviewer'}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 text-yellow-600">
                        <Star className="w-4 h-4 fill-current" />
                        <span className="font-medium">{review.rating}/5</span>
                      </div>
                    </div>
                    <p className="text-gray-700 leading-relaxed">{review.comments}</p>
                    <p className="text-xs text-gray-500 mt-3">
                      {formatDate(review.createdAt)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        title="Assign Reviewer"
      >
        <div className="space-y-4">
          <div className="bg-gray-50 p-4 rounded-lg">
            <h3 className="font-medium text-gray-900 mb-1">{paper.title}</h3>
            <p className="text-sm text-gray-600 line-clamp-2">{paper.abstract}</p>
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
              {getAvailableReviewers().map((user) => (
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
      </Modal>

      <Modal
        isOpen={isCollaboratorModalOpen}
        onClose={() => setIsCollaboratorModalOpen(false)}
        title="Add Collaborators"
      >
        <div className="space-y-4">
          <div>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Search className="h-4 w-4 text-gray-400" />
              </div>
              <input
                type="text"
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Search name or email..."
                value={collaboratorSearchTerm}
                onChange={(e) => setCollaboratorSearchTerm(e.target.value)}
              />
            </div>
          </div>

          <div className="max-h-60 overflow-y-auto border border-gray-200 rounded-lg divide-y divide-gray-100">
            {filteredCollaboratorUsers.length > 0 ? (
              filteredCollaboratorUsers.map(u => {
                const isSelected = selectedNewCollaborators.some(s => s._id === u._id);
                return (
                  <button
                    key={u._id}
                    className={`w-full px-4 py-3 flex items-center justify-between hover:bg-gray-50 transition-colors ${isSelected ? 'bg-blue-50' : ''}`}
                    onClick={() => {
                      if (isSelected) {
                        setSelectedNewCollaborators(prev => prev.filter(s => s._id !== u._id));
                      } else {
                        setSelectedNewCollaborators(prev => [...prev, u]);
                      }
                    }}
                  >
                    <div className="text-left">
                      <div className="font-medium text-gray-900">{u.name}</div>
                      <div className="text-sm text-gray-500">{u.email}</div>
                    </div>
                    <div className={`w-6 h-6 rounded-full flex items-center justify-center ${isSelected ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-400'}`}>
                      {isSelected ? <UserCheck className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                    </div>
                  </button>
                );
              })
            ) : (
              <div className="p-4 text-center text-gray-500 text-sm">
                {collaboratorSearchTerm ? 'No users found' : 'Type to search users'}
              </div>
            )}
          </div>

          {selectedNewCollaborators.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {selectedNewCollaborators.map(u => (
                <span key={u._id} className="inline-flex items-center px-2 py-1 rounded-md text-xs font-medium bg-blue-100 text-blue-700">
                  {u.name}
                  <X className="w-3 h-3 ml-1 cursor-pointer" onClick={() => setSelectedNewCollaborators(prev => prev.filter(s => s._id !== u._id))} />
                </span>
              ))}
            </div>
          )}

          <div className="flex gap-3 pt-4">
            <button
              onClick={handleAddCollaborators}
              disabled={submitting || selectedNewCollaborators.length === 0}
              className="flex-1 py-2.5 bg-gray-900 text-white rounded-lg font-medium hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {submitting ? 'Adding...' : `Add ${selectedNewCollaborators.length > 0 ? selectedNewCollaborators.length : ''} Collaborator${selectedNewCollaborators.length !== 1 ? 's' : ''}`}
            </button>
            <button
              onClick={() => setIsCollaboratorModalOpen(false)}
              className="px-6 py-2.5 border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      </Modal>
    </div >
  );
};

export default PaperDetailsPage;
