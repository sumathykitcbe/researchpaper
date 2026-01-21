import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { authService } from '../services/auth';
import { useToast } from '../context/ToastContext';
import Modal from '../components/Modal';
import { User, Mail, Building, Briefcase, Calendar, Shield, Activity, FileText, CheckCircle, Award, Star, Edit } from 'lucide-react';

const ProfilePage = () => {
    const { user, updateUser } = useAuth();
    const { success, error } = useToast();
    const [stats, setStats] = useState({
        uploadedCount: 0,
        reviewedCount: 0,
        selectedCount: 0,
        reviewsGivenCount: 0
    });

    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [formData, setFormData] = useState({
        name: '',
        password: '',
        confirmPassword: '',
        currentPassword: ''
    });
    const [file, setFile] = useState(null);
    const [removeImage, setRemoveImage] = useState(false);

    useEffect(() => {
        const fetchStats = async () => {
            try {
                const data = await authService.getProfileStats();
                setStats(data);
            } catch (err) {
                console.error('Failed to load profile stats');
            }
        };

        if (user) {
            fetchStats();
            setFormData(prev => ({ ...prev, name: user.name }));
        }
    }, [user]);

    const getImageUrl = (url) => {
        if (!url) return '';
        if (url.startsWith('http')) return url;
        const baseUrl = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/api$/, '');
        return `${baseUrl}${url}`;
    };

    const handleUpdateProfile = async (e) => {
        e.preventDefault();

        if (formData.password && formData.password !== formData.confirmPassword) {
            error("Passwords don't match");
            return;
        }

        setIsSubmitting(true);
        try {
            const data = new FormData();
            data.append('name', formData.name);
            if (formData.password) {
                data.append('password', formData.password);
                data.append('currentPassword', formData.currentPassword);
            }
            if (file) {
                data.append('profileImage', file);
            } else if (removeImage) {
                data.append('removeProfileImage', 'true');
            }

            const updatedUser = await authService.updateProfile(data);
            updateUser(updatedUser);
            success('Profile updated successfully');
            setIsEditModalOpen(false);
            setFormData(prev => ({ ...prev, password: '', confirmPassword: '', currentPassword: '' }));
            setFile(null);
            setRemoveImage(false);
        } catch (err) {
            error(err.response?.data?.msg || 'Failed to update profile');
        } finally {
            setIsSubmitting(false);
        }
    };

    if (!user) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900"></div>
            </div>
        );
    }

    const formatDate = (dateString) => {
        return new Date(dateString).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    };

    return (
        <div className="min-h-screen bg-gray-50 py-12">
            <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
                    {/* Header Background */}
                    <div className="h-32 bg-gradient-to-r from-gray-600 to-gray-700"></div>

                    <div className="px-8 pb-8">
                        {/* Avatar & Name Section */}
                        <div className="relative -mt-16 mb-8 flex flex-col items-center">
                            <div className="relative">
                                <div className="w-32 h-32 bg-white rounded-full p-1 shadow-lg">
                                    <div className="w-full h-full bg-gray-100 rounded-full flex items-center justify-center overflow-hidden">
                                        {user.profileImage ? (
                                            <img
                                                src={getImageUrl(user.profileImage)}
                                                alt={user.name}
                                                className="w-full h-full object-cover"
                                            />
                                        ) : (
                                            <User className="w-16 h-16 text-gray-400" />
                                        )}
                                    </div>
                                </div>
                                <button
                                    onClick={() => setIsEditModalOpen(true)}
                                    className="absolute bottom-0 right-0 bg-blue-600 text-white p-2 rounded-full shadow-lg hover:bg-blue-700 transition-colors"
                                    title="Edit Profile"
                                >
                                    <Edit className="w-4 h-4" />
                                </button>
                            </div>

                            <h1 className="mt-4 text-3xl font-bold text-gray-900">{user.name}</h1>
                            <p className="text-gray-500 font-medium capitalize">{user.role}</p>
                        </div>

                        {/* Details Grid */}
                        <div className="grid gap-6">
                            <div className="bg-gray-50 rounded-xl p-6 border border-gray-100">
                                <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                                    <Activity className="w-5 h-5 text-blue-600" />
                                    Activity Statistics
                                </h2>
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                    <div className="bg-white p-4 rounded-lg border border-gray-200 text-center">
                                        <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center mx-auto mb-2">
                                            <FileText className="w-4 h-4" />
                                        </div>
                                        <div className="text-2xl font-bold text-gray-900">{stats.uploadedCount}</div>
                                        <div className="text-xs text-gray-500 font-medium uppercase tracking-wide">Uploaded</div>
                                    </div>
                                    <div className="bg-white p-4 rounded-lg border border-gray-200 text-center">
                                        <div className="w-8 h-8 rounded-full bg-yellow-100 text-yellow-600 flex items-center justify-center mx-auto mb-2">
                                            <CheckCircle className="w-4 h-4" />
                                        </div>
                                        <div className="text-2xl font-bold text-gray-900">{stats.reviewedCount}</div>
                                        <div className="text-xs text-gray-500 font-medium uppercase tracking-wide">Reviewed</div>
                                    </div>
                                    <div className="bg-white p-4 rounded-lg border border-gray-200 text-center">
                                        <div className="w-8 h-8 rounded-full bg-green-100 text-green-600 flex items-center justify-center mx-auto mb-2">
                                            <Award className="w-4 h-4" />
                                        </div>
                                        <div className="text-2xl font-bold text-gray-900">{stats.selectedCount}</div>
                                        <div className="text-xs text-gray-500 font-medium uppercase tracking-wide">Selected</div>
                                    </div>
                                    <div className="bg-white p-4 rounded-lg border border-gray-200 text-center">
                                        <div className="w-8 h-8 rounded-full bg-purple-100 text-purple-600 flex items-center justify-center mx-auto mb-2">
                                            <Star className="w-4 h-4" />
                                        </div>
                                        <div className="text-2xl font-bold text-gray-900">{stats.reviewsGivenCount}</div>
                                        <div className="text-xs text-gray-500 font-medium uppercase tracking-wide">Reviews Given</div>
                                    </div>
                                </div>
                            </div>

                            <div className="bg-gray-50 rounded-xl p-6 border border-gray-100">
                                <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                                    <User className="w-5 h-5 text-blue-600" />
                                    Personal Information
                                </h2>
                                <div className="grid md:grid-cols-2 gap-6">
                                    <div>
                                        <label className="text-sm font-medium text-gray-500 block mb-1">Email Address</label>
                                        <div className="flex items-center gap-2 text-gray-900">
                                            <Mail className="w-4 h-4 text-gray-400" />
                                            {user.email}
                                        </div>
                                    </div>
                                    <div>
                                        <label className="text-sm font-medium text-gray-500 block mb-1">Member Since</label>
                                        <div className="flex items-center gap-2 text-gray-900">
                                            <Calendar className="w-4 h-4 text-gray-400" />
                                            {user.createdAt ? formatDate(user.createdAt) : 'N/A'}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="bg-gray-50 rounded-xl p-6 border border-gray-100">
                                <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                                    <Building className="w-5 h-5 text-blue-600" />
                                    Academic Details
                                </h2>
                                <div className="grid md:grid-cols-2 gap-6">
                                    <div>
                                        <label className="text-sm font-medium text-gray-500 block mb-1">Institution</label>
                                        <div className="flex items-center gap-2 text-gray-900">
                                            <Building className="w-4 h-4 text-gray-400" />
                                            {user.institution || 'Not specified'}
                                        </div>
                                    </div>
                                    <div>
                                        <label className="text-sm font-medium text-gray-500 block mb-1">Department</label>
                                        <div className="flex items-center gap-2 text-gray-900">
                                            <Briefcase className="w-4 h-4 text-gray-400" />
                                            {user.department || 'Not specified'}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="bg-gray-50 rounded-xl p-6 border border-gray-100">
                                <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                                    <Shield className="w-5 h-5 text-blue-600" />
                                    Account Status
                                </h2>
                                <div className="flex items-center gap-4">
                                    <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium capitalize
                    ${user.role === 'admin' ? 'bg-purple-100 text-purple-800' :
                                            user.role === 'reviewer' ? 'bg-green-100 text-green-800' :
                                                'bg-blue-100 text-blue-800'}`}>
                                        {user.role} Account
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <Modal
                isOpen={isEditModalOpen}
                onClose={() => setIsEditModalOpen(false)}
                title="Edit Profile"
            >
                <form onSubmit={handleUpdateProfile} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Profile Image</label>
                        <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-full overflow-hidden bg-gray-100 border border-gray-200 flex items-center justify-center">
                                {file ? (
                                    <img src={URL.createObjectURL(file)} alt="Preview" className="w-full h-full object-cover" />
                                ) : (user.profileImage && !removeImage) ? (
                                    <img src={getImageUrl(user.profileImage)} alt="Current" className="w-full h-full object-cover" />
                                ) : (
                                    <User className="w-6 h-6 text-gray-400" />
                                )}
                            </div>
                            <div className="flex-1">
                                <input
                                    type="file"
                                    accept="image/*"
                                    onChange={(e) => {
                                        if (e.target.files[0]) {
                                            setFile(e.target.files[0]);
                                            setRemoveImage(false);
                                        }
                                    }}
                                    className="block w-full text-sm text-gray-500
                                    file:mr-4 file:py-2 file:px-4
                                    file:rounded-full file:border-0
                                    file:text-sm file:font-semibold
                                    file:bg-blue-50 file:text-blue-700
                                    hover:file:bg-blue-100"
                                />
                                {(user.profileImage || file) && !removeImage && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setFile(null);
                                            setRemoveImage(true);
                                        }}
                                        className="mt-2 text-xs text-red-600 hover:text-red-800 font-medium"
                                    >
                                        Remove Photo
                                    </button>
                                )}
                                {removeImage && (
                                    <button
                                        type="button"
                                        onClick={() => setRemoveImage(false)}
                                        className="mt-2 text-xs text-blue-600 hover:text-blue-800 font-medium"
                                    >
                                        Undo Remove
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                        <input
                            type="text"
                            required
                            value={formData.name}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                    </div>

                    <div className="pt-2 border-t border-gray-100">
                        <h4 className="text-sm font-medium text-gray-900 mb-3">Change Password</h4>
                        <div className="space-y-3">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Current Password <span className="text-gray-400 font-normal">(required for password change)</span>
                                </label>
                                <input
                                    type="password"
                                    value={formData.currentPassword}
                                    onChange={(e) => setFormData({ ...formData, currentPassword: e.target.value })}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    New Password
                                </label>
                                <input
                                    type="password"
                                    value={formData.password}
                                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                    placeholder="Min. 6 characters"
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Confirm New Password</label>
                                <input
                                    type="password"
                                    value={formData.confirmPassword}
                                    onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                                    placeholder="Retype new password"
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                />
                            </div>
                        </div>
                    </div>

                    <div className="flex gap-3 pt-4">
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="flex-1 py-2.5 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50 transition-colors"
                        >
                            {isSubmitting ? 'Saving...' : 'Save Changes'}
                        </button>
                        <button
                            type="button"
                            onClick={() => setIsEditModalOpen(false)}
                            className="px-6 py-2.5 border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50 transition-colors"
                        >
                            Cancel
                        </button>
                    </div>
                </form>
            </Modal>
        </div>
    );
};

export default ProfilePage;
