# Review guide

For a developer who has not seen this code. You can check it without asking the author.

## What it does, and how to run it

The factory takes a ticket, plans it, writes tests, builds the change and opens a pull request. A person approves the plan and the merge. [The readme](../README.md) has the commands to start it.

| Command | You should see |
|---|---|
| `pnpm factory up` | The console address, `http://localhost:4310` |
| `pnpm gate` | One `pass` line for each check, each with a count |
| `node evals/planted-bugs/run.ts` | Six lines with `stopped by`, one with `got through`, then `7 cases` |

## Reading order

1. [States](../contracts/run-states/states.ts) and [moves](../contracts/run-states/moves.ts): the sixteen states and the allowed moves.
2. [The step contract](../contracts/handoff/step.ts): what a step gets and what it may answer.
3. [The step runner](../services/step-runner/step-runner.ts): the loop that runs one step and moves the run.
4. [The fifteen steps](../steps), in number order. Each has one main file.
5. [The web server](../apps/server/api/server.ts), then [the features](../features): what a person can do.
6. [The console](../apps/console/wire/start.ts): how the designer's screens get real data. The files in `apps/console/design` are the designer's own, so read them only for the design.

## From rule to code to test

| Rule | Code | Test |
|---|---|---|
| Only allowed moves happen | [moves](../contracts/run-states/moves.ts) | [moves test](../contracts/run-states/moves.test.ts) |
| A builder cannot reach the internet or another run | [local lock](../connectors/sandbox/local-lock) | [files](../connectors/sandbox/local-lock/files.machine.test.ts), [network](../connectors/sandbox/local-lock/network.machine.test.ts) |
| An approval cannot be forged | [signer](../connectors/signer/local-key), [proofs](../packages/proofs/proofs.ts) | [proofs test](../packages/proofs/proofs.test.ts) |
| The person who asked may approve the plan, not the merge | [approvals](../features/needs-you/decisions.ts) | [plan](../features/needs-you/plan.test.ts), [merge](../features/needs-you/merge.test.ts) |
| An approving review on GitHub counts only from an owner who did not ask, for the checked commit | [GitHub approvals](../services/github-approvals/github-approvals.ts) | [counts](../services/github-approvals/counts.test.ts), [refused](../services/github-approvals/refused.test.ts), [timing](../services/github-approvals/timing.test.ts) |
| A plan quotes real code, and names every file that uses a changed file | [plan checks](../steps/06-plan/study/check-study.ts) | [limits](../steps/06-plan/checks/limits.test.ts), [users of a file](../steps/06-plan/study/imports.test.ts) |
| Comments and chat on a plan reach the planner | [plan talk](../features/plan-talk), [the page](../apps/console/wire/plan-page) | [the page in a browser](../services/local/browser/plan-page/plan-page.machine.test.ts) |
| A broken Pulse card never starts a run | [card parser](../connectors/ticket-source/pulse/cards/parse-card.ts) | [parser](../connectors/ticket-source/pulse/cards/parse-card.test.ts), [ordinary cards](../connectors/ticket-source/pulse/ordinary/ordinary-errors.machine.test.ts) |
| A wrong fix never becomes a pull request | [verify](../steps/11-verify/verify.ts) | [planted wrong fixes](../evals/planted-bugs/cases.ts) |
| A refusal is shown and nothing moves | [refusal](../apps/console/wire/accounts/refusal.ts) | [refusal in a browser](../services/local/browser/runs/refusal.machine.test.ts) |
| No screen claims what the factory does not know | [wording rules](../apps/console/wire/words/words.ts) | [claims in a browser](../services/local/browser/people/claims.machine.test.ts) |
| A lost or silent server gives a message, not a blank page | [session](../apps/console/wire/sign-in/session.ts) | [offline in a browser](../services/local/browser/runs/offline.machine.test.ts) |
| Words typed in the bar are never lost | [answer](../apps/console/wire/panels/other-actions.ts) | [answer in a browser](../services/local/browser/runs/answer.machine.test.ts) |
| Only a Google account that an admin let in gets a session | [login](../connectors/login/google), [sign-in](../apps/server/api/sign-in/sign-in.ts) | [sign-in test](../apps/server/api/sign-in/sign-in.machine.test.ts), [roles](../apps/server/api/routing/live-roles.machine.test.ts) |
| An assigned card starts one run, for the right person | [watcher](../services/watcher/watcher.ts), [starter](../apps/server/watching/start-assigned.ts) | [the whole path](../apps/server/joined/joined.machine.test.ts) |
| No agent holds a key | [model door](../services/model-door/model-door.ts) | [agents in the lock](../services/agents-check) |
| Gemini cannot cost more than the daily limit | [the limit](../services/model-door/cap/capped-forward.ts), [the record](../connectors/spending/postgres) | [at the door](../services/model-door/cap/cap.machine.test.ts), [failed calls](../services/model-door/cap/cap-failures.machine.test.ts), [real agents](../services/agents-check/cap.machine.test.ts) |
| Main moves only with an approval for this change | [merge](../steps/14-merge/merge.ts) | [merge test](../steps/14-merge/merge.test.ts), [moved main](../steps/14-merge/moved-main.test.ts) |

## What each check proves, and what it misses

| Command | Proves | Misses |
|---|---|---|
| `pnpm gate --room` | File and folder size, the Stepdown Rule, imports, types, lint, unused code, copied code, database changes, all tests that need no machine | The database, ports and the real lock |
| `pnpm gate` | The same, and those three | Real agents |
| [The security workflow](../.github/workflows/security.yml), on every pull request | No secret in the history, no known hole in a dependency, no unsafe pattern in code, cloud set-up or workflows | Holes nobody has published yet |
| `node --test 'services/local/browser/*.test.ts'` | People can use every button in a real browser, from start to merged. Set `FACTORY_FILMS` to a folder to record it | Browsers other than Chromium, phones |
| `node evals/planted-bugs/run.ts` | Six wrong changes are stopped, each by the named check. One right change gets through | Wrong changes nobody thought of |

## Risky spots

- [The local lock](../connectors/sandbox/local-lock/profile.ts): the order of its rules decides what a builder can read.
- [Verify](../steps/11-verify): it runs code that an agent wrote. The builder can change what the test runner prints, so a lying runner is the attack to think about.
- [Move onto main](../steps/14-merge/move-onto-main.ts): it replays a change on a newer main and keeps its approval.
- [The web server](../services/api): sign-in, sessions and the origin check.

**Check one rule yourself.** Pick a row in the rule table. Then let a script break its code in many small ways: `MUTATE=<folder> pnpm mutate`. It names each break that no test noticed, and fails under 80%.

## What was seen in a real run

| Seen on this machine | How |
|---|---|
| The factory closed one of its own tickets, V1-045, with no manual change to the database | Its commit on main carries the labels Ticket, Requested-by, Approved-by, Run, Evidence and Model |
| A run survives a restart | The factory was stopped during a run, and the run went on after the start |

## Not covered

- Sign-in, the GitHub App and a run started by a real Pulse card worked by hand, as far as plan approval. No ticket has gone through all steps with real services. The new plan checks, the plan page's chat and the card's link have only met stand-ins. Tests with the real Gemini need `FACTORY_LIVE=1`. Its prices were copied by hand, so check them when Google changes one.
- Nothing has run on Google Cloud. The Terraform files were never planned and the image was never built.
- The sandbox does not limit memory or processor use. A process that leaves its group outlives the time limit, still locked in.
- The GitHub test button can say "works" for up to 50 minutes after the App was removed.
- When a change is built again, the pull request text keeps the words of the first try.
