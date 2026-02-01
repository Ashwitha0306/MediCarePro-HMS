import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, ArrowLeft, Shield, CheckCircle, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { passwordResetAPI } from '@/utils/api';

const ResetPassword = () => {
  const navigate = useNavigate();
  
  const [formData, setFormData] = useState({
    email: '',
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  
  const [loading, setLoading] = useState(false);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const validatePassword = (password) => {
    const minLength = 8;
    const hasUpperCase = /[A-Z]/.test(password);
    const hasLowerCase = /[a-z]/.test(password);
    const hasNumbers = /\d/.test(password);
    const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(password);

    return {
      isValid: password.length >= minLength && hasUpperCase && hasLowerCase && hasNumbers && hasSpecialChar,
      requirements: {
        minLength: password.length >= minLength,
        hasUpperCase,
        hasLowerCase,
        hasNumbers,
        hasSpecialChar
      }
    };
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage({ type: '', text: '' });

    try {
      console.log('Reset password data:', { 
        email: formData.email,
        hasCurrentPassword: !!formData.currentPassword,
        hasNewPassword: !!formData.newPassword 
      });

      // Validate required fields
      if (!formData.email || !formData.currentPassword || !formData.newPassword || !formData.confirmPassword) {
        throw new Error('All fields are required');
      }

      // Validate email format
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(formData.email)) {
        throw new Error('Please enter a valid email address');
      }

      if (formData.newPassword !== formData.confirmPassword) {
        throw new Error('New password and confirmation do not match');
      }

      // Check if new password is different from current password
      if (formData.newPassword === formData.currentPassword) {
        throw new Error('New password cannot be the same as current password');
      }

      const passwordValidation = validatePassword(formData.newPassword);
      if (!passwordValidation.isValid) {
        throw new Error('New password does not meet security requirements');
      }

      console.log('🔄 Attempting password reset via API');
      
      // Prepare request data
      const requestData = {
        email: formData.email.trim().toLowerCase(),
        currentPassword: formData.currentPassword,
        newPassword: formData.newPassword
      };

      // Try POST first
      try {
        const response = await passwordResetAPI.resetPassword(requestData);
        
        if (response.data.success) {
          setMessage({
            type: 'success',
            text: response.data.message || 'Password has been reset successfully! You can now log in with your new password.'
          });

          // Clear form
          setFormData({
            email: '',
            currentPassword: '',
            newPassword: '',
            confirmPassword: ''
          });

          // Redirect to login after 3 seconds
          setTimeout(() => {
            navigate('/login');
          }, 3000);
          return;
        } else {
          throw new Error(response.data.message || 'Password reset failed');
        }
      } catch (postError) {
        console.log('POST failed, trying PUT:', postError.message);
        
        // Try PUT if POST fails
        try {
          const response = await passwordResetAPI.resetPasswordPut(requestData);
          
          if (response.data.success) {
            setMessage({
              type: 'success',
              text: response.data.message || 'Password has been reset successfully! You can now log in with your new password.'
            });

            // Clear form
            setFormData({
              email: '',
              currentPassword: '',
              newPassword: '',
              confirmPassword: ''
            });

            // Redirect to login after 3 seconds
            setTimeout(() => {
              navigate('/login');
            }, 3000);
            return;
          } else {
            throw new Error(response.data.message || 'Password reset failed');
          }
        } catch (putError) {
          console.log('PUT also failed:', putError.message);
          throw new Error('Password reset service is not available. Please contact administrator.');
        }
      }

    } catch (error) {
      console.error('❌ Error resetting password:', error);
      setMessage({
        type: 'error',
        text: error.message || 'Failed to reset password. Please try again.'
      });
    } finally {
      setLoading(false);
    }
  };

  const PasswordRequirementItem = ({ met, text }) => (
    <div className={`flex items-center space-x-2 text-sm ${met ? 'text-green-600' : 'text-gray-500'}`}>
      {met ? (
        <CheckCircle className="h-4 w-4" />
      ) : (
        <XCircle className="h-4 w-4" />
      )}
      <span>{text}</span>
    </div>
  );

  const PasswordRequirements = ({ password }) => {
    const validation = validatePassword(password);
    
    return (
      <div className="mt-3 p-3 bg-gray-50 rounded-lg border">
        <p className="text-sm font-medium mb-2">Password Requirements:</p>
        <div className="space-y-1">
          <PasswordRequirementItem 
            met={validation.requirements.minLength} 
            text="At least 8 characters" 
          />
          <PasswordRequirementItem 
            met={validation.requirements.hasUpperCase} 
            text="One uppercase letter (A-Z)" 
          />
          <PasswordRequirementItem 
            met={validation.requirements.hasLowerCase} 
            text="One lowercase letter (a-z)" 
          />
          <PasswordRequirementItem 
            met={validation.requirements.hasNumbers} 
            text="One number (0-9)" 
          />
          <PasswordRequirementItem 
            met={validation.requirements.hasSpecialChar} 
            text="One special character (!@#$% etc.)" 
          />
        </div>
      </div>
    );
  };

  const isResetEnabled = () => {
    const hasEmail = formData.email.trim().length > 0;
    const hasCurrentPassword = formData.currentPassword.length > 0;
    const hasValidPasswords = formData.newPassword && 
                             formData.confirmPassword && 
                             formData.newPassword === formData.confirmPassword;
    
    const passwordValid = formData.newPassword ? validatePassword(formData.newPassword).isValid : false;
    const passwordsDifferent = formData.newPassword !== formData.currentPassword;
    
    return hasEmail && hasCurrentPassword && hasValidPasswords && passwordValid && passwordsDifferent && !loading;
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 p-4">
      <div className="w-full max-w-md">
        {message.text && (
          <Alert className={`mb-6 ${message.type === 'error' ? 'border-red-200 bg-red-50 text-red-800 dark:border-red-800 dark:bg-red-900/20 dark:text-red-300' : 'border-green-200 bg-green-50 text-green-800 dark:border-green-800 dark:bg-green-900/20 dark:text-green-300'}`}>
            <AlertDescription>{message.text}</AlertDescription>
          </Alert>
        )}

        <Card className="w-full max-w-md mx-auto shadow-lg">
          <CardHeader className="text-center space-y-4">
            <div className="mx-auto bg-primary/10 p-3 rounded-full w-16 h-16 flex items-center justify-center">
              <Shield className="h-8 w-8 text-primary" />
            </div>
            <div>
              <CardTitle className="text-2xl font-bold">Reset Password</CardTitle>
              <CardDescription className="mt-2">
                Enter your email and passwords to create a new secure password
              </CardDescription>
            </div>
          </CardHeader>
          
          <CardContent>
            <form onSubmit={handleResetPassword} className="space-y-4">
              {/* Email field */}
              <div className="space-y-2">
                <label htmlFor="email" className="text-sm font-medium">
                  Email Address
                </label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="Enter your registered email"
                  value={formData.email}
                  onChange={handleInputChange}
                  required
                  className="w-full"
                  disabled={loading}
                />
              </div>
              
              {/* Current Password field */}
              <div className="space-y-2">
                <label htmlFor="currentPassword" className="text-sm font-medium">
                  Current Password
                </label>
                <div className="relative">
                  <Input
                    id="currentPassword"
                    name="currentPassword"
                    type={showCurrentPassword ? 'text' : 'password'}
                    placeholder="Enter your current password"
                    value={formData.currentPassword}
                    onChange={handleInputChange}
                    required
                    className="w-full pr-10"
                    disabled={loading}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                    onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                    disabled={loading}
                  >
                    {showCurrentPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </Button>
                </div>
              </div>

              {/* New Password field */}
              <div className="space-y-2">
                <label htmlFor="newPassword" className="text-sm font-medium">
                  New Password
                </label>
                <div className="relative">
                  <Input
                    id="newPassword"
                    name="newPassword"
                    type={showNewPassword ? 'text' : 'password'}
                    placeholder="Enter new password"
                    value={formData.newPassword}
                    onChange={handleInputChange}
                    required
                    className="w-full pr-10"
                    disabled={loading}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    disabled={loading}
                  >
                    {showNewPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </Button>
                </div>
                {formData.newPassword && (
                  <PasswordRequirements password={formData.newPassword} />
                )}
              </div>

              {/* Confirm Password field */}
              <div className="space-y-2">
                <label htmlFor="confirmPassword" className="text-sm font-medium">
                  Confirm New Password
                </label>
                <div className="relative">
                  <Input
                    id="confirmPassword"
                    name="confirmPassword"
                    type={showConfirmPassword ? 'text' : 'password'}
                    placeholder="Confirm new password"
                    value={formData.confirmPassword}
                    onChange={handleInputChange}
                    required
                    className="w-full pr-10"
                    disabled={loading}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    disabled={loading}
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </Button>
                </div>
                {formData.confirmPassword && formData.newPassword !== formData.confirmPassword && (
                  <p className="text-sm text-red-600 flex items-center">
                    <XCircle className="h-4 w-4 mr-1" />
                    Passwords do not match
                  </p>
                )}
                {formData.newPassword && formData.currentPassword && formData.newPassword === formData.currentPassword && (
                  <p className="text-sm text-red-600 flex items-center">
                    <XCircle className="h-4 w-4 mr-1" />
                    New password cannot be the same as current password
                  </p>
                )}
              </div>

              <Button 
                type="submit" 
                className="w-full mt-2" 
                disabled={!isResetEnabled()}
                size="lg"
              >
                {loading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Resetting Password...
                  </>
                ) : (
                  <>
                    <Lock className="h-4 w-4 mr-2" />
                    Reset Password
                  </>
                )}
              </Button>
            </form>

            <div className="mt-6 pt-4 border-t border-gray-200 dark:border-gray-700">
              <Button
                variant="ghost"
                onClick={() => navigate('/login')}
                className="w-full text-sm"
                disabled={loading}
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Login
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Security Tips */}
        <div className="mt-6 text-center text-sm text-gray-600 dark:text-gray-400">
          <p>🔒 Choose a strong, unique password you haven't used before</p>
        </div>
      </div>
    </div>
  );
};

export default ResetPassword;