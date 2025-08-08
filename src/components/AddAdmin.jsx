// components/AddAdmin.js
import React, { useState, useEffect } from 'react';
import { createUserWithEmailAndPassword, signOut, signInWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc, serverTimestamp, getDoc, collection, getDocs, query, orderBy, updateDoc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL, getStorage } from 'firebase/storage';
import Sidebar from './layout/Sidebar';
import { 
  UserPlus, 
  Mail, 
  Lock, 
  User, 
  Phone, 
  MapPin, 
  Upload, 
  Eye, 
  EyeOff,
  CheckCircle,
  AlertCircle,
  Loader,
  Info,
  Users,
  Calendar,
  Edit,
  X,
  Save,
  AlertTriangle,
  UserX,
  UserCheck,
  Shield
} from 'lucide-react';

const AddAdmin = ({ user, auth, db }) => {
  const [formData, setFormData] = useState({
    name: '',
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
    contact: '',
    address: ''
  });
  
  const [profileImage, setProfileImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [success, setSuccess] = useState(false);
  const [debugInfo, setDebugInfo] = useState(null);
  const [activeTab, setActiveTab] = useState('create'); // 'create' or 'list'
  const [adminList, setAdminList] = useState([]);
  const [loadingAdmins, setLoadingAdmins] = useState(false);
  
  // Edit modal states
  const [editingAdmin, setEditingAdmin] = useState(null);
  const [editFormData, setEditFormData] = useState({});
  const [editLoading, setEditLoading] = useState(false);
  
  // Status change modal states
  const [changingStatusAdmin, setChangingStatusAdmin] = useState(null);
  const [statusChangeLoading, setStatusChangeLoading] = useState(false);

  const storage = getStorage();

  // Fetch admin list when component mounts or when switching to list tab
  useEffect(() => {
    if (activeTab === 'list') {
      fetchAdminList();
    }
  }, [activeTab]);

  const fetchAdminList = async () => {
    setLoadingAdmins(true);
    try {
      const q = query(collection(db, 'admins'), orderBy('createdAt', 'desc'));
      const querySnapshot = await getDocs(q);
      const admins = [];
      querySnapshot.forEach((doc) => {
        admins.push({
          id: doc.id,
          ...doc.data()
        });
      });
      setAdminList(admins);
    } catch (error) {
      console.error('Error fetching admin list:', error);
      setErrors({ general: 'Failed to fetch admin list' });
    } finally {
      setLoadingAdmins(false);
    }
  };

  const formatDate = (timestamp) => {
    if (!timestamp) return 'N/A';
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString();
  };

  // Handle edit admin
  const handleEditAdmin = (admin) => {
    setEditingAdmin(admin);
    setEditFormData({
      name: admin.name || '',
      username: admin.username || '',
      email: admin.email || '',
      contact: admin.contact || '',
      address: admin.address || ''
    });
    // Clear any existing errors
    setErrors({});
  };

  const handleEditFormChange = (e) => {
    const { name, value } = e.target;
    setEditFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleUpdateAdmin = async (e) => {
    e.preventDefault();
    if (!editingAdmin) return;

    // Basic validation
    if (!editFormData.name.trim() || !editFormData.username.trim() || !editFormData.email.trim()) {
      setErrors({ general: 'Name, username, and email are required' });
      return;
    }

    setEditLoading(true);
    setErrors({});
    
    try {
      const updateData = {
        name: editFormData.name.trim(),
        username: editFormData.username.trim(),
        email: editFormData.email.toLowerCase().trim(),
        contact: editFormData.contact.trim(),
        address: editFormData.address.trim(),
        updatedAt: serverTimestamp()
      };

      await updateDoc(doc(db, 'admins', editingAdmin.id), updateData);
      
      // Update local state
      setAdminList(prev => prev.map(admin => 
        admin.id === editingAdmin.id 
          ? { ...admin, ...updateData }
          : admin
      ));

      setEditingAdmin(null);
      setEditFormData({});
      
      // Show success message
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);

    } catch (error) {
      console.error('Error updating admin:', error);
      setErrors({ general: 'Failed to update admin: ' + error.message });
    } finally {
      setEditLoading(false);
    }
  };

  // Handle activate/deactivate admin
  const handleChangeAdminStatus = (admin) => {
    // Prevent disabling yourself
    if (admin.id === user?.uid && admin.isActive) {
      setErrors({ general: 'You cannot disable your own admin account' });
      return;
    }
    
    setChangingStatusAdmin(admin);
    // Clear any existing errors
    setErrors({});
  };

  const confirmChangeAdminStatus = async () => {
    if (!changingStatusAdmin) return;

    const newStatus = !changingStatusAdmin.isActive;
    setStatusChangeLoading(true);
    setErrors({});
    
    try {
      console.log('🔄 Starting admin status change...');
      console.log('👤 Admin:', changingStatusAdmin.name);
      console.log('📊 Current status:', changingStatusAdmin.isActive);
      console.log('🎯 New status:', newStatus);
      console.log('📍 Admin ID:', changingStatusAdmin.id);
      
      const updateData = {
        isActive: newStatus,
        updatedAt: serverTimestamp(),
        statusChangedAt: serverTimestamp()
      };

      console.log('💾 Updating Firestore document...');
      // Update in Firestore
      await updateDoc(doc(db, 'admins', changingStatusAdmin.id), updateData);
      console.log('✅ Firestore update completed');
      
      // CRITICAL: Wait a moment for Firestore to propagate
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Verify the update by reading back the document
      console.log('🔍 Verifying update...');
      const verifyDoc = await getDoc(doc(db, 'admins', changingStatusAdmin.id));
      if (verifyDoc.exists()) {
        const verifiedData = verifyDoc.data();
        console.log('📊 Verified document data:', verifiedData);
        console.log('✅ Verified isActive status:', verifiedData.isActive);
        console.log('🔍 Status type:', typeof verifiedData.isActive);
        
        if (verifiedData.isActive !== newStatus) {
          console.error('❌ STATUS UPDATE FAILED!');
          console.error('Expected:', newStatus, 'but got:', verifiedData.isActive);
          throw new Error('Status update verification failed - the change may not have been saved properly');
        } else {
          console.log('✅ STATUS UPDATE VERIFIED SUCCESSFULLY');
        }
      } else {
        throw new Error('Could not verify status update - document not found');
      }
      
      // Update local state with explicit value
      setAdminList(prev => prev.map(admin => 
        admin.id === changingStatusAdmin.id 
          ? { 
              ...admin, 
              isActive: newStatus,
              updatedAt: new Date(),
              statusChangedAt: new Date()
            }
          : admin
      ));
      
      setChangingStatusAdmin(null);
      
      // Show success message with more details
      setSuccess(true);
      const statusText = newStatus ? 'ACTIVATED' : 'DISABLED';
      console.log(`🎉 SUCCESS: Admin ${changingStatusAdmin.name} is now ${statusText}`);
      
      // Show browser alert for immediate feedback
      alert(`SUCCESS: Admin account ${changingStatusAdmin.name} has been ${statusText}.\n\nStatus: ${newStatus ? 'Active' : 'Disabled'}\nChange takes effect immediately.`);
      
      setTimeout(() => setSuccess(false), 5000);

    } catch (error) {
      console.error('❌ Error changing admin status:', error);
      setErrors({ general: 'Failed to change admin status: ' + error.message });
      alert('ERROR: Failed to change admin status - ' + error.message);
    } finally {
      setStatusChangeLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      // Validate file type
      if (!file.type.startsWith('image/')) {
        setErrors(prev => ({
          ...prev,
          profileImage: 'Please select a valid image file'
        }));
        return;
      }
      
      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        setErrors(prev => ({
          ...prev,
          profileImage: 'Image size should be less than 5MB'
        }));
        return;
      }
      
      setProfileImage(file);
      
      // Create preview
      const reader = new FileReader();
      reader.onload = (e) => {
        setImagePreview(e.target.result);
      };
      reader.readAsDataURL(file);
      
      // Clear any previous error
      if (errors.profileImage) {
        setErrors(prev => ({
          ...prev,
          profileImage: ''
        }));
      }
    }
  };

  const validateForm = () => {
    const newErrors = {};
    
    if (!formData.name.trim()) {
      newErrors.name = 'Name is required';
    }
    
    if (!formData.username.trim()) {
      newErrors.username = 'Username is required';
    } else if (formData.username.length < 3) {
      newErrors.username = 'Username must be at least 3 characters';
    }
    
    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email';
    }
    
    if (!formData.password) {
      newErrors.password = 'Password is required';
    } else if (formData.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters';
    }
    
    if (!formData.confirmPassword) {
      newErrors.confirmPassword = 'Please confirm your password';
    } else if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const uploadProfileImage = async (adminId) => {
    if (!profileImage) return '';
    
    try {
      const imageRef = ref(storage, `profile_images/${adminId}/admin_${Date.now()}_${profileImage.name}`);
      const snapshot = await uploadBytes(imageRef, profileImage);
      const downloadURL = await getDownloadURL(snapshot.ref);
      return downloadURL;
    } catch (error) {
      console.error('Error uploading image:', error);
      // Don't throw error - just return empty string and continue with admin creation
      return '';
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }
    
    setLoading(true);
    setErrors({});
    setDebugInfo(null);
    
    // Store current user credentials to re-authenticate later
    const currentUserEmail = user?.email;
    const currentUserPassword = sessionStorage.getItem('currentUserPassword'); // You'll need to store this during login
    
    try {
      console.log('Starting admin creation process...');
      
      // Step 1: Create user account
      console.log('Creating Firebase Auth user...');
      const userCredential = await createUserWithEmailAndPassword(
        auth, 
        formData.email.toLowerCase().trim(), 
        formData.password
      );
      
      const newUser = userCredential.user;
      console.log('Firebase Auth user created:', newUser.uid);
      
      // Step 2: Upload profile image if provided
      let profileImageUrl = '';
      let imageUploadWarning = '';
      if (profileImage) {
        console.log('Uploading profile image...');
        try {
          profileImageUrl = await uploadProfileImage(newUser.uid);
          if (profileImageUrl) {
            console.log('Profile image uploaded:', profileImageUrl);
          } else {
            imageUploadWarning = 'Profile image upload failed, but admin account was created successfully.';
            console.log('Image upload failed, continuing without image');
          }
        } catch (error) {
          imageUploadWarning = 'Profile image upload failed, but admin account was created successfully.';
          console.log('Image upload error, continuing without image:', error);
        }
      }
      
      // Step 3: Create admin document in Firestore
      const adminData = {
        uid: newUser.uid, // Add UID for easier queries
        name: formData.name.trim(),
        username: formData.username.trim(),
        email: formData.email.toLowerCase().trim(),
        contact: formData.contact.trim(),
        address: formData.address.trim(),
        role: 'admin',
        profileImage: profileImageUrl,
        isActive: true,
        isVerified: true,
        createdBy: user?.uid || 'system',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        permissions: {
          canCreateAdmin: true,
          canManageUsers: true,
          canManageCars: true,
          canManageBookings: true,
          canViewReports: true,
          canManageSettings: true
        }
      };
      
      console.log('Creating Firestore document...');
      await setDoc(doc(db, 'admins', newUser.uid), adminData);
      console.log('Firestore document created successfully');
      
      // Step 4: Verify document was created
      console.log('Verifying document creation...');
      const verifyDoc = await getDoc(doc(db, 'admins', newUser.uid));
      if (verifyDoc.exists()) {
        console.log('Document verification successful:', verifyDoc.data());
        
        setDebugInfo({
          success: true,
          adminUid: newUser.uid,
          adminEmail: formData.email.toLowerCase().trim(),
          documentExists: true,
          data: verifyDoc.data(),
          imageUploadWarning: imageUploadWarning
        });
      } else {
        throw new Error('Failed to verify admin document creation');
      }
      
      // Step 5: Sign out the newly created user and re-authenticate the current admin
      console.log('Signing out new user and re-authenticating current admin...');
      await signOut(auth);
      
      // Re-authenticate the current admin if we have their credentials
      if (currentUserEmail && currentUserPassword) {
        await signInWithEmailAndPassword(auth, currentUserEmail, currentUserPassword);
        console.log('Current admin re-authenticated');
      }
      
      setSuccess(true);
      
      // Refresh admin list if we're on the list tab
      if (activeTab === 'list') {
        fetchAdminList();
      }
      
      // Reset form
      setFormData({
        name: '',
        username: '',
        email: '',
        password: '',
        confirmPassword: '',
        contact: '',
        address: ''
      });
      setProfileImage(null);
      setImagePreview(null);
      
      // Hide success message after 10 seconds
      setTimeout(() => {
        setSuccess(false);
        setDebugInfo(null);
      }, 10000);
      
    } catch (error) {
      console.error('Error creating admin:', error);
      
      let errorMessage = 'Failed to create admin account';
      
      if (error.code === 'auth/email-already-in-use') {
        errorMessage = 'This email is already registered';
      } else if (error.code === 'auth/weak-password') {
        errorMessage = 'Password is too weak';
      } else if (error.code === 'auth/invalid-email') {
        errorMessage = 'Invalid email address';
      } else if (error.code === 'permission-denied') {
        errorMessage = 'Permission denied. Check Firestore security rules.';
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      setErrors({ general: errorMessage });
      
      // Add debug info for errors
      setDebugInfo({
        success: false,
        error: error.message,
        errorCode: error.code,
        stack: error.stack
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex h-screen bg-gray-100">
      <Sidebar currentPage="add-admin" />
      
      <div className="flex-1 lg:ml-64">
        <div className="p-6">
          <div className="max-w-2xl mx-auto">
            {/* Header */}
            <div className="mb-8">
              <h1 className="text-2xl font-bold text-gray-900 flex items-center">
                <UserPlus className="mr-3 text-blue-600" size={28} />
                Admin Management
              </h1>
              <p className="text-gray-600 mt-2">
                Create new administrator accounts and manage existing admin users
              </p>
            </div>

            {/* Tab Navigation */}
            <div className="mb-6">
              <div className="border-b border-gray-200">
                <nav className="-mb-px flex space-x-8">
                  <button
                    onClick={() => setActiveTab('create')}
                    className={`py-2 px-1 border-b-2 font-medium text-sm ${
                      activeTab === 'create'
                        ? 'border-blue-500 text-blue-600'
                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                    }`}
                  >
                    <UserPlus className="inline mr-2" size={16} />
                    Create Admin
                  </button>
                  <button
                    onClick={() => setActiveTab('list')}
                    className={`py-2 px-1 border-b-2 font-medium text-sm ${
                      activeTab === 'list'
                        ? 'border-blue-500 text-blue-600'
                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                    }`}
                  >
                    <Users className="inline mr-2" size={16} />
                    View Admin Users 
                  </button>
                </nav>
              </div>
            </div>

            {/* Admin List View */}
            {activeTab === 'list' && (
              <div className="bg-white rounded-lg shadow-md">
                <div className="px-6 py-4 border-b border-gray-200">
                  <div className="flex justify-between items-center">
                    <h3 className="text-lg font-medium text-gray-900">Admin Users</h3>
                    <div className="flex space-x-2">
                      <button
                        onClick={fetchAdminList}
                        disabled={loadingAdmins}
                        className="px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
                      >
                        {loadingAdmins ? 'Refreshing...' : 'Refresh'}
                      </button>
                      
                    </div>
                  </div>
                </div>

                {loadingAdmins ? (
                  <div className="flex justify-center items-center py-8">
                    <Loader className="animate-spin h-6 w-6 text-blue-600" />
                    <span className="ml-2 text-gray-600">Loading admin users...</span>
                  </div>
                ) : adminList.length === 0 ? (
                  <div className="text-center py-8">
                    <Users className="mx-auto h-12 w-12 text-gray-400" />
                    <h3 className="mt-2 text-sm font-medium text-gray-900">No admin users found</h3>
                    <p className="mt-1 text-sm text-gray-500">Get started by creating a new admin user.</p>
                    <div className="mt-6">
                      <button
                        onClick={() => setActiveTab('create')}
                        className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700"
                      >
                        <UserPlus className="mr-2 h-4 w-4" />
                        Create Admin
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Admin Details
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Contact Info
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Created
                          </th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {adminList.map((admin) => (
                          <tr key={admin.id} className="hover:bg-gray-50">
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="flex items-center">
                                <div className="flex-shrink-0 h-10 w-10">
                                  {admin.profileImage ? (
                                    <img
                                      className="h-10 w-10 rounded-full object-cover"
                                      src={admin.profileImage}
                                      alt={admin.name}
                                    />
                                  ) : (
                                    <div className="h-10 w-10 rounded-full bg-gray-200 flex items-center justify-center">
                                      <User className="h-5 w-5 text-gray-400" />
                                    </div>
                                  )}
                                </div>
                                <div className="ml-4">
                                  <div className="text-sm font-medium text-gray-900">
                                    {admin.name}
                                  </div>
                                  <div className="text-sm text-gray-500">@{admin.username}</div>
                                  <div className="text-sm text-gray-500">{admin.email}</div>
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="text-sm text-gray-900">
                                {admin.contact && (
                                  <div className="flex items-center">
                                    <Phone className="h-4 w-4 text-gray-400 mr-1" />
                                    {admin.contact}
                                  </div>
                                )}
                                {admin.address && (
                                  <div className="flex items-center mt-1">
                                    <MapPin className="h-4 w-4 text-gray-400 mr-1" />
                                    <span className="truncate max-w-xs">{admin.address}</span>
                                  </div>
                                )}
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                              <div className="flex items-center">
                                <Calendar className="h-4 w-4 text-gray-400 mr-1" />
                                {formatDate(admin.createdAt)}
                              </div>
                              {admin.createdBy && (
                                <div className="text-xs text-gray-400 mt-1">
                                  by: {admin.createdBy}
                                </div>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* Edit Admin Modal */}
            {editingAdmin && (
              <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
                <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
                  <div className="mt-3">
                    <div className="flex justify-between items-center mb-4">
                      <h3 className="text-lg font-medium text-gray-900">Edit Admin User</h3>
                      <button
                        onClick={() => {
                          setEditingAdmin(null);
                          setEditFormData({});
                          setErrors({});
                        }}
                        className="text-gray-400 hover:text-gray-600"
                      >
                        <X className="h-6 w-6" />
                      </button>
                    </div>
                    
                    <form onSubmit={handleUpdateAdmin} className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Full Name *
                        </label>
                        <input
                          type="text"
                          name="name"
                          value={editFormData.name}
                          onChange={handleEditFormChange}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                          required
                        />
                      </div>
                      
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Username *
                        </label>
                        <input
                          type="text"
                          name="username"
                          value={editFormData.username}
                          onChange={handleEditFormChange}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                          required
                        />
                      </div>
                      
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Email *
                        </label>
                        <input
                          type="email"
                          name="email"
                          value={editFormData.email}
                          onChange={handleEditFormChange}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                          required
                        />
                      </div>
                      
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Contact Number
                        </label>
                        <input
                          type="tel"
                          name="contact"
                          value={editFormData.contact}
                          onChange={handleEditFormChange}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                      
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Address
                        </label>
                        <input
                          type="text"
                          name="address"
                          value={editFormData.address}
                          onChange={handleEditFormChange}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                      
                      <div className="flex justify-end space-x-3 pt-4">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingAdmin(null);
                            setEditFormData({});
                            setErrors({});
                          }}
                          className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
                          disabled={editLoading}
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 flex items-center"
                          disabled={editLoading}
                        >
                          {editLoading ? (
                            <>
                              <Loader className="animate-spin mr-2 h-4 w-4" />
                              Updating...
                            </>
                          ) : (
                            <>
                              <Save className="mr-2 h-4 w-4" />
                              Update Admin
                            </>
                          )}
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              </div>
            )}

            {/* Status Change Confirmation Modal */}
            {changingStatusAdmin && (
              <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
                <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
                  <div className="mt-3 text-center">
                    <div className={`mx-auto flex items-center justify-center h-12 w-12 rounded-full mb-4 ${
                      changingStatusAdmin.isActive ? 'bg-red-100' : 'bg-green-100'
                    }`}>
                      {changingStatusAdmin.isActive ? (
                        <UserX className="h-6 w-6 text-red-600" />
                      ) : (
                        <UserCheck className="h-6 w-6 text-green-600" />
                      )}
                    </div>
                    <h3 className="text-lg font-medium text-gray-900 mb-2">
                      {changingStatusAdmin.isActive ? 'Disable' : 'Activate'} Admin User
                    </h3>
                    <p className="text-sm text-gray-500 mb-4">
                      Are you sure you want to {changingStatusAdmin.isActive ? 'disable' : 'activate'} <strong>{changingStatusAdmin.name}</strong>?
                    </p>
                    
                    <div className={`border rounded-md p-3 mb-4 ${
                      changingStatusAdmin.isActive ? 'bg-yellow-50 border-yellow-200' : 'bg-blue-50 border-blue-200'
                    }`}>
                      <div className="flex">
                        <AlertTriangle className={`h-5 w-5 mr-2 flex-shrink-0 mt-0.5 ${
                          changingStatusAdmin.isActive ? 'text-yellow-400' : 'text-blue-400'
                        }`} />
                        <div className={`text-sm ${
                          changingStatusAdmin.isActive ? 'text-yellow-700' : 'text-blue-700'
                        }`}>
                          {changingStatusAdmin.isActive ? (
                            <>
                              <p><strong>This will:</strong></p>
                              <ul className="list-disc list-inside mt-1 text-xs">
                                <li>Prevent the admin from logging in</li>
                                <li>Revoke access to admin functions</li>
                                <li>Keep all data intact for future activation</li>
                              </ul>
                            </>
                          ) : (
                            <>
                              <p><strong>This will:</strong></p>
                              <ul className="list-disc list-inside mt-1 text-xs">
                                <li>Allow the admin to login again</li>
                                <li>Restore full admin privileges</li>
                                <li>Reactivate all admin functions</li>
                              </ul>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex justify-center space-x-3">
                      <button
                        onClick={() => {
                          setChangingStatusAdmin(null);
                          setErrors({});
                        }}
                        className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
                        disabled={statusChangeLoading}
                      >
                        Cancel
                      </button>
                      <button
                        onClick={confirmChangeAdminStatus}
                        className={`px-4 py-2 text-white rounded-md disabled:opacity-50 flex items-center ${
                          changingStatusAdmin.isActive 
                            ? 'bg-red-600 hover:bg-red-700' 
                            : 'bg-green-600 hover:bg-green-700'
                        }`}
                        disabled={statusChangeLoading}
                      >
                        {statusChangeLoading ? (
                          <>
                            <Loader className="animate-spin mr-2 h-4 w-4" />
                            {changingStatusAdmin.isActive ? 'Disabling...' : 'Activating...'}
                          </>
                        ) : (
                          <>
                            {changingStatusAdmin.isActive ? (
                              <>
                                <UserX className="mr-2 h-4 w-4" />
                                Disable Admin
                              </>
                            ) : (
                              <>
                                <UserCheck className="mr-2 h-4 w-4" />
                                Activate Admin
                              </>
                            )}
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Create Admin Form */}
            {activeTab === 'create' && (
              <>
            {/* Debug Info */}
            {debugInfo && (
              <div className={`mb-6 p-4 border rounded-lg ${
                debugInfo.success ? 'bg-blue-50 border-blue-200' : 'bg-yellow-50 border-yellow-200'
              }`}>
                <div className="flex items-start">
                  <Info className={`mr-3 mt-0.5 ${
                    debugInfo.success ? 'text-blue-500' : 'text-yellow-500'
                  }`} size={20} />
                  <div className="flex-1">
                    <p className={`font-medium ${
                      debugInfo.success ? 'text-blue-800' : 'text-yellow-800'
                    }`}>
                      Debug Information
                    </p>
                    <div className={`text-sm mt-1 ${
                      debugInfo.success ? 'text-blue-600' : 'text-yellow-600'
                    }`}>
                      {debugInfo.success ? (
                        <>
                          <p><strong>Admin UID:</strong> {debugInfo.adminUid}</p>
                          <p><strong>Admin Email:</strong> {debugInfo.adminEmail}</p>
                          <p><strong>Document Created:</strong> {debugInfo.documentExists ? 'Yes' : 'No'}</p>
                          <p><strong>Collection:</strong> admins</p>
                        </>
                      ) : (
                        <>
                          <p><strong>Error:</strong> {debugInfo.error}</p>
                          {debugInfo.errorCode && <p><strong>Error Code:</strong> {debugInfo.errorCode}</p>}
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Success Message */}
            {success && (
              <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg flex items-center">
                <CheckCircle className="text-green-500 mr-3" size={20} />
                <div>
                  <p className="text-green-800 font-medium">
                    {activeTab === 'create' ? 'Admin account created successfully!' : 'Admin status updated successfully!'}
                  </p>
                  {activeTab === 'create' ? (
                    <p className="text-green-600 text-sm">
                      The new admin can login immediately using:
                      <br />
                      <strong>Email:</strong> {debugInfo?.adminEmail}
                      <br />
                      <strong>Role:</strong> Admin
                    </p>
                  ) : (
                    <p className="text-green-600 text-sm">
                      Admin account status has been changed. The change takes effect immediately.
                    </p>
                  )}
                  {debugInfo?.imageUploadWarning && (
                    <p className="text-yellow-600 text-sm mt-2">
                      ⚠️ {debugInfo.imageUploadWarning}
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Error Message */}
            {errors.general && (
              <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-center">
                <AlertCircle className="text-red-500 mr-3" size={20} />
                <p className="text-red-800">{errors.general}</p>
              </div>
            )}

            {/* Current User Info */}
            <div className="mb-6 p-4 bg-gray-50 border border-gray-200 rounded-lg">
              <p className="text-sm text-gray-600">
                <strong>Creating as:</strong> {user?.email || 'Unknown'} 
                <span className="ml-2 text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
                  {user?.uid ? 'Authenticated' : 'Not Authenticated'}
                </span>
              </p>
            </div>

            {/* Form */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Profile Image Upload */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Profile Image (Optional)
                  </label>
                  <div className="flex items-center space-x-4">
                    {imagePreview ? (
                      <img
                        src={imagePreview}
                        alt="Profile preview"
                        className="h-20 w-20 rounded-full object-cover border-2 border-gray-300"
                      />
                    ) : (
                      <div className="h-20 w-20 rounded-full bg-gray-200 flex items-center justify-center border-2 border-gray-300">
                        <User className="text-gray-400" size={32} />
                      </div>
                    )}
                    <div>
                      <input
                        type="file"
                        id="profileImage"
                        accept="image/*"
                        onChange={handleImageChange}
                        className="hidden"
                      />
                      <label
                        htmlFor="profileImage"
                        className="cursor-pointer inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
                      >
                        <Upload className="mr-2" size={16} />
                        Upload Image
                      </label>
                      <p className="text-xs text-gray-500 mt-1">Max size: 5MB</p>
                    </div>
                  </div>
                  {errors.profileImage && (
                    <p className="text-red-500 text-sm mt-1">{errors.profileImage}</p>
                  )}
                </div>

                {/* Name and Username */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Full Name *
                    </label>
                    <div className="relative">
                      <User className="absolute left-3 top-3 text-gray-400" size={20} />
                      <input
                        type="text"
                        name="name"
                        value={formData.name}
                        onChange={handleInputChange}
                        className={`w-full pl-10 pr-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                          errors.name ? 'border-red-500' : 'border-gray-300'
                        }`}
                        placeholder="Enter full name"
                      />
                    </div>
                    {errors.name && (
                      <p className="text-red-500 text-sm mt-1">{errors.name}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Username *
                    </label>
                    <div className="relative">
                      <User className="absolute left-3 top-3 text-gray-400" size={20} />
                      <input
                        type="text"
                        name="username"
                        value={formData.username}
                        onChange={handleInputChange}
                        className={`w-full pl-10 pr-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                          errors.username ? 'border-red-500' : 'border-gray-300'
                        }`}
                        placeholder="Enter username"
                      />
                    </div>
                    {errors.username && (
                      <p className="text-red-500 text-sm mt-1">{errors.username}</p>
                    )}
                  </div>
                </div>

                {/* Email */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Email Address *
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-3 text-gray-400" size={20} />
                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      className={`w-full pl-10 pr-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                        errors.email ? 'border-red-500' : 'border-gray-300'
                      }`}
                      placeholder="Enter email address"
                    />
                  </div>
                  {errors.email && (
                    <p className="text-red-500 text-sm mt-1">{errors.email}</p>
                  )}
                </div>

                {/* Password Fields */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Password *
                    </label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-3 text-gray-400" size={20} />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        name="password"
                        value={formData.password}
                        onChange={handleInputChange}
                        className={`w-full pl-10 pr-10 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                          errors.password ? 'border-red-500' : 'border-gray-300'
                        }`}
                        placeholder="Enter password"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-3 text-gray-400 hover:text-gray-600"
                      >
                        {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                      </button>
                    </div>
                    {errors.password && (
                      <p className="text-red-500 text-sm mt-1">{errors.password}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Confirm Password *
                    </label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-3 text-gray-400" size={20} />
                      <input
                        type={showConfirmPassword ? 'text' : 'password'}
                        name="confirmPassword"
                        value={formData.confirmPassword}
                        onChange={handleInputChange}
                        className={`w-full pl-10 pr-10 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                          errors.confirmPassword ? 'border-red-500' : 'border-gray-300'
                        }`}
                        placeholder="Confirm password"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className="absolute right-3 top-3 text-gray-400 hover:text-gray-600"
                      >
                        {showConfirmPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                      </button>
                    </div>
                    {errors.confirmPassword && (
                      <p className="text-red-500 text-sm mt-1">{errors.confirmPassword}</p>
                    )}
                  </div>
                </div>

                {/* Contact and Address */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Contact Number
                    </label>
                    <div className="relative">
                      <Phone className="absolute left-3 top-3 text-gray-400" size={20} />
                      <input
                        type="tel"
                        name="contact"
                        value={formData.contact}
                        onChange={handleInputChange}
                        className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="Enter contact number"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Address
                    </label>
                    <div className="relative">
                      <MapPin className="absolute left-3 top-3 text-gray-400" size={20} />
                      <input
                        type="text"
                        name="address"
                        value={formData.address}
                        onChange={handleInputChange}
                        className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="Enter address"
                      />
                    </div>
                  </div>
                </div>

                {/* Admin Role Info */}
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <div className="flex items-center">
                    <CheckCircle className="text-blue-500 mr-3" size={20} />
                    <div>
                      <p className="text-blue-800 font-medium">Admin Account Features</p>
                      <p className="text-blue-600 text-sm">
                        This account will have full administrative privileges including user management, 
                        car management, booking oversight, and system settings access.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Submit Button */}
                <div className="flex justify-end space-x-4 pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      setFormData({
                        name: '',
                        username: '',
                        email: '',
                        password: '',
                        confirmPassword: '',
                        contact: '',
                        address: ''
                      });
                      setProfileImage(null);
                      setImagePreview(null);
                      setErrors({});
                      setDebugInfo(null);
                    }}
                    className="px-6 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    disabled={loading}
                  >
                    Reset Form
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
                  >
                    {loading ? (
                      <>
                        <Loader className="animate-spin mr-2" size={16} />
                        Creating Admin...
                      </>
                    ) : (
                      <>
                        <UserPlus className="mr-2" size={16} />
                        Create Admin Account
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AddAdmin;