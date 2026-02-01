import React, { useState, useEffect, useCallback } from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import {
  LayoutDashboard,
  Users,
  Calendar,
  FileText,
  BarChart3,
  UserPlus,
  CreditCard,
  Stethoscope,
  ClipboardList,
  History,
  BookOpen,
  Receipt,
  X,
  Menu,
  ChevronRight,
  LogOut,
  Lock, // Add Lock icon for Reset Password
} from 'lucide-react';

const navItems = [
  // Admin Routes
  { title: 'Dashboard', href: '/admin/dashboard', icon: LayoutDashboard, roles: ['admin'], id: 'admin-dashboard' },
  { title: 'User Management', href: '/admin/users', icon: Users, roles: ['admin'], id: 'user-management' },
  { title: 'All Appointments', href: '/admin/appointments', icon: Calendar, roles: ['admin'], id: 'admin-appointments' },
  { title: 'Invoices', href: '/admin/invoices', icon: FileText, roles: ['admin'], id: 'invoices' },
  { title: 'Reports', href: '/admin/reports', icon: BarChart3, roles: ['admin'], id: 'reports' },
  { title: 'Change Password', href: '/reset-password', icon: Lock, roles: ['admin'], id: 'admin-reset-password' },
  
  // Doctor Routes
  { title: 'Dashboard', href: '/doctor/dashboard', icon: LayoutDashboard, roles: ['doctor'], id: 'doctor-dashboard' },
  { title: 'Appointments', href: '/doctor/appointments', icon: Calendar, roles: ['doctor'], id: 'doctor-appointments' },
  { title: 'Case Sheets', href: '/doctor/case-sheets', icon: Stethoscope, roles: ['doctor'], id: 'case-sheets' },
  { title: 'Patient History', href: '/doctor/patient-history', icon: History, roles: ['doctor'], id: 'patient-history' },
  { title: 'Change Password', href: '/reset-password', icon: Lock, roles: ['doctor'], id: 'doctor-reset-password' },
  
  // Receptionist Routes
  { title: 'Dashboard', href: '/receptionist/dashboard', icon: LayoutDashboard, roles: ['receptionist'], id: 'receptionist-dashboard' },
  { title: 'Patient Registration', href: '/receptionist/register-patient', icon: UserPlus, roles: ['receptionist'], id: 'patient-registration' },
  { title: 'Appointments', href: '/receptionist/appointments', icon: Calendar, roles: ['receptionist'], id: 'receptionist-appointments' },
  { title: 'Billing', href: '/receptionist/billing', icon: CreditCard, roles: ['receptionist'], id: 'billing' },
  { title: 'Patient Profiles', href: '/receptionist/patients', icon: Users, roles: ['receptionist'], id: 'patient-profiles' },
  { title: 'Change Password', href: '/reset-password', icon: Lock, roles: ['receptionist'], id: 'receptionist-reset-password' },
  
  // Patient Routes
  // { title: 'Dashboard', href: '/patient/dashboard', icon: LayoutDashboard, roles: ['patient'], id: 'patient-dashboard' },
  { title: 'Book Appointment', href: '/patient/book-appointment', icon: Calendar, roles: ['patient'], id: 'book-appointment' },
  { title: 'My Appointments', href: '/patient/appointments', icon: ClipboardList, roles: ['patient'], id: 'patient-appointments' },
  // { title: 'Medical Records', href: '/patient/case-sheets', icon: BookOpen, roles: ['patient'], id: 'patient-case-sheets' },
  // { title: 'Billing', href: '/patient/billing', icon: Receipt, roles: ['patient'], id: 'patient-billing' },
  // { title: 'Change Password', href: '/reset-password', icon: Lock, roles: ['patient'], id: 'patient-reset-password' },
];

const Sidebar = () => {
  const { user, logout } = useAuth();
  const { theme } = useTheme();
  const [collapsed, setCollapsed] = useState(() => {
    return localStorage.getItem('sidebarCollapsed') === 'true';
  });
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [hoverTimeout, setHoverTimeout] = useState(null);
  const [isHovering, setIsHovering] = useState(false);
  const [activeHover, setActiveHover] = useState(null);

  const userNavItems = navItems.filter(item => 
    user && item.roles.includes(user.role)
  );

  const handleLogout = () => {
    logout();
    setShowLogoutModal(false);
  };

  const toggleSidebar = useCallback(() => {
    setCollapsed(prev => {
      const newState = !prev;
      localStorage.setItem('sidebarCollapsed', newState.toString());
      return newState;
    });
    setIsHovering(false);
  }, []);

  const handleMouseEnter = useCallback(() => {
    if (collapsed) {
      clearTimeout(hoverTimeout);
      setIsHovering(true);
    }
  }, [collapsed, hoverTimeout]);

  const handleMouseLeave = useCallback(() => {
    if (collapsed) {
      const timeout = setTimeout(() => {
        setIsHovering(false);
      }, 200);
      setHoverTimeout(timeout);
    }
  }, [collapsed]);

  useEffect(() => {
    return () => {
      clearTimeout(hoverTimeout);
    };
  }, [hoverTimeout]);

  const isDarkTheme = theme === 'dark';
  const sidebarWidth = collapsed ? (isHovering ? 240 : 80) : 240;

  return (
    <>
      {/* Logout Modal */}
      {showLogoutModal && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-[60] p-4">
          <div className={`rounded-xl shadow-xl max-w-md w-full border overflow-hidden ${
            isDarkTheme
              ? 'bg-gray-800 border-gray-700'
              : 'bg-white border-gray-200'
          }`}>
            <div className="p-6">
              <div className="flex justify-between items-start mb-4">
                <div className="flex items-center">
                  <div className={`p-2 rounded-lg mr-3 ${
                    isDarkTheme ? 'bg-red-500/20' : 'bg-red-100'
                  }`}>
                    <div className={`w-6 h-6 rounded-full border-2 ${
                      isDarkTheme ? 'border-red-400' : 'border-red-500'
                    } flex items-center justify-center`}>
                      <span className={`text-sm font-bold ${
                        isDarkTheme ? 'text-red-400' : 'text-red-500'
                      }`}>!</span>
                    </div>
                  </div>
                  <h3 className={`text-xl font-semibold ${
                    isDarkTheme ? 'text-white' : 'text-gray-900'
                  }`}>
                    Confirm Logout
                  </h3>
                </div>
                <button
                  onClick={() => setShowLogoutModal(false)}
                  className={`transition-colors ${
                    isDarkTheme
                      ? 'text-gray-400 hover:text-cyan-400'
                      : 'text-gray-500 hover:text-cyan-600'
                  }`}
                >
                  <X className="w-6 h-6" />
                </button>
              </div>
              <p className={`mb-6 ${
                isDarkTheme ? 'text-gray-300' : 'text-gray-600'
              }`}>
                Are you sure you want to logout from your account?
              </p>
              <div className="flex justify-end gap-4">
                <button
                  onClick={() => setShowLogoutModal(false)}
                  className={`px-5 py-2.5 rounded-lg transition-colors ${
                    isDarkTheme
                      ? 'bg-gray-700 text-white hover:bg-gray-600'
                      : 'bg-gray-200 text-gray-800 hover:bg-gray-300'
                  }`}
                >
                  Cancel
                </button>
                <button
                  onClick={handleLogout}
                  className={`px-5 py-2.5 rounded-lg text-white flex items-center shadow-md transition-all ${
                    isDarkTheme
                      ? 'bg-gradient-to-r from-cyan-600 to-purple-600 hover:shadow-cyan-500/20'
                      : 'bg-gradient-to-r from-cyan-500 to-blue-500 hover:shadow-cyan-400/20'
                  }`}
                >
                  <LogOut className="w-5 h-5 mr-2" />
                  Logout
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Sidebar Trigger Zone */}
      {collapsed && (
        <div
          className="fixed top-0 left-0 h-full w-12 z-30 transition-opacity duration-200"
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}
        />
      )}

      {/* Sidebar */}
      <aside
        style={{ width: sidebarWidth }}
        className={`fixed top-0 left-0 h-full z-50 p-4 flex flex-col justify-between overflow-hidden transition-all duration-200 ${
          isDarkTheme
            ? 'bg-gray-900 border-r border-gray-800 text-white'
            : 'bg-white border-r border-gray-200 text-gray-800 shadow-sm'
        }`}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
      >
        <div>
          {/* Header with Toggle */}
          <div className="flex justify-end mb-6">
            <button
              onClick={toggleSidebar}
              className={`p-1.5 rounded-lg transition-colors ${
                isDarkTheme
                  ? 'text-gray-400 hover:bg-gray-800 hover:text-cyan-400'
                  : 'text-gray-500 hover:bg-gray-100 hover:text-cyan-600'
              }`}
              title={collapsed ? 'Expand' : 'Collapse'}
            >
              {collapsed ? (
                <Menu className="w-5 h-5" />
              ) : (
                <X className="w-5 h-5" />
              )}
            </button>
          </div>

          {/* Logo */}
          <div className={`flex items-center justify-center mb-6 p-2 rounded-lg transition-colors duration-300 ${
            (!collapsed || isHovering) 
              ? isDarkTheme ? 'bg-gray-800' : 'bg-cyan-50' 
              : ''
          }`}>
            <div className="flex flex-col items-center">
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center shadow-sm mb-2 ${
                isDarkTheme
                  ? 'bg-gradient-to-r from-cyan-600 to-purple-600'
                  : 'bg-gradient-to-r from-cyan-500 to-blue-500'
              }`}>
                <Stethoscope className="w-6 h-6 text-white" />
              </div>
              <span
                className={`font-bold text-lg bg-clip-text text-transparent whitespace-nowrap transition-all duration-200 ${
                  !collapsed || isHovering ? 'opacity-100' : 'opacity-0 h-0'
                } ${
                  isDarkTheme
                    ? 'bg-gradient-to-r from-cyan-300 to-purple-300'
                    : 'bg-gradient-to-r from-cyan-600 to-blue-600'
                }`}
              >
                MediCare
              </span>
            </div>
          </div>

          {/* User Info */}
          <div className={`flex items-center px-3 py-3 mb-4 rounded-lg transition-colors ${
            isDarkTheme ? 'bg-gray-800' : 'bg-gray-100'
          }`}>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
              isDarkTheme
                ? 'bg-gradient-to-r from-cyan-600 to-purple-600'
                : 'bg-gradient-to-r from-cyan-500 to-blue-500'
            }`}>
              <span className="text-white text-xs font-medium">
                {user?.firstName?.charAt(0) || user?.name?.charAt(0) || 'U'}
              </span>
            </div>
            <div
              className={`ml-2 whitespace-nowrap overflow-hidden transition-all duration-200 ${
                !collapsed || isHovering ? 'opacity-100' : 'opacity-0 w-0'
              }`}
            >
              <p className={`text-sm font-medium ${isDarkTheme ? 'text-white' : 'text-gray-900'}`}>
                {user?.firstName || user?.name || 'User'}
              </p>
              <p className={`text-xs capitalize ${isDarkTheme ? 'text-cyan-300' : 'text-cyan-600'}`}>
                {user?.role}
              </p>
              {user?.specialization || user?.department ? (
                <p className={`text-xs ${isDarkTheme ? 'text-gray-400' : 'text-gray-500'}`}>
                  {user?.specialization || user?.department}
                </p>
              ) : null}
            </div>
          </div>

          {/* Navigation */}
          <nav className="space-y-1">
            {userNavItems.map(({ href, title, icon: Icon, id }) => (
              <div
                key={id}
                className="transition-transform duration-150 hover:scale-[1.02]"
                onMouseEnter={() => setActiveHover(id)}
                onMouseLeave={() => setActiveHover(null)}
              >
                <NavLink
                  to={href}
                  className={({ isActive }) =>
                    `flex items-center px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 relative
                    ${collapsed && !isHovering ? 'justify-center px-0' : 'justify-between'}
                    ${
                      isActive
                        ? isDarkTheme
                          ? 'bg-cyan-600 text-white shadow-lg'
                          : 'bg-cyan-500 text-white shadow-md'
                        : isDarkTheme
                          ? 'text-gray-300 hover:bg-gray-800 hover:text-cyan-300'
                          : 'text-gray-600 hover:bg-gray-100 hover:text-cyan-600'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <div className="flex items-center">
                        <span
                          className={`flex transition-colors duration-150 ${
                            collapsed && !isHovering ? 'justify-center w-full' : ''
                          } ${
                            isActive 
                              ? 'text-white'
                              : activeHover === id 
                                ? isDarkTheme ? 'text-cyan-300 scale-110' : 'text-cyan-600 scale-110'
                                : ''
                          }`}
                        >
                          <Icon className="w-5 h-5" />
                        </span>
                        <span
                          className={`ml-2 whitespace-nowrap overflow-hidden transition-all duration-200 ${
                            !collapsed || isHovering ? 'opacity-100' : 'opacity-0 w-0'
                          }`}
                        >
                          {title}
                        </span>
                      </div>
                      {(!collapsed || isHovering) && isActive && (
                        <span className={collapsed && !isHovering ? 'hidden' : 'block'}>
                          <ChevronRight className={`w-4 h-4 ${isDarkTheme ? 'text-white' : 'text-white'}`} />
                        </span>
                      )}
                    </>
                  )}
                </NavLink>
              </div>
            ))}
          </nav>
        </div>

        {/* Logout Button */}
        <div className={`p-3 space-y-2 ${isDarkTheme ? 'border-t border-gray-800' : 'border-t border-gray-200'}`}>
          <div
            onClick={() => setShowLogoutModal(true)}
            className={`flex items-center w-full px-3 py-2.5 rounded-lg text-sm font-medium transition-all cursor-pointer hover:scale-[1.02]
            ${collapsed && !isHovering ? 'justify-center px-0' : 'justify-start'}
            ${
              isDarkTheme
                ? 'bg-gray-800 text-cyan-300 hover:bg-gray-700'
                : 'bg-cyan-50 text-cyan-700 hover:bg-cyan-100'
            }`}
            title={collapsed && !isHovering ? "Logout" : ""}
          >
            <div className={`relative ${collapsed && !isHovering ? 'mx-auto' : 'mr-1.5'}`}>
              <LogOut className="w-5 h-5" />
            </div>
            
            <span
              className={`whitespace-nowrap overflow-hidden transition-all duration-200 ${
                !collapsed || isHovering ? 'opacity-100' : 'opacity-0 w-0'
              }`}
            >
              Logout
            </span>
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;