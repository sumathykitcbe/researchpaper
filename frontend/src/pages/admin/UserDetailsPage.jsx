import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { adminService } from '../../services/admin';
import { papersService } from '../../services/papers';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import Loading from '../../components/Loading';
import EmptyState from '../../components/EmptyState';
import { User, Mail, Shield, Building, Calendar, ArrowLeft, FileText, Trash2 } from 'lucide-react';

const UserDetailsPage = () => {
    const { userId } = useParams();
    const navigate = useNavigate();
    const { user: currentUser } = useAuth();
    const { error, success } = useToast();

    const [user, setUser] = useState(null);
    const [papers, setPapers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isDeleting, setIsDeleting] = useState(false);

    useEffect(() => {
        fetchData();
    }, [userId]);

    const fetchData = async () => {
        try {
            const [usersData, papersData] = await Promise.all([
                adminService.getUsers(),
                papersService.getAllPapers(),
            ]);

            const usersList = Array.isArray(usersData) ? usersData : usersData.users || [];
            const foundUser = usersList.find(u => u._id === userId);

            if (foundUser) {
                setUser(foundUser);
                const userPapers = (Array.isArray(papersData) ? papersData : []).filter(paper => {
                    const ownerId = typeof paper.ownerId === 'object' ? paper.ownerId._id : paper.ownerId;
                    return String(ownerId) === String(userId);
                });
                setPapers(userPapers);
            } else {
                error('User not found');
                navigate('/admin/users');
            }
        } catch (err) {
            error('Failed to load user details');
        } finally {
            setLoading(false);
        }
    };

    const handleDeleteUser = async () => {
        if (!window.confirm('Are you sure you want to delete this user? This action cannot be undone and will delete all their papers.')) {
            return;
        }

        setIsDeleting(true);
        try {
            await adminService.deleteUser(userId);
            success('User deleted successfully');
            navigate('/admin/users');
        } catch (err) {
            error(err.response?.data?.msg || 'Failed to delete user');
        } finally {
            setIsDeleting(false);
        }
    };

    if (loading) return <Loading />;
    if (!user) return null;

    return (
        <div className="min-h-screen bg-gray-50">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
                <div className="flex justify-between items-center mb-6">
                    <button
                        onClick={() => navigate('/admin/users')}
                        className="flex items-center text-gray-600 hover:text-gray-900 transition-colors"
                    >
                        <ArrowLeft className="w-5 h-5 mr-2" />
                        Back to Users
                    </button>

                    {currentUser && currentUser._id !== user._id && (
                        <button
                            onClick={handleDeleteUser}
                            disabled={isDeleting}
                            className="flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:opacity-50"
                        >
                            <Trash2 className="w-4 h-4 mr-2" />
                            {isDeleting ? 'Deleting...' : 'Delete User'}
                        </button>
                    )}
                </div>

                <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden mb-8">
                    <div className="bg-gray-50 px-6 py-4 border-b border-gray-200">
                        <h2 className="text-lg font-medium text-gray-900 flex items-center">
                            <User className="w-5 h-5 mr-2 text-gray-500" />
                            User Profile
                        </h2>
                    </div>
                    <div className="p-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                                <h1 className="text-2xl font-bold text-gray-900 mb-1">{user.name}</h1>
                                <div className="flex items-center text-gray-600 mb-4">
                                    <Mail className="w-4 h-4 mr-2" />
                                    {user.email}
                                </div>
                                <div className="flex flex-wrap gap-2">
                                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium ${user.role === 'admin' ? 'bg-red-100 text-red-800' : 'bg-blue-100 text-blue-800'
                                        }`}>
                                        {user.role === 'admin' && <Shield className="w-3 h-3" />}
                                        {user.role.toUpperCase()}
                                    </span>
                                </div>
                            </div>
                            <div className="space-y-4">
                                <div className="flex items-center text-gray-700">
                                    <Building className="w-5 h-5 mr-3 text-gray-400" />
                                    <div>
                                        <p className="text-xs text-gray-500 uppercase">Department</p>
                                        <p className="font-medium">{user.department || 'Not specified'}</p>
                                    </div>
                                </div>
                                <div className="flex items-center text-gray-700">
                                    <Building className="w-5 h-5 mr-3 text-gray-400" />
                                    <div>
                                        <p className="text-xs text-gray-500 uppercase">Institution</p>
                                        <p className="font-medium">{user.institution || 'Not specified'}</p>
                                    </div>
                                </div>
                                <div className="flex items-center text-gray-700">
                                    <Calendar className="w-5 h-5 mr-3 text-gray-400" />
                                    <div>
                                        <p className="text-xs text-gray-500 uppercase">Joined</p>
                                        <p className="font-medium">{new Date(user.createdAt).toLocaleDateString()}</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="mb-6">
                    <h2 className="text-xl font-bold text-gray-900 flex items-center">
                        <FileText className="w-6 h-6 mr-2 text-blue-600" />
                        Uploaded Papers ({papers.length})
                    </h2>
                </div>

                {papers.length === 0 ? (
                    <div className="bg-white rounded-lg border border-gray-200 p-12">
                        <EmptyState icon={FileText} title="No papers uploaded" description="This user hasn't uploaded any research papers yet." />
                    </div>
                ) : (
                    <div className="space-y-4">
                        {papers.map((paper) => (
                            <div key={paper._id} className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow">
                                <div className="flex justify-between items-start">
                                    <div>
                                        <h3 className="text-lg font-medium text-gray-900 mb-2">{paper.title}</h3>
                                        <p className="text-gray-600 line-clamp-2 mb-4">{paper.abstract}</p>
                                        <div className="flex items-center gap-4 text-sm text-gray-500">
                                            <span>Uploaded: {new Date(paper.createdAt).toLocaleDateString()}</span>
                                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${paper.status === 'approved' ? 'bg-green-100 text-green-800' :
                                                paper.status === 'rejected' ? 'bg-red-100 text-red-800' :
                                                    'bg-yellow-100 text-yellow-800'
                                                }`}>
                                                {paper.status.charAt(0).toUpperCase() + paper.status.slice(1).replace('_', ' ')}
                                            </span>
                                        </div>
                                    </div>
                                    <button
                                        onClick={() => navigate(`/papers/${paper._id}`)}
                                        className="text-blue-600 hover:text-blue-800 text-sm font-medium"
                                    >
                                        View Paper
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default UserDetailsPage;
