// Explicit opt-in to repeat the session fixtures on the resident-table image.
const resident=process.env.EMAS_RESIDENCY==='1';
export const {Session,media,clock}=await import(resident?'../residency/machine.mjs':'./machine.mjs');
