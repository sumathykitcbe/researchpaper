import { Link } from 'react-router-dom';
import { Users, FileText, ChevronRight } from 'lucide-react';

const AdminDashboard = () => {
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Admin Dashboard</h1>
          <p className="text-gray-600">Manage users, papers, and reviewer assignments</p>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          <Link
            to="/admin/users"
            className="bg-white rounded-lg shadow-sm border border-gray-200 p-8 hover:shadow-md hover:border-gray-300 transition-all"
          >
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mb-4">
              <Users className="w-6 h-6 text-blue-600" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Manage Users</h3>
            <p className="text-sm text-gray-600">
              View and manage all registered users in the system
            </p>
          </Link>

          <Link
            to="/admin/papers"
            className="bg-white rounded-lg shadow-sm border border-gray-200 p-8 hover:shadow-md hover:border-gray-300 transition-all"
          >
            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mb-4">
              <FileText className="w-6 h-6 text-green-600" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Manage Papers</h3>
            <p className="text-sm text-gray-600">
              View and manage all submitted research papers
            </p>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
