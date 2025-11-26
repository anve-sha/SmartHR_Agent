'use server';

/**
 * @fileOverview A tool for interacting with a mock HRIS system.
 */

import {ai} from '@/ai/genkit';
import {z} from 'zod';

const LeaveRequestInputSchema = z.object({
  employeeId: z.string(),
  start_date: z.string(),
  end_date: z.string(),
  leave_type: z.enum(['casual', 'sick', 'earned']),
});

const LeaveRequestOutputSchema = z.object({
  request_id: z.string(),
  status: z.string(),
  start_date: z.string(),
  end_date: z.string(),
  leave_type: z.string(),
});

export const createLeaveRequest = ai.defineTool(
  {
    name: 'createLeaveRequest',
    description: 'Create a leave request in the HRIS system.',
    inputSchema: LeaveRequestInputSchema,
    outputSchema: LeaveRequestOutputSchema,
  },
  async (input) => {
    console.log(`Creating leave request for employee ${input.employeeId}`);
    // In a real application, this would interact with an HRIS API.
    // Here, we'll just simulate it.
    return {
      request_id: `req-${Date.now()}`,
      status: 'pending_approval',
      ...input,
    };
  }
);
