// src/contexts/AuthContext.jsx
import React, { createContext, useContext, useState, useEffect } from 'react';
import { useToast } from '@/hooks/use-toast';
import { authAPI, patientsAPI } from '@/utils/api';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    checkAuthStatus();
  }, []);

  const checkAuthStatus = async () => {
    const token = localStorage.getItem('authToken');
    const storedUser = localStorage.getItem('hms_user');
    
    if (!token || !storedUser) {
      setIsLoading(false);
      return;
    }

    try {
      // Verify token with backend (for staff users)
      if (token.startsWith('eyJ')) { // JWT token for staff
        const response = await authAPI.verifyToken();
        
        if (response.data && response.data.valid) {
          // Token is valid, set user
          setUser(JSON.parse(storedUser));
        } else {
          // Token is invalid, clear storage
          clearAuthData();
        }
      } else {
        // Patient token (non-JWT), just set the user
        setUser(JSON.parse(storedUser));
      }
    } catch (error) {
      console.error('Token verification failed:', error);
      // For patient tokens, we don't need to verify with backend
      if (!token.startsWith('patient-token-')) {
        clearAuthData();
      }
    } finally {
      setIsLoading(false);
    }
  };

  const clearAuthData = () => {
    localStorage.removeItem('authToken');
    localStorage.removeItem('hms_user');
    setUser(null);
  };

  const login = async (email, password) => {
    setIsLoading(true);
    
    try {
      console.log('🔄 Attempting login with:', email);
      
      const response = await authAPI.login({ email, password });
      console.log('📡 Login response:', response);
      
      if (response.data && response.data.success) {
        const { token, user: userData } = response.data;
        
        // Store token and user data
        localStorage.setItem('authToken', token);
        localStorage.setItem('hms_user', JSON.stringify(userData));
        
        setUser(userData);
        
        toast({
          title: "Login Successful",
          description: `Welcome back, ${userData.name || userData.firstName}!`,
        });
        
        return { success: true, user: userData };
      } else {
        throw new Error(response.data?.message || 'Login failed');
      }
    } catch (error) {
      console.error('❌ Login error:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Login failed. Please try again.';
      
      toast({
        title: "Login Failed",
        description: errorMessage,
        variant: "destructive",
      });
      
      return { success: false, error: errorMessage };
    } finally {
      setIsLoading(false);
    }
  };

  const patientLogin = async (email, password) => {
    setIsLoading(true);
    
    try {
      console.log('🔄 Attempting patient login with:', email);
      
      // Use the direct method since backend routes have issues
      const patientsResponse = await patientsAPI.getPatients({
        search: email,
        limit: 1
      });

      if (!patientsResponse.patients || patientsResponse.patients.length === 0) {
        throw new Error('Patient not found with this email');
      }

      const patient = patientsResponse.patients[0];
      
      // Store patient data
      const patientUserData = {
        id: patient.id,
        _id: patient._id,
        firstName: patient.firstName,
        lastName: patient.lastName,
        email: patient.email,
        phoneNumber: patient.phoneNumber,
        fullName: patient.fullName,
        age: patient.age,
        gender: patient.gender,
        bloodGroup: patient.bloodGroup,
        role: 'patient',
        address: patient.address,
        emergencyContact: patient.emergencyContact,
        insuranceInfo: patient.insuranceInfo
      };

      // Generate a simple token for patient
      const patientToken = 'patient-token-' + Date.now();
      localStorage.setItem('authToken', patientToken);
      localStorage.setItem('hms_user', JSON.stringify(patientUserData));
      
      setUser(patientUserData);
      
      toast({
        title: "Patient Login Successful",
        description: `Welcome, ${patient.firstName} ${patient.lastName}!`,
      });
      
      return { success: true, user: patientUserData };
      
    } catch (error) {
      console.error('❌ Patient login error:', error);
      const errorMessage = error.message || 'Patient login failed. Please try again.';
      
      toast({
        title: "Patient Login Failed",
        description: errorMessage,
        variant: "destructive",
      });
      
      return { success: false, error: errorMessage };
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    clearAuthData();
    toast({
      title: "Logged Out",
      description: "You have been successfully logged out.",
    });
  };

  const checkAuth = () => {
    const token = localStorage.getItem('authToken');
    const storedUser = localStorage.getItem('hms_user');
    return !!(token && storedUser);
  };

  const value = {
    user,
    login,
    patientLogin,
    logout,
    isLoading,
    isAuthenticated: !!user,
    checkAuth
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};