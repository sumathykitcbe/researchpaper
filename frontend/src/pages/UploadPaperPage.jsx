import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { papersService } from '../services/papers';
import { authService } from '../services/auth';
import { useToast } from '../context/ToastContext';
import { Upload, FileText, Users, X, Plus, Search } from 'lucide-react';

const UploadPaperPage = () => {
  const [formData, setFormData] = useState({
    title: '',
    abstract: '',
  });
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [users, setUsers] = useState([]);
  const [selectedCollaborators, setSelectedCollaborators] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  const { success, error } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const data = await authService.getAllUsers();
        setUsers(data);
      } catch (err) {
        console.error('Failed to fetch users');
      }
    };
    fetchUsers();
  }, []);

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile && selectedFile.type === 'application/pdf') {
      setFile(selectedFile);
    } else {
      error('Please select a valid PDF file');
      e.target.value = '';
    }
  };

  const toggleCollaborator = (user) => {
    if (selectedCollaborators.find(c => c._id === user._id)) {
      setSelectedCollaborators(prev => prev.filter(c => c._id !== user._id));
    } else {
      setSelectedCollaborators(prev => [...prev, user]);
    }
    setSearchTerm('');
    // setIsDropdownOpen(false); // keep open to add more? maybe close is better UX usually, but let's see.
  };

  const filteredUsers = users.filter(user =>
    !selectedCollaborators.find(c => c._id === user._id) &&
    (user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.email.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!file) {
      error('Please select a PDF file');
      return;
    }

    setLoading(true);

    try {
      const data = new FormData();
      data.append('title', formData.title);
      data.append('abstract', formData.abstract);
      data.append('paper', file);

      // Append individual collaborator IDs
      selectedCollaborators.forEach(user => {
        data.append('collaborators', user._id);
      });

      await papersService.uploadPaper(data);
      success('Paper uploaded successfully!');
      navigate('/my-papers');
    } catch (err) {
      error(err.response?.data?.message || 'Failed to upload paper');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 bg-gray-900 rounded-lg flex items-center justify-center">
              <Upload className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Upload Research Paper</h1>
              <p className="text-gray-600">Submit your paper for peer review</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Paper Title
              </label>
              <input
                type="text"
                required
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent outline-none transition-all"
                placeholder="Enter your paper title"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Abstract</label>
              <textarea
                required
                rows={6}
                value={formData.abstract}
                onChange={(e) => setFormData({ ...formData, abstract: e.target.value })}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent outline-none transition-all resize-none"
                placeholder="Provide a brief abstract of your research paper"
              />
            </div>

            {/* Collaborators Section */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Collaborators</label>
              <div className="relative">
                <div className="flex flex-wrap gap-2 mb-2">
                  {selectedCollaborators.map(user => (
                    <span key={user._id} className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-50 text-blue-700 border border-blue-100">
                      {user.name}
                      <button
                        type="button"
                        onClick={() => toggleCollaborator(user)}
                        className="ml-2 text-blue-400 hover:text-blue-600 focus:outline-none"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>

                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Search className="h-4 w-4 text-gray-400" />
                  </div>
                  <input
                    type="text"
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Search users to add as collaborators..."
                    value={searchTerm}
                    onChange={(e) => {
                      setSearchTerm(e.target.value);
                      setIsDropdownOpen(true);
                    }}
                    onFocus={() => setIsDropdownOpen(true)}
                  // onBlur={() => setTimeout(() => setIsDropdownOpen(false), 200)} // Delay to allow click
                  />
                  {isDropdownOpen && searchTerm && (
                    <div className="absolute z-10 w-full mt-1 bg-white shadow-lg rounded-md border border-gray-200 max-h-60 overflow-auto">
                      {filteredUsers.length > 0 ? (
                        filteredUsers.map(user => (
                          <button
                            key={user._id}
                            type="button"
                            onClick={() => {
                              toggleCollaborator(user);
                              setSearchTerm('');
                              setIsDropdownOpen(false);
                            }}
                            className="w-full text-left px-4 py-2 hover:bg-gray-50 flex items-center justify-between group"
                          >
                            <div>
                              <div className="font-medium text-gray-900">{user.name}</div>
                              <div className="text-xs text-gray-500">{user.email}</div>
                            </div>
                            <Plus className="w-4 h-4 text-gray-300 group-hover:text-blue-500" />
                          </button>
                        ))
                      ) : (
                        <div className="px-4 py-2 text-sm text-gray-500">No users found</div>
                      )}
                    </div>
                  )}
                </div>
                {isDropdownOpen && (
                  <div
                    className="fixed inset-0 z-0"
                    onClick={() => setIsDropdownOpen(false)}
                  ></div>
                )}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Upload PDF File
              </label>
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-gray-400 transition-colors">
                <FileText className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                <input
                  type="file"
                  accept=".pdf"
                  onChange={handleFileChange}
                  className="hidden"
                  id="pdf-upload"
                />
                <label
                  htmlFor="pdf-upload"
                  className="cursor-pointer text-sm text-gray-600 hover:text-gray-900"
                >
                  <span className="text-gray-900 font-medium">Click to upload</span> or drag and drop
                  <p className="text-xs text-gray-500 mt-1">PDF files only (max 10MB)</p>
                </label>
                {file && (
                  <p className="text-sm text-gray-900 font-medium mt-3">
                    Selected: {file.name}
                  </p>
                )}
              </div>
            </div>

            <div className="flex gap-3">
              <button
                type="submit"
                disabled={loading}
                className="flex-1 py-2.5 bg-gray-900 text-white rounded-lg font-medium hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {loading ? 'Uploading...' : 'Upload Paper'}
              </button>
              <button
                type="button"
                onClick={() => navigate('/dashboard')}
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

export default UploadPaperPage;
