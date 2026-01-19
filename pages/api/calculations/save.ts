import { NextApiRequest, NextApiResponse } from 'next';
import { statements } from '../../../lib/database';
import { getUserFromSession } from '../../../lib/auth';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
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

    const { calculatorType, calculationData, title, notes } = req.body;

    if (!calculatorType || !calculationData) {
      return res.status(400).json({ error: 'Calculator type and calculation data are required' });
    }

    const result = statements.saveCalculation.run(
      session.user_id,
      calculatorType,
      JSON.stringify(calculationData),
      title || null,
      notes || null
    );

    return res.status(201).json({
      success: true,
      calculationId: result.lastInsertRowid,
      message: 'Calculation saved successfully'
    });

  } catch (error) {
    console.error('Error saving calculation:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}
