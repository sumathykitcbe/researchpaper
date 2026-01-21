import { Link } from 'react-router-dom';
import { FileText, User, Calendar } from 'lucide-react';
import StatusBadge from './StatusBadge';

const PaperCard = ({ paper }) => {
  const getOwnerName = () => {
    if (typeof paper.ownerId === 'object' && paper.ownerId?.name) {
      return paper.ownerId.name;
    }
    return 'Unknown';
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  return (
    <Link
      to={`/papers/${paper._id}`}
      className="block bg-white border border-gray-200 rounded-lg p-6 hover:shadow-md hover:border-gray-300 transition-all"
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <FileText className="w-5 h-5 text-gray-600" />
          <h3 className="text-lg font-semibold text-gray-900 line-clamp-1">{paper.title}</h3>
        </div>
        {paper.status && <StatusBadge status={paper.status} />}
      </div>

      <p className="text-sm text-gray-600 mb-4 line-clamp-2">{paper.abstract}</p>

      <div className="flex items-center justify-between text-xs text-gray-500">
        <div className="flex items-center gap-1">
          <User className="w-3.5 h-3.5" />
          <span>{getOwnerName()}</span>
        </div>
        <div className="flex items-center gap-1">
          <Calendar className="w-3.5 h-3.5" />
          <span>{formatDate(paper.uploadedAt || paper.createdAt)}</span>
        </div>
      </div>
    </Link>
  );
};

export default PaperCard;
