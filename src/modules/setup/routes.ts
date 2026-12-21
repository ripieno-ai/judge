import { parseFlags } from "../../shared/args.js";
import { repositoryRoot } from "../../shared/git.js";
import { printed, type Route } from "../../shared/route.js";
import { UsageError } from "../../shared/usage-error.js";
import { COMMIT_MSG_HOOK, SETUP_GUIDE } from "./decisions.js";
import { bundledSkill, writeCommitMsgHook } from "./queries.js";

export const initRoute: Route = ({ args, cwd }) => {
  const { values } = parseFlags(args, { hook: { type: "boolean" } });

  if (values.hook !== true) return printed(SETUP_GUIDE);

  const hook = writeCommitMsgHook(repositoryRoot(cwd), COMMIT_MSG_HOOK);

  if (hook.kind === "exists")
    throw new UsageError(`${hook.path} already exists; add \`judge verify "$1"\` to it`);

  return printed(`judge: wrote ${hook.path}\n`);
};

export const skillRoute: Route = () => printed(bundledSkill());
