import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useRouter } from 'next/router';

// Types
export interface User {
  id?: string;
  name: string;
  email: string;
  avatar?: string;
  isAuthenticated: boolean;
}

export interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string, rememberMe?: boolean) => Promise<{ success: boolean; error?: string }>;
  register: (userData: {
    name: string;
    email: string;
    password: string;
    phone?: string;
    dateOfBirth?: string;
    gender?: string;
    occupation?: string;
    bio?: string;
  }) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
  updateUser: (userData: Partial<User>) => void;
}

// Create context
const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Auth provider component
interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  // Session expiration check
  const checkSessionExpiration = () => {
    if (typeof window === 'undefined') return true; // Server-side, assume valid
    const sessionExpiry = localStorage.getItem('sessionExpiry');
    if (sessionExpiry && new Date().getTime() > parseInt(sessionExpiry)) {
      // Session expired, logout
      cleanupExpiredSession();
      return false;
    }
    return true;
  };

  // Clean up expired session data
  const cleanupExpiredSession = () => {
    if (typeof window === 'undefined') return; // Server-side, do nothing
    const sessionExpiry = localStorage.getItem('sessionExpiry');
    if (sessionExpiry && new Date().getTime() > parseInt(sessionExpiry)) {
      // Clear all session data without API call since session is already expired
      setUser(null);
      localStorage.removeItem('user');
      localStorage.removeItem('authToken');
      localStorage.removeItem('rememberMe');
      localStorage.removeItem('sessionExpiry');
    }
  };

  // Cross-tab session synchronization
  useEffect(() => {
    if (typeof window === 'undefined') return; // Server-side, do nothing
    
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'authToken') {
        if (e.newValue === null) {
          // Token was removed in another tab, logout this tab
          setUser(null);
        } else if (e.newValue && !user) {
          // Token was added in another tab, try to authenticate this tab
          const userData = localStorage.getItem('user');
          if (userData) {
            const parsedUser = JSON.parse(userData);
            setUser({
              ...parsedUser,
              isAuthenticated: true
            });
          }
        }
      }
      
      if (e.key === 'sessionExpiry' && e.newValue) {
        // Check if session expired
        if (new Date().getTime() > parseInt(e.newValue)) {
          cleanupExpiredSession();
        }
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [user]);

  // Periodic session validation
  useEffect(() => {
    if (typeof window === 'undefined') return; // Server-side, do nothing
    
    const interval = setInterval(() => {
      if (user && !checkSessionExpiration()) {
        return; // Session expired, already logged out
      }
      
      // Verify token is still valid every 5 minutes
      const token = localStorage.getItem('authToken');
      if (token && user) {
        fetch('/api/auth/verify', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ token }),
        }).then(response => {
          if (!response.ok) {
            logout();
          }
        }).catch(() => {
          // Network error, don't logout immediately
        });
      }
    }, 5 * 60 * 1000); // Check every 5 minutes

    return () => clearInterval(interval);
  }, [user]);

  // Check session when page becomes visible
  useEffect(() => {
    if (typeof window === 'undefined') return; // Server-side, do nothing
    
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        // Page became visible, check for expired session
        cleanupExpiredSession();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, []);

  // Initialize auth state from localStorage and sessionStorage
  useEffect(() => {
    const initializeAuth = async () => {
      try {
        // Only run on client-side
        if (typeof window === 'undefined') {
          setIsLoading(false);
          return;
        }
        
        // Check for token in localStorage (cross-tab sessions)
        const token = localStorage.getItem('authToken');
        
        if (token) {
          // Check session expiration first
          if (!checkSessionExpiration()) {
            setIsLoading(false);
            return;
          }
          
          // Get user data from localStorage
          const savedUser = localStorage.getItem('user');
          const rememberMe = localStorage.getItem('rememberMe') === 'true';
          
          if (savedUser) {
            // Verify token is still valid
            const response = await fetch('/api/auth/verify', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({ token }),
            });
            
            if (response.ok) {
              const userData = JSON.parse(savedUser);
              // Ensure isAuthenticated is set
              const authenticatedUser = {
                ...userData,
                isAuthenticated: true
              };
              setUser(authenticatedUser);
            } else {
              // Token is invalid, clear storage
              logout();
            }
          } else {
            // Token exists but no user data, clear token
            localStorage.removeItem('authToken');
          }
        }
      } catch (error) {
        console.error('Error initializing auth:', error);
        // Clear potentially corrupted data
        localStorage.removeItem('authToken');
        localStorage.removeItem('user');
        localStorage.removeItem('rememberMe');
        localStorage.removeItem('sessionExpiry');
      } finally {
        setIsLoading(false);
      }
    };

    initializeAuth();
  }, []);

  // Login function
  const login = async (email: string, password: string, rememberMe = false): Promise<{ success: boolean; error?: string }> => {
    try {
      setIsLoading(true);

      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password, rememberMe }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        return { success: false, error: data.error || 'Login failed. Please try again.' };
      }

      // Add isAuthenticated property to user object
      const authenticatedUser = {
        ...data.user,
        isAuthenticated: true
      };
      
      setUser(authenticatedUser);
      
      // Store token and user data (only on client-side)
      if (data.token && typeof window !== 'undefined') {
        // Calculate session expiration time
        const expirationTime = new Date().getTime() + (rememberMe ? 30 * 24 * 60 * 60 * 1000 : 7 * 24 * 60 * 60 * 1000); // 30 days or 7 days
        
        // Always use localStorage for cross-tab functionality
        localStorage.setItem('authToken', data.token);
        localStorage.setItem('sessionExpiry', expirationTime.toString());
        
        if (rememberMe) {
          localStorage.setItem('user', JSON.stringify(authenticatedUser));
          localStorage.setItem('rememberMe', 'true');
        } else {
          // For non-remember sessions, still use localStorage for cross-tab sync
          // but store user data in sessionStorage for privacy
          localStorage.setItem('user', JSON.stringify(authenticatedUser));
          localStorage.setItem('rememberMe', 'false');
        }
      }

      return { success: true };
    } catch (error) {
      console.error('Login error:', error);
      return { success: false, error: 'Network error. Please check your connection.' };
    } finally {
      setIsLoading(false);
    }
  };

  // Register function
  const register = async (userData: {
    name: string;
    email: string;
    password: string;
    phone?: string;
    dateOfBirth?: string;
    gender?: string;
    occupation?: string;
    bio?: string;
  }): Promise<{ success: boolean; error?: string }> => {
    try {
      setIsLoading(true);

      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(userData),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        return { success: false, error: data.error || 'Registration failed. Please try again.' };
      }

      setUser(data.user);
      
      // Store token and user data (only on client-side)
      if (typeof window !== 'undefined') {
        if (data.token) {
          localStorage.setItem('authToken', data.token);
        }
        localStorage.setItem('user', JSON.stringify(data.user));
      }

      return { success: true };
    } catch (error) {
      console.error('Registration error:', error);
      return { success: false, error: 'Network error. Please check your connection.' };
    } finally {
      setIsLoading(false);
    }
  };

  // Logout function
  const logout = async () => {
    if (typeof window === 'undefined') return; // Server-side, do nothing
    
    const token = localStorage.getItem('authToken');
    
    // Invalidate session on server
    if (token) {
      try {
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ token }),
        });
      } catch (error) {
        console.error('Error during logout:', error);
      }
    }
    
    // Clear all session data
    setUser(null);
    localStorage.removeItem('user');
    localStorage.removeItem('authToken');
    localStorage.removeItem('rememberMe');
    localStorage.removeItem('sessionExpiry');
    
    // Redirect to login page
    router.push('/signin');
  };

  // Update user function
  const updateUser = (userData: Partial<User>) => {
    if (user) {
      const updatedUser = { ...user, ...userData };
      setUser(updatedUser);
      
      // Update stored user data (only on client-side)
      if (typeof window !== 'undefined') {
        const storedUser = localStorage.getItem('user');
        if (storedUser) {
          localStorage.setItem('user', JSON.stringify(updatedUser));
        }
      }
    }
  };

  // Check if user is authenticated
  const isAuthenticated = user?.isAuthenticated || false;

  const value: AuthContextType = {
    user,
    isLoading,
    isAuthenticated,
    login,
    register,
    logout,
    updateUser
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

// Custom hook to use auth context
export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

// HOC for protected routes
export const withAuth = <P extends object>(
  WrappedComponent: React.ComponentType<P>,
  redirectTo = '/signin'
) => {
  const AuthenticatedComponent: React.FC<P> = (props) => {
    const { isAuthenticated, isLoading } = useAuth();
    const router = useRouter();

    useEffect(() => {
      if (!isLoading && !isAuthenticated) {
        router.push(`${redirectTo}?returnUrl=${encodeURIComponent(router.asPath)}`);
      }
    }, [isAuthenticated, isLoading, router]);

    if (isLoading) {
      return (
        <div className="min-h-screen flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      );
    }

    if (!isAuthenticated) {
      return null;
    }

    return <WrappedComponent {...props} />;
  };

  AuthenticatedComponent.displayName = `withAuth(${WrappedComponent.displayName || WrappedComponent.name})`;

  return AuthenticatedComponent;
};

export default AuthContext;