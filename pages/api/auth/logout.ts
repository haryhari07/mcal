import type { NextApiRequest, NextApiResponse } from 'next';
import { deleteUserSession } from '../../../lib/auth';

interface LogoutResponse {
  success: boolean;
  error?: string;
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<LogoutResponse>
) {
  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }

  try {
    // Get token from Authorization header or request body
    const authHeader = req.headers.authorization;
    let token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null;
    
    // If no token in header, check request body
    if (!token && req.body?.token) {
      token = req.body.token;
    }

    if (token) {
      // Delete the session from database
      deleteUserSession(token);
    }

    return res.status(200).json({
      success: true
    });

  } catch (error) {
    console.error('Logout error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error. Please try again later.'
    });
  }
}