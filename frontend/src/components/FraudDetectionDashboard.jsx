/**
 * Fraud Detection Dashboard Component
 * Shows fraud alerts and suspicious activity for admin/faculty
 */
import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { AlertTriangle, RefreshCw, Download, Filter } from 'lucide-react';
import toast from 'react-hot-toast';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const FraudDetectionDashboard = ({ token, userRole }) => {
  const [fraudAlerts, setFraudAlerts] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [filters, setFilters] = useState({
    page: 1,
    limit: 20,
    classId: ''
  });
  const [pagination, setPagination] = useState({
    totalCount: 0,
    totalPages: 1,
    hasNextPage: false,
    hasPrevPage: false
  });

  // Only admins and faculty can view
  if (userRole !== 'Admin' && userRole !== 'Faculty') {
    return (
      <div className="p-6 bg-red-50 border border-red-200 rounded-lg">
        <p className="text-red-900 font-semibold">Unauthorized Access</p>
        <p className="text-red-700 text-sm">Only admins and faculty can view fraud alerts</p>
      </div>
    );
  }

  /**
   * Fetch fraud alerts
   */
  const fetchFraudAlerts = async (currentFilters = filters) => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      params.append('page', currentFilters.page);
      params.append('limit', currentFilters.limit);
      if (currentFilters.classId) {
        params.append('classId', currentFilters.classId);
      }

      const response = await axios.get(
        `${API_URL}/api/attendance/face/fraud-alerts?${params}`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      if (response.data.success) {
        setFraudAlerts(response.data.data);
        setPagination(response.data.meta.pagination);
      }
    } catch (error) {
      console.error('Error fetching fraud alerts:', error);
      toast.error('Failed to load fraud alerts');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchFraudAlerts();
  }, []);

  /**
   * Handle page change
   */
  const handlePageChange = (newPage) => {
    const newFilters = { ...filters, page: newPage };
    setFilters(newFilters);
    fetchFraudAlerts(newFilters);
  };

  /**
   * Export fraud report to Excel
   */
  const handleExportFraudReport = async () => {
    try {
      const response = await axios.post(
        `${API_URL}/api/reports/export/excel`,
        {
          classId: filters.classId,
          reportType: 'fraud'
        },
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      if (response.data.success) {
        const downloadUrl = response.data.data.downloadUrl;
        window.location.href = `${API_URL}${downloadUrl}`;
        toast.success('Fraud report downloaded');
      }
    } catch (error) {
      console.error('Error exporting report:', error);
      toast.error('Failed to export report');
    }
  };

  /**
   * Get confidence color
   */
  const getConfidenceColor = (confidence) => {
    if (confidence >= 0.8) return 'bg-red-100 text-red-800';
    if (confidence >= 0.6) return 'bg-orange-100 text-orange-800';
    return 'bg-yellow-100 text-yellow-800';
  };

  /**
   * Get severity label
   */
  const getSeverityBadge = (matchScore) => {
    if (matchScore < 0.4) return 'CRITICAL';
    if (matchScore < 0.5) return 'HIGH';
    return 'MEDIUM';
  };

  return (
    <div className="w-full space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">
            🚨 Fraud Detection Dashboard
          </h1>
          <p className="text-gray-600 mt-1">
            Monitor unauthorized attendance attempts
          </p>
        </div>
        <button
          onClick={() => fetchFraudAlerts()}
          disabled={isLoading}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400"
        >
          <RefreshCw size={18} className={isLoading ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      {/* Statistics Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatBox
          label="Total Fraud Cases"
          value={pagination.totalCount}
          bgColor="bg-red-50"
          borderColor="border-red-200"
          textColor="text-red-600"
        />
        <StatBox
          label="Critical Cases"
          value={fraudAlerts.filter(a => a.fraudDetails?.matchScore < 0.4).length}
          bgColor="bg-orange-50"
          borderColor="border-orange-200"
          textColor="text-orange-600"
        />
        <StatBox
          label="Pages"
          value={`${filters.page} / ${pagination.totalPages}`}
          bgColor="bg-blue-50"
          borderColor="border-blue-200"
          textColor="text-blue-600"
        />
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg border border-gray-200 p-4">
        <div className="flex items-center gap-2 mb-4">
          <Filter size={18} className="text-gray-600" />
          <h3 className="font-semibold text-gray-900">Filters</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <input
            type="text"
            placeholder="Filter by Class ID"
            value={filters.classId}
            onChange={(e) => setFilters({ ...filters, classId: e.target.value, page: 1 })}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <select
            value={filters.limit}
            onChange={(e) => setFilters({ ...filters, limit: parseInt(e.target.value), page: 1 })}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="10">10 per page</option>
            <option value="20">20 per page</option>
            <option value="50">50 per page</option>
          </select>
          <button
            onClick={() => fetchFraudAlerts(filters)}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Apply Filters
          </button>
        </div>
      </div>

      {/* Export Button */}
      <button
        onClick={handleExportFraudReport}
        className="flex items-center gap-2 px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 font-semibold"
      >
        <Download size={20} />
        Export to Excel
      </button>

      {/* Fraud Alerts Table */}
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        {isLoading ? (
          <div className="p-8 text-center text-gray-500">
            <p>Loading fraud alerts...</p>
          </div>
        ) : fraudAlerts.length === 0 ? (
          <div className="p-8 text-center text-gray-500">
            <AlertTriangle size={48} className="mx-auto mb-4 text-green-500 opacity-50" />
            <p className="text-lg font-semibold">No fraud alerts found</p>
            <p className="text-sm">Your system is secure! No suspicious activity detected.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-900">
                    Date
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-900">
                    Student
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-900">
                    Class
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-900">
                    Match Score
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-900">
                    Severity
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-900">
                    Fraud Confidence
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {fraudAlerts.map((alert, index) => (
                  <tr
                    key={alert.id}
                    className="hover:bg-gray-50 transition-colors"
                  >
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {new Date(alert.date).toLocaleDateString()} {new Date(alert.timestamp).toLocaleTimeString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm">
                        <p className="font-medium text-gray-900">
                          {alert.student?.name}
                        </p>
                        <p className="text-gray-500">
                          {alert.student?.rollNumber}
                        </p>
                        <p className="text-gray-400 text-xs">
                          {alert.student?.email}
                        </p>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {alert.class?.name || 'N/A'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-semibold bg-red-100 text-red-800">
                        {(alert.fraudDetails?.matchScore || 0).toFixed(4)}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-semibold ${
                        getSeverityBadge(alert.fraudDetails?.matchScore) === 'CRITICAL'
                          ? 'bg-red-100 text-red-800'
                          : getSeverityBadge(alert.fraudDetails?.matchScore) === 'HIGH'
                          ? 'bg-orange-100 text-orange-800'
                          : 'bg-yellow-100 text-yellow-800'
                      }`}>
                        {getSeverityBadge(alert.fraudDetails?.matchScore)}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-semibold ${
                        getConfidenceColor(alert.fraudDetails?.confidence || 0)
                      }`}>
                        {((alert.fraudDetails?.confidence || 0) * 100).toFixed(1)}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="flex justify-center items-center gap-4">
          <button
            onClick={() => handlePageChange(filters.page - 1)}
            disabled={!pagination.hasPrevPage}
            className="px-4 py-2 border border-gray-300 rounded-lg disabled:opacity-50 hover:bg-gray-50"
          >
            Previous
          </button>
          <span className="text-gray-600 font-semibold">
            Page {filters.page} of {pagination.totalPages}
          </span>
          <button
            onClick={() => handlePageChange(filters.page + 1)}
            disabled={!pagination.hasNextPage}
            className="px-4 py-2 border border-gray-300 rounded-lg disabled:opacity-50 hover:bg-gray-50"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
};

/**
 * Stat Box Component
 */
const StatBox = ({ label, value, bgColor, borderColor, textColor }) => {
  return (
    <div className={`${bgColor} border ${borderColor} rounded-lg p-4`}>
      <p className="text-sm font-medium text-gray-600 mb-1">{label}</p>
      <p className={`text-3xl font-bold ${textColor}`}>{value}</p>
    </div>
  );
};

export default FraudDetectionDashboard;
