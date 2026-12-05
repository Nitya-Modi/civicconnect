import cron from 'node-cron';
import { runEscalation, refreshPriorities } from '../services/escalation.js';

async function tick() {
  try {
    const escalated = await runEscalation();
    const refreshed = await refreshPriorities();
    if (escalated || refreshed) console.log(`escalated ${escalated}, rescored ${refreshed}`);
  } catch (err) {
    console.error('escalation job failed', err.message);
  }
}

export default function startEscalationJob() {
  tick();
  cron.schedule('*/15 * * * *', tick);
}
