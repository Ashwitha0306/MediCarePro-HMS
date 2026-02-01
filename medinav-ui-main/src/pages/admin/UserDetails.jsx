import React from 'react';
import { X, Edit, Mail, Phone, Calendar, User, Shield, MapPin } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

const UserDetails = ({ user, isOpen, onClose, onEdit, onToggleStatus }) => {
  if (!isOpen || !user) return null;

  const getInitials = (name) => {
    if (!name) return 'U';
    const nameParts = name.trim().split(' ').filter(part => part.length > 0);
    if (nameParts.length === 0) return 'U';
    if (nameParts.length === 1) return nameParts[0].charAt(0).toUpperCase();
    return (nameParts[0].charAt(0) + nameParts[nameParts.length - 1].charAt(0)).toUpperCase();
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    try {
      return new Date(dateString).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
    } catch (error) {
      return 'Invalid Date';
    }
  };

  const getRoleBadgeVariant = (role) => {
    switch (role) {
      case 'admin': return 'default';
      case 'doctor': return 'secondary';
      case 'receptionist': return 'outline';
      case 'nurse': return 'default';
      case 'staff': return 'secondary';
      default: return 'outline';
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 dark:bg-opacity-70 flex items-center justify-center p-4 z-50">
      <div className="bg-white dark:bg-gray-900 rounded-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-xl dark:shadow-2xl border border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white">User Details</h2>
          <Button 
            variant="ghost" 
            onClick={onClose}
            className="hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500 dark:text-gray-400"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="p-6 space-y-6">
          {/* Header */}
          <div className="flex items-center space-x-4">
            <Avatar className="h-16 w-16 border-2 border-gray-200 dark:border-gray-600">
              <AvatarImage src={user.avatar} alt={user.name} />
              <AvatarFallback className="text-lg bg-blue-100 dark:bg-blue-900 text-blue-600 dark:text-blue-300">
                {getInitials(user.name)}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1">
              <h3 className="text-2xl font-bold text-gray-900 dark:text-white">{user.name}</h3>
              <div className="flex items-center space-x-2 mt-1">
                <Badge variant={getRoleBadgeVariant(user.role)} className="capitalize">
                  {user.role}
                </Badge>
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                  user.status === 'Active' || user.isActive 
                    ? 'bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-300' 
                    : 'bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-300'
                }`}>
                  {user.status || (user.isActive ? 'Active' : 'Inactive')}
                </span>
              </div>
            </div>
          </div>

          {/* Personal Information */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <h4 className="font-semibold text-lg flex items-center text-gray-900 dark:text-white">
                <User className="h-4 w-4 mr-2 text-blue-600 dark:text-blue-400" />
                Personal Information
              </h4>
              
              <div>
                <label className="text-sm text-gray-600 dark:text-gray-400">Full Name</label>
                <p className="font-medium text-gray-900 dark:text-white">{user.firstName} {user.lastName}</p>
              </div>

              {user.gender && user.gender !== 'Not specified' && (
                <div>
                  <label className="text-sm text-gray-600 dark:text-gray-400">Gender</label>
                  <p className="font-medium text-gray-900 dark:text-white capitalize">{user.gender}</p>
                </div>
              )}

              <div>
                <label className="text-sm text-gray-600 dark:text-gray-400">Join Date</label>
                <p className="font-medium text-gray-900 dark:text-white flex items-center">
                  <Calendar className="h-3 w-3 mr-1 text-gray-500 dark:text-gray-400" />
                  {formatDate(user.joinDate || user.createdAt)}
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <h4 className="font-semibold text-lg flex items-center text-gray-900 dark:text-white">
                <Shield className="h-4 w-4 mr-2 text-purple-600 dark:text-purple-400" />
                Professional Information
              </h4>

              <div>
                <label className="text-sm text-gray-600 dark:text-gray-400">Role</label>
                <p className="font-medium text-gray-900 dark:text-white capitalize">{user.role}</p>
              </div>

              {user.department && user.department !== 'Not assigned' && (
                <div>
                  <label className="text-sm text-gray-600 dark:text-gray-400">Department</label>
                  <p className="font-medium text-gray-900 dark:text-white flex items-center">
                    <MapPin className="h-3 w-3 mr-1 text-gray-500 dark:text-gray-400" />
                    {user.department}
                  </p>
                </div>
              )}

              {user.specialization && (
                <div>
                  <label className="text-sm text-gray-600 dark:text-gray-400">Specialization</label>
                  <p className="font-medium text-gray-900 dark:text-white">{user.specialization}</p>
                </div>
              )}
            </div>
          </div>

          {/* Contact Information */}
          <div className="space-y-4">
            <h4 className="font-semibold text-lg text-gray-900 dark:text-white">Contact Information</h4>
            
            <div className="flex items-center space-x-2 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
              <Mail className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              <span className="font-medium text-gray-900 dark:text-white">{user.email}</span>
            </div>

            {user.phoneNumber && user.phoneNumber !== 'Not provided' && (
              <div className="flex items-center space-x-2 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                <Phone className="h-4 w-4 text-green-600 dark:text-green-400" />
                <span className="font-medium text-gray-900 dark:text-white">{user.phoneNumber}</span>
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex justify-end space-x-3 pt-6 border-t border-gray-200 dark:border-gray-700">
            <Button 
              variant="outline" 
              onClick={onToggleStatus}
              className={`border ${
                user.isActive 
                  ? 'border-red-300 dark:border-red-700 bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-900/30' 
                  : 'border-green-300 dark:border-green-700 bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-300 hover:bg-green-100 dark:hover:bg-green-900/30'
              }`}
            >
              {user.isActive ? 'Deactivate User' : 'Activate User'}
            </Button>
            <Button 
              onClick={onEdit} 
              className="flex items-center bg-blue-600 hover:bg-blue-700 dark:bg-blue-700 dark:hover:bg-blue-600 text-white"
            >
              <Edit className="h-4 w-4 mr-2" />
              Edit User
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserDetails;