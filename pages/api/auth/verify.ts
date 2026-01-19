import { NextApiRequest, NextApiResponse } from 'next';
import { getUserFromSession } from '../../../lib/auth';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { token } = req.body;

    if (!token) {
      return res.status(400).json({ error: 'Token is required' });
    }

    const session = getUserFromSession(token);

    if (!session) {
      return res.status(401).json({ error: 'Invalid or expired token' });
    }

    return res.status(200).json({
      success: true,
      valid: true,
      user: {
        userId: session.user_id,
        email: session.email
      }
    });

  } catch (error) {
    console.error('Error verifying token:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}
