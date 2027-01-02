// Explicit opt-in to repeat the session fixtures on the resident-table image.
const resident=process.env.EMAS_RESIDENCY==='1';
export const {Session,media,clock}=await import(process.env.EMAS_COHORT==='1'?'../cohort/machine.mjs':process.env.EMAS_POOL==='1'?'../figure7/pool.mjs':resident?'../residency/machine.mjs':'./machine.mjs');
