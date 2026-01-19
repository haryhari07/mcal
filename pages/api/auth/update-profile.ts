import type { NextApiRequest, NextApiResponse } from 'next';
import { getUserFromSession } from '../../../lib/auth';
import { statements } from '../../../lib/database';

interface UpdateProfileRequest {
  name?: string;
  phone?: string;
  dateOfBirth?: string;
  gender?: string;
  occupation?: string;
  bio?: string;
  preferences?: any;
}

interface UpdateProfileResponse {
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
    preferences?: any;
  };
  error?: string;
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<UpdateProfileResponse>
) {
  if (req.method !== 'PUT') {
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

    const {
      name,
      phone,
      dateOfBirth,
      gender,
      occupation,
      bio,
      preferences
    }: UpdateProfileRequest = req.body;

    // Validate name if provided
    if (name && name.trim().length < 2) {
      return res.status(400).json({
        success: false,
        error: 'Name must be at least 2 characters long'
      });
    }

    // Update user in database
    statements.updateUser.run(
      name?.trim() || session.name,
      phone || null,
      dateOfBirth || null,
      gender || null,
      occupation || null,
      bio || null,
      preferences ? JSON.stringify(preferences) : null,
      session.user_id
    );

    // Get updated user data
    const updatedUser = statements.getUserById.get(session.user_id) as any;

    if (!updatedUser) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    // Parse preferences if they exist
    let parsedPreferences = null;
    if (updatedUser.preferences) {
      try {
        parsedPreferences = JSON.parse(updatedUser.preferences);
      } catch (e) {
        parsedPreferences = {};
      }
    }

    return res.status(200).json({
      success: true,
      user: {
        id: updatedUser.id,
        name: updatedUser.name,
        email: updatedUser.email,
        avatar: updatedUser.avatar,
        phone: updatedUser.phone,
        date_of_birth: updatedUser.date_of_birth,
        gender: updatedUser.gender,
        occupation: updatedUser.occupation,
        bio: updatedUser.bio,
        preferences: parsedPreferences
      }
    });

  } catch (error) {
    console.error('Profile update error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error. Please try again later.'
    });
  }
}