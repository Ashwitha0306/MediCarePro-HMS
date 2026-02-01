import React, { useState, useEffect } from 'react';
import { Sun, Moon, Search, X, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useTheme } from '@/contexts/ThemeContext';

const Header = () => {
  const { theme, toggleTheme } = useTheme();
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  // Listen for sidebar collapse state changes
  useEffect(() => {
    const handleStorageChange = () => {
      const collapsed = localStorage.getItem('sidebarCollapsed') === 'true';
      setSidebarCollapsed(collapsed);
    };

    // Initial check
    handleStorageChange();

    // Listen for storage changes
    window.addEventListener('storage', handleStorageChange);
    
    // Poll for changes
    const interval = setInterval(handleStorageChange, 100);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      clearInterval(interval);
    };
  }, []);

  const handleSearch = (e) => {
    const value = e.target.value;
    setSearchQuery(value);
    // Add your search logic here
  };

  const clearSearch = () => {
    setSearchQuery('');
    // Clear search results here
  };

  const quickFilters = ['Patients', 'Appointments', 'Doctors', 'Reports', 'Billing'];

  return (
    <header 
      className={`h-16 border-b border-border/50 fixed top-0 right-0 z-40 backdrop-blur-lg transition-all duration-300 ${
        theme === 'dark' 
          ? 'bg-gray-900/80 border-gray-700' 
          : 'bg-white/90 border-gray-200'
      }`}
      style={{
        left: sidebarCollapsed ? '80px' : '240px',
      }}
    >
      <div className="flex items-center justify-between h-full px-6">
        {/* Left side - Brand */}
        <div className="flex items-center">
          <div className="flex items-center space-x-2">
            <div className={`p-2 rounded-lg shadow-md ${
              theme === 'dark' 
                ? 'bg-gradient-to-r from-cyan-600 to-purple-600 shadow-cyan-500/20' 
                : 'bg-gradient-to-r from-cyan-500 to-blue-500 shadow-cyan-400/30'
            }`}>
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <h1 className={`text-xl font-bold tracking-tight ${
              theme === 'dark' ? 'text-white' : 'text-gray-900'
            }`}>
              MediCare Pro
            </h1>
          </div>
        </div>

        {/* Right side - Search & Controls */}
        <div className="flex items-center space-x-4">
          {/* Search */}
          <div className="relative">
            <div
              className={`relative flex items-center transition-all duration-300 rounded-full pl-4 pr-2 py-1.5 ${
                isSearchFocused
                  ? theme === 'dark'
                    ? 'ring-2 ring-cyan-500/30 shadow-lg bg-gray-800'
                    : 'ring-2 ring-cyan-400/40 shadow-md bg-white border'
                  : theme === 'dark'
                    ? 'bg-gray-800 hover:bg-gray-700'
                    : 'bg-gray-100 hover:bg-gray-200 border border-gray-200'
              }`}
            >
              <Search
                className={`w-4 h-4 ${
                  theme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                }`}
              />
              <input
                type="text"
                placeholder="Search patients, appointments, records..."
                value={searchQuery}
                onChange={handleSearch}
                onFocus={() => setIsSearchFocused(true)}
                onBlur={() => setTimeout(() => setIsSearchFocused(false), 150)}
                className={`ml-2 bg-transparent border-none focus:outline-none focus:ring-0 w-64 ${
                  theme === 'dark'
                    ? 'text-white placeholder-gray-400'
                    : 'text-gray-900 placeholder-gray-500'
                }`}
              />
              {searchQuery && (
                <button
                  onClick={clearSearch}
                  className={`p-1 rounded-full transition-colors ${
                    theme === 'dark'
                      ? 'hover:bg-gray-600'
                      : 'hover:bg-gray-300'
                  }`}
                >
                  <X
                    className={`w-4 h-4 ${
                      theme === 'dark'
                        ? 'text-gray-400 hover:text-cyan-400'
                        : 'text-gray-500 hover:text-cyan-600'
                    }`}
                  />
                </button>
              )}
            </div>

            {/* Quick Filters */}
            {isSearchFocused && (
              <div
                className={`absolute top-full mt-2 w-full rounded-xl shadow-lg p-3 z-50 backdrop-blur-lg ${
                  theme === 'dark'
                    ? 'bg-gray-800 border border-gray-700'
                    : 'bg-white border border-gray-200 shadow-xl'
                }`}
              >
                <p
                  className={`text-xs font-medium mb-2 ${
                    theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                  }`}
                >
                  Quick filters
                </p>
                <div className="flex flex-wrap gap-2">
                  {quickFilters.map((filter) => (
                    <button
                      key={filter}
                      className={`text-xs px-3 py-1 rounded-full cursor-pointer transition-all ${
                        theme === 'dark'
                          ? 'bg-cyan-900/30 text-cyan-300 border border-cyan-700/30 hover:bg-cyan-800/40'
                          : 'bg-cyan-50 text-cyan-700 border border-cyan-200 hover:bg-cyan-100'
                      }`}
                      onClick={() => {
                        setSearchQuery(filter);
                        setIsSearchFocused(false);
                      }}
                    >
                      {filter}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Theme Toggle */}
          <Button
            variant="ghost"
            size="sm"
            onClick={toggleTheme}
            className="h-9 w-9 p-0 hover:bg-accent/50 transition-all duration-300"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </Button>
        </div>
      </div>
    </header>
  );
};

export default Header;