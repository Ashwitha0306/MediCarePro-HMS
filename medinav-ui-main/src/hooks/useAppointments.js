// useAppointments.js
import { useState, useEffect } from 'react';
import { appointmentsAPI } from '@/utils/api';

export const useAppointments = (filters = {}) => {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    total: 0
  });

  const fetchAppointments = async (params = {}) => {
    try {
      setLoading(true);
      setError(null);
      
      console.log('🔄 Fetching appointments with params:', { ...filters, ...params });
      
      const response = await appointmentsAPI.getAppointments({
        ...filters,
        ...params
      });
      
      console.log('📦 Full API response:', response);
      console.log('📦 Response data:', response.data);
      
      const responseData = response.data;
      
      // Debug: Log the exact structure
      console.log('🔍 Response keys:', Object.keys(responseData));
      console.log('🔍 Has appointments array?', Array.isArray(responseData.appointments));
      console.log('🔍 Has success field?', 'success' in responseData);
      
      // Handle the response - your backend is sending direct data without success wrapper
      if (Array.isArray(responseData.appointments)) {
        console.log('✅ Appointments fetched successfully:', responseData.appointments.length, 'appointments');
        setAppointments(responseData.appointments || []);
        setPagination({
          currentPage: responseData.currentPage || 1,
          totalPages: responseData.totalPages || 1,
          total: responseData.total || responseData.appointments.length
        });
      } else if (Array.isArray(responseData)) {
        // If response is directly an array
        console.log('✅ Appointments fetched successfully (direct array):', responseData.length, 'appointments');
        setAppointments(responseData);
        setPagination({
          currentPage: 1,
          totalPages: 1,
          total: responseData.length
        });
      } else {
        console.error('❌ Unexpected response structure:', responseData);
        throw new Error('Unexpected response structure from server');
      }
    } catch (err) {
      console.error('❌ Error in fetchAppointments:', err);
      
      let errorMessage = 'Failed to fetch appointments';
      
      if (err.response) {
        console.error('🚨 Server response:', err.response.status, err.response.data);
        errorMessage = err.response.data?.message || 
                      err.response.data?.error || 
                      `Server error: ${err.response.status}`;
      } else if (err.request) {
        errorMessage = 'No response from server. Check if backend is running.';
      } else {
        errorMessage = err.message || 'Unknown error occurred';
      }
      
      setError(errorMessage);
      setAppointments([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAppointments();
    
    const interval = setInterval(fetchAppointments, 30000);
    return () => clearInterval(interval);
  }, [filters.search, filters.status]);

  return {
    appointments,
    loading,
    error,
    pagination,
    refetch: fetchAppointments,
    updateFilters: (newFilters) => fetchAppointments(newFilters)
  };
};

export const useAppointmentStats = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchStats = async () => {
    try {
      setLoading(true);
      setError(null);
      
      console.log('🔄 Fetching appointment stats...');
      const response = await appointmentsAPI.getAppointmentStats();
      console.log('📦 Stats API response:', response);
      console.log('📦 Stats response data:', response.data);
      
      const responseData = response.data;
      
      // Debug: Log the exact structure
      console.log('🔍 Stats response keys:', Object.keys(responseData));
      
      // Handle the response - your backend is sending direct data
      if (responseData.total !== undefined) {
        console.log('✅ Stats fetched successfully (direct format):', responseData);
        setStats(responseData);
      } else if (responseData.success !== undefined && responseData.success) {
        console.log('✅ Stats fetched successfully (with success wrapper):', responseData.data);
        setStats(responseData.data);
      } else {
        console.error('❌ Unexpected stats response structure:', responseData);
        throw new Error('Unexpected stats response structure from server');
      }
    } catch (err) {
      console.error('❌ Error in fetchStats:', err);
      
      let errorMessage = 'Failed to fetch appointment stats';
      
      if (err.response) {
        errorMessage = err.response.data?.message || 
                      err.response.data?.error || 
                      `Server error: ${err.response.status}`;
      } else if (err.request) {
        errorMessage = 'No response from server. Check if backend is running.';
      } else {
        errorMessage = err.message || 'Unknown error occurred';
      }
      
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
    
    // const interval = setInterval(fetchStats, 60000);
    // return () => clearInterval(interval);
  }, []);

  return { stats, loading, error, refetch: fetchStats };
};