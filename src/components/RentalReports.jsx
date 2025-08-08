// components/BookingReports.js
import React, { useState, useEffect } from 'react';
import { 
  getFirestore, 
  collection, 
  getDocs, 
  query, 
  where,
  orderBy,
  limit
} from 'firebase/firestore';
import Sidebar from './layout/Sidebar';
import { 
  Calendar, 
  Download, 
  Filter, 
  Search, 
  ArrowLeft, 
  FileText,
  User,
  Car,
  Clock,
  UserRoundCog,
  RefreshCw,
  ChevronDown,
  PieChart,
  BarChart4,
  CheckCircle,
  X,
  MapPin,
  DollarSign
} from 'lucide-react';

const BookingReports = ({ user, db: propDb }) => {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [dateRange, setDateRange] = useState({
    startDate: '',
    endDate: ''
  });
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  
  const db = propDb || getFirestore();
  
  const toggleSidebar = () => {
    setIsSidebarCollapsed(!isSidebarCollapsed);
  };
  
  // Add custom styles for the reports page
  useEffect(() => {
    const styles = `
      @keyframes fadeIn {
        from { opacity: 0; }
        to { opacity: 1; }
      }
      
      @keyframes slideUp {
        from { 
          opacity: 0;
          transform: translateY(20px);
        }
        to { 
          opacity: 1;
          transform: translateY(0);
        }
      }
      
      .card-glassmorphism {
        background: rgba(255, 255, 255, 0.7);
        backdrop-filter: blur(10px);
        border: 1px solid rgba(255, 255, 255, 0.2);
        box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);
      }
      
      .bg-pattern {
        background-color: #f5f5f5;
        background-image: radial-gradient(#e0e0e0 1px, transparent 1px);
        background-size: 20px 20px;
      }
      
      .animate-fadeIn {
        animation: fadeIn 0.5s ease-out forwards;
      }
      
      .animate-slideUp {
        animation: slideUp 0.5s ease-out forwards;
      }
      
      .custom-scrollbar::-webkit-scrollbar {
        width: 8px;
      }
      
      .custom-scrollbar::-webkit-scrollbar-track {
        background: #f1f1f1;
        border-radius: 10px;
      }
      
      .custom-scrollbar::-webkit-scrollbar-thumb {
        background: #c1c1c1;
        border-radius: 10px;
      }
      
      .custom-scrollbar::-webkit-scrollbar-thumb:hover {
        background: #a1a1a1;
      }
      
      .input-field {
        background: rgba(255, 255, 255, 0.5);
        border: 1px solid rgba(229, 231, 235, 0.8);
        transition: all 0.2s ease;
      }
      
      .input-field:focus {
        background: rgba(255, 255, 255, 0.9);
        box-shadow: 0 0 0 2px rgba(45, 55, 72, 0.2);
      }
      
      .btn-primary {
        background: #2d3748;
        color: white;
        transition: all 0.2s ease;
      }
      
      .btn-primary:hover {
        background: #1a202c;
        transform: translateY(-1px);
      }
      
      .btn-primary:active {
        transform: translateY(0);
      }
      
      .btn-success {
        background: #38a169;
        color: white;
        transition: all 0.2s ease;
      }
      
      .btn-success:hover {
        background: #2f855a;
        transform: translateY(-1px);
      }
      
      .booking-row {
        transition: all 0.2s ease;
      }
      
      .booking-row:hover {
        background-color: rgba(243, 244, 246, 0.7);
      }
    `;
    
    const styleElement = document.createElement('style');
    styleElement.textContent = styles;
    document.head.appendChild(styleElement);
    
    return () => {
      if (document.head.contains(styleElement)) {
        document.head.removeChild(styleElement);
      }
    };
  }, []);
  
  useEffect(() => {
    const fetchBookings = async () => {
      try {
        // Create a query for bookings
        let bookingsQuery = collection(db, 'bookings');
        
        // Start with a query that fetches most recent bookings
        bookingsQuery = query(
          bookingsQuery,
          orderBy('timestamp', 'desc'),
          limit(50)
        );
        
        const querySnapshot = await getDocs(bookingsQuery);
        
        // Process booking data
        const bookingData = [];
        
        for (const doc of querySnapshot.docs) {
          const booking = {
            id: doc.id,
            ...doc.data()
          };
          
          // Format dates for display
          if (booking.startDate) {
            booking.startDateFormatted = new Date(booking.startDate).toLocaleDateString();
          }
          
          if (booking.endDate) {
            booking.endDateFormatted = new Date(booking.endDate).toLocaleDateString();
          }
          
          if (booking.timestamp && booking.timestamp.seconds) {
            booking.timestampFormatted = new Date(booking.timestamp.seconds * 1000).toLocaleDateString();
          }
          
          if (booking.dropoffTime) {
            booking.dropoffTimeFormatted = new Date(booking.dropoffTime).toLocaleString();
          }
          
          if (booking.pickupTime) {
            booking.pickupTimeFormatted = new Date(booking.pickupTime).toLocaleString();
          }
          
          bookingData.push(booking);
        }
        
        setBookings(bookingData);
        
        // Add a small delay to demonstrate loading animation
        setTimeout(() => {
          setLoading(false);
        }, 600);
      } catch (error) {
        console.error('Error fetching bookings:', error);
        setLoading(false);
      }
    };
    
    fetchBookings();
  }, [db]);
  
  const handleSearch = (e) => {
    setSearchTerm(e.target.value);
  };
  
  const handleStatusFilter = (e) => {
    setFilterStatus(e.target.value);
  };
  
  const handleDateChange = (e) => {
    const { name, value } = e.target;
    setDateRange({
      ...dateRange,
      [name]: value
    });
  };
  
  const handleResetFilters = () => {
    setSearchTerm('');
    setFilterStatus('all');
    setDateRange({
      startDate: '',
      endDate: ''
    });
  };
  
  // Filter bookings based on search term, status and date range
  const filteredBookings = bookings.filter(booking => {
    // First filter by search term
    const matchesSearch = 
      (booking.vehicleBrand?.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (booking.vehicleModel?.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (booking.name?.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (booking.ownerName?.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (booking.bookingId?.toLowerCase().includes(searchTerm.toLowerCase()));
    
    // Then filter by status
    const matchesStatus = filterStatus === 'all' || booking.status === filterStatus;
    
    // Finally filter by date range
    let matchesDateRange = true;
    
    if (dateRange.startDate) {
      const bookingStartDate = booking.startDate ? new Date(booking.startDate) : null;
      const filterStartDate = new Date(dateRange.startDate);
      filterStartDate.setHours(0, 0, 0, 0);
      
      if (bookingStartDate && bookingStartDate < filterStartDate) {
        matchesDateRange = false;
      }
    }
    
    if (dateRange.endDate && matchesDateRange) {
      const bookingEndDate = booking.endDate ? new Date(booking.endDate) : null;
      const filterEndDate = new Date(dateRange.endDate);
      filterEndDate.setHours(23, 59, 59, 999);
      
      if (bookingEndDate && bookingEndDate > filterEndDate) {
        matchesDateRange = false;
      }
    }
    
    return matchesSearch && matchesStatus && matchesDateRange;
  });
  
  // Calculate statistics
  const bookingStats = {
    total: filteredBookings.length,
    pending: filteredBookings.filter(booking => booking.status === 'pending').length,
    overdue: filteredBookings.filter(booking => booking.status === 'overdue').length,
    completed: filteredBookings.filter(booking => booking.status === 'completed').length,
    cancelled: filteredBookings.filter(booking => booking.status === 'cancelled').length,
    accepted: filteredBookings.filter(booking => booking.status === 'accepted').length,
  };
  
  const generateCSV = () => {
    // CSV Header
    const headers = [
      'Booking ID',
      'Client',
      'Date',
      'Vehicle',
      'Owner',
      'Price',
      'Status'
    ].join(',');
    
    // CSV Rows
    const rows = filteredBookings.map(booking => [
      booking.bookingId || booking.id,
      booking.name || '',
      `${booking.startDateFormatted || ''} - ${booking.endDateFormatted || ''}`,
      `${booking.vehicleBrand || ''} ${booking.vehicleModel || ''}`,
      booking.ownerName || '',
      booking.price || '0',
      booking.status || ''
    ].join(','));
    
    // Combine headers and rows
    const csv = [headers, ...rows].join('\n');
    
    // Create blob and download
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.setAttribute('hidden', '');
    a.setAttribute('href', url);
    a.setAttribute('download', `rental_reports_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  // Function to get status styling
  const getStatusStyle = (status) => {
    switch (status?.toLowerCase()) {
      case 'accepted':
        return 'text-white' // White text for better contrast
      case 'pending':
        return 'text-black' // Black text for better contrast on yellow
      case 'completed':
        return 'text-white' // White text for better contrast
      case 'overdue':
        return 'text-white' // White text for better contrast
      case 'cancelled':
        return 'text-white' // White text for better contrast
      default:
        return 'text-gray-800'
    }
  };

  const getStatusBackgroundStyle = (status) => {
    switch (status?.toLowerCase()) {
      case 'accepted':
        return { backgroundColor: '#4CAF50' }
      case 'pending':
        return { backgroundColor: '#FFC107' }
      case 'completed':
        return { backgroundColor: '#2196F3' }
      case 'overdue':
        return { backgroundColor: '#9E9E9E' }
      case 'cancelled':
        return { backgroundColor: '#f87171' } // Keep existing red for cancelled
      default:
        return { backgroundColor: '#e5e7eb' }
    }
  };
  
  return (
    <div className="flex h-screen bg-pattern">
      <Sidebar currentPage="bookings" />
      
      <div className={`flex-1 flex flex-col overflow-hidden transition-all duration-300 ${isSidebarCollapsed ? 'ml-0' : 'ml-0 lg:ml-64'}`}>
        {/* Top Bar */}
        <header className="bg-white shadow-sm z-10">
          <div className="flex items-center justify-between px-6 py-4">
            <div className="flex items-center">
              <button 
                onClick={toggleSidebar}
                className="mr-4 p-1 rounded-md text-gray-500 hover:text-gray-700 focus:outline-none lg:hidden"
              >
                <ArrowLeft size={20} />
              </button>
              <h1 className="text-xl font-semibold text-gray-800">Rental Reports</h1>
            </div>
            
            <div className="flex items-center space-x-4">
              <div className="hidden md:flex items-center text-sm text-gray-500">
                <Clock size={16} className="mr-1" />
                Last updated: {new Date().toLocaleTimeString()}
              </div>
              <button 
                onClick={generateCSV}
                className="btn-success px-4 py-2 rounded-md shadow-sm flex items-center"
              >
                <Download size={18} className="mr-2" />
                <span className="hidden md:inline">Export CSV</span>
              </button>
            </div>
          </div>
        </header>
        
        <main className="flex-1 overflow-x-hidden overflow-y-auto custom-scrollbar">
          <div className="container px-4 sm:px-6 py-8 mx-auto">
            {/* Dashboard Header */}
            <div className="mb-6 animate-fadeIn">
              <h2 className="text-2xl font-bold text-gray-800 mb-2">Rental Analytics</h2>
              <p className="text-gray-500">View and analyze vehicle rental records</p>
            </div>
            
            {/* Stats Cards */}
            <div className="grid grid-cols-2 md:grid-cols-6 gap-4 mb-6">
              <div className="card-glassmorphism rounded-lg p-4 flex items-center justify-between animate-slideUp" style={{ animationDelay: '0ms' }}>
                <div>
                  <p className="text-xs text-gray-500 uppercase">Total</p>
                  <p className="text-xl font-semibold text-gray-800">{bookingStats.total}</p>
                </div>
                <div className="bg-gray-200 rounded-full p-2">
                  <FileText size={18} className="text-gray-700" />
                </div>
              </div>
              <div className="card-glassmorphism rounded-lg p-4 flex items-center justify-between animate-slideUp" style={{ animationDelay: '100ms' }}>
                <div>
                  <p className="text-xs text-gray-500 uppercase">Accepted</p>
                  <p className="text-xl font-semibold" style={{ color: '#4CAF50' }}>{bookingStats.accepted}</p>
                </div>
                <div className="rounded-full p-2" style={{ backgroundColor: 'rgba(76, 175, 80, 0.1)' }}>
                  <CheckCircle size={18} style={{ color: '#4CAF50' }} />
                </div>
              </div>
              <div className="card-glassmorphism rounded-lg p-4 flex items-center justify-between animate-slideUp" style={{ animationDelay: '200ms' }}>
                <div>
                  <p className="text-xs text-gray-500 uppercase">Pending</p>
                  <p className="text-xl font-semibold" style={{ color: '#FFC107' }}>{bookingStats.pending}</p>
                </div>
                <div className="rounded-full p-2" style={{ backgroundColor: 'rgba(255, 193, 7, 0.1)' }}>
                  <Clock size={18} style={{ color: '#FFC107' }} />
                </div>
              </div>
              <div className="card-glassmorphism rounded-lg p-4 flex items-center justify-between animate-slideUp" style={{ animationDelay: '300ms' }}>
                 <div>
                  <p className="text-xs text-gray-500 uppercase">Overdue</p>
                  <p className="text-xl font-semibold" style={{ color: '#9E9E9E' }}>{bookingStats.overdue}</p>
                </div>
                <div className="rounded-full p-2" style={{ backgroundColor: 'rgba(158, 158, 158, 0.1)' }}>
                  <Clock size={18} style={{ color: '#9E9E9E' }} />
                </div>
              </div>
              <div className="card-glassmorphism rounded-lg p-4 flex items-center justify-between animate-slideUp" style={{ animationDelay: '400ms' }}>
                <div>
                  <p className="text-xs text-gray-500 uppercase">Completed</p>
                  <p className="text-xl font-semibold" style={{ color: '#2196F3' }}>{bookingStats.completed}</p>
                </div>
                <div className="rounded-full p-2" style={{ backgroundColor: 'rgba(33, 150, 243, 0.1)' }}>
                  <CheckCircle size={18} style={{ color: '#2196F3' }} />
                </div>
              </div>
              <div className="card-glassmorphism rounded-lg p-4 flex items-center justify-between animate-slideUp" style={{ animationDelay: '500ms' }}>
                <div>
                  <p className="text-xs text-gray-500 uppercase">Cancelled</p>
                  <p className="text-xl font-semibold text-red-600">{bookingStats.cancelled}</p>
                </div>
                <div className="bg-red-100 rounded-full p-2">
                  <X size={18} className="text-red-600" />
                </div>
              </div>
            </div>
            
            {/* Filters Section */}
            <div className="card-glassmorphism rounded-lg p-4 mb-6 animate-fadeIn">
              <div className="flex flex-col md:flex-row md:items-end justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-800 mb-2 md:mb-0">Filters</h3>
                <button 
                  onClick={handleResetFilters}
                  className="inline-flex items-center text-gray-600 hover:text-gray-900"
                >
                  <RefreshCw size={14} className="mr-1" />
                  Reset Filters
                </button>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
                {/* Search filter */}
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Search size={16} className="text-gray-400" />
                  </div>
                  <input
                    type="text"
                    placeholder="Search vehicle, customer or ID..."
                    className="input-field w-full pl-10 pr-4 py-2 rounded-md focus:outline-none"
                    value={searchTerm}
                    onChange={handleSearch}
                  />
                </div>
                
                {/* Status filter */}
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Filter size={16} className="text-gray-400" />
                  </div>
                  <div className="relative">
                    <select
                      className="input-field w-full pl-10 pr-4 py-2 rounded-md appearance-none focus:outline-none"
                      value={filterStatus}
                      onChange={handleStatusFilter}
                    >
                      <option value="all">All Status</option>
                      <option value="accepted">Accepted</option>
                      <option value="pending">Pending</option>
                      <option value="overdue">Overdue</option>
                      <option value="completed">Completed</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                    <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                      <ChevronDown size={16} className="text-gray-400" />
                    </div>
                  </div>
                </div>
                
                {/* Date range filter - Start date */}
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">From Date</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Calendar size={16} className="text-gray-400" />
                    </div>
                    <input
                      type="date"
                      name="startDate"
                      className="input-field w-full pl-10 pr-4 py-2 rounded-md focus:outline-none"
                      value={dateRange.startDate}
                      onChange={handleDateChange}
                    />
                  </div>
                </div>
                
                {/* Date range filter - End date */}
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">To Date</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Calendar size={16} className="text-gray-400" />
                    </div>
                    <input
                      type="date"
                      name="endDate"
                      className="input-field w-full pl-10 pr-4 py-2 rounded-md focus:outline-none"
                      value={dateRange.endDate}
                      onChange={handleDateChange}
                    />
                  </div>
                </div>
              </div>
            </div>
            
            {/* Bookings Table */}
            {loading ? (
              <div className="flex justify-center my-10">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-700"></div>
              </div>
            ) : (
              <div className="card-glassmorphism rounded-lg overflow-hidden animate-fadeIn shadow-sm">
                <div className="p-4 border-b border-gray-200 bg-gray-50 bg-opacity-70 flex justify-between items-center">
                  <h3 className="text-sm font-semibold text-gray-700">
                    Rental Records ({filteredBookings.length})
                  </h3>
                  
                  <div className="flex space-x-2">
                    <button className="p-1 rounded text-gray-500 hover:text-gray-700 hover:bg-gray-100">
                      <BarChart4 size={16} />
                    </button>
                    <button className="p-1 rounded text-gray-500 hover:text-gray-700 hover:bg-gray-100">
                      <PieChart size={16} />
                    </button>
                  </div>
                </div>
                
                {filteredBookings.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead>
                        <tr className="bg-gray-50 bg-opacity-80">
                          <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Booking ID
                          </th>
                          <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Client
                          </th>
                          <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Date
                          </th>
                          <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Vehicle
                          </th>
                          <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Owner
                          </th>
                          <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Price
                          </th>
                          <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Status
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200">
                        {filteredBookings.map((booking, index) => (
                          <tr key={booking.id || booking.bookingId} className="booking-row" style={{ animationDelay: `${index * 50}ms` }}>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="text-sm font-medium text-gray-900">
                                {booking.bookingId || booking.id || 'N/A'}
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div>
                                <div className="text-sm font-medium text-gray-900">{booking.name || 'N/A'}</div>
                                <div className="text-xs text-gray-500">{booking.email || 'N/A'}</div>
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="text-sm font-medium text-gray-900">
                                {booking.startDateFormatted && booking.endDateFormatted 
                                  ? `${booking.startDateFormatted} - ${booking.endDateFormatted}`
                                  : booking.startDateFormatted || booking.endDateFormatted || 'N/A'
                                }
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div>
                                <div className="text-sm font-medium text-gray-900">{booking.vehicleBrand || 'N/A'} {booking.vehicleModel || ''}</div>
                                <div className="text-xs text-gray-500">Transmission: {booking.transmission || 'N/A'}</div>
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div>
                                <div className="text-sm font-medium text-gray-900">{booking.ownerName || 'N/A'}</div>
                                <div className="text-xs text-gray-500">{booking.ownerContact || 'N/A'}</div>
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <span className="text-sm text-gray-900">₱{booking.price?.toLocaleString() || 'N/A'}</span>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <span 
                                className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusStyle(booking.status)}`}
                                style={getStatusBackgroundStyle(booking.status)}
                              >
                                {booking.status || 'N/A'}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="py-12 text-center">
                    <div className="mx-auto w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center mb-4">
                      <FileText size={32} className="text-gray-400" />
                    </div>
                    <h3 className="text-lg font-medium text-gray-900 mb-1">No rentals found</h3>
                    <p className="text-gray-500 mb-6">
                      {searchTerm || filterStatus !== 'all' || dateRange.startDate || dateRange.endDate ? 
                        'Try adjusting your filters to see more results' : 
                        'No rental records available in the system'}
                    </p>
                    {(searchTerm || filterStatus !== 'all' || dateRange.startDate || dateRange.endDate) && (
                      <button 
                        onClick={handleResetFilters}
                        className="btn-outline border px-4 py-2 rounded-md shadow-sm inline-flex items-center"
                      >
                        <RefreshCw size={16} className="mr-2" />
                        Reset Filters
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
};

export default BookingReports;