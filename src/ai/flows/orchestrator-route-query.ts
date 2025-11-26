'use server';

/**
 * @fileOverview This flow routes user queries to the appropriate agent based on the query's intent.
 *
 * - orchestratorRouteQuery - A function that routes HR-related queries to the appropriate agent.
 * - OrchestratorRouteQueryInput - The input type for the orchestratorRouteQuery function.
 * - OrchestratorRouteQueryOutput - The return type for the orchestratorRouteQuery function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';
import {policyQA} from './policy-qa';
import {applyForLeave} from './leave-assistant-apply';
import {checkLeaveBalance} from './leave-assistant-balance';


const OrchestratorRouteQueryInputSchema = z.object({
  userId: z.string().describe('The ID of the user making the query.'),
  message: z.string().describe('The HR-related query from the user.'),
});
export type OrchestratorRouteQueryInput = z.infer<
  typeof OrchestratorRouteQueryInputSchema
>;

const OrchestratorRouteQueryOutputSchema = z.object({
  agent: z.string().describe('The agent to which the query was routed.'),
  answer: z.string().describe('The answer from the agent.'),
});
export type OrchestratorRouteQueryOutput = z.infer<
  typeof OrchestratorRouteQueryOutputSchema
>;

export async function orchestratorRouteQuery(
  input: OrchestratorRouteQueryInput
): Promise<OrchestratorRouteQueryOutput> {
  return orchestratorRouteQueryFlow(input);
}

const orchestratorRouteQueryFlow = ai.defineFlow(
  {
    name: 'orchestratorRouteQueryFlow',
    inputSchema: OrchestratorRouteQueryInputSchema,
    outputSchema: OrchestratorRouteQueryOutputSchema,
  },
  async input => {
    const {
      userId,
      message
    } = input;

    const lower = message.toLowerCase();

    let routedAgent: string;
    let answer: string;

    if (
      any(
        ["policy", "maternity", "holiday", "work from home"].map(keyword =>
          lower.includes(keyword)
        )
      )
    ) {
      routedAgent = "policy";
      const policyResult = await policyQA({question: message});
      answer = `${policyResult.answer}\nSource: ${policyResult.source}`;
    } else if (any(["apply", "request leave"].map(keyword => lower.includes(keyword)))) {
        routedAgent = 'leave-apply';
        const leaveResult = await applyForLeave({
          employeeId: userId,
          message: message,
        });
        answer = leaveResult.leaveRequestDetails;
    } else if (
      any(
        ["balance", "remaining leave", "sick leave", "casual leave"].map(keyword =>
          lower.includes(keyword)
        )
      )
    ) {
      routedAgent = "leave-balance";
      // A simple keyword match for leave type for now
      const leaveType = lower.includes('sick') ? 'sick' : (lower.includes('casual') ? 'casual' : 'earned');
      const balanceResult = await checkLeaveBalance({employeeId: userId, leaveType: leaveType});
      answer = balanceResult.message;
    } else {
      routedAgent = "fallback";
      answer = "I’m not sure which HR feature this belongs to yet. Try asking about policies or leave.";
    }

    return { agent: routedAgent, answer: answer };
  }
);

function any(arr: boolean[]): boolean {
  return arr.some(x => x);
}