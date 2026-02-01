// src/pages/Unauthorized.jsx
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ShieldAlert, ArrowLeft, Home, LogOut } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

const Unauthorized = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const handleGoToDashboard = () => {
    if (user) {
      // Redirect to role-specific dashboard
      const roleRoutes = {
        admin: '/admin/dashboard',
        doctor: '/doctor/dashboard',
        receptionist: '/receptionist/dashboard',
        patient: '/patient/dashboard'
      };
      
      const dashboardRoute = roleRoutes[user.role] || '/dashboard';
      navigate(dashboardRoute);
    } else {
      // If no user, go to login
      navigate('/login');
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleGoBack = () => {
    // If there's history, go back, otherwise go to dashboard
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      handleGoToDashboard();
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="text-center max-w-md w-full">
        <div className="bg-destructive/10 text-destructive p-4 rounded-full w-20 h-20 mx-auto mb-6 flex items-center justify-center">
          <ShieldAlert className="h-10 w-10" />
        </div>
        
        <h1 className="text-3xl font-bold text-foreground mb-4">
          Access Denied
        </h1>
        
        <p className="text-muted-foreground mb-8">
          {user 
            ? `You don't have permission to access this page as a ${user.role}.`
            : 'You need to be logged in to access this page.'
          }
          Please contact your administrator if you believe this is an error.
        </p>
        
        <div className="space-y-3">
          <Button 
            onClick={handleGoBack}
            variant="outline"
            className="w-full"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Go Back
          </Button>
          
          {user && (
            <Button 
              onClick={handleGoToDashboard}
              className="w-full"
            >
              <Home className="h-4 w-4 mr-2" />
              Go to Dashboard
            </Button>
          )}
          
          {user ? (
            <Button 
              onClick={handleLogout}
              variant="outline"
              className="w-full text-destructive border-destructive hover:bg-destructive/10"
            >
              <LogOut className="h-4 w-4 mr-2" />
              Logout
            </Button>
          ) : (
            <Button 
              onClick={() => navigate('/login')}
              className="w-full"
            >
              Go to Login
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};

export default Unauthorized;