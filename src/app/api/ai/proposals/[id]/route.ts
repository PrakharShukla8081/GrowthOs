import { confirmProposalSchema } from "@/lib/validation/ai";
import { readJson, userRoute } from "@/server/http";
import { confirmProposal, rejectProposal } from "@/server/services/assistant";

type P = { id: string };

/** The only way a plan from the assistant becomes real routines. */
export const POST = userRoute<P>(async ({ user, req, params }) => confirmProposal(user.id, params.id, (await readJson(req, confirmProposalSchema)).routines));
export const DELETE = userRoute<P>(({ user, params }) => rejectProposal(user.id, params.id));
