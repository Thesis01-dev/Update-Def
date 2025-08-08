// components/Dashboard.js
import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  getFirestore, 
  collection, 
  getDocs, 
  query, 
  where, 
  orderBy, 
  limit,
  Timestamp,
  updateDoc,
  doc
} from 'firebase/firestore';
import Sidebar from './layout/Sidebar';
import { 
  Car, 
  User, 
  UsersRound, 
  TrendingUp, 
  Clock, 
  Calendar, 
  ArrowLeft,
  Activity,
  BarChart2,
  Filter,
  Bell,
  MessageSquare,
  Star,
  X,
  Check,
  AlertTriangle,
  DollarSign,
  FileText
} from 'lucide-react';

const Dashboard = ({ user }) => {
  const [stats, setStats] = useState({
    totalCars: 0,
    totalOwners: 0,
    totalClients: 0,
    availableCars: 0,
    totalBookings: 0,
    totalReviews: 0
  });
  const [recentBookings, setRecentBookings] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [notificationCount, setNotificationCount] = useState(0);
  const [showNotifications, setShowNotifications] = useState(false);
  
  const navigate = useNavigate();
  const db = getFirestore();
  
  const toggleSidebar = () => {
    setIsSidebarCollapsed(!isSidebarCollapsed);
  };
  
  // Function to mark notification as read
  const markNotificationAsRead = useCallback(async (notificationId) => {
    try {
      const notificationRef = doc(db, 'notifications', notificationId);
      await updateDoc(notificationRef, {
        read: true,
        readAt: Timestamp.now()
      });
      
      // Update local state
      setNotifications(prev => 
        prev.map(n => 
          n.id === notificationId ? { ...n, read: true, readAt: new Date() } : n
        )
      );
      setNotificationCount(prev => Math.max(0, prev - 1));
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  }, [db]);
  
  // Function to get recent clients (for new account notifications)
  const getRecentClients = useCallback(async () => {
    try {
      const clientsQuery = query(
        collection(db, 'users'),
        where('role', '==', 'client'),
        orderBy('createdAt', 'desc'),
        limit(5)
      );
      const clientsSnapshot = await getDocs(clientsQuery);
      return clientsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (error) {
      console.error('Error fetching recent clients:', error);
      return [];
    }
  }, [db]);
  
  useEffect(() => {
    const fetchStats = async () => {
      try {
        setLoading(true);
        
        // Fetch vehicles data
        const vehiclesQuery = collection(db, 'vehicles');
        const vehiclesSnapshot = await getDocs(vehiclesQuery);
        const vehiclesData = vehiclesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        const totalCars = vehiclesData.length;
        const availableCars = vehiclesData.filter(car => car.status === 'Available').length;
        
        // Fetch users data
        const usersCollection = collection(db, 'users');
        
        // Get owners
        const ownersQuery = query(usersCollection, where('role', '==', 'owner'));
        const ownersSnapshot = await getDocs(ownersQuery);
        const ownersData = ownersSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        const totalOwners = ownersData.length;
        
        // Get clients (previously customers)
        const clientsQuery = query(usersCollection, where('role', '==', 'client'));
        const clientsSnapshot = await getDocs(clientsQuery);
        const clientsData = clientsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        const totalClients = clientsData.length;
        
        // Fetch bookings data
        const bookingsQuery = query(
          collection(db, 'bookings'),
          orderBy('timestamp', 'desc')
        );
        const bookingsSnapshot = await getDocs(bookingsQuery);
        const bookingsData = bookingsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        const totalBookings = bookingsData.length;
        
        // Get recent bookings with owner information
        const recentBookingsQuery = query(
          collection(db, 'bookings'), 
          orderBy('timestamp', 'desc'),
          limit(5)
        );
        const recentBookingsSnapshot = await getDocs(recentBookingsQuery);
        const recentBookingsData = [];
        
        for (const doc of recentBookingsSnapshot.docs) {
          const booking = { id: doc.id, ...doc.data() };
          
          // Format dates if they exist
          if (booking.startDate) {
            booking.startDateFormatted = new Date(booking.startDate).toLocaleDateString();
          }
          
          if (booking.endDate) {
            booking.endDateFormatted = new Date(booking.endDate).toLocaleDateString();
          }
          
          // Get owner information if ownerId exists
          if (booking.ownerId) {
            try {
              const ownerQuery = query(
                collection(db, 'users'),
                where('__name__', '==', booking.ownerId)
              );
              const ownerSnapshot = await getDocs(ownerQuery);
              if (!ownerSnapshot.empty) {
                const ownerData = ownerSnapshot.docs[0].data();
                booking.ownerInfo = ownerData;
              }
            } catch (error) {
              console.log('Error fetching owner info:', error);
            }
          }
          
          recentBookingsData.push(booking);
        }
        
        setRecentBookings(recentBookingsData);
        
        // Fetch reviews with user information
        let reviewsData = [];
        let totalReviews = 0;
        try {
          const reviewsQuery = query(
            collection(db, 'reviews'),
            orderBy('timestamp', 'desc'),
            limit(5)
          );
          const reviewsSnapshot = await getDocs(reviewsQuery);
          
          // Get all user IDs from reviews to fetch user data
          const userIds = new Set();
          reviewsSnapshot.docs.forEach(doc => {
            const review = doc.data();
            if (review.userId) userIds.add(review.userId);
            if (review.ownerId) userIds.add(review.ownerId);
          });
          
          // Fetch user information for all users involved in reviews
          const usersData = {};
          if (userIds.size > 0) {
            const usersQuery = collection(db, 'users');
            const usersSnapshot = await getDocs(usersQuery);
            usersSnapshot.docs.forEach(doc => {
              const userData = { id: doc.id, ...doc.data() };
              if (userIds.has(doc.id)) {
                usersData[doc.id] = userData;
              }
            });
          }
          
          reviewsData = reviewsSnapshot.docs.map(doc => {
            const review = { id: doc.id, ...doc.data() };
            // Format timestamp
            if (review.timestamp) {
              review.timeFormatted = new Date(review.timestamp.seconds * 1000).toLocaleDateString();
            }
            
            // Add user information
            if (review.userId && usersData[review.userId]) {
              review.reviewerInfo = usersData[review.userId];
            }
            if (review.ownerId && usersData[review.ownerId]) {
              review.ownerInfo = usersData[review.ownerId];
            }
            
            return review;
          });
          setReviews(reviewsData);
          totalReviews = reviewsData.length;
        } catch (error) {
          console.log('No reviews collection found or other error:', error);
          setReviews([]);
        }
        
        // Fetch real notifications from Firestore
        let notificationsData = [];
        try {
          const notificationsQuery = query(
            collection(db, 'notifications'),
            orderBy('createdAt', 'desc'),
            limit(10)
          );
          const notificationsSnapshot = await getDocs(notificationsQuery);
          notificationsData = notificationsSnapshot.docs.map(doc => {
            const notification = { id: doc.id, ...doc.data() };
            // Format timestamp
            if (notification.createdAt) {
              notification.timeFormatted = new Date(notification.createdAt.seconds * 1000).toLocaleString();
            }
            if (notification.time) {
              notification.timeFormatted = new Date(notification.time.seconds * 1000).toLocaleString();
            }
            return notification;
          });
          
          // Count unread notifications
          const unreadCount = notificationsData.filter(n => !n.read).length;
          setNotificationCount(unreadCount);
          
        } catch (error) {
          console.log('No notifications collection found:', error);
          
          // If no notifications collection, create some sample notifications based on recent activity
          const fallbackNotifications = [];
          
          // Add notification for recent bookings
          recentBookingsData.slice(0, 2).forEach((booking, index) => {
            fallbackNotifications.push({
              id: `booking-${booking.id}`,
              message: `New booking: ${booking.vehicleBrand || 'Vehicle'} ${booking.vehicleModel || ''} by ${booking.name || 'Client'}`,
              time: booking.timestamp ? new Date(booking.timestamp.seconds * 1000).toLocaleString() : `${index + 1} hours ago`,
              timeFormatted: booking.timestamp ? new Date(booking.timestamp.seconds * 1000).toLocaleString() : `${index + 1} hours ago`,
              read: false,
              type: 'booking_created',
              title: 'New Booking'
            });
          });
          
          // Add notification for new clients
          const recentClients = await getRecentClients();
          recentClients.slice(0, 2).forEach((client, index) => {
            fallbackNotifications.push({
              id: `client-${client.id}`,
              message: `New client registered: ${client.name || 'Unknown'}`,
              time: client.createdAt ? new Date(client.createdAt).toLocaleString() : `${index + 1} days ago`,
              timeFormatted: client.createdAt ? new Date(client.createdAt).toLocaleString() : `${index + 1} days ago`,
              read: false,
              type: 'new_account',
              title: 'New Account'
            });
          });
          
          // Add notification for low availability
          if (availableCars < 3) {
            fallbackNotifications.push({
              id: 'low-availability',
              message: `Low vehicle availability alert: Only ${availableCars} vehicles available`,
              time: 'Today',
              timeFormatted: 'Today',
              read: false,
              type: 'warning',
              title: 'System Alert'
            });
          }
          
          notificationsData = fallbackNotifications;
          setNotificationCount(fallbackNotifications.length);
        }
        
        setNotifications(notificationsData);
        
        // Set all stats
        setStats({
          totalCars,
          totalOwners,
          totalClients,
          availableCars,
          totalBookings,
          totalReviews
        });
        
        // Finish loading
        setLoading(false);
        
      } catch (error) {
        console.error('Error fetching dashboard data:', error);
        setLoading(false);
      }
    };
    
    fetchStats();
  }, [db, getRecentClients]);

  // Add custom styles for the dashboard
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
      
      @keyframes pulse {
        0% {
          box-shadow: 0 0 0 0 rgba(45, 55, 72, 0.3);
        }
        70% {
          box-shadow: 0 0 0 10px rgba(45, 55, 72, 0);
        }
        100% {
          box-shadow: 0 0 0 0 rgba(45, 55, 72, 0);
        }
      }
      
      .card-glassmorphism {
        background: rgba(255, 255, 255, 0.7);
        backdrop-filter: blur(10px);
        border: 1px solid rgba(255, 255, 255, 0.2);
        box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);
      }
      
      .card-glassmorphism-dark {
        background: rgba(45, 55, 72, 0.7);
        backdrop-filter: blur(10px);
        border: 1px solid rgba(255, 255, 255, 0.1);
        box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2);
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
      
      .animate-pulse-subtle {
        animation: pulse 2s infinite;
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
      
      .stat-card {
        transition: all 0.3s ease;
      }
      
      .stat-card:hover {
        transform: translateY(-5px);
      }
      
      .stat-icon {
        transition: all 0.3s ease;
      }
      
      .stat-card:hover .stat-icon {
        transform: scale(1.1);
      }
      
      .table-row {
        transition: all 0.2s ease;
      }
      
      .table-row:hover {
        background-color: rgba(243, 244, 246, 0.7);
      }

      .notification-item {
        transition: all 0.2s ease;
      }
      
      .notification-item:hover {
        background-color: rgba(243, 244, 246, 0.7);
      }
      
      @keyframes notification-pulse {
        0% {
          box-shadow: 0 0 0 0 rgba(59, 130, 246, 0.5);
        }
        70% {
          box-shadow: 0 0 0 6px rgba(59, 130, 246, 0);
        }
        100% {
          box-shadow: 0 0 0 0 rgba(59, 130, 246, 0);
        }
      }
      
      .notification-pulse {
        animation: notification-pulse 2s infinite;
      }
    `;
    
    const styleElement = document.createElement('style');
    styleElement.textContent = styles;
    document.head.appendChild(styleElement);
    
    return () => {
      document.head.removeChild(styleElement);
    };
  }, []);
  
  // Function to get status color and text with updated colors
  const getStatusDisplay = (status) => {
    switch(status?.toLowerCase()) {
      case 'accepted':
        return { 
          bgColor: 'text-white', 
          textColor: 'text-white', 
          text: 'Accepted',
          style: { backgroundColor: '#4CAF50' }
        };
      case 'pending':
        return { 
          bgColor: 'text-black', 
          textColor: 'text-black', 
          text: 'Pending',
          style: { backgroundColor: '#FFC107' }
        };
      case 'completed':
        return { 
          bgColor: 'text-white', 
          textColor: 'text-white', 
          text: 'Completed',
          style: { backgroundColor: '#2196F3' }
        };
      case 'overdue':
        return { 
          bgColor: 'text-white', 
          textColor: 'text-white', 
          text: 'Overdue',
          style: { backgroundColor: '#9E9E9E' }
        };
      case 'cancelled':
        return { 
          bgColor: 'bg-red-100', 
          textColor: 'text-red-800', 
          text: 'Cancelled'
        };
      default:
        return { 
          bgColor: 'bg-gray-100', 
          textColor: 'text-gray-800', 
          text: status || 'Unknown'
        };
    }
  };

  // Function to render star rating
  const renderStarRating = (rating) => {
    const stars = [];
    for (let i = 1; i <= 5; i++) {
      stars.push(
        <Star
          key={i}
          size={14}
          className={i <= rating ? 'text-yellow-400 fill-current' : 'text-gray-300'}
        />
      );
    }
    return stars;
  };

  return (
    <div className="flex h-screen bg-pattern">
      <Sidebar currentPage="dashboard" />
      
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
              <h1 className="text-xl font-semibold text-gray-800">Dashboard</h1>
            </div>
            
            <div className="flex items-center space-x-4">
              <div className="hidden md:flex items-center text-sm text-gray-500">
                <Clock size={16} className="mr-1" />
                {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
              </div>
              
              {/* Notification Bell */}
              <div className="relative">
                <button 
                  onClick={() => setShowNotifications(!showNotifications)}
                  className="p-2 rounded-full text-gray-500 hover:text-gray-700 hover:bg-gray-100 focus:outline-none relative"
                >
                  <Bell size={20} />
                  {notificationCount > 0 && (
                    <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center font-medium">
                      {notificationCount > 9 ? '9+' : notificationCount}
                    </span>
                  )}
                </button>
                
                {/* Notifications Dropdown */}
                {showNotifications && (
                  <div className="absolute right-0 mt-2 w-80 bg-white rounded-lg shadow-lg border border-gray-200 z-50">
                    <div className="p-4 border-b border-gray-200 flex items-center justify-between">
                      <h3 className="font-semibold text-gray-800">Notifications</h3>
                      <div className="flex items-center space-x-2">
                        <button 
                          className="text-xs text-blue-600 hover:text-blue-800"
                          onClick={() => {
                            // Mark all notifications as read
                            notifications.filter(n => !n.read).forEach(notification => {
                              if (notification.id && !notification.id.startsWith('booking-') && !notification.id.startsWith('client-') && !notification.id.startsWith('low-availability')) {
                                markNotificationAsRead(notification.id);
                              }
                            });
                            // For fallback notifications, just update local state
                            setNotifications(notifications.map(n => ({ ...n, read: true })));
                            setNotificationCount(0);
                          }}
                        >
                          Mark all read
                        </button>
                        <button 
                          onClick={() => setShowNotifications(false)}
                          className="text-gray-400 hover:text-gray-600"
                        >
                          <X size={16} />
                        </button>
                      </div>
                    </div>
                    
                    <div className="max-h-96 overflow-y-auto custom-scrollbar">
                      {notifications.length > 0 ? (
                        <div className="space-y-1 p-2">
                          {notifications.map((notification) => (
                            <div 
                              key={notification.id} 
                              className={`p-3 rounded-md notification-item cursor-pointer flex items-start ${notification.read ? 'bg-white' : 'bg-blue-50'}`}
                              onClick={() => {
                                if (notification.id && !notification.id.startsWith('booking-') && !notification.id.startsWith('client-') && !notification.id.startsWith('low-availability')) {
                                  markNotificationAsRead(notification.id);
                                } else {
                                  // For fallback notifications, just update local state
                                  const updatedNotifications = notifications.map(n => 
                                    n.id === notification.id ? { ...n, read: true } : n
                                  );
                                  setNotifications(updatedNotifications);
                                  setNotificationCount(updatedNotifications.filter(n => !n.read).length);
                                }
                                
                                // Navigate to route if available
                                if (notification.routePath) {
                                  navigate(notification.routePath);
                                }
                              }}
                            >
                              <div className={`p-2 rounded-full ${
                                notification.type === 'warning' ? 'bg-yellow-100' :
                                notification.type === 'new_account' ? 'bg-green-100' :
                                notification.type === 'booking_completed' ? 'bg-blue-100' :
                                notification.type === 'booking_created' ? 'bg-purple-100' :
                                notification.read ? 'bg-gray-100' : 'bg-blue-100'
                              } mr-3 flex-shrink-0`}>
                                {notification.type === 'warning' ? (
                                  <AlertTriangle size={14} className="text-yellow-600" />
                                ) : notification.type === 'new_account' ? (
                                  <User size={14} className="text-green-600" />
                                ) : notification.type === 'booking_completed' ? (
                                  <Check size={14} className="text-blue-600" />
                                ) : notification.type === 'booking_created' ? (
                                  <FileText size={14} className="text-purple-600" />
                                ) : (
                                  <Bell size={14} className={notification.read ? 'text-gray-600' : 'text-blue-600'} />
                                )}
                              </div>
                              <div className="flex-1">
                                <div className="flex justify-between">
                                  <div>
                                    {notification.title && (
                                      <div className={`text-xs font-medium ${notification.read ? 'text-gray-500' : 'text-gray-700'} mb-1`}>
                                        {notification.title}
                                      </div>
                                    )}
                                    <p className={`text-sm ${notification.read ? 'text-gray-700' : 'text-gray-900 font-medium'}`}>
                                      {notification.message}
                                    </p>
                                  </div>
                                  {!notification.read && (
                                    <span className="h-2 w-2 bg-blue-500 rounded-full ml-2 mt-1.5 flex-shrink-0"></span>
                                  )}
                                </div>
                                <span className="text-xs text-gray-400">{notification.timeFormatted || notification.time}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="p-6 text-center">
                          <div className="mx-auto w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center mb-4">
                            <Bell size={20} className="text-gray-400" />
                          </div>
                          <p className="text-gray-500">No notifications available</p>
                        </div>
                      )}
                    </div>
                    
                    {notifications.length > 0 && (
                      <div className="px-4 py-3 bg-gray-50 border-t border-gray-200 flex justify-center">
                        <button 
                          className="text-sm text-red-600 hover:text-red-800 focus:outline-none"
                          onClick={() => {
                            if (window.confirm('Are you sure you want to clear all notifications?')) {
                              setNotifications([]);
                              setNotificationCount(0);
                            }
                          }}
                        >
                          Clear All Notifications
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
              
              <div className="relative">
                <button className="p-1 rounded-full text-gray-500 hover:text-gray-700 focus:outline-none">
                  <Filter size={20} />
                </button>
              </div>
            </div>
          </div>
        </header>
        
        <main className="flex-1 overflow-x-hidden overflow-y-auto custom-scrollbar">
          <div className="container px-4 sm:px-6 py-8 mx-auto">
            {/* Dashboard Header */}
            <div className="mb-8 animate-fadeIn">
              <h2 className="text-2xl font-bold text-gray-800 mb-2">Car Rental Dashboard</h2>
              <p className="text-gray-500">Overview of rental activity and statistics</p>
            </div>
            
            {loading ? (
              <div className="flex justify-center my-10">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-700"></div>
              </div>
            ) : (
              <>
                {/* Stats Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                  {/* Total Cars */}
                  <div onClick={() => navigate('/cars')} className="cursor-pointer">
                    <div className="card-glassmorphism rounded-lg overflow-hidden stat-card animate-slideUp" style={{ animationDelay: '0ms' }}>
                      <div className="p-6">
                        <div className="flex items-center justify-between">
                          <div>
                            <h6 className="text-xs font-medium leading-none tracking-wider text-gray-500 uppercase">Total Cars</h6>
                            <span className="text-4xl font-semibold text-gray-800">{stats.totalCars}</span>
                            <div className="mt-1">
                              <span className="inline-block px-2 py-1 text-xs text-green-700 bg-green-100 rounded-md">
                                {stats.availableCars} Available
                              </span>
                            </div>
                          </div>
                          <div className="p-3 bg-gray-200 rounded-full stat-icon">
                            <Car size={24} className="text-gray-700" />
                          </div>
                        </div>
                        <div className="mt-4 pt-3 border-t border-gray-200">
                          <div className="flex items-center text-xs text-gray-500">
                            <TrendingUp size={14} className="mr-1 text-green-500" />
                            <span>Manage vehicle inventory</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Total Owners */}
                  <div onClick={() => navigate('/owners')} className="cursor-pointer">
                    <div className="card-glassmorphism rounded-lg overflow-hidden stat-card animate-slideUp" style={{ animationDelay: '100ms' }}>
                      <div className="p-6">
                        <div className="flex items-center justify-between">
                          <div>
                            <h6 className="text-xs font-medium leading-none tracking-wider text-gray-500 uppercase">Car Owners</h6>
                            <span className="text-4xl font-semibold text-gray-800">{stats.totalOwners}</span>
                            <div className="mt-1">
                              <span className="inline-block px-2 py-1 text-xs text-blue-700 bg-blue-100 rounded-md">
                                {stats.totalOwners > 0 ? '⭐ Active' : 'No owners'}
                              </span>
                            </div>
                          </div>
                          <div className="p-3 bg-gray-200 rounded-full stat-icon">
                            <UsersRound size={24} className="text-gray-700" />
                          </div>
                        </div>
                        <div className="mt-4 pt-3 border-t border-gray-200">
                          <div className="flex items-center text-xs text-gray-500">
                            <TrendingUp size={14} className="mr-1 text-green-500" />
                            <span>View owner details</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Total Clients */}
                  <div onClick={() => navigate('/renters')} className="cursor-pointer">
                    <div className="card-glassmorphism rounded-lg overflow-hidden stat-card animate-slideUp" style={{ animationDelay: '200ms' }}>
                      <div className="p-6">
                        <div className="flex items-center justify-between">
                          <div>
                            <h6 className="text-xs font-medium leading-none tracking-wider text-gray-500 uppercase">Clients</h6>
                            <span className="text-4xl font-semibold text-gray-800">{stats.totalClients}</span>
                            <div className="mt-1">
                              <span className="inline-block px-2 py-1 text-xs text-purple-700 bg-purple-100 rounded-md">
                                {stats.totalClients > 0 ? '⭐ Active' : 'No clients'}
                              </span>
                            </div>
                          </div>
                          <div className="p-3 bg-gray-200 rounded-full stat-icon">
                            <User size={24} className="text-gray-700" />
                          </div>
                        </div>
                        <div className="mt-4 pt-3 border-t border-gray-200">
                          <div className="flex items-center text-xs text-gray-500">
                            <TrendingUp size={14} className="mr-1 text-green-500" />
                            <span>View client profiles</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Total Bookings */}
                  <div onClick={() => navigate('/bookings')} className="cursor-pointer">
                    <div className="card-glassmorphism rounded-lg overflow-hidden stat-card animate-slideUp" style={{ animationDelay: '300ms' }}>
                      <div className="p-6">
                        <div className="flex items-center justify-between">
                          <div>
                            <h6 className="text-xs font-medium leading-none tracking-wider text-gray-500 uppercase">Total Bookings</h6>
                            <span className="text-4xl font-semibold text-gray-800">{stats.totalBookings}</span>
                            <div className="mt-1">
                              <span className="inline-block px-2 py-1 text-xs text-orange-700 bg-orange-100 rounded-md">
                                {recentBookings.length > 0 ? `${recentBookings.length} recent` : 'No bookings'}
                              </span>
                            </div>
                          </div>
                          <div className="p-3 bg-gray-200 rounded-full stat-icon">
                            <FileText size={24} className="text-gray-700" />
                          </div>
                        </div>
                        <div className="mt-4 pt-3 border-t border-gray-200">
                          <div className="flex items-center text-xs text-gray-500">
                            <TrendingUp size={14} className="mr-1 text-green-500" />
                            <span>Manage booking records</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
                
                {/* Main Content Area */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Recent Bookings Section */}
                  <div className="lg:col-span-2 animate-fadeIn" style={{ animationDelay: '200ms' }}>
                    <div className="flex items-center justify-between mb-4">
                      <h4 className="text-lg font-semibold text-gray-800">Recent Bookings</h4>
                      <button 
                        onClick={() => navigate('/reports')}
                        className="text-sm text-blue-600 hover:text-blue-800"
                      >
                        View All
                      </button>
                    </div>
                    
                    <div className="card-glassmorphism rounded-lg overflow-hidden">
                      {recentBookings.length > 0 ? (
                        <div className="overflow-x-auto">
                          <table className="min-w-full">
                            <thead>
                              <tr className="bg-gray-50 bg-opacity-80">
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                  Booking ID
                                </th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                  Client
                                </th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                  Business Name
                                </th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                  Date
                                </th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                  Price
                                </th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                  Status
                                </th>
                              </tr>
                            </thead>
                            <tbody>
                              {recentBookings.map((booking) => {
                                const statusDisplay = getStatusDisplay(booking.status);
                                return (
                                  <tr key={booking.id} className="table-row">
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
                                      <div className="text-sm text-gray-900">
                                        {booking.ownerInfo?.businessName || booking.ownerInfo?.name || booking.ownerName || 'N/A'}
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
                                      <span className="text-sm text-gray-900">₱{booking.price?.toLocaleString() || 'N/A'}</span>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                      <span 
                                        className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${statusDisplay.textColor} ${!statusDisplay.style ? statusDisplay.bgColor : ''}`}
                                        style={statusDisplay.style}
                                      >
                                        {statusDisplay.text}
                                      </span>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      ) : (
                        <div className="p-8 text-center">
                          <div className="mx-auto w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center mb-4">
                            <Calendar size={24} className="text-gray-400" />
                          </div>
                          <h3 className="text-lg font-medium text-gray-900 mb-1">No bookings found</h3>
                          <p className="text-gray-500 mb-4">
                            There are no recent bookings in the system
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                  
                  <div className="lg:col-span-1 space-y-6">
                    {/* Reviews Section */}
                    <div className="animate-fadeIn" style={{ animationDelay: '300ms' }}>
                      <div className="flex items-center justify-between mb-4">
                        <h4 className="text-lg font-semibold text-gray-800">Recent Reviews</h4>
                        <button 
                          onClick={() => navigate('/reviews')}
                          className="text-sm text-blue-600 hover:text-blue-800"
                        >
                          View All
                        </button>
                      </div>
                      
                      <div className="card-glassmorphism rounded-lg overflow-hidden p-6">
                        {reviews.length > 0 ? (
                          <div className="space-y-4">
                            {reviews.slice(0, 3).map((review) => (
                              <div key={review.id} className="bg-white rounded-lg p-4 border border-gray-100 shadow-sm hover:shadow-md transition-shadow duration-200">
                                {/* Header with rating and date */}
                                <div className="flex items-center justify-between mb-2">
                                  <div className="flex items-center space-x-2">
                                    <div className="flex">
                                      {renderStarRating(review.rating)}
                                    </div>
                                    <span className="text-sm font-semibold text-gray-900">
                                      {review.rating}.0
                                    </span>
                                  </div>
                                  <span className="text-xs text-gray-500">
                                    {review.timeFormatted}
                                  </span>
                                </div>
                                
                                {/* Review text */}
                                <p className="text-sm text-gray-700 mb-3 line-clamp-3">
                                  "{review.reviewText}"
                                </p>
                                
                                {/* Footer with reviewer and business info */}
                                <div className="flex items-center justify-between pt-2 border-t border-gray-100">
                                  <div className="flex items-center space-x-2">
                                    <div className="w-6 h-6 bg-gray-200 rounded-full flex items-center justify-center">
                                      <User size={12} className="text-gray-600" />
                                    </div>
                                    <div>
                                      <p className="text-xs font-medium text-gray-900">
                                        {review.reviewerInfo?.fullName || review.reviewerInfo?.name || 'Anonymous'}
                                      </p>
                                      <p className="text-xs text-gray-500">
                                        {review.reviewerInfo?.role?.charAt(0).toUpperCase() + review.reviewerInfo?.role?.slice(1) || 'Customer'}
                                      </p>
                                    </div>
                                  </div>
                                  
                                  {review.ownerInfo && (
                                    <div className="text-right">
                                      <p className="text-xs font-medium text-gray-700">
                                        {review.ownerInfo.businessName || review.ownerInfo.fullName || 'Business'}
                                      </p>
                                      <p className="text-xs text-gray-500">Owner</p>
                                    </div>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="text-center py-8">
                            <div className="mx-auto w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center mb-4">
                              <Star size={20} className="text-gray-400" />
                            </div>
                            <p className="text-gray-500">No reviews available</p>
                          </div>
                        )}
                        
                        {/* Summary footer */}
                        <div className="mt-6 pt-4 border-t border-gray-200">
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-gray-500">Total Reviews:</span>
                            <span className="font-medium text-gray-900">{stats.totalReviews}</span>
                          </div>
                          {reviews.length > 0 && (
                            <div className="flex items-center justify-between text-sm mt-2">
                              <span className="text-gray-500">Average Rating:</span>
                              <div className="flex items-center">
                                <div className="flex mr-2">
                                  {renderStarRating(Math.round(reviews.reduce((acc, review) => acc + review.rating, 0) / reviews.length))}
                                </div>
                                <span className="font-medium text-gray-900">
                                  {(reviews.reduce((acc, review) => acc + review.rating, 0) / reviews.length).toFixed(1)}
                                </span>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </main>
      </div>
    </div>
  );
};

export default Dashboard;