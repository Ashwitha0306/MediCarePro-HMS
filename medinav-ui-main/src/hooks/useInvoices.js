import { useState, useEffect } from 'react';
import { invoicesAPI } from '@/utils/api';

export const useInvoices = (filters = {}) => {
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    total: 0
  });

  const fetchInvoices = async (params = {}) => {
    try {
      setLoading(true);
      const response = await invoicesAPI.getInvoices({
        ...filters,
        ...params
      });
      
      setInvoices(response.data.invoices);
      setPagination({
        currentPage: response.data.currentPage,
        totalPages: response.data.totalPages,
        total: response.data.total
      });
      setError(null);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch invoices');
      console.error('Error fetching invoices:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInvoices();
    
    // Real-time updates every 30 seconds
    // const interval = setInterval(fetchInvoices, 30000);
    
    // return () => clearInterval(interval);
  }, [filters.search, filters.status]);

  return {
    invoices,
    loading,
    error,
    pagination,
    refetch: fetchInvoices,
    updateFilters: (newFilters) => fetchInvoices(newFilters)
  };
};

export const useInvoiceStats = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchStats = async () => {
    try {
      setLoading(true);
      const response = await invoicesAPI.getInvoiceStats();
      setStats(response.data);
      setError(null);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch invoice stats');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
    
    // Real-time updates every 60 seconds
    // const interval = setInterval(fetchStats, 60000);
    
    // return () => clearInterval(interval);
  }, []);

  return { stats, loading, error, refetch: fetchStats };
};