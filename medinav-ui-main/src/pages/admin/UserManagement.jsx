import React, { useState, useEffect, useMemo } from 'react';
import { Plus, Edit, Trash2, Eye, RefreshCw, User, Users, UserCheck, Shield, Mail, Phone } from 'lucide-react';
import DataTable from '@/components/ui/DataTable';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Card, CardContent } from '@/components/ui/card';
import { useUsers } from '@/hooks/useUsers';
import { usersAPI } from '@/utils/api';
import UserForm from './UserForm';
import UserDetails from './UserDetails';
import { toast } from 'sonner';

const UserManagement = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isLoadingAction, setIsLoadingAction] = useState(false);

  // Get all users without filtering
  const { 
    users: allUsers, 
    loading, 
    error, 
    refetch
  } = useUsers({
    search: '',
    role: ''
  });

  // Calculate role counts from all users (not filtered)
  const calculateRoleCounts = () => {
    if (!allUsers || allUsers.length === 0) {
      return {
        total: 0,
        doctor: 0,
        receptionist: 0,
        admin: 0,
        nurse: 0,
        staff: 0
      };
    }

    const roleCounts = allUsers.reduce((acc, user) => {
      const role = user.role?.toLowerCase() || 'other';
      acc[role] = (acc[role] || 0) + 1;
      acc.total = (acc.total || 0) + 1;
      return acc;
    }, {});

    return {
      total: roleCounts.total || 0,
      doctor: roleCounts.doctor || 0,
      receptionist: roleCounts.receptionist || 0,
      admin: roleCounts.admin || 0,
      nurse: roleCounts.nurse || 0,
      staff: roleCounts.staff || 0
    };
  };

  const roleCounts = calculateRoleCounts();

  const userColumns = [
    {
      key: 'name',
      header: 'User',
      render: (value, row) => {
        const safeValue = value || `${row.firstName || ''} ${row.lastName || ''}`.trim() || 'Unknown User';
        const safeEmail = row.email || 'No email';
        
        const getInitials = (name) => {
          if (!name || typeof name !== 'string') return 'U';
          const nameParts = name.trim().split(' ').filter(part => part.length > 0);
          if (nameParts.length === 0) return 'U';
          if (nameParts.length === 1) return nameParts[0].charAt(0).toUpperCase();
          return (nameParts[0].charAt(0) + nameParts[nameParts.length - 1].charAt(0)).toUpperCase();
        };

        return (
          <div className="flex items-center space-x-3">
            <Avatar className="h-10 w-10 border-2 border-background shadow-sm">
              <AvatarImage src={row.avatar} alt={safeValue} />
              <AvatarFallback className="text-sm font-medium bg-primary/15 text-primary border border-primary/20">
                {getInitials(safeValue)}
              </AvatarFallback>
            </Avatar>
            <div className="flex flex-col min-w-0">
              <div className="font-semibold text-foreground truncate">
                {safeValue}
              </div>
              <div className="text-sm text-muted-foreground truncate flex items-center gap-1">
                <Mail className="h-3 w-3" />
                {safeEmail}
              </div>
            </div>
          </div>
        );
      }
    },
    {
      key: 'role',
      header: 'Role',
      render: (value) => {
        const safeValue = value || 'user';
        const roleConfig = {
          admin: { 
            class: 'bg-red-100 text-red-800 border-red-200 dark:bg-red-950 dark:text-red-300 dark:border-red-800'
          },
          doctor: { 
            class: 'bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-950 dark:text-blue-300 dark:border-blue-800'
          },
          receptionist: { 
            class: 'bg-green-100 text-green-800 border-green-200 dark:bg-green-950 dark:text-green-300 dark:border-green-800'
          },
          nurse: { 
            class: 'bg-purple-100 text-purple-800 border-purple-200 dark:bg-purple-950 dark:text-purple-300 dark:border-purple-800'
          },
          staff: { 
            class: 'bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-950 dark:text-orange-300 dark:border-orange-800'
          }
        };

        const config = roleConfig[safeValue] || { 
          class: 'bg-gray-100 text-gray-800 border-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:border-gray-700'
        };

        return (
          <span className={`px-3 py-1.5 rounded-full text-xs font-semibold border ${config.class} capitalize`}>
            {safeValue}
          </span>
        );
      }
    },
    { 
      key: 'phoneNumber', 
      header: 'Phone',
      render: (value) => (
        <div className="flex items-center gap-2 text-foreground">
          <Phone className="h-4 w-4 text-muted-foreground" />
          <span className="font-medium">
            {value && value !== 'Not provided' ? value : 
              <span className="text-muted-foreground italic">Not provided</span>
            }
          </span>
        </div>
      )
    },
    {
      key: 'status',
      header: 'Status',
      render: (value, row) => {
        const safeValue = value || (row.isActive ? 'Active' : 'Inactive');
        const isActive = safeValue === 'Active';
        
        return (
          <span className={`px-3 py-1.5 rounded-full text-xs font-semibold border ${
            isActive 
              ? 'bg-green-100 text-green-800 border-green-200 dark:bg-green-950 dark:text-green-300 dark:border-green-800' 
              : 'bg-gray-100 text-gray-800 border-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:border-gray-700'
          }`}>
            {safeValue}
          </span>
        );
      }
    },
  ];

  const handleView = async (user) => {
    try {
      setIsLoadingAction(true);
      console.log('🔄 Fetching user details for ID:', user._id);
      
      // Try to use the existing user data first, then fallback to API call
      if (user.firstName && user.lastName && user.email) {
        setSelectedUser(user);
        setIsDetailsOpen(true);
      } else {
        // Fetch full user details from API
        const response = await usersAPI.getUserById(user._id);
        console.log('✅ User details response:', response);
        setSelectedUser(response.data);
        setIsDetailsOpen(true);
      }
    } catch (error) {
      console.error('❌ Error fetching user details:', error);
      // Even if API fails, try to show basic info from existing data
      if (user) {
        setSelectedUser(user);
        setIsDetailsOpen(true);
      } else {
        toast.error('Failed to load user details');
      }
    } finally {
      setIsLoadingAction(false);
    }
  };

  const handleEdit = (user) => {
    console.log('✏️ Editing user:', user);
    setSelectedUser(user);
    setIsEditing(true);
    setIsFormOpen(true);
  };

  const handleDelete = async (user) => {
    if (window.confirm(`Are you sure you want to delete ${user.name || user.firstName || 'this user'}? This action cannot be undone.`)) {
      try {
        setIsLoadingAction(true);
        console.log('🗑️ Deleting user:', user._id);
        await usersAPI.deleteUser(user._id);
        toast.success('User deleted successfully');
        refetch();
      } catch (error) {
        console.error('❌ Error deleting user:', error);
        const errorMessage = error.response?.data?.message || 'Failed to delete user';
        toast.error(errorMessage);
      } finally {
        setIsLoadingAction(false);
      }
    }
  };

  const handleAddUser = () => {
    console.log('➕ Adding new user');
    setSelectedUser(null);
    setIsEditing(false);
    setIsFormOpen(true);
  };

  const handleToggleStatus = async (user) => {
    try {
      setIsLoadingAction(true);
      console.log('🔄 Toggling user status:', user._id);
      await usersAPI.toggleUserStatus(user._id);
      toast.success(`User ${user.isActive ? 'deactivated' : 'activated'} successfully`);
      refetch();
    } catch (error) {
      console.error('❌ Error toggling user status:', error);
      const errorMessage = error.response?.data?.message || 'Failed to update user status';
      toast.error(errorMessage);
    } finally {
      setIsLoadingAction(false);
    }
  };

  const handleFormSubmit = async (userData) => {
    try {
      setIsLoadingAction(true);
      console.log('📤 Submitting user data:', userData);
      
      if (isEditing && selectedUser) {
        await usersAPI.updateUser(selectedUser._id, userData);
        toast.success('User updated successfully');
      } else {
        await usersAPI.createUser(userData);
        toast.success('User created successfully');
      }
      setIsFormOpen(false);
      setSelectedUser(null);
      refetch();
    } catch (error) {
      console.error('❌ Error saving user:', error);
      const errorMessage = error.response?.data?.message || error.response?.data?.error || 'Failed to save user';
      toast.error(errorMessage);
    } finally {
      setIsLoadingAction(false);
    }
  };

  const handleFormClose = () => {
    setIsFormOpen(false);
    setSelectedUser(null);
    setIsEditing(false);
  };

  const handleDetailsClose = () => {
    setIsDetailsOpen(false);
    setSelectedUser(null);
  };

  // Debug logging
  useEffect(() => {
    console.log('📊 All users data:', allUsers);
    console.log('📊 Role counts:', roleCounts);
    console.log('🔍 Current search term:', searchTerm);
  }, [allUsers, roleCounts, searchTerm]);

  if (error) {
    return (
      <div className="p-6 space-y-6 bg-background min-h-screen">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-foreground">User Management</h1>
            <p className="text-muted-foreground">Manage hospital staff and user accounts</p>
          </div>
        </div>
        <Card className="border-2 border-destructive/20 bg-destructive/5">
          <CardContent className="p-8 text-center">
            <div className="text-destructive mb-4">
              <Shield className="h-16 w-16 mx-auto opacity-60" />
            </div>
            <h3 className="text-xl font-semibold text-foreground mb-2">Error Loading Users</h3>
            <p className="text-muted-foreground mb-6 max-w-md mx-auto">
              {error.message || 'An unexpected error occurred while loading user data.'}
            </p>
            <Button 
              onClick={refetch} 
              className="bg-destructive hover:bg-destructive/90 text-destructive-foreground"
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              Retry Loading Data
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6 bg-background min-h-screen">
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-2">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold text-foreground tracking-tight">User Management</h1>
          <p className="text-muted-foreground text-lg">Manage hospital staff and user accounts</p>
        </div>
        <Button 
          onClick={handleAddUser} 
          className="bg-primary hover:bg-primary/90 text-primary-foreground shadow-md hover:shadow-lg transition-all duration-200 px-6 py-2 h-auto"
          disabled={isLoadingAction}
        >
          <Plus className="h-5 w-5 mr-2" />
          <span className="font-semibold">Add User</span>
        </Button>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 p-2">
        <Card className="bg-card border border-border shadow-sm hover:shadow-md transition-shadow duration-200">
          <CardContent className="p-4 flex items-center space-x-4">
            <div className="p-3 rounded-xl bg-primary/15 text-primary">
              <Users className="h-6 w-6" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-2xl font-bold text-foreground">
                {loading ? '...' : roleCounts.total}
              </div>
              <div className="text-sm font-medium text-muted-foreground truncate">Total Users</div>
            </div>
          </CardContent>
        </Card>
        
        <Card className="bg-card border border-border shadow-sm hover:shadow-md transition-shadow duration-200">
          <CardContent className="p-4 flex items-center space-x-4">
            <div className="p-3 rounded-xl bg-blue-100 text-blue-600 dark:bg-blue-950 dark:text-blue-400">
              <User className="h-6 w-6" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-2xl font-bold text-foreground">
                {loading ? '...' : roleCounts.doctor}
              </div>
              <div className="text-sm font-medium text-muted-foreground truncate">Doctors</div>
            </div>
          </CardContent>
        </Card>
        
        <Card className="bg-card border border-border shadow-sm hover:shadow-md transition-shadow duration-200">
          <CardContent className="p-4 flex items-center space-x-4">
            <div className="p-3 rounded-xl bg-green-100 text-green-600 dark:bg-green-950 dark:text-green-400">
              <UserCheck className="h-6 w-6" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-2xl font-bold text-foreground">
                {loading ? '...' : roleCounts.receptionist}
              </div>
              <div className="text-sm font-medium text-muted-foreground truncate">Receptionists</div>
            </div>
          </CardContent>
        </Card>
        
        <Card className="bg-card border border-border shadow-sm hover:shadow-md transition-shadow duration-200">
          <CardContent className="p-4 flex items-center space-x-4">
            <div className="p-3 rounded-xl bg-orange-100 text-orange-600 dark:bg-orange-950 dark:text-orange-400">
              <Shield className="h-6 w-6" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-2xl font-bold text-foreground">
                {loading ? '...' : roleCounts.admin}
              </div>
              <div className="text-sm font-medium text-muted-foreground truncate">Admins</div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border border-border shadow-sm hover:shadow-md transition-shadow duration-200">
          <CardContent className="p-4 flex items-center space-x-4">
            <div className="p-3 rounded-xl bg-purple-100 text-purple-600 dark:bg-purple-950 dark:text-purple-400">
              <Users className="h-6 w-6" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-2xl font-bold text-foreground">
                {loading ? '...' : (roleCounts.nurse + roleCounts.staff)}
              </div>
              <div className="text-sm font-medium text-muted-foreground truncate">Other Staff</div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Users Table */}
      <div className="p-2">
        <DataTable
          data={allUsers || []}
          columns={userColumns}
          searchPlaceholder="Search users by name, email, or department..."
          searchValue={searchTerm}
          onSearchChange={setSearchTerm}
          filters={[
            {
              key: 'role',
              label: 'Role',
              options: [
                { value: 'all', label: 'All Roles' },
                { value: 'admin', label: 'Admin' },
                { value: 'doctor', label: 'Doctor' },
                { value: 'receptionist', label: 'Receptionist' },
                { value: 'nurse', label: 'Nurse' },
                { value: 'staff', label: 'Staff' }
              ]
            }
          ]}
          onEdit={handleEdit}
          onDelete={handleDelete}
          onView={handleView}
          refreshButton={
            <Button 
              variant="outline" 
              onClick={refetch} 
              disabled={loading || isLoadingAction}
              className="border-2 border-border bg-background hover:bg-accent hover:text-accent-foreground transition-colors duration-200"
            >
              <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          }
          emptyMessage={
            allUsers?.length === 0 && !loading ? (
              <div className="text-center py-8">
                <Users className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold text-foreground mb-2">No Users Found</h3>
                <p className="text-muted-foreground mb-4">Try adjusting your search or filters</p>
                <Button onClick={handleAddUser} className="bg-primary hover:bg-primary/90">
                  <Plus className="h-4 w-4 mr-2" />
                  Add First User
                </Button>
              </div>
            ) : undefined
          }
        />
      </div>

      {/* User Form Modal */}
      {isFormOpen && (
        <UserForm
          user={selectedUser}
          isEditing={isEditing}
          isOpen={isFormOpen}
          onClose={handleFormClose}
          onSubmit={handleFormSubmit}
          loading={isLoadingAction}
        />
      )}

      {/* User Details Modal */}
      {isDetailsOpen && selectedUser && (
        <UserDetails
          user={selectedUser}
          isOpen={isDetailsOpen}
          onClose={handleDetailsClose}
          onEdit={() => {
            setIsDetailsOpen(false);
            handleEdit(selectedUser);
          }}
          onToggleStatus={() => handleToggleStatus(selectedUser)}
        />
      )}
    </div>
  );
};

export default UserManagement;