import type { NextApiRequest, NextApiResponse } from 'next';
import { authenticateUser, createUserSession } from '../../../lib/auth';

interface LoginRequest {
  email: string;
  password: string;
  rememberMe?: boolean;
}

interface LoginResponse {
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
  token?: string;
  error?: string;
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<LoginResponse>
) {
  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }

  try {
    const { email, password, rememberMe }: LoginRequest = req.body;

    // Validation
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        error: 'Email and password are required'
      });
    }

    // Authenticate user
    const result = await authenticateUser(email, password);

    if (!result.success) {
      return res.status(401).json({
        success: false,
        error: result.error
      });
    }

    // Generate session token
    const token = createUserSession(result.user!.id, rememberMe || false);

    return res.status(200).json({
      success: true,
      user: {
        id: result.user!.id,
        name: result.user!.name,
        email: result.user!.email,
        avatar: result.user!.avatar,
        phone: result.user!.phone,
        date_of_birth: result.user!.date_of_birth,
        gender: result.user!.gender,
        occupation: result.user!.occupation,
        bio: result.user!.bio
      },
      token
    });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error. Please try again later.'
    });
  }
}