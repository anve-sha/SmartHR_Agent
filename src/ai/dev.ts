import { config } from 'dotenv';
config();

import '@/ai/flows/orchestrator-route-query.ts';
import '@/ai/flows/policy-qa.ts';
import '@/ai/flows/leave-assistant-balance.ts';
import '@/ai/flows/leave-assistant-apply.ts';
import '@/ai/tools/hris-tool.ts';
