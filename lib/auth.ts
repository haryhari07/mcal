import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { statements } from './database';

const rawJwtSecret = process.env.JWT_SECRET;

if (!rawJwtSecret && process.env.NODE_ENV === 'production') {
  throw new Error('JWT_SECRET environment variable must be set in production');
}

const JWT_SECRET = rawJwtSecret || 'your-super-secret-jwt-key-change-this-in-development-only';

export interface User {
  id: number;
  name: string;
  email: string;
  password?: string;
  avatar: string;
  phone?: string;
  date_of_birth?: string;
  gender?: string;
  occupation?: string;
  bio?: string;
  preferences?: string;
  created_at: string;
  updated_at: string;
}

export interface UserSession {
  id: number;
  user_id: number;
  token: string;
  expires_at: string;
  created_at: string;
  name: string;
  email: string;
  avatar: string;
}

// Hash password
export async function hashPassword(password: string): Promise<string> {
  const saltRounds = 12;
  return bcrypt.hash(password, saltRounds);
}

// Verify password
export async function verifyPassword(password: string, hashedPassword: string): Promise<boolean> {
  return bcrypt.compare(password, hashedPassword);
}

// Generate JWT token
export function generateToken(userId: number, email: string, rememberMe: boolean = false): string {
  const expiresIn = rememberMe ? '30d' : '7d';
  return jwt.sign(
    { userId, email },
    JWT_SECRET,
    { expiresIn }
  );
}

// Verify JWT token
export function verifyToken(token: string): { userId: number; email: string } | null {
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { userId: number; email: string };
    return decoded;
  } catch (error) {
    return null;
  }
}

// Create user session in database
export function createUserSession(userId: number, rememberMe: boolean = false): string {
  const token = generateToken(userId, '', rememberMe);
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + (rememberMe ? 30 : 7));
  
  statements.createSession.run(userId, token, expiresAt.toISOString());
  return token;
}

// Get user from session token
export function getUserFromSession(token: string): UserSession | null {
  try {
    const session = statements.getSession.get(token) as UserSession;
    return session || null;
  } catch (error) {
    return null;
  }
}

// Delete user session
export function deleteUserSession(token: string): void {
  statements.deleteSession.run(token);
}

// Validate email format
export function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

// Validate password strength
export function isValidPassword(password: string): { valid: boolean; message?: string } {
  if (password.length < 8) {
    return { valid: false, message: 'Password must be at least 8 characters long' };
  }
  
  if (!/(?=.*[a-z])/.test(password)) {
    return { valid: false, message: 'Password must contain at least one lowercase letter' };
  }
  
  if (!/(?=.*[A-Z])/.test(password)) {
    return { valid: false, message: 'Password must contain at least one uppercase letter' };
  }
  
  if (!/(?=.*\d)/.test(password)) {
    return { valid: false, message: 'Password must contain at least one number' };
  }
  
  return { valid: true };
}

// Generate avatar URL
export function generateAvatarUrl(name: string): string {
  const encodedName = encodeURIComponent(name);
  return `https://ui-avatars.com/api/?name=${encodedName}&background=3b82f6&color=fff&size=200`;
}

// Create user
export async function createUser(userData: {
  name: string;
  email: string;
  password: string;
  phone?: string;
  dateOfBirth?: string;
  gender?: string;
  occupation?: string;
  bio?: string;
}): Promise<{ success: boolean; user?: User; error?: string }> {
  try {
    // Validate input
    if (!userData.name || !userData.email || !userData.password) {
      return { success: false, error: 'Name, email, and password are required' };
    }

    if (userData.name.trim().length < 2) {
      return { success: false, error: 'Name must be at least 2 characters long' };
    }

    if (!isValidEmail(userData.email)) {
      return { success: false, error: 'Please enter a valid email address' };
    }

    const passwordValidation = isValidPassword(userData.password);
    if (!passwordValidation.valid) {
      return { success: false, error: passwordValidation.message };
    }

    // Check if user already exists
    const existingUser = statements.getUserByEmail.get(userData.email) as User;
    if (existingUser) {
      return { success: false, error: 'An account with this email already exists' };
    }

    // Hash password
    const hashedPassword = await hashPassword(userData.password);
    
    // Generate avatar
    const avatar = generateAvatarUrl(userData.name);

    // Create user
    const result = statements.createUser.run(
      userData.name.trim(),
      userData.email.toLowerCase().trim(),
      hashedPassword,
      avatar,
      userData.phone || null,
      userData.dateOfBirth || null,
      userData.gender || null,
      userData.occupation || null,
      userData.bio || null,
      JSON.stringify({}) // Default empty preferences
    );

    // Get created user
    const newUser = statements.getUserById.get(result.lastInsertRowid) as User;
    
    // Remove password from response
    const { password, ...userWithoutPassword } = newUser;

    return { success: true, user: userWithoutPassword };
  } catch (error) {
    console.error('Error creating user:', error);
    return { success: false, error: 'Failed to create account. Please try again.' };
  }
}

// Authenticate user
export async function authenticateUser(email: string, password: string): Promise<{ success: boolean; user?: User; error?: string }> {
  try {
    // Get user by email
    const user = statements.getUserByEmail.get(email.toLowerCase().trim()) as User;
    if (!user) {
      return { success: false, error: 'Invalid email or password' };
    }

    // Verify password
    const isValidPassword = await verifyPassword(password, user.password!);
    if (!isValidPassword) {
      return { success: false, error: 'Invalid email or password' };
    }

    // Remove password from response
    const { password: _, ...userWithoutPassword } = user;

    return { success: true, user: userWithoutPassword };
  } catch (error) {
    console.error('Error authenticating user:', error);
    return { success: false, error: 'Authentication failed. Please try again.' };
  }
}
