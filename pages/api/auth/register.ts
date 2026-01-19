import type { NextApiRequest, NextApiResponse } from 'next';
import { createUser, createUserSession } from '../../../lib/auth';

interface RegisterRequest {
  name: string;
  email: string;
  password: string;
  phone?: string;
  dateOfBirth?: string;
  gender?: string;
  occupation?: string;
  bio?: string;
  rememberMe?: boolean;
}

interface RegisterResponse {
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
  res: NextApiResponse<RegisterResponse>
) {
  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }

  try {
    const { 
      name, 
      email, 
      password, 
      phone, 
      dateOfBirth, 
      gender, 
      occupation, 
      bio,
      rememberMe 
    }: RegisterRequest = req.body;

    // Create user using database
    const result = await createUser({
      name,
      email,
      password,
      phone,
      dateOfBirth,
      gender,
      occupation,
      bio
    });

    if (!result.success) {
      return res.status(400).json({
        success: false,
        error: result.error
      });
    }

    // Generate session token
    const token = createUserSession(result.user!.id, rememberMe || false);

    return res.status(201).json({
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
    console.error('Registration error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error. Please try again later.'
    });
  }
}