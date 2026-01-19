import { NextApiRequest, NextApiResponse } from 'next';
import { statements } from '../../../lib/database';
import { getUserFromSession } from '../../../lib/auth';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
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

    const calculations = statements.getUserCalculations.all(session.user_id);

    // Parse calculation data for each result
    const parsedCalculations = (calculations as any[]).map((calc: any) => ({
      ...calc,
      calculation_data: JSON.parse(calc.calculation_data)
    }));

    return res.status(200).json({
      success: true,
      calculations: parsedCalculations
    });

  } catch (error) {
    console.error('Error retrieving calculations:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}
