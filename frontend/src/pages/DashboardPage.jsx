import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { papersService } from '../services/papers';
import { useToast } from '../context/ToastContext';
import { FileText, Upload, ClipboardList, CheckCircle } from 'lucide-react';

const DashboardPage = () => {
  const [stats, setStats] = useState({
    myPapers: 0,
    assignedPapers: 0,
    reviewedPapers: 0,
  });
  const [loading, setLoading] = useState(true);
  const { error } = useToast();

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const [myPapers, assignedPapers, reviewedPapers] = await Promise.all([
          papersService.getMyPapers(),
          papersService.getAssignedPapers(),
          papersService.getReviewedPapers(),
        ]);

        setStats({
          myPapers: Array.isArray(myPapers) ? myPapers.length : 0,
          assignedPapers: Array.isArray(assignedPapers) ? assignedPapers.length : 0,
          reviewedPapers: Array.isArray(reviewedPapers) ? reviewedPapers.length : 0,
        });
      } catch (err) {
        error('Failed to load dashboard data');
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, [error]);

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Dashboard</h1>
          <p className="text-gray-600">Welcome back! Here's your research activity overview.</p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-3">
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <FileText className="w-6 h-6 text-blue-600" />
              </div>
              <span className="text-3xl font-bold text-gray-900">
                {loading ? '-' : stats.myPapers}
              </span>
            </div>
            <h3 className="text-sm font-medium text-gray-600">My Papers</h3>
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-3">
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                <ClipboardList className="w-6 h-6 text-green-600" />
              </div>
              <span className="text-3xl font-bold text-gray-900">
                {loading ? '-' : stats.assignedPapers}
              </span>
            </div>
            <h3 className="text-sm font-medium text-gray-600">Papers to Review</h3>
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-3">
              <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                <CheckCircle className="w-6 h-6 text-purple-600" />
              </div>
              <span className="text-3xl font-bold text-gray-900">
                {loading ? '-' : stats.reviewedPapers}
              </span>
            </div>
            <h3 className="text-sm font-medium text-gray-600">Reviewed Papers</h3>
          </div>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          <Link
            to="/upload"
            className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 hover:shadow-md hover:border-gray-300 transition-all"
          >
            <div className="w-12 h-12 bg-gray-900 rounded-lg flex items-center justify-center mb-4">
              <Upload className="w-6 h-6 text-white" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Upload Paper</h3>
            <p className="text-sm text-gray-600">
              Submit a new research paper for peer review
            </p>
          </Link>

          <Link
            to="/my-papers"
            className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 hover:shadow-md hover:border-gray-300 transition-all"
          >
            <div className="w-12 h-12 bg-gray-900 rounded-lg flex items-center justify-center mb-4">
              <FileText className="w-6 h-6 text-white" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">My Papers</h3>
            <p className="text-sm text-gray-600">
              View and manage your submitted research papers
            </p>
          </Link>

          <Link
            to="/assigned-papers"
            className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 hover:shadow-md hover:border-gray-300 transition-all"
          >
            <div className="w-12 h-12 bg-gray-900 rounded-lg flex items-center justify-center mb-4">
              <ClipboardList className="w-6 h-6 text-white" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Assigned Papers</h3>
            <p className="text-sm text-gray-600">
              Review papers assigned to you by administrators
            </p>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;
