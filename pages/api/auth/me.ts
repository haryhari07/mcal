import type { NextApiRequest, NextApiResponse } from 'next';
import { getUserFromSession } from '../../../lib/auth';

interface UserResponse {
  success: boolean;
  user?: {
    id: number;
    name: string;
    email: string;
    avatar: string;
    phone?: string;
    date_of_birth?: string;
    gender?: string;
    occupation?: string;
    bio?: string;
  };
  error?: string;
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<UserResponse>
) {
  if (req.method !== 'GET') {
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }

  try {
    // Get token from Authorization header
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null;

    if (!token) {
      return res.status(401).json({
        success: false,
        error: 'No authentication token provided'
      });
    }

    // Get user from session
    const session = getUserFromSession(token);
    
    if (!session) {
      return res.status(401).json({
        success: false,
        error: 'Invalid or expired token'
      });
    }

    // Return user data
    return res.status(200).json({
      success: true,
      user: {
        id: session.user_id,
        name: session.name,
        email: session.email,
        avatar: session.avatar,
        // Additional fields would be fetched from the users table if needed
      }
    });

  } catch (error) {
    console.error('Authentication error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error. Please try again later.'
    });
  }
}