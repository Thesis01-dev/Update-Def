import React, { useState, useEffect } from 'react';
import { 
  getFirestore, 
  collection, 
  getDocs, 
  addDoc, 
  doc, 
  deleteDoc, 
  query, 
  where,
  updateDoc,
  serverTimestamp,
  getDoc
} from 'firebase/firestore';
import { 
  getAuth, 
  createUserWithEmailAndPassword, 
  sendEmailVerification 
} from 'firebase/auth';
import { 
  getStorage, 
  ref, 
  uploadBytesResumable, 
  getDownloadURL, 
  deleteObject 
} from 'firebase/storage';
import { v4 as uuidv4 } from 'uuid';
import Sidebar from './layout/Sidebar';
import { 
  Plus, 
  Edit, 
  Trash2, 
  X, 
  Search, 
  ArrowLeft, 
  Filter, 
  UserPlus,
  Mail,
  Phone,
  MapPin,
  Lock,
  Shield,
  UserCircle,
  AlertTriangle,
  CheckCircle, 
  Save,
  Eye,
  FileText,
  Clock,
  Check,
  XCircle,
  ChevronDown,
  Car,
  Upload,
  Briefcase,
  FileCheck,
  RefreshCw,
  Copy,
  FileSearch,
  ThumbsUp,
  ThumbsDown,
  AlertCircle
} from 'lucide-react';

const Owners = ({ user, db: propDb }) => {
  const [owners, setOwners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedOwner, setSelectedOwner] = useState(null);
  const [selectedDocument, setSelectedDocument] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all');
  const [generatedPassword, setGeneratedPassword] = useState('');
  const [showPasswordCopied, setShowPasswordCopied] = useState(false);
  const [isLoadingPassword, setIsLoadingPassword] = useState(false);
  
  // Document upload states
  const [businessPermitFile, setBusinessPermitFile] = useState(null);
  const [registrationFile, setRegistrationFile] = useState(null);
  const [uploadProgress, setUploadProgress] = useState({
    businessPermit: 0,
    registration: 0
  });
  
  // Owner form states - Updated field names to match database
  const [newOwner, setNewOwner] = useState({
    fullName: '', // Changed from 'name' to 'fullName'
    businessName: '',
    email: '',
    contactNumber: '', // Changed from 'contact' to 'contactNumber'
    address: '',
    password: '',
    confirmPassword: '',
    status: 'pending',
    businessPermitURL: '', // Changed from 'businessPermitUrl' to 'businessPermitURL'
    businessRegistrationURL: '', // Changed from 'registrationFileUrl' to 'businessRegistrationURL'
  });
  
  const [editOwner, setEditOwner] = useState({
    id: '',
    fullName: '', // Changed from 'name' to 'fullName'
    businessName: '',
    email: '',
    contactNumber: '', // Changed from 'contact' to 'contactNumber'
    address: '',
    status: 'pending',
    businessPermitURL: '', // Changed field name
    businessRegistrationURL: '', // Changed field name
  });
  
  const [formErrors, setFormErrors] = useState({});
  const [editFormErrors, setEditFormErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [editError, setEditError] = useState('');
  const [submitLoading, setSubmitLoading] = useState(false);
  const [editLoading, setEditLoading] = useState(false);
  const [approvalLoading, setApprovalLoading] = useState(false);
  
  const auth = getAuth();
  const db = propDb || getFirestore();
  const storage = getStorage();
  
  const toggleSidebar = () => {
    setIsSidebarCollapsed(!isSidebarCollapsed);
  };
  
  // Owner cars state
  const [ownerCars, setOwnerCars] = useState({});
  
  // Add custom styles for the owners page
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
      
      .btn-success {
        background: #38a169;
        color: white;
        transition: all 0.2s ease;
      }
      
      .btn-success:hover {
        background: #2f855a;
      }
      
      .btn-warning {
        background: #d69e2e;
        color: white;
        transition: all 0.2s ease;
      }
      
      .btn-warning:hover {
        background: #b7791f;
      }
      
      .owner-row {
        transition: all 0.2s ease;
      }
      
      .owner-row:hover {
        background-color: rgba(243, 244, 246, 0.7);
      }
      
      .avatar {
        transition: all 0.2s ease;
      }
      
      .owner-row:hover .avatar {
        transform: scale(1.05);
      }
      
      .notification {
        position: fixed;
        bottom: 20px;
        right: 20px;
        padding: 1rem;
        border-radius: 0.5rem;
        z-index: 50;
        animation: slideUp 0.3s ease-out forwards, fadeOut 3s ease-in 1s forwards;
      }
      
      @keyframes fadeOut {
        from { opacity: 1; }
        to { opacity: 0; }
      }
      
      .status-badge {
        display: inline-flex;
        align-items: center;
        padding: 0.25rem 0.75rem;
        border-radius: 9999px;
        font-size: 0.75rem;
        font-weight: 600;
      }
      
      .status-badge.approved {
        background-color: rgba(16, 185, 129, 0.1);
        color: rgb(16, 185, 129);
      }
      
      .status-badge.pending {
        background-color: rgba(245, 158, 11, 0.1);
        color: rgb(245, 158, 11);
      }
      
      .status-badge.rejected {
        background-color: rgba(239, 68, 68, 0.1);
        color: rgb(239, 68, 68);
      }
      
      .document-card {
        transition: all 0.2s ease;
      }
      
      .document-card:hover {
        transform: translateY(-2px);
        box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.1);
      }
      
      .tab-button {
        transition: all 0.2s ease;
      }
      
      .tab-button.active {
        border-bottom: 2px solid #2d3748;
      }
      
      .copy-tooltip {
        position: relative;
      }
      
      .copy-tooltip .tooltip-text {
        visibility: hidden;
        width: 120px;
        background-color: #333;
        color: #fff;
        text-align: center;
        border-radius: 6px;
        padding: 5px;
        position: absolute;
        z-index: 1;
        bottom: 125%;
        left: 50%;
        margin-left: -60px;
        opacity: 0;
        transition: opacity 0.3s;
        font-size: 12px;
      }
      
      .copy-tooltip .tooltip-text::after {
        content: "";
        position: absolute;
        top: 100%;
        left: 50%;
        margin-left: -5px;
        border-width: 5px;
        border-style: solid;
        border-color: #333 transparent transparent transparent;
      }
      
      .copy-tooltip:hover .tooltip-text {
        visibility: visible;
        opacity: 1;
      }
      
      .file-drop-area {
        position: relative;
        display: flex;
        align-items: center;
        justify-content: center;
        width: 100%;
        padding: 2rem;
        border: 2px dashed #e5e7eb;
        border-radius: 0.5rem;
        transition: all 0.2s ease;
        cursor: pointer;
      }
      
      .file-drop-area:hover {
        border-color: #d1d5db;
        background-color: rgba(243, 244, 246, 0.3);
      }
      
      .file-drop-area input[type="file"] {
        position: absolute;
        width: 100%;
        height: 100%;
        opacity: 0;
        cursor: pointer;
      }
      
      .file-info {
        display: flex;
        align-items: center;
        padding: 0.5rem;
        background-color: #f9fafb;
        border-radius: 0.375rem;
        margin-top: 0.5rem;
      }
      
      .file-icon {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 2rem;
        height: 2rem;
        background-color: #e5e7eb;
        border-radius: 0.375rem;
        margin-right: 0.75rem;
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
  
  // Fetch owners on component mount
  useEffect(() => {
    const fetchOwners = async () => {
      try {
        if (!db) return;
        
        const ownersQuery = query(collection(db, 'users'), where('role', '==', 'owner'));
        const querySnapshot = await getDocs(ownersQuery);
        
        const ownersData = querySnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));
        
        setOwners(ownersData);
        setLoading(false);
      } catch (error) {
        console.error('Error fetching owners:', error);
        setLoading(false);
      }
    };
    
    fetchOwners();
  }, [db]);
  
  // Password generator that calls backend API
  const generatePassword = async () => {
    if (!newOwner.businessName) {
      setSubmitError('Please enter a business name to generate a password');
      return;
    }
    
    setIsLoadingPassword(true);
    
    try {
      // Call backend API to generate password
      // Replace this URL with your actual backend endpoint
      const response = await fetch('/api/generate-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          businessName: newOwner.businessName 
        }),
      });
      
      if (!response.ok) {
        throw new Error('Failed to generate password from backend');
      }
      
      const data = await response.json();
      const password = data.password;
      
      // If backend call fails, fallback to client-side generation
      if (!password) {
        // Remove spaces, take first 6 characters, and add '123!'
        const businessNameProcessed = newOwner.businessName.replace(/\s+/g, '').slice(0, 6);
        const fallbackPassword = `${businessNameProcessed}123!`;
        
        setNewOwner({
          ...newOwner,
          password: fallbackPassword,
          confirmPassword: fallbackPassword
        });
        
        setGeneratedPassword(fallbackPassword);
        console.warn('Using fallback password generation');
      } else {
        setNewOwner({
          ...newOwner,
          password: password,
          confirmPassword: password
        });
        
        setGeneratedPassword(password);
      }
      
      // Clear any previous errors
      if (formErrors.password || formErrors.confirmPassword) {
        setFormErrors({
          ...formErrors,
          password: null,
          confirmPassword: null
        });
      }
    } catch (error) {
      console.error('Password generation error:', error);
      
      // Fallback to client-side generation
      const businessNameProcessed = newOwner.businessName.replace(/\s+/g, '').slice(0, 6);
      const fallbackPassword = `${businessNameProcessed}123!`;
      
      setNewOwner({
        ...newOwner,
        password: fallbackPassword,
        confirmPassword: fallbackPassword
      });
      
      setGeneratedPassword(fallbackPassword);
      
      // Show a warning that we're using fallback
      setSubmitError('Using local password generation (backend unavailable)');
    } finally {
      setIsLoadingPassword(false);
    }
  };
  
  // Copy password to clipboard
  const copyToClipboard = () => {
    navigator.clipboard.writeText(generatedPassword);
    setShowPasswordCopied(true);
    
    setTimeout(() => {
      setShowPasswordCopied(false);
    }, 2000);
  };
  
  const resetForm = () => {
    setNewOwner({
      fullName: '', // Updated field name
      businessName: '',
      email: '',
      contactNumber: '', // Updated field name
      address: '',
      password: '',
      confirmPassword: '',
      status: 'pending',
      businessPermitURL: '', // Updated field name
      businessRegistrationURL: '', // Updated field name
    });
    setFormErrors({});
    setSubmitError('');
    setGeneratedPassword('');
    setBusinessPermitFile(null);
    setRegistrationFile(null);
    setUploadProgress({
      businessPermit: 0,
      registration: 0
    });
  };
  
  const resetEditForm = () => {
    setEditOwner({
      id: '',
      fullName: '', // Updated field name
      businessName: '',
      email: '',
      contactNumber: '', // Updated field name
      address: '',
      status: 'pending',
      businessPermitURL: '', // Updated field name
      businessRegistrationURL: '', // Updated field name
    });
    setEditFormErrors({});
    setEditError('');
    setBusinessPermitFile(null);
    setRegistrationFile(null);
    setUploadProgress({
      businessPermit: 0,
      registration: 0
    });
  };
  
  const validateForm = () => {
    const errors = {};
    
    if (!newOwner.fullName?.trim()) errors.fullName = 'Full name is required'; // Updated field name
    if (!newOwner.businessName?.trim()) errors.businessName = 'Business name is required';
    if (!newOwner.email?.trim()) errors.email = 'Email is required';
    else if (!/\S+@\S+\.\S+/.test(newOwner.email)) errors.email = 'Email is invalid';
    
    if (!newOwner.contactNumber?.trim()) errors.contactNumber = 'Contact number is required'; // Updated field name
    if (!newOwner.address?.trim()) errors.address = 'Address is required';
    
    if (!newOwner.password) errors.password = 'Password is required';
    else if (newOwner.password.length < 6) errors.password = 'Password must be at least 6 characters';
    
    if (newOwner.password !== newOwner.confirmPassword) {
      errors.confirmPassword = 'Passwords do not match';
    }
    
    // Make file uploads optional for now
    // Comment these out for testing
    /*
    if (!businessPermitFile && !newOwner.businessPermitURL) {
      errors.businessPermit = 'Business permit is required';
    }
    
    if (!registrationFile && !newOwner.businessRegistrationURL) {
      errors.registration = 'Business registration is required';
    }
    */
    
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };
  
  const validateEditForm = () => {
    const errors = {};
    
    if (!editOwner.fullName?.trim()) errors.fullName = 'Full name is required'; // Updated field name
    if (!editOwner.businessName?.trim()) errors.businessName = 'Business name is required';
    if (!editOwner.contactNumber?.trim()) errors.contactNumber = 'Contact number is required'; // Updated field name
    if (!editOwner.address?.trim()) errors.address = 'Address is required';
    
    setEditFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Handle file upload for business permit and registration
  const uploadFile = async (file, type) => {
    return new Promise((resolve, reject) => {
      if (!file) {
        resolve(''); // Return empty string if no file
        return;
      }
      
      // Check file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        reject(new Error('File size exceeds 5MB limit'));
        return;
      }
      
      try {
        const fileId = uuidv4();
        const storageRef = ref(storage, `owner-documents/${fileId}_${file.name}`);
        const uploadTask = uploadBytesResumable(storageRef, file);
        
        uploadTask.on(
          'state_changed',
          (snapshot) => {
            const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
            setUploadProgress(prev => ({
              ...prev,
              [type]: progress
            }));
          },
          (error) => {
            console.error('Upload error:', error);
            reject(error);
          },
          async () => {
            try {
              const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
              setUploadProgress(prev => ({
                ...prev,
                [type]: 100
              }));
              resolve(downloadURL);
            } catch (error) {
              console.error('Error getting download URL:', error);
              reject(error);
            }
          }
        );
      } catch (error) {
        console.error('Upload setup error:', error);
        reject(error);
      }
    });
  };

  const handleAddOwner = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) return;
    
    setSubmitLoading(true);
    setSubmitError('');
    
    try {
      let businessPermitURL = '';
      let businessRegistrationURL = '';

      // Try to upload files if they exist
      if (businessPermitFile) {
        try {
          businessPermitURL = await uploadFile(businessPermitFile, 'businessPermit');
          console.log('Business permit uploaded:', businessPermitURL);
        } catch (error) {
          console.warn('Business permit upload failed:', error);
          // Continue without file upload
        }
      }
      
      if (registrationFile) {
        try {
          businessRegistrationURL = await uploadFile(registrationFile, 'registration');
          console.log('Registration file uploaded:', businessRegistrationURL);
        } catch (error) {
          console.warn('Registration file upload failed:', error);
          // Continue without file upload
        }
      }
      
      // Create user in Firebase Authentication
      let userCredential;
      try {
        userCredential = await createUserWithEmailAndPassword(
          auth,
          newOwner.email,
          newOwner.password
        );
        console.log('User created successfully:', userCredential.user.uid);
        
        // Send email verification (optional)
        try {
          await sendEmailVerification(userCredential.user);
          console.log('Verification email sent');
        } catch (emailError) {
          console.warn('Failed to send verification email:', emailError);
          // Continue even if email verification fails
        }
      } catch (error) {
        console.error('Authentication error:', error);
        let errorMessage = 'Failed to create account';
        
        if (error.code === 'auth/email-already-in-use') {
          errorMessage = 'Email is already in use';
        } else if (error.code === 'auth/weak-password') {
          errorMessage = 'Password is too weak';
        } else if (error.code === 'auth/invalid-email') {
          errorMessage = 'Invalid email address';
        }
        
        setSubmitError(errorMessage);
        setSubmitLoading(false);
        return;
      }
      
      // Add user data to Firestore - Updated field names to match database
      try {
        const docRef = await addDoc(collection(db, 'users'), {
          uid: userCredential.user.uid,
          fullName: newOwner.fullName, // Updated field name
          name: newOwner.businessName, // Using 'name' for business name as per your DB
          businessName: newOwner.businessName,
          email: newOwner.email,
          contactNumber: newOwner.contactNumber, // Updated field name
          address: newOwner.address,
          role: 'owner',
          status: 'pending', // Always set to pending for new owners
          businessPermitURL: businessPermitURL || '', // Updated field name
          businessRegistrationURL: businessRegistrationURL || '', // Updated field name
          emailVerified: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        
        console.log('User document created with ID:', docRef.id);
        
        // Fetch the updated list of owners
        const ownersQuery = query(collection(db, 'users'), where('role', '==', 'owner'));
        const querySnapshot = await getDocs(ownersQuery);
        
        const ownersData = querySnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));
        
        setOwners(ownersData);
        console.log('Owners list updated');
        
        // Close modal and reset form
        setShowAddModal(false);
        resetForm();
        
        // Show success notification
        showNotification('Owner added successfully. Pending admin approval.', 'success');
        
      } catch (error) {
        console.error('Firestore error:', error);
        setSubmitError('Failed to save owner data: ' + error.message);
        
        // If Firestore save fails, we should delete the auth user to avoid orphaned accounts
        try {
          await userCredential.user.delete();
          console.log('Cleaned up auth user after Firestore error');
        } catch (deleteError) {
          console.error('Failed to clean up auth user:', deleteError);
        }
      }
      
    } catch (error) {
      console.error('General error:', error);
      setSubmitError('An unexpected error occurred: ' + error.message);
    } finally {
      setSubmitLoading(false);
    }
  };
  
  const handleEditClick = (owner) => {
    try {
      console.log("Edit clicked for owner:", owner.id);
      setEditOwner({
        id: owner.id,
        fullName: owner.fullName || '', // Updated field name
        businessName: owner.businessName || '',
        email: owner.email || '',
        contactNumber: owner.contactNumber || '', // Updated field name
        address: owner.address || '',
        status: owner.status || 'pending',
        businessPermitURL: owner.businessPermitURL || '', // Updated field name
        businessRegistrationURL: owner.businessRegistrationURL || '', // Updated field name
      });
      setShowEditModal(true);
    } catch (error) {
      console.error("Error in handleEditClick:", error);
      showNotification('Error opening edit form', 'error');
    }
  };

  const handleViewClick = (owner) => {
    setSelectedOwner(owner);
    setShowViewModal(true);
  };
  
  const handleUpdateOwner = async (e) => {
    e.preventDefault();
    
    if (!validateEditForm()) return;
    
    setEditLoading(true);
    setEditError('');
    
    try {
      // Upload new business permit file if selected
      let businessPermitURL = editOwner.businessPermitURL;
      if (businessPermitFile) {
        try {
          businessPermitURL = await uploadFile(businessPermitFile, 'businessPermit');
        } catch (error) {
          console.warn('Failed to upload business permit:', error);
          // Continue with existing URL
        }
      }
      
      // Upload new registration file if selected
      let businessRegistrationURL = editOwner.businessRegistrationURL;
      if (registrationFile) {
        try {
          businessRegistrationURL = await uploadFile(registrationFile, 'registration');
        } catch (error) {
          console.warn('Failed to upload registration file:', error);
          // Continue with existing URL
        }
      }
      
      // Update owner in Firestore - Updated field names
      const ownerRef = doc(db, 'users', editOwner.id);
      await updateDoc(ownerRef, {
        fullName: editOwner.fullName, // Updated field name
        name: editOwner.businessName, // Using 'name' for business name as per your DB
        businessName: editOwner.businessName,
        contactNumber: editOwner.contactNumber, // Updated field name
        address: editOwner.address,
        status: editOwner.status,
        businessPermitURL, // Updated field name
        businessRegistrationURL, // Updated field name
        updatedAt: serverTimestamp(),
      });
      
      // Update owner in local state
      setOwners(owners.map(owner => 
        owner.id === editOwner.id 
          ? { 
              ...owner, 
              ...editOwner, 
              businessPermitURL, 
              businessRegistrationURL 
            } 
          : owner
      ));
      
      // Close modal and reset form
      setShowEditModal(false);
      resetEditForm();
      
      // Show success notification
      showNotification('Owner updated successfully', 'success');
      
    } catch (error) {
      console.error('Error updating owner:', error);
      setEditError('Failed to update owner: ' + error.message);
    } finally {
      setEditLoading(false);
    }
  };
  
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setNewOwner({
      ...newOwner,
      [name]: value
    });
    
    // Clear error for this field when user types
    if (formErrors[name]) {
      setFormErrors({
        ...formErrors,
        [name]: ''
      });
    }
  };
  
  const handleEditInputChange = (e) => {
    const { name, value } = e.target;
    setEditOwner({
      ...editOwner,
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
  
  // Handle file input changes
  const handleFileChange = (e, type) => {
    if (e.target.files[0]) {
      const file = e.target.files[0];
      
      if (type === 'businessPermit') {
        setBusinessPermitFile(file);
        if (formErrors.businessPermit) {
          setFormErrors({...formErrors, businessPermit: null});
        }
      } else if (type === 'registration') {
        setRegistrationFile(file);
        if (formErrors.registration) {
          setFormErrors({...formErrors, registration: null});
        }
      }
    }
  };
  
  const handleDeleteClick = (owner) => {
    setSelectedOwner(owner);
    setShowDeleteModal(true);
  };
  
  const confirmDelete = async () => {
    if (!selectedOwner) return;
    
    try {
      // Delete from Firestore
      await deleteDoc(doc(db, 'users', selectedOwner.id));
      
      // Try to delete document files from storage if they exist
      if (selectedOwner.businessPermitURL) {
        try {
          const fileRef = ref(storage, selectedOwner.businessPermitURL);
          await deleteObject(fileRef);
        } catch (error) {
          console.warn('Error deleting business permit file:', error);
        }
      }
      
      if (selectedOwner.businessRegistrationURL) {
        try {
          const fileRef = ref(storage, selectedOwner.businessRegistrationURL);
          await deleteObject(fileRef);
        } catch (error) {
          console.warn('Error deleting registration file:', error);
        }
      }
      
      // Update local state
      setOwners(owners.filter(owner => owner.id !== selectedOwner.id));
      
      // Close modal
      setShowDeleteModal(false);
      setSelectedOwner(null);
      
      // Show success notification
      showNotification('Owner deleted successfully', 'success');
      
    } catch (error) {
      console.error('Error deleting owner:', error);
      showNotification('Failed to delete owner', 'error');
    }
  };
  
  // Handle owner approval
  const handleApproveOwner = async (ownerId) => {
    setApprovalLoading(true);
    
    try {
      const ownerRef = doc(db, 'users', ownerId);
      
      // Get the owner data first to check current status
      const ownerSnap = await getDoc(ownerRef);
      if (!ownerSnap.exists()) {
        throw new Error('Owner not found');
      }
      
      const ownerData = ownerSnap.data();
      
      // Update status to approved
      await updateDoc(ownerRef, {
        status: 'approved',
        updatedAt: serverTimestamp(),
      });
      
      // Update local state
      setOwners(prevOwners =>
        prevOwners.map(owner =>
          owner.id === ownerId
            ? { ...owner, status: 'approved' }
            : owner
        )
      );
      
      // If viewing the owner details, update the selected owner
      if (selectedOwner && selectedOwner.id === ownerId) {
        setSelectedOwner(prev => ({ ...prev, status: 'approved' }));
      }
      
      // Show success notification
      showNotification(`${ownerData.fullName || ownerData.name}'s account has been approved`, 'success');
      
    } catch (error) {
      console.error('Error approving owner:', error);
      showNotification('Failed to approve owner', 'error');
    } finally {
      setApprovalLoading(false);
    }
  };
  
  // Handle owner rejection
  const handleRejectOwner = async (ownerId) => {
    setApprovalLoading(true);
    
    try {
      const ownerRef = doc(db, 'users', ownerId);
      
      // Get the owner data first to check current status
      const ownerSnap = await getDoc(ownerRef);
      if (!ownerSnap.exists()) {
        throw new Error('Owner not found');
      }
      
      const ownerData = ownerSnap.data();
      
      // Update status to rejected
      await updateDoc(ownerRef, {
        status: 'rejected',
        updatedAt: serverTimestamp(),
      });
      
      // Update local state
      setOwners(prevOwners =>
        prevOwners.map(owner =>
          owner.id === ownerId
            ? { ...owner, status: 'rejected' }
            : owner
        )
      );
      
      // If viewing the owner details, update the selected owner
      if (selectedOwner && selectedOwner.id === ownerId) {
        setSelectedOwner(prev => ({ ...prev, status: 'rejected' }));
      }
      
      // Show success notification
      showNotification(`${ownerData.fullName || ownerData.name}'s account has been rejected`, 'warning');
      
    } catch (error) {
      console.error('Error rejecting owner:', error);
      showNotification('Failed to reject owner', 'error');
    } finally {
      setApprovalLoading(false);
    }
  };
  
  // Filter owners based on search term and status filter
  const filteredOwners = owners.filter(owner => {
    try {
      // First check if the search term matches - Updated field names
      const matchesSearch = 
        (owner.fullName?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
        (owner.businessName?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
        (owner.email?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
        (owner.contactNumber || '').includes(searchTerm);
        
      // Then check status filter
      if (statusFilter === 'all') {
        return matchesSearch;
      }
      
      return matchesSearch && owner.status === statusFilter;
    } catch (error) {
      console.error("Error filtering owner:", error, owner);
      return false;
    }
  });
  
  // Notification system
  const [notification, setNotification] = useState(null);
  
  const showNotification = (message, type = 'info') => {
    setNotification({ message, type });
    
    // Auto-hide notification after 3 seconds
    setTimeout(() => {
      setNotification(null);
    }, 3000);
  };

  // Render status badge with appropriate colors
  const renderStatusBadge = (status) => {
    if (status === 'approved') {
      return (
        <span className="px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800">
          Approved
        </span>
      );
    } else if (status === 'pending') {
      return (
        <span className="px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full bg-yellow-100 text-yellow-800">
          Pending Approval
        </span>
      );
    } else {
      return (
        <span className="px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full bg-red-100 text-red-800">
          Rejected
        </span>
      );
    }
  };

  return (
    <div className="flex h-screen bg-pattern">
      <Sidebar currentPage="owners" />
      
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
              <h1 className="text-xl font-semibold text-gray-800">Car Owners</h1>
            </div>
            
            <div className="flex items-center space-x-4">
              <button 
                onClick={() => {
                  resetForm();
                  setShowAddModal(true);
                }}
                className="btn-primary px-4 py-2 rounded-md shadow-sm flex items-center space-x-2"
              >
                <UserPlus size={18} />
                <span className="hidden md:inline">Add Owner</span>
              </button>
            </div>
          </div>
        </header>
        
        <main className="flex-1 overflow-x-hidden overflow-y-auto custom-scrollbar">
          <div className="container px-4 sm:px-6 py-8 mx-auto">
            {/* Dashboard Header */}
            <div className="mb-6 animate-fadeIn">
              <h2 className="text-2xl font-bold text-gray-800 mb-2">Owner Management</h2>
              <p className="text-gray-500">View and manage car owners in the system</p>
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
                      placeholder="Search by name, business, email or contact..."
                      className="input-field w-full pl-10 pr-4 py-2 rounded-md focus:outline-none"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                    {searchTerm && (
                      <button
                        className="absolute inset-y-0 right-0 pr-3 flex items-center focus:outline-none"
                        onClick={() => setSearchTerm('')}
                      >
                        <X size={16} className="text-gray-400 hover:text-gray-600" />
                      </button>
                    )}
                  </div>
                  
                  <div className="flex items-center space-x-3">
                    <div className="relative">
                      <select 
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        className="input-field pl-3 pr-8 py-2 rounded-md focus:outline-none appearance-none"
                      >
                        <option value="all">All Status</option>
                        <option value="approved">Approved</option>
                        <option value="pending">Pending Approval</option>
                        <option value="rejected">Rejected</option>
                      </select>
                      <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                        <ChevronDown size={16} className="text-gray-400" />
                      </div>
                    </div>
                    
                    <button className="p-2 rounded-md text-gray-500 hover:text-gray-700 hover:bg-gray-100 focus:outline-none">
                      <Filter size={18} />
                    </button>
                    <span className="hidden sm:inline text-sm text-gray-500">
                      {filteredOwners.length} {filteredOwners.length === 1 ? 'owner' : 'owners'} found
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
                {filteredOwners.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead>
                        <tr className="bg-gray-50 bg-opacity-80">
                          <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Owner
                          </th>
                          <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Business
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
                        {filteredOwners.map((owner, index) => (
                          <tr key={owner.id} className="owner-row" style={{ animationDelay: `${index * 50}ms` }}>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="flex items-center">
                                <div className="avatar flex-shrink-0 h-10 w-10 rounded-full bg-gray-200 flex items-center justify-center overflow-hidden shadow-sm">
                                  {owner.profileImageUrl ? (
                                    <img src={owner.profileImageUrl} alt={owner.fullName} className="h-full w-full object-cover" />
                                  ) : (
                                    <span className="text-gray-600 font-medium">
                                      {owner.fullName ? owner.fullName.charAt(0).toUpperCase() : "?"}
                                    </span>
                                  )}
                                </div>
                                <div className="ml-4">
                                  <div className="text-sm font-semibold text-gray-900">{owner.fullName}</div>
                                  <div className="text-xs text-gray-500 flex items-center mt-1">
                                    <Shield size={12} className="mr-1" />
                                    Owner
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="flex flex-col">
                                <div className="text-sm text-gray-900 flex items-center">
                                  <Briefcase size={14} className="mr-2 text-gray-400" />
                                  {owner.businessName || 'No business name'}
                                </div>
                                <div className="text-xs text-gray-500 mt-1 flex items-center">
                                  <FileCheck size={12} className="mr-1" />
                                  {owner.businessPermitURL ? 'Has permit' : 'No permit'}
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="flex flex-col">
                                <div className="text-sm text-gray-900 flex items-center">
                                  <Mail size={14} className="mr-2 text-gray-400" />
                                  {owner.email}
                                </div>
                                <div className="text-sm text-gray-500 flex items-center mt-1">
                                  <Phone size={14} className="mr-2 text-gray-400" />
                                  {owner.contactNumber || 'No contact'}
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-4">
                              <div className="text-sm text-gray-900 flex items-start">
                                <MapPin size={14} className="mr-2 text-gray-400 mt-1 flex-shrink-0" />
                                <span className="line-clamp-2">{owner.address || 'No address'}</span>
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              {renderStatusBadge(owner.status)}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-right">
                              <div className="flex justify-end items-center space-x-2">
                                {/* Approval Buttons - Only show for pending owners */}
                                {owner.status === 'pending' && (
                                  <>
                                    <button
                                      onClick={() => handleApproveOwner(owner.id)}
                                      className="p-1 rounded-full text-green-600 hover:text-green-800 hover:bg-green-50 focus:outline-none transition-colors"
                                      title="Approve owner"
                                      disabled={approvalLoading}
                                    >
                                      <ThumbsUp size={16} />
                                    </button>
                                    <button
                                      onClick={() => handleRejectOwner(owner.id)}
                                      className="p-1 rounded-full text-red-600 hover:text-red-800 hover:bg-red-50 focus:outline-none transition-colors"
                                      title="Reject owner"
                                      disabled={approvalLoading}
                                    >
                                      <ThumbsDown size={16} />
                                    </button>
                                  </>
                                )}
                                
                                {/* Activate Button - Only show for rejected owners */}
                                {owner.status === 'rejected' && (
                                  <button
                                    onClick={() => handleApproveOwner(owner.id)}
                                    className="p-1 rounded-full text-green-600 hover:text-green-800 hover:bg-green-50 focus:outline-none transition-colors"
                                    title="Activate owner"
                                    disabled={approvalLoading}
                                  >
                                    <Check size={16} />
                                  </button>
                                )}
                                
                                {/* View Button */}
                                <button
                                  className="p-1 rounded-full text-blue-500 hover:text-blue-700 hover:bg-blue-50 focus:outline-none transition-colors"
                                  onClick={() => handleViewClick(owner)}
                                  title="View owner details"
                                >
                                  <Eye size={16} />
                                </button>
                                
                                {/* Edit Button */}
                                <button
                                  type="button"
                                  className="p-1 z-20 rounded-full text-gray-500 hover:text-gray-700 hover:bg-gray-100 focus:outline-none transition-colors"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    e.preventDefault();
                                    console.log('Edit button clicked for owner:', owner.id);
                                    handleEditClick(owner);
                                  }}
                                  title="Edit owner"
                                  style={{ cursor: 'pointer', position: 'relative' }}
                                >
                                  <Edit size={16} />
                                </button>
                                
                                {/* Delete Button */}
                                <button
                                  className="p-1 rounded-full text-red-500 hover:text-red-700 hover:bg-red-50 focus:outline-none transition-colors"
                                  onClick={() => handleDeleteClick(owner)}
                                  title="Delete owner"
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
                    <h3 className="text-lg font-medium text-gray-900 mb-1">No owners found</h3>
                    <p className="text-gray-500 mb-6">
                      {searchTerm ? `No results for "${searchTerm}"` : 'No car owners have been added yet'}
                    </p>
                    {!searchTerm && (
                      <button 
                        onClick={() => {
                          resetForm();
                          setShowAddModal(true);
                        }}
                        className="btn-primary px-4 py-2 rounded-md shadow-sm inline-flex items-center"
                      >
                        <UserPlus size={16} className="mr-2" />
                        Add Your First Owner
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Add Owner Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center">
            <div className="fixed inset-0 bg-black bg-opacity-40 backdrop-blur-sm transition-opacity" 
                 onClick={() => setShowAddModal(false)}></div>
            
            <div className="modal-glassmorphism rounded-lg overflow-hidden shadow-xl transform transition-all w-full max-w-lg z-10">
              <div className="px-6 py-6">
                <div className="flex justify-between items-center mb-6">
                  <div className="flex items-center">
                    <UserPlus size={24} className="text-gray-700 mr-3" />
                    <h3 className="text-xl font-semibold text-gray-800">Add New Owner</h3>
                  </div>
                  <button
                    onClick={() => setShowAddModal(false)}
                    className="p-1 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 focus:outline-none transition-colors"
                  >
                    <X size={20} />
                  </button>
                </div>
                
                {submitError && (
                  <div className="mb-6 bg-red-50 border-l-4 border-red-400 p-4 rounded">
                    <div className="flex items-start">
                      <AlertTriangle size={20} className="text-red-500 mr-3 flex-shrink-0 mt-0.5" />
                      <p className="text-sm text-red-600">{submitError}</p>
                    </div>
                  </div>
                )}
                
                <form onSubmit={handleAddOwner} className="space-y-5">
                  <div>
                    <label htmlFor="fullName" className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <UserCircle size={16} className="text-gray-400" />
                      </div>
                      <input
                        type="text"
                        id="fullName"
                        name="fullName"
                        value={newOwner.fullName}
                        onChange={handleInputChange}
                        className={`input-field pl-10 pr-3 py-2 block w-full rounded-md focus:outline-none ${
                          formErrors.fullName ? 'border-red-300 bg-red-50' : ''
                        }`}
                        placeholder="John Doe"
                      />
                    </div>
                    {formErrors.fullName && <p className="mt-1 text-xs text-red-600">{formErrors.fullName}</p>}
                  </div>
                  
                  <div>
                    <label htmlFor="businessName" className="block text-sm font-medium text-gray-700 mb-1">Business Name</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <Briefcase size={16} className="text-gray-400" />
                      </div>
                      <input 
                        type="text"
                        id="businessName"
                        name="businessName"
                        value={newOwner.businessName}
                        onChange={handleInputChange}
                        className={`input-field pl-10 pr-3 py-2 block w-full rounded-md focus:outline-none ${
                          formErrors.businessName ? 'border-red-300 bg-red-50' : ''
                        }`}
                        placeholder="ABC Car Rentals"
                      />
                    </div>
                    {formErrors.businessName && <p className="mt-1 text-xs text-red-600">{formErrors.businessName}</p>}
                  </div>
                  
                  <div>
                    <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">Email Address</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <Mail size={16} className="text-gray-400" />
                      </div>
                      <input
                        type="email"
                        id="email"
                        name="email"
                        value={newOwner.email}
                        onChange={handleInputChange}
                        className={`input-field pl-10 pr-3 py-2 block w-full rounded-md focus:outline-none ${
                          formErrors.email ? 'border-red-300 bg-red-50' : ''
                        }`}
                        placeholder="owner@example.com"
                      />
                    </div>
                    {formErrors.email && <p className="mt-1 text-xs text-red-600">{formErrors.email}</p>}
                  </div>
                  
                  <div>
                    <label htmlFor="contactNumber" className="block text-sm font-medium text-gray-700 mb-1">Contact Number</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <Phone size={16} className="text-gray-400" />
                      </div>
                      <input 
                        type="text"
                        id="contactNumber"
                        name="contactNumber"
                        value={newOwner.contactNumber}
                        onChange={handleInputChange}
                        className={`input-field pl-10 pr-3 py-2 block w-full rounded-md focus:outline-none ${
                          formErrors.contactNumber ? 'border-red-300 bg-red-50' : ''
                        }`}
                        placeholder="+1 234 567 8900"
                      />
                    </div>
                    {formErrors.contactNumber && <p className="mt-1 text-xs text-red-600">{formErrors.contactNumber}</p>}
                  </div>
                  
                  <div>
                    <label htmlFor="address" className="block text-sm font-medium text-gray-700 mb-1">Address</label>
                    <div className="relative">
                      <div className="absolute top-3 left-3 flex items-start pointer-events-none">
                        <MapPin size={16} className="text-gray-400" />
                      </div>
                      <textarea
                        id="address"
                        name="address"
                        rows="2"
                        value={newOwner.address}
                        onChange={handleInputChange}
                        className={`input-field pl-10 pr-3 py-2 block w-full rounded-md focus:outline-none ${
                          formErrors.address ? 'border-red-300 bg-red-50' : ''
                        }`}
                        placeholder="123 Main Street, City, State 12345"
                      ></textarea>
                    </div>
                    {formErrors.address && <p className="mt-1 text-xs text-red-600">{formErrors.address}</p>}
                  </div>
                  
                  <div className="grid grid-cols-1 gap-5">
                    <div>
                      <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">Password</label>
                      <div className="flex space-x-2 items-center">
                        <div className="relative flex-1">
                          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                            <Lock size={16} className="text-gray-400" />
                          </div>
                          <input
                            type="password"
                            id="password"
                            name="password"
                            value={newOwner.password}
                            onChange={handleInputChange}
                            className={`input-field pl-10 pr-3 py-2 block w-full rounded-md focus:outline-none ${
                              formErrors.password ? 'border-red-300 bg-red-50' : ''
                            }`}
                            placeholder="Min. 6 characters"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={generatePassword}
                          className="btn-outline text-sm py-2 px-3 rounded-md flex items-center"
                          disabled={isLoadingPassword || !newOwner.businessName}
                        >
                          {isLoadingPassword ? (
                            <div className="animate-spin h-4 w-4 border-2 border-gray-500 border-t-transparent rounded-full mr-1"></div>
                          ) : (
                            <RefreshCw size={14} className="mr-1" />
                          )}
                          Generate
                        </button>
                      </div>
                      {formErrors.password && <p className="mt-1 text-xs text-red-600">{formErrors.password}</p>}
                    </div>
                    
                    {generatedPassword && (
                      <div className="bg-blue-50 p-3 rounded-md">
                        <div className="flex justify-between items-center">
                          <div className="flex items-center">
                            <Lock size={16} className="text-blue-500 mr-2" />
                            <span className="text-sm font-medium text-blue-700">Generated Password:</span>
                          </div>
                          <div className="copy-tooltip">
                            <button
                              type="button"
                              onClick={copyToClipboard}
                              className="text-blue-600 hover:text-blue-800 p-1 rounded"
                            >
                              <Copy size={14} className="mr-1" />
                              {showPasswordCopied ? 'Copied!' : 'Copy'}
                            </button>
                            <span className="tooltip-text">Copy to clipboard</span>
                          </div>
                        </div>
                        <p className="mt-1 text-sm text-blue-700 font-mono bg-blue-100 p-2 rounded">
                          {generatedPassword}
                        </p>
                        <p className="text-xs text-blue-500 mt-1">
                          Password generated from the backend based on business name.
                        </p>
                      </div>
                    )}
                    
                    <div>
                      <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700 mb-1">Confirm Password</label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                          <Lock size={16} className="text-gray-400" />
                        </div>
                        <input
                          type="password"
                          id="confirmPassword"
                          name="confirmPassword"
                          value={newOwner.confirmPassword}
                          onChange={handleInputChange}
                          className={`input-field pl-10 pr-3 py-2 block w-full rounded-md focus:outline-none ${
                            formErrors.confirmPassword ? 'border-red-300 bg-red-50' : ''
                          }`}
                          placeholder="Confirm your password"
                        />
                      </div>
                      {formErrors.confirmPassword && <p className="mt-1 text-xs text-red-600">{formErrors.confirmPassword}</p>}
                    </div>
                  </div>
                  
                  <div>
                    <label htmlFor="status" className="block text-sm font-medium text-gray-700 mb-1">Initial Status</label>
                    <div className="input-field pl-3 pr-2 py-2 rounded-md flex items-center space-x-2 bg-yellow-50 border border-yellow-200">
                      <AlertCircle size={16} className="text-yellow-500" />
                      <span className="text-sm text-yellow-700">This account will be created with <strong>Pending</strong> status</span>
                    </div>
                    <p className="mt-1 text-xs text-gray-500">
                      New owners require admin approval before they can upload cars.
                    </p>
                  </div>
                  
                  {/* Business Permit Upload */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Business Permit (Optional)</label>
                    <div className="file-drop-area">
                      <div className="flex flex-col items-center justify-center text-center">
                        <Upload size={24} className="text-gray-400 mb-2" />
                        <p className="text-sm text-gray-600">
                          {businessPermitFile ? `File: ${businessPermitFile.name}` : 'Drop business permit here or click to upload'}
                        </p>
                        <p className="text-xs text-gray-500 mt-1">
                          PDF, JPG, or PNG up to 5MB
                        </p>
                      </div>
                      <input 
                        type="file" 
                        accept=".pdf,.jpg,.jpeg,.png" 
                        onChange={(e) => handleFileChange(e, 'businessPermit')}
                      />
                    </div>
                    {uploadProgress.businessPermit > 0 && uploadProgress.businessPermit < 100 && (
                      <div className="mt-2">
                        <div className="h-1 w-full bg-gray-200 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-blue-600 rounded-full"
                            style={{ width: `${uploadProgress.businessPermit}%` }}
                          ></div>
                        </div>
                        <p className="text-xs text-gray-500 mt-1 text-right">{Math.round(uploadProgress.businessPermit)}%</p>
                      </div>
                    )}
                    {formErrors.businessPermit && (
                      <p className="mt-1 text-xs text-red-600">{formErrors.businessPermit}</p>
                    )}
                  </div>
                  
                  {/* Registration File Upload */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Business Registration (Optional)</label>
                    <div className="file-drop-area">
                      <div className="flex flex-col items-center justify-center text-center">
                        <Upload size={24} className="text-gray-400 mb-2" />
                        <p className="text-sm text-gray-600">
                          {registrationFile ? `File: ${registrationFile.name}` : 'Drop registration document here or click to upload'}
                        </p>
                        <p className="text-xs text-gray-500 mt-1">
                          PDF, JPG, or PNG up to 5MB
                        </p>
                      </div>
                      <input 
                        type="file" 
                        accept=".pdf,.jpg,.jpeg,.png" 
                        onChange={(e) => handleFileChange(e, 'registration')}
                      />
                    </div>
                    {uploadProgress.registration > 0 && uploadProgress.registration < 100 && (
                      <div className="mt-2">
                        <div className="h-1 w-full bg-gray-200 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-blue-600 rounded-full"
                            style={{ width: `${uploadProgress.registration}%` }}
                          ></div>
                        </div>
                        <p className="text-xs text-gray-500 mt-1 text-right">{Math.round(uploadProgress.registration)}%</p>
                      </div>
                    )}
                    {formErrors.registration && (
                      <p className="mt-1 text-xs text-red-600">{formErrors.registration}</p>
                    )}
                  </div>

                  <div className="flex justify-end space-x-3 pt-5">
                    <button
                      type="button"
                      onClick={() => setShowAddModal(false)}
                      className="btn-outline px-4 py-2 rounded-md text-sm font-medium"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="btn-primary px-6 py-2 rounded-md text-sm font-medium flex items-center"
                      disabled={submitLoading}
                    >
                      {submitLoading ? (
                        <>
                          <div className="animate-spin mr-2 h-4 w-4 border-2 border-white border-t-transparent rounded-full"></div>
                          <span>Creating...</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle size={16} className="mr-2" />
                          <span>Add Owner</span>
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

{/* Edit Owner Modal */}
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
              <h3 className="text-xl font-semibold text-gray-800">Edit Owner</h3>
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
          
          <form onSubmit={handleUpdateOwner} className="space-y-5">
            <div>
              <label htmlFor="edit-fullName" className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <UserCircle size={16} className="text-gray-400" />
                </div>
                <input
                  type="text"
                  id="edit-fullName"
                  name="fullName"
                  value={editOwner.fullName}
                  onChange={handleEditInputChange}
                  className={`input-field pl-10 pr-3 py-2 block w-full rounded-md focus:outline-none ${
                    editFormErrors.fullName ? 'border-red-300 bg-red-50' : ''
                  }`}
                  placeholder="John Doe"
                />
              </div>
              {editFormErrors.fullName && <p className="mt-1 text-xs text-red-600">{editFormErrors.fullName}</p>}
            </div>
            
            <div>
              <label htmlFor="edit-businessName" className="block text-sm font-medium text-gray-700 mb-1">Business Name</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Briefcase size={16} className="text-gray-400" />
                </div>
                <input 
                  type="text"
                  id="edit-businessName"
                  name="businessName"
                  value={editOwner.businessName}
                  onChange={handleEditInputChange}
                  className={`input-field pl-10 pr-3 py-2 block w-full rounded-md focus:outline-none ${
                    editFormErrors.businessName ? 'border-red-300 bg-red-50' : ''
                  }`}
                  placeholder="ABC Car Rentals"
                />
              </div>
              {editFormErrors.businessName && <p className="mt-1 text-xs text-red-600">{editFormErrors.businessName}</p>}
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
                  value={editOwner.email}
                  readOnly // Email should not be editable
                  className="input-field pl-10 pr-3 py-2 block w-full rounded-md focus:outline-none bg-gray-100"
                  placeholder="owner@example.com"
                />
              </div>
              <p className="mt-1 text-xs text-gray-500">Email address cannot be changed</p>
            </div>
            
            <div>
              <label htmlFor="edit-contactNumber" className="block text-sm font-medium text-gray-700 mb-1">Contact Number</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Phone size={16} className="text-gray-400" />
                </div>
                <input 
                  type="text"
                  id="edit-contactNumber"
                  name="contactNumber"
                  value={editOwner.contactNumber}
                  onChange={handleEditInputChange}
                  className={`input-field pl-10 pr-3 py-2 block w-full rounded-md focus:outline-none ${
                    editFormErrors.contactNumber ? 'border-red-300 bg-red-50' : ''
                  }`}
                  placeholder="+1 234 567 8900"
                />
              </div>
              {editFormErrors.contactNumber && <p className="mt-1 text-xs text-red-600">{editFormErrors.contactNumber}</p>}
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
                  value={editOwner.address}
                  onChange={handleEditInputChange}
                  className={`input-field pl-10 pr-3 py-2 block w-full rounded-md focus:outline-none ${
                    editFormErrors.address ? 'border-red-300 bg-red-50' : ''
                  }`}
                  placeholder="123 Main Street, City, State 12345"
                ></textarea>
              </div>
              {editFormErrors.address && <p className="mt-1 text-xs text-red-600">{editFormErrors.address}</p>}
            </div>
            
            <div>
              <label htmlFor="edit-status" className="block text-sm font-medium text-gray-700 mb-1">Account Status</label>
              <div className="relative">
                <select
                  id="edit-status"
                  name="status"
                  value={editOwner.status}
                  onChange={handleEditInputChange}
                  className="input-field pl-3 pr-10 py-2 block w-full rounded-md focus:outline-none"
                >
                  <option value="pending">Pending Approval</option>
                  <option value="approved">Approved</option>
                  <option value="rejected">Rejected</option>
                </select>
                <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                  <ChevronDown size={16} className="text-gray-400" />
                </div>
              </div>
            </div>
            
            {/* Business Permit Upload */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Business Permit (Optional)</label>
              <div className="file-drop-area">
                <div className="flex flex-col items-center justify-center text-center">
                  <Upload size={24} className="text-gray-400 mb-2" />
                  <p className="text-sm text-gray-600">
                    {businessPermitFile 
                      ? `New file: ${businessPermitFile.name}` 
                      : editOwner.businessPermitURL 
                        ? 'Current permit uploaded (drop to replace)'
                        : 'Drop business permit here or click to upload'}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    PDF, JPG, or PNG up to 5MB
                  </p>
                </div>
                <input 
                  type="file" 
                  accept=".pdf,.jpg,.jpeg,.png" 
                  onChange={(e) => handleFileChange(e, 'businessPermit')}
                />
              </div>
              {uploadProgress.businessPermit > 0 && uploadProgress.businessPermit < 100 && (
                <div className="mt-2">
                  <div className="h-1 w-full bg-gray-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-blue-600 rounded-full"
                      style={{ width: `${uploadProgress.businessPermit}%` }}
                    ></div>
                  </div>
                  <p className="text-xs text-gray-500 mt-1 text-right">{Math.round(uploadProgress.businessPermit)}%</p>
                </div>
              )}
            </div>
            
            {/* Registration File Upload */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Business Registration (Optional)</label>
              <div className="file-drop-area">
                <div className="flex flex-col items-center justify-center text-center">
                  <Upload size={24} className="text-gray-400 mb-2" />
                  <p className="text-sm text-gray-600">
                    {registrationFile 
                      ? `New file: ${registrationFile.name}` 
                      : editOwner.businessRegistrationURL 
                        ? 'Current registration uploaded (drop to replace)'
                        : 'Drop registration document here or click to upload'}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    PDF, JPG, or PNG up to 5MB
                  </p>
                </div>
                <input 
                  type="file" 
                  accept=".pdf,.jpg,.jpeg,.png" 
                  onChange={(e) => handleFileChange(e, 'registration')}
                />
              </div>
              {uploadProgress.registration > 0 && uploadProgress.registration < 100 && (
                <div className="mt-2">
                  <div className="h-1 w-full bg-gray-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-blue-600 rounded-full"
                      style={{ width: `${uploadProgress.registration}%` }}
                    ></div>
                  </div>
                  <p className="text-xs text-gray-500 mt-1 text-right">{Math.round(uploadProgress.registration)}%</p>
                </div>
              )}
            </div>

            <div className="flex justify-end space-x-3 pt-5">
              <button
                type="button"
                onClick={() => {
                  setShowEditModal(false);
                  resetEditForm();
                }}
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
                    <span>Update Owner</span>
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

      {/* View Owner Modal */}
      {showViewModal && selectedOwner && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center">
            <div className="fixed inset-0 bg-black bg-opacity-40 backdrop-blur-sm transition-opacity" 
                 onClick={() => {
                   setShowViewModal(false);
                   setSelectedDocument(null);
                 }}></div>
            
            <div className="modal-glassmorphism rounded-lg overflow-hidden shadow-xl transform transition-all w-full max-w-4xl z-10">
              <div className="px-6 py-6">
                <div className="flex justify-between items-center mb-6">
                  <div className="flex items-center">
                    <UserCircle size={24} className="text-gray-700 mr-3" />
                    <h3 className="text-xl font-semibold text-gray-800">Owner Details</h3>
                  </div>
                  <button
                    onClick={() => setShowViewModal(false)}
                    className="p-1 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 focus:outline-none transition-colors"
                  >
                    <X size={20} />
                  </button>
                </div>
                
                {/* Approval Banner - Only show for pending owners */}
                {selectedOwner.status === 'pending' && (
                  <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 rounded-md mb-6">
                    <div className="flex">
                      <div className="flex-shrink-0">
                        <AlertCircle size={24} className="text-yellow-400" />
                      </div>
                      <div className="ml-3">
                        <h3 className="text-sm font-medium text-yellow-800">
                          This owner account is pending approval
                        </h3>
                        <div className="mt-2 text-sm text-yellow-700">
                          <p>
                            This owner cannot upload cars until their account is approved. 
                            Review their information and approve or reject their account.
                          </p>
                          <div className="mt-4 flex space-x-3">
                            <button
                              onClick={() => {
                                handleApproveOwner(selectedOwner.id);
                                setShowViewModal(false);
                              }}
                              className="btn-success px-4 py-2 rounded-md text-sm font-medium inline-flex items-center"
                              disabled={approvalLoading}
                            >
                              {approvalLoading ? (
                                <div className="animate-spin mr-2 h-4 w-4 border-2 border-white border-t-transparent rounded-full"></div>
                              ) : (
                                <ThumbsUp size={16} className="mr-2" />
                              )}
                              Approve Account
                            </button>
                            <button
                              onClick={() => {
                                handleRejectOwner(selectedOwner.id);
                                setShowViewModal(false);
                              }}
                              className="btn-danger px-4 py-2 rounded-md text-sm font-medium inline-flex items-center"
                              disabled={approvalLoading}
                            >
                              {approvalLoading ? (
                                <div className="animate-spin mr-2 h-4 w-4 border-2 border-white border-t-transparent rounded-full"></div>
                              ) : (
                                <ThumbsDown size={16} className="mr-2" />
                              )}
                              Reject Account
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
                
                {/* Rejected Banner */}
                {selectedOwner.status === 'rejected' && (
                  <div className="bg-red-50 border-l-4 border-red-400 p-4 rounded-md mb-6">
                    <div className="flex">
                      <div className="flex-shrink-0">
                        <XCircle size={24} className="text-red-400" />
                      </div>
                      <div className="ml-3">
                        <h3 className="text-sm font-medium text-red-800">
                          This owner account has been rejected
                        </h3>
                        <div className="mt-2 text-sm text-red-700">
                          <p>
                            This owner cannot upload cars because their account has been rejected.
                          </p>
                          <div className="mt-4">
                            <button
                              onClick={() => {
                                handleApproveOwner(selectedOwner.id);
                                setShowViewModal(false);
                              }}
                              className="btn-success px-4 py-2 rounded-md text-sm font-medium inline-flex items-center"
                              disabled={approvalLoading}
                            >
                              {approvalLoading ? (
                                <div className="animate-spin mr-2 h-4 w-4 border-2 border-white border-t-transparent rounded-full"></div>
                              ) : (
                                <Check size={16} className="mr-2" />
                              )}
                              Activate Account
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Personal Information */}
                  <div className="bg-gray-50 rounded-lg p-6">
                    <h4 className="font-medium text-gray-900 mb-4 flex items-center">
                      <UserCircle size={20} className="mr-2 text-gray-600" />
                      Personal Information
                    </h4>
                    <div className="space-y-3">
                      <div>
                        <p className="text-xs text-gray-500">Full Name</p>
                        <p className="text-sm font-medium text-gray-900">{selectedOwner.fullName}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">Email Address</p>
                        <p className="text-sm font-medium text-gray-900">{selectedOwner.email}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">Contact Number</p>
                        <p className="text-sm font-medium text-gray-900">{selectedOwner.contactNumber || 'Not provided'}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">Address</p>
                        <p className="text-sm font-medium text-gray-900">{selectedOwner.address || 'Not provided'}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">Account Status</p>
                        {renderStatusBadge(selectedOwner.status)}
                      </div>
                    </div>
                  </div>
                  
                  {/* Business Information */}
                  <div className="bg-gray-50 rounded-lg p-6">
                    <h4 className="font-medium text-gray-900 mb-4 flex items-center">
                      <Briefcase size={20} className="mr-2 text-gray-600" />
                      Business Information
                    </h4>
                    <div className="space-y-3">
                      <div>
                        <p className="text-xs text-gray-500">Business Name</p>
                        <p className="text-sm font-medium text-gray-900">{selectedOwner.businessName || 'Not provided'}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">Business Permit</p>
                        {selectedOwner.businessPermitURL ? (
                          <a 
                            href={selectedOwner.businessPermitURL} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="text-sm text-blue-600 hover:text-blue-800 flex items-center"
                          >
                            <FileText size={16} className="mr-1" />
                            View Document
                          </a>
                        ) : (
                          <p className="text-sm text-gray-500">Not uploaded</p>
                        )}
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">Account Created</p>
                        <p className="text-sm font-medium text-gray-900">
                          {selectedOwner.createdAt ? new Date(selectedOwner.createdAt.seconds * 1000).toLocaleDateString() : 'N/A'}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">Last Updated</p>
                        <p className="text-sm font-medium text-gray-900">
                          {selectedOwner.updatedAt ? new Date(selectedOwner.updatedAt.seconds * 1000).toLocaleDateString() : 'N/A'}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
                
                <div className="mt-6 flex justify-end space-x-3">
                  <button
                    onClick={() => setShowViewModal(false)}
                    className="btn-outline px-4 py-2 rounded-md text-sm font-medium"
                  >
                    Close
                  </button>
                  <button
                    onClick={() => {
                      setShowViewModal(false);
                      handleEditClick(selectedOwner);
                    }}
                    className="btn-primary px-4 py-2 rounded-md text-sm font-medium flex items-center"
                  >
                    <Edit size={16} className="mr-2" />
                    Edit Owner
                  </button>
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
                    <h3 className="text-lg font-semibold text-gray-900">Delete Owner</h3>
                    <p className="mt-2 text-sm text-gray-500">
                      Are you sure you want to delete <span className="font-medium">{selectedOwner?.fullName}</span>? This action cannot be undone and will remove all data associated with this owner.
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
                    Delete Owner
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Notification Toast */}
      {notification && (
        <div className={`notification shadow-lg ${
          notification.type === 'success' ? 'bg-green-50 border-l-4 border-green-500 text-green-700' : 
          notification.type === 'error' ? 'bg-red-50 border-l-4 border-red-500 text-red-700' : 
          notification.type === 'warning' ? 'bg-yellow-50 border-l-4 border-yellow-500 text-yellow-700' :
          'bg-blue-50 border-l-4 border-blue-500 text-blue-700'
        }`}>
          <div className="flex items-center">
            {notification.type === 'success' && <CheckCircle size={20} className="mr-3 text-green-500" />}
            {notification.type === 'error' && <AlertTriangle size={20} className="mr-3 text-red-500" />}
            {notification.type === 'warning' && <AlertCircle size={20} className="mr-3 text-yellow-500" />}
            <p>{notification.message}</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default Owners;