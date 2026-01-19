import { NextApiRequest, NextApiResponse } from 'next';
import { statements } from '../../../lib/database';
import { getUserFromSession } from '../../../lib/auth';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'DELETE') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const token = authHeader.substring(7);

    const session = getUserFromSession(token);
    if (!session) {
      return res.status(401).json({ error: 'Invalid or expired token' });
    }

    const { id } = req.query;

    if (!id || typeof id !== 'string') {
      return res.status(400).json({ error: 'Calculation ID is required' });
    }

    const result = statements.deleteCalculation.run(parseInt(id, 10), session.user_id);

    if (result.changes === 0) {
      return res.status(404).json({ error: 'Calculation not found or access denied' });
    }

    return res.status(200).json({
      success: true,
      message: 'Calculation deleted successfully'
    });

  } catch (error) {
    console.error('Error deleting calculation:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}
