import React, { useState, useEffect, useRef } from 'react';
import { 
  getFirestore, 
  collection, 
  getDocs, 
  doc, 
  deleteDoc, 
  query, 
  where,
  updateDoc,
  serverTimestamp,
  addDoc
} from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import { getStorage, ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import Sidebar from './layout/Sidebar';
import { 
  Edit, 
  Trash2, 
  X, 
  Search, 
  ArrowLeft, 
  Filter, 
  Mail,
  Phone,
  MapPin,
  Shield,
  UserCircle,
  AlertTriangle,
  CheckCircle,
  Car,
  Eye,
  Calendar,
  ClipboardCheck,
  CreditCard,
  FileText,
  Key,
  History,
  Clock,
  Save,
  Upload,
  File,
  Image,
  Loader
} from 'lucide-react';

const Renters = ({ user, db: propDb }) => {
  const [renters, setRenters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [selectedRenter, setSelectedRenter] = useState(null);
  const [activeTab, setActiveTab] = useState('info');
  const [searchTerm, setSearchTerm] = useState('');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  
  // File upload state
  const [selectedFile, setSelectedFile] = useState(null);
  const [filePreview, setFilePreview] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [documentType, setDocumentType] = useState('Driver\'s License');
  const [documentNumber, setDocumentNumber] = useState('');
  const [issuedDate, setIssuedDate] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const fileInputRef = useRef(null);
  
  // Edit renter form state
  const [editRenter, setEditRenter] = useState({
    id: '',
    name: '',
    email: '',
    contact: '',
    address: '',
    status: 'active',
  });
  
  const [editFormErrors, setEditFormErrors] = useState({});
  const [uploadFormErrors, setUploadFormErrors] = useState({});
  const [editError, setEditError] = useState('');
  const [editLoading, setEditLoading] = useState(false);
  
  // Sample rental history data for demonstration
  const [rentalHistory, setRentalHistory] = useState([
    {
      id: 'rental1',
      renterId: 'renter1',
      carModel: 'Tesla Model 3',
      licensePlate: 'XYZ-789',
      startDate: '2025-03-10',
      endDate: '2025-03-15',
      totalAmount: 350,
      status: 'completed'
    },
    {
      id: 'rental2',
      renterId: 'renter1',
      carModel: 'Toyota Camry',
      licensePlate: 'ABC-123',
      startDate: '2025-02-20',
      endDate: '2025-02-22',
      totalAmount: 120,
      status: 'completed'
    },
    {
      id: 'rental3',
      renterId: 'renter2',
      carModel: 'Honda Civic',
      licensePlate: 'DEF-456',
      startDate: '2025-04-05',
      endDate: '2025-04-10',
      totalAmount: 250,
      status: 'active'
    }
  ]);
  
  // Customer ID information
  const [customerIDs, setCustomerIDs] = useState([
    {
      id: 'id1',
      renterId: 'renter1',
      type: 'Driver\'s License',
      number: 'DL-123456789',
      issuedDate: '2020-01-15',
      expiryDate: '2030-01-15',
      isVerified: true,
      verificationDate: '2025-01-10',
      fileUrl: 'https://example.com/fake-id-url.jpg'
    },
    {
      id: 'id2',
      renterId: 'renter1',
      type: 'Passport',
      number: 'P12345678',
      issuedDate: '2021-03-20',
      expiryDate: '2031-03-20',
      isVerified: true,
      verificationDate: '2025-01-10',
      fileUrl: 'https://example.com/fake-passport-url.jpg'
    },
    {
      id: 'id3',
      renterId: 'renter2',
      type: 'Driver\'s License',
      number: 'DL-987654321',
      issuedDate: '2022-05-10',
      expiryDate: '2032-05-10',
      isVerified: true,
      verificationDate: '2025-02-15',
      fileUrl: 'https://example.com/fake-id-url2.jpg'
    }
  ]);
  
  // Sample payment methods for demonstration
  const [paymentMethods, setPaymentMethods] = useState([
    {
      id: 'pm1',
      renterId: 'renter1',
      type: 'Credit Card',
      cardType: 'Visa',
      lastFourDigits: '4567',
      expiryDate: '05/28',
      isDefault: true
    },
    {
      id: 'pm2',
      renterId: 'renter2',
      type: 'Credit Card',
      cardType: 'MasterCard',
      lastFourDigits: '8901',
      expiryDate: '11/27',
      isDefault: true
    }
  ]);
  
  const auth = getAuth();
  const db = propDb || getFirestore();
  const storage = getStorage();
  
  // Handle document approval
  const handleApproveDocument = async (documentId, renterId) => {
    try {
      // Update document in Firestore
      const docRef = doc(db, 'customerIDs', documentId);
      await updateDoc(docRef, {
        isVerified: true,
        verificationDate: serverTimestamp(),
        verifiedBy: user.uid || 'admin'
      });
      
      // Update local state
      setCustomerIDs(customerIDs.map(doc => 
        doc.id === documentId 
          ? { ...doc, isVerified: true, verificationDate: new Date().toISOString() }
          : doc
      ));
      
      // Show success message (you can implement a toast notification here)
      console.log('Document approved successfully');
    } catch (error) {
      console.error('Error approving document:', error);
    }
  };
  
  // Handle document resubmission request
  const handleRequestResubmission = async (documentId, renterId) => {
    try {
      // Update document in Firestore
      const docRef = doc(db, 'customerIDs', documentId);
      await updateDoc(docRef, {
        isVerified: false,
        requiresResubmission: true,
        resubmissionRequestedAt: serverTimestamp(),
        resubmissionRequestedBy: user.uid || 'admin'
      });
      
      // Update local state
      setCustomerIDs(customerIDs.map(doc => 
        doc.id === documentId 
          ? { ...doc, isVerified: false, requiresResubmission: true }
          : doc
      ));
      
      // Show success message (you can implement a toast notification here)
      console.log('Resubmission requested successfully');
    } catch (error) {
      console.error('Error requesting resubmission:', error);
    }
  };
  
  const toggleSidebar = () => {
    setIsSidebarCollapsed(!isSidebarCollapsed);
  };
  
  // Add custom styles for the renters page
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
      
      .modal-glassmorphism {
        background: rgba(255, 255, 255, 0.9);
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
      
      .btn-outline {
        border: 1px solid #2d3748;
        color: #2d3748;
        background: transparent;
        transition: all 0.2s ease;
      }
      
      .btn-outline:hover {
        background: rgba(45, 55, 72, 0.05);
      }
      
      .btn-danger {
        background: #e53e3e;
        color: white;
        transition: all 0.2s ease;
      }
      
      .btn-danger:hover {
        background: #c53030;
      }
      
      .renter-row {
        transition: all 0.2s ease;
      }
      
      .renter-row:hover {
        background-color: rgba(243, 244, 246, 0.7);
      }
      
      .avatar {
        transition: all 0.2s ease;
      }
      
      .renter-row:hover .avatar {
        transform: scale(1.05);
      }
      
      .tab-button {
        transition: all 0.2s ease;
      }
      
      .tab-button.active {
        border-bottom: 2px solid #2d3748;
        color: #2d3748;
        font-weight: 500;
      }
      
      .tab-button:not(.active) {
        color: #6B7280;
      }
      
      .credential-card {
        transition: all 0.2s ease;
      }
      
      .credential-card:hover {
        transform: translateY(-2px);
        box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.1);
      }
      
      .status-pill {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        padding: 0.25rem 0.75rem;
        border-radius: 9999px;
        font-size: 0.75rem;
        font-weight: 500;
      }
      
      .status-pill.active {
        background-color: rgba(16, 185, 129, 0.1);
        color: rgb(16, 185, 129);
      }
      
      .status-pill.inactive {
        background-color: rgba(229, 62, 62, 0.1);
        color: rgb(229, 62, 62);
      }
      
      .status-pill.completed {
        background-color: rgba(79, 70, 229, 0.1);
        color: rgb(79, 70, 229);
      }
      
      .status-pill.expired {
        background-color: rgba(245, 158, 11, 0.1);
        color: rgb(245, 158, 11);
      }
      
      .verification-badge {
        display: inline-flex;
        align-items: center;
        padding: 0.125rem 0.5rem;
        border-radius: 9999px;
        font-size: 0.75rem;
        font-weight: 500;
      }
      
      .verification-badge.verified {
        background-color: rgba(16, 185, 129, 0.1);
        color: rgb(16, 185, 129);
      }
      
      .verification-badge.pending {
        background-color: rgba(245, 158, 11, 0.1);
        color: rgb(245, 158, 11);
      }
      
      .file-drop-area {
        border: 2px dashed #e5e7eb;
        border-radius: 0.5rem;
        padding: 2rem;
        text-align: center;
        cursor: pointer;
        transition: all 0.2s ease;
      }
      
      .file-drop-area:hover, .file-drop-area.dragover {
        border-color: #2d3748;
        background-color: rgba(45, 55, 72, 0.05);
      }
      
      .progress-bar {
        height: 6px;
        border-radius: 3px;
        background-color: #e5e7eb;
        overflow: hidden;
      }
      
      .progress-bar-inner {
        height: 100%;
        background-color: #2d3748;
        transition: width 0.3s ease;
      }
      
      .file-preview {
        border-radius: 0.5rem;
        overflow: hidden;
        max-height: 200px;
        margin: 1rem auto;
        box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);
      }
      
      .file-preview img {
        width: 100%;
        height: 100%;
        object-fit: cover;
      }
      
      .file-preview-pdf {
        background-color: #f9f9f9;
        border: 1px solid #e5e7eb;
        border-radius: 0.5rem;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 1rem;
        margin: 1rem auto;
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
  
  // Fetch renters on component mount
  useEffect(() => {
    const fetchRenters = async () => {
      try {
        if (!db) return;
        
        const rentersQuery = query(collection(db, 'users'), where('role', '==', 'client'));
        const querySnapshot = await getDocs(rentersQuery);
        
        const rentersData = querySnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));
        
        // For demo purposes, assign some IDs that match our sample data
        const updatedRenters = rentersData.map((renter, index) => {
          if (index === 0) {
            return { ...renter, demoId: 'renter1' };
          } else if (index === 1) {
            return { ...renter, demoId: 'renter2' };
          }
          return renter;
        });
        
        setRenters(updatedRenters);
        
        // Add a small delay to demonstrate loading animation
        setTimeout(() => {
          setLoading(false);
        }, 600);
      } catch (error) {
        console.error('Error fetching renters:', error);
        setLoading(false);
      }
    };
    
    fetchRenters();
  }, [db]);
  
  // Fetch customer IDs from Firestore
  useEffect(() => {
    const fetchCustomerIDs = async () => {
      try {
        if (!db) return;
        
        const idsQuery = query(collection(db, 'customerIDs'));
        const querySnapshot = await getDocs(idsQuery);
        
        const idsData = querySnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));
        
        if (idsData.length > 0) {
          setCustomerIDs(idsData);
        }
      } catch (error) {
        console.error('Error fetching customer IDs:', error);
      }
    };
    
    fetchCustomerIDs();
  }, [db]);
  
  const resetEditForm = () => {
    setEditRenter({
      id: '',
      name: '',
      email: '',
      contact: '',
      address: '',
      status: 'active',
    });
    setEditFormErrors({});
    setEditError('');
  };
  
  const resetUploadForm = () => {
    setSelectedFile(null);
    setFilePreview(null);
    setDocumentType('Driver\'s License');
    setDocumentNumber('');
    setIssuedDate('');
    setExpiryDate('');
    setUploadProgress(0);
    setUploadError('');
    setUploadFormErrors({});
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };
  
  const validateEditForm = () => {
    const errors = {};
    
    if (!editRenter.name?.trim()) errors.name = 'Name is required';
    if (!editRenter.contact?.trim()) errors.contact = 'Contact number is required';
    if (!editRenter.address?.trim()) errors.address = 'Address is required';
    
    setEditFormErrors(errors);
    return Object.keys(errors).length === 0;
  };
  
  const validateUploadForm = () => {
    const errors = {};
    
    if (!selectedFile) errors.file = 'Please select a file to upload';
    if (!documentType?.trim()) errors.documentType = 'Document type is required';
    if (!documentNumber?.trim()) errors.documentNumber = 'Document number is required';
    if (!issuedDate) errors.issuedDate = 'Issue date is required';
    if (!expiryDate) errors.expiryDate = 'Expiry date is required';
    if (issuedDate && expiryDate && new Date(issuedDate) > new Date(expiryDate)) {
      errors.expiryDate = 'Expiry date must be after issue date';
    }
    
    setUploadFormErrors(errors);
    return Object.keys(errors).length === 0;
  };
  
  const handleEditClick = (renter) => {
    setEditRenter({
      id: renter.id,
      name: renter.name || '',
      email: renter.email || '',
      contact: renter.contact || '',
      address: renter.address || '',
      status: renter.status || 'active',
    });
    setShowEditModal(true);
  };
  
  const handleViewClick = (renter) => {
    setSelectedRenter(renter);
    setActiveTab('info');
    setShowViewModal(true);
  };
  
  const handleUpdateRenter = async (e) => {
    e.preventDefault();
    
    if (!validateEditForm()) return;
    
    setEditLoading(true);
    setEditError('');
    
    try {
      // Update renter in Firestore
      const renterRef = doc(db, 'users', editRenter.id);
      await updateDoc(renterRef, {
        name: editRenter.name,
        contact: editRenter.contact,
        address: editRenter.address,
        status: editRenter.status,
        updatedAt:serverTimestamp(),
      });
      
      // Update local state
      setRenters(renters.map(renter => 
        renter.id === editRenter.id ? { ...renter, ...editRenter } : renter
      ));
      
      // Close modal and reset form
      setShowEditModal(false);
      resetEditForm();
      
    } catch (error) {
      console.error('Error updating renter:', error);
      setEditError('Failed to update customer: ' + error.message);
    } finally {
      setEditLoading(false);
    }
  };
  
  const handleEditInputChange = (e) => {
    const { name, value } = e.target;
    setEditRenter({
      ...editRenter,
      [name]: value
    });
    
    // Clear error for this field when user types
    if (editFormErrors[name]) {
      setEditFormErrors({
        ...editFormErrors,
        [name]: ''
      });
    }
  };
  
  const handleDeleteClick = (renter) => {
    setSelectedRenter(renter);
    setShowDeleteModal(true);
  };
  
  const confirmDelete = async () => {
    if (!selectedRenter) return;
    
    try {
      // Delete from Firestore using the document ID directly
      await deleteDoc(doc(db, 'users', selectedRenter.id));
      
      // Update local state
      setRenters(renters.filter(renter => renter.id !== selectedRenter.id));
      
      // Close modal
      setShowDeleteModal(false);
      setSelectedRenter(null);
      
    } catch (error) {
      console.error('Error deleting renter:', error);
    }
  };
  
  // Filter renters based on search term
  const filteredRenters = renters.filter(renter => 
    renter.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    renter.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    renter.contact?.includes(searchTerm)
  );
  
  // Get rental history for selected renter
  const getRentalHistory = (renterId) => {
    return rentalHistory.filter(rental => rental.renterId === renterId);
  };
  
  // Get ID documents for selected renter
  const getCustomerIDs = (renterId) => {
    return customerIDs.filter(id => 
      id.renterId === renterId || 
      id.uid === renterId || 
      id.renterId === (selectedRenter && selectedRenter.demoId)
    );
  };
  
  // Get payment methods for selected renter
  const getPaymentMethods = (renterId) => {
    return paymentMethods.filter(payment => payment.renterId === renterId);
  };
  
  // Format date for display
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };
  
  // Open upload document modal
  const handleUploadDocumentClick = (renter) => {
    setSelectedRenter(renter);
    resetUploadForm();
    setShowUploadModal(true);
  };
  
  // Handle file selection
  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    setSelectedFile(file);
    
    // Create file preview
    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (e) => {
        setFilePreview(e.target.result);
      };
      reader.readAsDataURL(file);
    } else if (file.type === 'application/pdf') {
      setFilePreview('pdf');
    } else {
      setFilePreview('document');
    }
    
    // Clear file error if it exists
    if (uploadFormErrors.file) {
      setUploadFormErrors({
        ...uploadFormErrors,
        file: ''
      });
    }
  };
  
  // Handle drag and drop events
  const handleDragOver = (e) => {
    e.preventDefault();
    e.currentTarget.classList.add('dragover');
  };
  
  const handleDragLeave = (e) => {
    e.currentTarget.classList.remove('dragover');
  };
  
  const handleDrop = (e) => {
    e.preventDefault();
    e.currentTarget.classList.remove('dragover');
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0];
      
      // Update the file input value
      if (fileInputRef.current) {
        // Create a DataTransfer object to set the file to the input
        const dataTransfer = new DataTransfer();
        dataTransfer.items.add(file);
        fileInputRef.current.files = dataTransfer.files;
      }
      
      // Trigger the file change handler
      handleFileChange({ target: { files: [file] } });
    }
  };
  
  // Handle upload of document
  const handleUploadDocument = async (e) => {
    e.preventDefault();
    
    if (!validateUploadForm()) return;
    
    setIsUploading(true);
    setUploadError('');
    
    try {
      // Generate a unique filename
      const timestamp = new Date().getTime();
      const fileExtension = selectedFile.name.split('.').pop();
      const filename = `id_docs/${selectedRenter.id}/${documentType.replace(/\s+/g, '_')}_${timestamp}.${fileExtension}`;
      
      // Create a storage reference
      const storageRef = ref(storage, filename);
      
      // Upload file with progress monitoring
      const uploadTask = uploadBytesResumable(storageRef, selectedFile);
      
      uploadTask.on('state_changed', 
        (snapshot) => {
          // Track upload progress
          const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
          setUploadProgress(progress);
        },
        (error) => {
          // Handle unsuccessful uploads
          console.error('Upload error:', error);
          setUploadError('Failed to upload document: ' + error.message);
          setIsUploading(false);
        },
        async () => {
          // Handle successful upload
          // Get the download URL
          const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
          
          // Add document info to Firestore
          const docData = {
            renterId: selectedRenter.uid || selectedRenter.id,
            uid: selectedRenter.uid || selectedRenter.id,
            type: documentType,
            number: documentNumber,
            issuedDate: issuedDate,
            expiryDate: expiryDate,
            fileUrl: downloadURL,
            fileName: selectedFile.name,
            fileType: selectedFile.type,
            fileSize: selectedFile.size,
            isVerified: false,
            requiresResubmission: false,
            uploadedAt: serverTimestamp(),
          };
          
          // Add to Firestore collection
          const docRef = await addDoc(collection(db, 'customerIDs'), docData);
          
          // Update local state with the new document
          const newDocument = {
            id: docRef.id,
            ...docData,
          };
          
          setCustomerIDs([...customerIDs, newDocument]);
          
          // Reset the form and close the modal
          resetUploadForm();
          setShowUploadModal(false);
          setIsUploading(false);
          
          // Set the tab to 'info' to show the newly uploaded document
          setActiveTab('info');
        }
      );
    } catch (error) {
      console.error('Upload document error:', error);
      setUploadError('Failed to upload document: ' + error.message);
      setIsUploading(false);
    }
  };

  return (
    <div className="flex h-screen bg-pattern">
      <Sidebar currentPage="renters" />
      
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
              <h1 className="text-xl font-semibold text-gray-800">Customers</h1>
            </div>
          </div>
        </header>
        
        <main className="flex-1 overflow-x-hidden overflow-y-auto custom-scrollbar">
          <div className="container px-4 sm:px-6 py-8 mx-auto">
            {/* Dashboard Header */}
            <div className="mb-6 animate-fadeIn">
              <h2 className="text-2xl font-bold text-gray-800 mb-2">Customer Management</h2>
              <p className="text-gray-500">View and manage clients who rent vehicles</p>
            </div>
            
            {/* Search and Filter */}
            <div className="mb-6 animate-fadeIn">
              <div className="card-glassmorphism rounded-lg p-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="relative flex-1">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Search size={18} className="text-gray-400" />
                    </div>
                    <input
                      type="text"
                      placeholder="Search by name, email or contact..."
                      className="input-field w-full pl-10 pr-4 py-2 rounded-md focus:outline-none"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                  </div>
                  
                  <div className="flex items-center">
                    <button className="p-2 rounded-md text-gray-500 hover:text-gray-700 hover:bg-gray-100 focus:outline-none">
                      <Filter size={18} />
                    </button>
                    <span className="mx-2 text-sm text-gray-500">
                      {filteredRenters.length} {filteredRenters.length === 1 ? 'customer' : 'customers'} found
                    </span>
                  </div>
                </div>
              </div>
            </div>
            
            {loading ? (
              <div className="flex justify-center my-10">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-700"></div>
              </div>
            ) : (
              <div className="card-glassmorphism rounded-lg overflow-hidden animate-fadeIn shadow-sm">
                {filteredRenters.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead>
                        <tr className="bg-gray-50 bg-opacity-80">
                          <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Client
                          </th>
                          <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Contact Information
                          </th>
                          <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Address
                          </th>
                          <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Status
                          </th>
                          <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Actions
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200">
                        {filteredRenters.map((renter, index) => (
                          <tr key={renter.id} className="renter-row" style={{ animationDelay: `${index * 50}ms` }}>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="flex items-center">
                                <div className="avatar flex-shrink-0 h-10 w-10 rounded-full bg-gray-200 flex items-center justify-center overflow-hidden shadow-sm">
                                  {renter.profileImage ? (
                                    <img src={renter.profileImage} alt={renter.name} className="h-full w-full object-cover" />
                                  ) : (
                                    <span className="text-gray-600 font-medium">
                                      {renter.name ? renter.name.charAt(0).toUpperCase() : "?"}
                                    </span>
                                  )}
                                </div>
                                <div className="ml-4">
                                  <div className="text-sm font-semibold text-gray-900">{renter.name}</div>
                                  <div className="text-xs text-gray-500 flex items-center mt-1">
                                    <Car size={12} className="mr-1" />
                                    Client
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="flex flex-col">
                                <div className="text-sm text-gray-900 flex items-center">
                                  <Mail size={14} className="mr-2 text-gray-400" />
                                  {renter.email}
                                </div>
                                <div className="text-sm text-gray-500 flex items-center mt-1">
                                  <Phone size={14} className="mr-2 text-gray-400" />
                                  {renter.contact || 'No contact'}
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-4">
                              <div className="text-sm text-gray-900 flex items-start">
                                <MapPin size={14} className="mr-2 text-gray-400 mt-1 flex-shrink-0" />
                                <span className="line-clamp-2">{renter.address || 'No address'}</span>
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${
                                renter.status === 'active' 
                                  ? 'bg-green-100 text-green-800' 
                                  : 'bg-gray-100 text-gray-800'
                              }`}>
                                {renter.status === 'active' ? 'Active' : 'Inactive'}
                              </span>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-right">
                              <div className="flex justify-end items-center space-x-2">
                                <button
                                  className="p-1 rounded-full text-blue-500 hover:text-blue-700 hover:bg-blue-50 focus:outline-none transition-colors"
                                  onClick={() => handleViewClick(renter)}
                                  title="View credentials"
                                >
                                  <Eye size={16} />
                                </button>
                                <button
                                  className="p-1 rounded-full text-purple-500 hover:text-purple-700 hover:bg-purple-50 focus:outline-none transition-colors"
                                  onClick={() => handleUploadDocumentClick(renter)}
                                  title="Upload document"
                                >
                                  <Upload size={16} />
                                </button>
                                <button
                                  className="p-1 rounded-full text-gray-500 hover:text-gray-700 hover:bg-gray-100 focus:outline-none transition-colors"
                                  onClick={() => handleEditClick(renter)}
                                  title="Edit Client"
                                >
                                  <Edit size={16} />
                                </button>
                                <button
                                  className="p-1 rounded-full text-red-500 hover:text-red-700 hover:bg-red-50 focus:outline-none transition-colors"
                                  onClick={() => handleDeleteClick(renter)}
                                  title="Delete Client"
                                >
                                  <Trash2 size={16} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="py-12 text-center">
                    <div className="mx-auto w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center mb-4">
                      <UserCircle size={32} className="text-gray-400" />
                    </div>
                    <h3 className="text-lg font-medium text-gray-900 mb-1">No Clients found</h3>
                    <p className="text-gray-500 mb-6">
                      {searchTerm ? `No results for "${searchTerm}"` : 'No clients have been added yet'}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </main>
      </div>
      
      {/* Edit Renter Modal */}
      {showEditModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center">
            <div className="fixed inset-0 bg-black bg-opacity-40 backdrop-blur-sm transition-opacity" 
                 onClick={() => setShowEditModal(false)}></div>
            
            <div className="modal-glassmorphism rounded-lg overflow-hidden shadow-xl transform transition-all w-full max-w-lg z-10">
              <div className="px-6 py-6">
                <div className="flex justify-between items-center mb-6">
                  <div className="flex items-center">
                    <Edit size={24} className="text-gray-700 mr-3" />
                    <h3 className="text-xl font-semibold text-gray-800">Edit Customer</h3>
                  </div>
                  <button
                    onClick={() => setShowEditModal(false)}
                    className="p-1 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 focus:outline-none transition-colors"
                  >
                    <X size={20} />
                  </button>
                </div>
                
                {editError && (
                  <div className="mb-6 bg-red-50 border-l-4 border-red-400 p-4 rounded">
                    <div className="flex items-start">
                      <AlertTriangle size={20} className="text-red-500 mr-3 flex-shrink-0 mt-0.5" />
                      <p className="text-sm text-red-600">{editError}</p>
                    </div>
                  </div>
                )}
                
                <form onSubmit={handleUpdateRenter} className="space-y-5">
                  <div>
                    <label htmlFor="edit-name" className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <UserCircle size={16} className="text-gray-400" />
                      </div>
                      <input
                        type="text"
                        id="edit-name"
                        name="name"
                        value={editRenter.name}
                        onChange={handleEditInputChange}
                        className={`input-field pl-10 pr-3 py-2 block w-full rounded-md focus:outline-none ${
                          editFormErrors.name ? 'border-red-300 bg-red-50' : ''
                        }`}
                        placeholder=""
                      />
                    </div>
                    {editFormErrors.name && <p className="mt-1 text-xs text-red-600">{editFormErrors.name}</p>}
                  </div>
                  
                  <div>
                    <label htmlFor="edit-email" className="block text-sm font-medium text-gray-700 mb-1">Email Address</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <Mail size={16} className="text-gray-400" />
                      </div>
                      <input
                        type="email"
                        id="edit-email"
                        name="email"
                        value={editRenter.email}
                        className="input-field pl-10 pr-3 py-2 block w-full rounded-md focus:outline-none bg-gray-100"
                        disabled
                      />
                    </div>
                    <p className="mt-1 text-xs text-gray-500">Email cannot be changed</p>
                  </div>
                  
                  <div>
                    <label htmlFor="edit-contact" className="block text-sm font-medium text-gray-700 mb-1">Contact Number</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <Phone size={16} className="text-gray-400" />
                      </div>
                      <input
                        type="text"
                        id="edit-contact"
                        name="contact"
                        value={editRenter.contact}
                        onChange={handleEditInputChange}
                        className={`input-field pl-10 pr-3 py-2 block w-full rounded-md focus:outline-none ${
                          editFormErrors.contact ? 'border-red-300 bg-red-50' : ''
                        }`}
                        placeholder=""
                      />
                    </div>
                    {editFormErrors.contact && <p className="mt-1 text-xs text-red-600">{editFormErrors.contact}</p>}
                  </div>
                  
                  <div>
                    <label htmlFor="edit-address" className="block text-sm font-medium text-gray-700 mb-1">Address</label>
                    <div className="relative">
                      <div className="absolute top-3 left-3 flex items-start pointer-events-none">
                        <MapPin size={16} className="text-gray-400" />
                      </div>
                      <textarea
                        id="edit-address"
                        name="address"
                        rows="2"
                        value={editRenter.address}
                        onChange={handleEditInputChange}
                        className={`input-field pl-10 pr-3 py-2 block w-full rounded-md focus:outline-none ${
                          editFormErrors.address ? 'border-red-300 bg-red-50' : ''
                        }`}
                        placeholder=""
                      ></textarea>
                    </div>
                    {editFormErrors.address && <p className="mt-1 text-xs text-red-600">{editFormErrors.address}</p>}
                  </div>
                  
                  <div>
                    <label htmlFor="edit-status" className="block text-sm font-medium text-gray-700 mb-1">Account Status</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <Shield size={16} className="text-gray-400" />
                      </div>
                      <select
                        id="edit-status"
                        name="status"
                        value={editRenter.status}
                        onChange={handleEditInputChange}
                        className="input-field pl-10 pr-3 py-2 block w-full rounded-md focus:outline-none"
                      >
                        <option value="active">Active</option>
                        <option value="inactive">Inactive</option>
                      </select>
                    </div>
                  </div>
                  
                  <div className="flex justify-end space-x-3 pt-5">
                    <button
                      type="button"
                      onClick={() => setShowEditModal(false)}
                      className="btn-outline px-4 py-2 rounded-md text-sm font-medium"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="btn-primary px-6 py-2 rounded-md text-sm font-medium flex items-center"
                      disabled={editLoading}
                    >
                      {editLoading ? (
                        <>
                          <div className="animate-spin mr-2 h-4 w-4 border-2 border-white border-t-transparent rounded-full"></div>
                          <span>Updating...</span>
                        </>
                      ) : (
                        <>
                          <Save size={16} className="mr-2" />
                          <span>Save Changes</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}
      
      {/* View Customer Credentials Modal */}
      {showViewModal && selectedRenter && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center">
            <div className="fixed inset-0 bg-black bg-opacity-40 backdrop-blur-sm transition-opacity" 
                 onClick={() => setShowViewModal(false)}></div>
            
            <div className="modal-glassmorphism rounded-lg overflow-hidden shadow-xl transform transition-all w-full max-w-4xl z-10">
              <div className="px-6 py-6">
                <div className="flex justify-between items-center mb-6">
                  <div className="flex items-center">
                    <UserCircle size={24} className="text-gray-700 mr-3" />
                    <h3 className="text-xl font-semibold text-gray-800">Clients Credentials</h3>
                  </div>
                  <button
                    onClick={() => setShowViewModal(false)}
                    className="p-1 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 focus:outline-none transition-colors"
                  >
                    <X size={20} />
                  </button>
                </div>
                
                <div className="mb-6">
                  <div className="flex flex-col md:flex-row">
                    <div className="w-full md:w-1/3 pr-0 md:pr-4 mb-4 md:mb-0">
                      <div className="bg-gray-50 rounded-lg p-4 h-full">
                        <div className="flex flex-col items-center">
                          <div className="avatar h-20 w-20 rounded-full bg-gray-200 flex items-center justify-center overflow-hidden shadow-sm mb-4">
                            {selectedRenter.profileImage ? (
                              <img src={selectedRenter.profileImage} alt={selectedRenter.name} className="h-full w-full object-cover" />
                            ) : (
                              <span className="text-3xl text-gray-600 font-medium">
                                {selectedRenter.name ? selectedRenter.name.charAt(0).toUpperCase() : "?"}
                              </span>
                            )}
                          </div>
                          <h4 className="text-lg font-medium">{selectedRenter.name}</h4>
                          <span className={`status-pill ${selectedRenter.status === 'active' ? 'active' : 'inactive'} mt-1`}>
                            {selectedRenter.status === 'active' ? 'Active' : 'Inactive'}
                          </span>
                          
                          <div className="mt-6 w-full space-y-3">
                            <div className="flex items-center text-sm">
                              <Mail size={16} className="text-gray-400 mr-3" />
                              <span className="text-gray-800">{selectedRenter.email}</span>
                            </div>
                            <div className="flex items-center text-sm">
                              <Phone size={16} className="text-gray-400 mr-3" />
                              <span className="text-gray-800">{selectedRenter.contact || 'No contact'}</span>
                            </div>
                            <div className="flex items-start text-sm">
                              <MapPin size={16} className="text-gray-400 mr-3 mt-0.5" />
                              <span className="text-gray-800">{selectedRenter.address || 'No address'}</span>
                            </div>
                          </div>
                          
                          <div className="mt-6 w-full border-t border-gray-200 pt-4">
                            <div className="flex justify-between text-sm text-gray-500">
                              <span>Created:</span>
                              <span>{selectedRenter.createdAt ? new Date(selectedRenter.createdAt.seconds * 1000).toLocaleDateString() : 'N/A'}</span>
                            </div>
                            <div className="flex justify-between text-sm text-gray-500 mt-1">
                              <span>Last Updated:</span>
                              <span>{selectedRenter.updatedAt ? new Date(selectedRenter.updatedAt.seconds * 1000).toLocaleDateString() : 'N/A'}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                    
                    <div className="w-full md:w-2/3">
                      {/* Tabs for different credential types */}
                      <div className="border-b border-gray-200 mb-4">
                        <div className="flex space-x-6">
                          <button 
                            className={`tab-button py-2 text-sm ${activeTab === 'info' ? 'active' : ''}`}
                            onClick={() => setActiveTab('info')}
                          >
                            ID Documents
                          </button>
                          <button 
                            className={`tab-button py-2 text-sm ${activeTab === 'payment' ? 'active' : ''}`}
                            onClick={() => setActiveTab('payment')}
                          >
                            Payment Methods
                          </button>
                          <button 
                            className={`tab-button py-2 text-sm ${activeTab === 'history' ? 'active' : ''}`}
                            onClick={() => setActiveTab('history')}
                          >
                            Rental History
                          </button>
                        </div>
                      </div>
                      
                      {/* ID Documents Tab */}
                      {activeTab === 'info' && (
                        <div className="animate-fadeIn">
                          <div className="flex justify-between items-center mb-4">
                            <h4 className="text-lg font-medium text-gray-800">Identification Documents</h4>
                            <button 
                              onClick={() => {
                                setShowViewModal(false);
                                handleUploadDocumentClick(selectedRenter);
                              }}
                              className="btn-outline px-3 py-1.5 rounded-md text-sm flex items-center"
                            >
                              <Upload size={14} className="mr-1.5" />
                              Upload New
                            </button>
                          </div>
                          
                          {getCustomerIDs(selectedRenter.demoId).length > 0 ? (
                            <div className="space-y-4">
                              {getCustomerIDs(selectedRenter.demoId).map((id) => (
                                <div key={id.id} className="credential-card bg-white border border-gray-200 rounded-lg p-4 shadow-sm">
                                  <div className="flex justify-between items-start">
                                    <div className="flex items-center">
                                      <div className="p-3 rounded-full bg-blue-50 mr-3">
                                        <FileText size={18} className="text-blue-600" />
                                      </div>
                                      <div>
                                        <h5 className="font-medium text-gray-900">{id.type}</h5>
                                        <p className="text-sm text-gray-600">#{id.number}</p>
                                      </div>
                                    </div>
                                    <div className="verification-badge verified">
                                      <CheckCircle size={12} className="mr-1" />
                                      Verified
                                    </div>
                                  </div>
                                  
                                  <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-2">
                                    <div className="text-sm">
                                      <span className="text-gray-500">Issued Date:</span>
                                      <span className="ml-2 text-gray-800">{formatDate(id.issuedDate)}</span>
                                    </div>
                                    <div className="text-sm">
                                      <span className="text-gray-500">Expiry Date:</span>
                                      <span className="ml-2 text-gray-800">{formatDate(id.expiryDate)}</span>
                                    </div>
                                    <div className="text-sm">
                                      <span className="text-gray-500">Verification Date:</span>
                                      <span className="ml-2 text-gray-800">{formatDate(id.verificationDate)}</span>
                                    </div>
                                  </div>
                                  
                                  <div className="mt-3 pt-2 border-t border-gray-100 flex justify-end">
                                    <button className="text-xs text-blue-600 hover:text-blue-800 font-medium">View Details</button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <div className="text-center py-10 bg-gray-50 rounded-lg">
                              <div className="mx-auto w-14 h-14 rounded-full bg-gray-100 flex items-center justify-center mb-3">
                                <History size={20} className="text-gray-400" />
                              </div>
                              <h5 className="text-gray-800 font-medium mb-1">No Rental History</h5>
                              <p className="text-sm text-gray-500">This client has not rented any vehicles yet.</p>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
      
      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex items-center justify-center min-h-screen px-4 text-center">
            <div className="fixed inset-0 bg-black bg-opacity-40 backdrop-blur-sm transition-opacity" 
                 onClick={() => setShowDeleteModal(false)}></div>
            
            <div className="modal-glassmorphism rounded-lg overflow-hidden shadow-xl transform transition-all max-w-md w-full z-10">
              <div className="px-6 py-6">
                <div className="flex items-start mb-5">
                  <div className="flex-shrink-0 bg-red-50 rounded-full p-3">
                    <Trash2 size={24} className="text-red-500" />
                  </div>
                  <div className="ml-4 text-left">
                    <h3 className="text-lg font-semibold text-gray-900">Delete Client</h3>
                    <p className="mt-2 text-sm text-gray-500">
                      Are you sure you want to delete <span className="font-medium">{selectedRenter?.name}</span>? This action cannot be undone and will remove all data associated with this client.
                    </p>
                  </div>
                </div>
                
                <div className="flex justify-end space-x-3">
                  <button
                    type="button"
                    onClick={() => setShowDeleteModal(false)}
                    className="btn-outline px-4 py-2 rounded-md text-sm font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="btn-danger px-4 py-2 rounded-md text-sm font-medium flex items-center"
                    onClick={confirmDelete}
                  >
                    <Trash2 size={16} className="mr-2" />
                    Delete Clients
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
      
      {/* Upload Document Modal */}
      {showUploadModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center">
            <div className="fixed inset-0 bg-black bg-opacity-40 backdrop-blur-sm transition-opacity" 
                 onClick={() => setShowUploadModal(false)}></div>
            
            <div className="modal-glassmorphism rounded-lg overflow-hidden shadow-xl transform transition-all w-full max-w-lg z-10">
              <div className="px-6 py-6">
                <div className="flex justify-between items-center mb-6">
                  <div className="flex items-center">
                    <Upload size={24} className="text-gray-700 mr-3" />
                    <h3 className="text-xl font-semibold text-gray-800">Upload Identification Document</h3>
                  </div>
                  <button
                    onClick={() => setShowUploadModal(false)}
                    className="p-1 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 focus:outline-none transition-colors"
                  >
                    <X size={20} />
                  </button>
                </div>
                
                {uploadError && (
                  <div className="mb-6 bg-red-50 border-l-4 border-red-400 p-4 rounded">
                    <div className="flex items-start">
                      <AlertTriangle size={20} className="text-red-500 mr-3 flex-shrink-0 mt-0.5" />
                      <p className="text-sm text-red-600">{uploadError}</p>
                    </div>
                  </div>
                )}
                
                <form onSubmit={handleUploadDocument} className="space-y-5">
                  <div>
                    <label htmlFor="documentType" className="block text-sm font-medium text-gray-700 mb-1">Document Type</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <FileText size={16} className="text-gray-400" />
                      </div>
                      <select
                        id="documentType"
                        value={documentType}
                        onChange={(e) => setDocumentType(e.target.value)}
                        className={`input-field pl-10 pr-3 py-2 block w-full rounded-md focus:outline-none ${
                          uploadFormErrors.documentType ? 'border-red-300 bg-red-50' : ''
                        }`}
                      >
                        <option value="Driver's License">Driver's License</option>
                        <option value="Passport">Passport</option>
                        <option value="National ID">National ID</option>
                        <option value="SSS ID">SSS ID</option>
                        <option value="Voter's ID">Voter's ID</option>
                        <option value="Other">Other Government ID</option>
                      </select>
                    </div>
                    {uploadFormErrors.documentType && <p className="mt-1 text-xs text-red-600">{uploadFormErrors.documentType}</p>}
                  </div>
                  
                  <div>
                    <label htmlFor="documentNumber" className="block text-sm font-medium text-gray-700 mb-1">Document Number</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <Key size={16} className="text-gray-400" />
                      </div>
                      <input
                        type="text"
                        id="documentNumber"
                        value={documentNumber}
                        onChange={(e) => setDocumentNumber(e.target.value)}
                        className={`input-field pl-10 pr-3 py-2 block w-full rounded-md focus:outline-none ${
                          uploadFormErrors.documentNumber ? 'border-red-300 bg-red-50' : ''
                        }`}
                        placeholder=""
                      />
                    </div>
                    {uploadFormErrors.documentNumber && <p className="mt-1 text-xs text-red-600">{uploadFormErrors.documentNumber}</p>}
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div>
                      <label htmlFor="issuedDate" className="block text-sm font-medium text-gray-700 mb-1">Issue Date</label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                          <Calendar size={16} className="text-gray-400" />
                        </div>
                        <input
                          type="date"
                          id="issuedDate"
                          value={issuedDate}
                          onChange={(e) => setIssuedDate(e.target.value)}
                          className={`input-field pl-10 pr-3 py-2 block w-full rounded-md focus:outline-none ${
                            uploadFormErrors.issuedDate ? 'border-red-300 bg-red-50' : ''
                          }`}
                        />
                      </div>
                      {uploadFormErrors.issuedDate && <p className="mt-1 text-xs text-red-600">{uploadFormErrors.issuedDate}</p>}
                    </div>
                    
                    <div>
                      <label htmlFor="expiryDate" className="block text-sm font-medium text-gray-700 mb-1">Expiry Date</label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                          <Calendar size={16} className="text-gray-400" />
                        </div>
                        <input
                          type="date"
                          id="expiryDate"
                          value={expiryDate}
                          onChange={(e) => setExpiryDate(e.target.value)}
                          className={`input-field pl-10 pr-3 py-2 block w-full rounded-md focus:outline-none ${
                            uploadFormErrors.expiryDate ? 'border-red-300 bg-red-50' : ''
                          }`}
                        />
                      </div>
                      {uploadFormErrors.expiryDate && <p className="mt-1 text-xs text-red-600">{uploadFormErrors.expiryDate}</p>}
                    </div>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Document Image</label>
                    <div 
                      className="file-drop-area"
                      onDragOver={handleDragOver}
                      onDragLeave={handleDragLeave}
                      onDrop={handleDrop}
                      onClick={() => fileInputRef.current && fileInputRef.current.click()}
                    >
                      <input 
                        type="file" 
                        ref={fileInputRef}
                        onChange={handleFileChange}
                        className="hidden" 
                        accept="image/*,.pdf,.doc,.docx"
                      />
                      
                      {filePreview ? (
                        <div className="text-center">
                          {filePreview === 'pdf' ? (
                            <div className="file-preview-pdf">
                              <FileText size={48} className="text-gray-500 mx-auto mb-2" />
                              <span className="text-sm text-gray-600">PDF Document</span>
                            </div>
                          ) : filePreview === 'document' ? (
                            <div className="file-preview-pdf">
                              <File size={48} className="text-gray-500 mx-auto mb-2" />
                              <span className="text-sm text-gray-600">Document</span>
                            </div>
                          ) : (
                            <div className="file-preview">
                              <img src={filePreview} alt="Document preview" />
                            </div>
                          )}
                          <p className="text-sm text-gray-500 mt-2">
                            {selectedFile?.name} 
                            <span className="text-xs text-gray-400 ml-1">
                              ({Math.round(selectedFile?.size / 1024)} KB)
                            </span>
                          </p>
                        </div>
                      ) : (
                        <div className="text-center">
                          <Upload size={32} className="text-gray-300 mx-auto mb-2" />
                          <p className="text-sm text-gray-500">
                            <span className="text-blue-500 font-medium">Click to upload</span> or drag and drop
                          </p>
                          <p className="text-xs text-gray-400 mt-1">
                            Support for JPG, PNG, PDF (Max 10MB)
                          </p>
                        </div>
                      )}
                    </div>
                    {uploadFormErrors.file && <p className="mt-1 text-xs text-red-600">{uploadFormErrors.file}</p>}
                  </div>
                  
                  {uploadProgress > 0 && isUploading && (
                    <div>
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-xs text-gray-500">Uploading...</span>
                        <span className="text-xs text-gray-500">{Math.round(uploadProgress)}%</span>
                      </div>
                      <div className="progress-bar">
                        <div 
                          className="progress-bar-inner" 
                          style={{ width: `${uploadProgress}%` }}
                        ></div>
                      </div>
                    </div>
                  )}
                  
                  <div className="flex justify-end space-x-3 pt-5">
                    <button
                      type="button"
                      onClick={() => setShowUploadModal(false)}
                      className="btn-outline px-4 py-2 rounded-md text-sm font-medium"
                      disabled={isUploading}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="btn-primary px-6 py-2 rounded-md text-sm font-medium flex items-center"
                      disabled={isUploading}
                    >
                      {isUploading ? (
                        <>
                          <Loader size={16} className="animate-spin mr-2" />
                          <span>Uploading...</span>
                        </>
                      ) : (
                        <>
                          <Upload size={16} className="mr-2" />
                          <span>Upload Document</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Renters;