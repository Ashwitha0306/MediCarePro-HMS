import { useState, useEffect } from "react";
import { usersAPI } from "@/utils/api";

export const useUsers = (filters = {}) => {
  const [users, setUsers] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    total: 0,
  });

  const fetchUsers = async (params = {}) => {
    try {
      setLoading(true);
      const { data } = await usersAPI.getUsers({
        ...filters,
        ...params,
      });

      const result = data?.data || data;

      setUsers(result.users || []);
      setStats(result.stats || null);
      setPagination({
        currentPage: result.currentPage || 1,
        totalPages: result.totalPages || 1,
        total: result.total || 0,
      });

      setError(null);
    } catch (err) {
      console.error("❌ Error fetching users:", err);
      setError(err.response?.data?.message || "Failed to fetch users");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [filters.search, filters.role]);

  return {
    users,
    stats,
    loading,
    error,
    pagination,
    refetch: fetchUsers,
    updateFilters: (newFilters) => fetchUsers(newFilters),
  };
};