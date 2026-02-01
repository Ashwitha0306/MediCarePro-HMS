import React, { useState, useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import Header from './Header';
import Sidebar from './Sidebar';
import { useTheme } from '@/contexts/ThemeContext';

const Layout = () => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const { theme } = useTheme();

  useEffect(() => {
    const handleStorageChange = () => {
      const collapsed = localStorage.getItem('sidebarCollapsed') === 'true';
      setSidebarCollapsed(collapsed);
    };

    handleStorageChange();
    window.addEventListener('storage', handleStorageChange);
    const interval = setInterval(handleStorageChange, 100);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      clearInterval(interval);
    };
  }, []);

  const sidebarWidth = sidebarCollapsed ? '80px' : '240px';

  return (
    <div className={`min-h-screen transition-colors duration-300 ${
      theme === 'dark'
        ? 'bg-gradient-to-br from-gray-900 to-gray-800'
        : 'bg-gradient-to-br from-gray-50 to-gray-100'
    }`}>
      <Sidebar />
      <Header />
      
      {/* Main content with proper spacing */}
      <div 
        className="transition-all duration-300 min-h-screen"
        style={{
          marginLeft: sidebarWidth,
          paddingTop: '4rem', // Header height
        }}
      >
        <div className="p-6">
          <div className={`rounded-xl min-h-[calc(100vh-7rem)] ${
            theme === 'light' ? 'bg-white shadow-sm' : ''
          }`}>
            <Outlet />
          </div>
        </div>
      </div>
    </div>
  );
};

export default Layout;