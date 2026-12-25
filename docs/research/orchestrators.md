# Which orchestrators are managed, self-hostable and code-first?

Research for [issue 32](https://github.com/neero0x01/cohort-005-project/issues/32), checked 2026-12-25 against vendor docs, prices and source. Nothing was run, so behaviour is documented, not tested. This file does not choose.

## Summary

- **Orchestration is nearly free at this scale.** Agent compute and hosting for the workflow code decide the bill.
- **Trigger.dev and Windmill run arbitrary Node code for you on cheap plans.** Inngest's version is early access. Temporal, Restate, Hatchet and DBOS need a worker you host. Cloudflare hosts the workflow but cannot run the agent CLI in it.
- **A concurrency limit of 1 is not always "one run per ticket".** Trigger.dev, Inngest and Cloudflare free the slot while a run waits, so a second run can start.
- **Self-hosting differs in licence and gaps.** Temporal and Hatchet are MIT. Trigger.dev is Apache-2.0 but loses checkpoints. Inngest is SSPL, Restate BSL, and DBOS's control plane proprietary. Free self-hosted Windmill lacks concurrency limits.
- **Self-hosted GitHub runners are still free.** GitHub postponed its planned charge; I found no new date.

| Candidate      | Lowest plan that fits | Lock covers waits | History  | Licence      |
| -------------- | --------------------- | ----------------- | -------- | ------------ |
| Trigger.dev    | $0; $10 with agent    | No                | 1 day    | Apache-2.0   |
| Inngest        | $0 + worker           | Yes, no queue     | 24 hours | SSPL         |
| Temporal       | $0 + worker           | Yes, no queue     | 30 days  | MIT          |
| Restate        | $0 + worker           | Yes, queues       | 1 day    | BSL 1.1      |
| Hatchet        | $0 + worker           | Unverified        | 1-7 days | MIT          |
| DBOS           | $0 + worker, Postgres | Yes, queues       | Your DB  | MIT, closed  |
| Cloudflare     | $0-5 + agent compute  | No per-key limit  | 3 days   | Experimental |
| Windmill       | $10 a seat            | Unverified        | 60 days  | AGPL, closed |
| GitHub, own VM | $0 + runner           | Yes, queues       | 90 days  | Runner only  |

No candidate bills an idle wait by time. All bill or occupy a machine while it runs the agent.

## What is orchestrated

The [workflows](../../.github/workflows) start on labels, plus a 15-minute cron and self-dispatch for implement-spec. Agent jobs last up to 60 minutes. Concurrency is per issue (implement), per pull request (review) and one repository-wide run for implement-spec. The tracker already holds the queue state. Durable execution skips finished steps, but a crash still repeats a half-finished agent process.

- **Design A:** the agent runs inside the orchestrator's worker, which is busy throughout.
- **Design B:** the workflow starts the agent elsewhere and waits for a callback.

## Cost for about 60 runs a month

60 x 1,800 s = 108,000 s (30 hours). I assume 12 steps a run, and 4 x 24 x 30 = 2,880 cron surveys of 5 s. Prices are cited per vendor below.

**Orchestrator only (design B):**

- Trigger.dev: 60 x 60 s + 2,880 x 5 s = 18,000 s x $0.0000338, plus 2,940 x $0.000025 = $0.68 of $5 credit.
- Inngest: 60 x 13 + 2,880 x 2 = 6,540 of 50,000 executions.
- Temporal: 60 x 45 (30 are heartbeats) + 2,880 x 4 = 14,220 actions = $0.71 of $5 credit.
- Restate: 60 x 16 + 2,880 x 6 = 18,240 of 100,000 actions.
- Hatchet and Cloudflare: 60 x 12 + 2,880 = 3,600, about 120 a day, against 2,000 and 3,000 a day.
- Windmill: the same 3,600 exceeds 1,000 free, so $10 a seat.

**Agent on Trigger.dev (design A),** including $0.56 of surveys:

- 1 vCPU, 2 GB: 108,000 x $0.000085 + $0.56 = $9.74, so **$10** on Hobby.
- 2 vCPU, 4 GB: 108,000 x $0.00017 + $0.56 = **$18.92, over the ceiling**.

**Agent on Windmill Cloud:** 108,000 executions against 10,000 a seat. Overage price unverified.

**Your own worker:** [Fly.io](https://fly.io/docs/about/pricing/) costs $3.69 a month for 512 MB, $6.70 for 1 GB and **$13.39 for 2 GB, over the ceiling**. DBOS also needs Postgres: an always-awake 0.25 CU [Neon](https://neon.com/pricing) database uses 182.5 CU-hours, above the free 100, or $19.35 at $0.106. Postgres on the worker avoids that.

**Hosted GitHub runners, for contrast:** (1,800 + 2,880) minutes x [$0.006](https://docs.github.com/en/billing/reference/actions-runner-pricing) = $28.08, less [$12 included](https://docs.github.com/en/billing/concepts/product-billing/github-actions) = $16.08 in a private repository. The cron costs more than the agent.

## Baseline: GitHub Actions, self-hosted runner

- **Price:** [free](https://docs.github.com/en/billing/concepts/product-billing/github-actions); the charge is [postponed](https://resources.github.com/actions/2026-pricing-changes-for-github-actions/).
- **State:** none inside a job. Failed jobs [re-run for 30 days](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/re-run-workflows-and-jobs).
- **Concurrency:** [any key; `queue: max` holds 100](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/control-workflow-concurrency).
- **Triggers:** Linear needs a relay to [`repository_dispatch`; cron can be late or dropped](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows). Approvals are [public-repository only below Enterprise](https://docs.github.com/en/actions/reference/workflows-and-actions/deployments-and-environments).
- **Hosting:** your [Windows, Linux or macOS](https://docs.github.com/en/actions/reference/runners/self-hosted-runners) machine, for [5 days a job](https://docs.github.com/en/actions/reference/limits). The control plane stays with GitHub. Logic is YAML. Runners must [update within 30 days of each release](https://github.blog/jp/2026-06-17-github-actions-minimum-version-enforcement-timeline-for-self-hosted-runners/).
- **Risk:** runners [should almost never serve public repositories](https://docs.github.com/en/actions/reference/security/secure-use). This one is public.
- **History:** [90 days, up to 400 if private](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/enabling-features-for-your-repository/managing-github-actions-settings-for-a-repository).

## Trigger.dev

- **Price:** [machine-seconds plus a run fee. Free has $5 of usage, then stops; Hobby is $10 with $10](https://trigger.dev/pricing).
- **State:** [waits checkpoint and use no compute](https://trigger.dev/docs/wait). A failed attempt restarts; [child tasks with idempotency keys](https://trigger.dev/docs/how-it-works) avoid repeats.
- **Concurrency:** per key, but [waiting runs release their slots](https://trigger.dev/docs/concurrency).
- **Triggers:** verified [Linear](https://trigger.dev/docs/webhooks/providers/linear) webhooks, cron, and [tokens](https://trigger.dev/docs/wait-for-token) for people or callbacks.
- **Hosting:** theirs, [up to 8 vCPU, 16 GB and 10 GB of disk](https://trigger.dev/docs/machines).
- **Self-hosting:** [7 vCPU and 14 GB minimum in total](https://trigger.dev/docs/self-hosting/docker); [no checkpoints or auto-scaling](https://trigger.dev/docs/self-hosting/overview). [Apache-2.0](https://github.com/triggerdotdev/trigger.dev).
- **Local:** [`trigger dev`](https://trigger.dev/docs/cli-dev-commands) in Node; Windows support not stated.
- **History:** [1 day; Hobby 7](https://trigger.dev/docs/limits).

## Inngest

- **Price:** [50,000 executions and 5 concurrent steps free, then $99](https://www.inngest.com/pricing).
- **State:** saved steps with retries, [2 hours maximum each](https://www.inngest.com/docs-markdown/durable-execution/limits).
- **Concurrency:** [limits count steps, not runs](https://www.inngest.com/docs/functions/concurrency). [`singleton`](https://www.inngest.com/docs-markdown/durable-execution/flow-control/singleton) locks a whole run but skips or cancels instead of queuing.
- **Triggers:** webhooks [without signature checks](https://www.inngest.com/docs-markdown/durable-execution/guides-and-advanced/events-and-triggers/receive-webhook-events), [cron](https://www.inngest.com/docs/guides/scheduled-functions), and [event waits](https://www.inngest.com/docs/reference/typescript/v4/functions/step-wait-for-event).
- **Hosting:** yours, via an [outbound worker](https://www.inngest.com/docs/setup/connect). [Hosted compute](https://www.inngest.com/docs-markdown/durable-execution/deploying-functions/inngest-compute/limits) is early access.
- **Self-hosting:** [one binary with SQLite; labelled beta, no guaranteed support](https://www.inngest.com/docs/self-hosting). [SSPL, later Apache-2.0](https://github.com/inngest/inngest/blob/main/LICENSE.md).
- **Local:** [Windows builds](https://github.com/inngest/inngest/releases) and [Vitest support](https://www.inngest.com/docs/reference/testing).
- **History:** [24 hours; Pro 7 days](https://www.inngest.com/pricing).

## Temporal

- **Price:** [$50 per million actions, $5 monthly credit, card required](https://temporal.io/pricing.md). [Heartbeats count](https://docs.temporal.io/evaluate/cloud/actions).
- **State:** full replay, with [determinism rules](https://docs.temporal.io/workflow-definition).
- **Concurrency:** [one open run per workflow ID](https://docs.temporal.io/workflow-execution/workflowid-runid). Queuing is your code.
- **Triggers:** [schedules](https://docs.temporal.io/schedule) and [signals](https://docs.temporal.io/sending-messages). I found no webhook receiver.
- **Hosting:** your worker.
- **Self-hosting:** [server, UI and PostgreSQL](https://docs.temporal.io/self-hosted-guide/small-deployment). [MIT](https://github.com/temporalio/temporal).
- **Local:** [Windows builds](https://github.com/temporalio/cli/releases) and [time-skipping tests](https://docs.temporal.io/develop/typescript/best-practices/testing-suite).
- **History:** [30 days, up to 90](https://docs.temporal.io/evaluate/cloud/limits), excluding agent output.

## Restate

- **Price:** [100,000 actions free, then $75; 1 day of history](https://restate.dev/pricing) (read from the page's script).
- **State:** journaled replay. [Default timeouts abort a step that is silent for about 11 minutes](https://docs.restate.dev/services/configuration), so raise them.
- **Concurrency:** calls to one keyed object [queue even while it waits](https://docs.restate.dev/develop/ts/external-events).
- **Triggers:** [preview webhooks, Cloud only, no signature checks](https://docs.restate.dev/services/invocation/webhooks); [no built-in cron](https://docs.restate.dev/guides/cron); awakeables for people or callbacks.
- **Hosting:** your service, [reachable or tunnelled](https://docs.restate.dev/cloud/getting-started).
- **Self-hosting:** [one binary and a disk](https://docs.restate.dev/server/overview). [BSL allows your own production use](https://github.com/restatedev/restate/blob/main/LICENSE).
- **Local:** [no Windows binary](https://github.com/restatedev/restate/releases/tag/v1.8.2), so Docker or WSL; [tests need Docker](https://docs.restate.dev/develop/ts/testing).

## Hatchet

- **Price:** [2,000 task runs a day without a card, 1 million a month with one; 1 or 7 days of history](https://hatchet.run/pricing).
- **State:** [durable tasks](https://docs.hatchet.run/v1/durable-tasks). [Defaults cancel after 60 s running or 5 minutes queued](https://docs.hatchet.run/v1/timeouts), so raise both.
- **Concurrency:** [per key, with queue or cancel strategies](https://docs.hatchet.run/v1/concurrency).
- **Triggers:** [GitHub and generic HMAC webhooks](https://docs.hatchet.run/v1/webhooks), cron, and [event waits](https://docs.hatchet.run/v1/durable-event-waits).
- **Hosting:** your worker.
- **Self-hosting:** [same programming model](https://docs.hatchet.run/v1/cloud-vs-oss), PostgreSQL. [MIT](https://github.com/hatchet-dev/hatchet/blob/main/LICENSE).
- **Local:** [embedded engine without Docker](https://docs.hatchet.run/v1/embedded); [Windows CLI](https://github.com/hatchet-dev/hatchet/releases).

## DBOS

- **Price:** free library; hosted Conductor dashboard [from $99](https://www.dbos.dev/dbos-pricing).
- **State:** steps in your Postgres; [a restart resumes runs](https://docs.dbos.dev/production/workflow-recovery).
- **Concurrency:** [per-partition queues](https://docs.dbos.dev/typescript/tutorials/queue-tutorial); [waiting runs normally keep their place](https://docs.dbos.dev/typescript/tutorials/workflow-tutorial).
- **Triggers:** [cron](https://docs.dbos.dev/typescript/tutorials/scheduled-workflows) and [messages](https://docs.dbos.dev/typescript/tutorials/workflow-communication); webhooks through your own server.
- **Hosting:** your Node process and Postgres.
- **Self-hosting:** the default. Conductor is [proprietary](https://docs.dbos.dev/conductor/self-hosting/hosting-conductor); the library is [MIT](https://github.com/dbos-inc/dbos-transact-ts).
- **Local:** Node and Postgres; [mocks for Vitest](https://docs.dbos.dev/typescript/tutorials/testing).

## Cloudflare Workflows

- **Price:** [3,000 steps a day free; idle time uses no CPU](https://developers.cloudflare.com/workflows/reference/pricing/). [Paid starts at $5](https://developers.cloudflare.com/workers/platform/pricing/).
- **State:** saved steps with retries.
- **Concurrency:** [per workflow only, and waits do not count](https://developers.cloudflare.com/workflows/build/concurrency-limits/).
- **Triggers:** your Worker takes webhooks; [event waits](https://developers.cloudflare.com/workflows/build/events-and-parameters/) and cron exist.
- **Hosting:** an isolate without git or npm, so design B only.
- **Self-hosting:** [workerd (Apache-2.0), with Workflows experimental](https://github.com/cloudflare/workerd).
- **Local:** [emulated](https://developers.cloudflare.com/workflows/build/local-development/); workerd supports Windows.
- **History:** [3 days; Paid 7 to 30](https://developers.cloudflare.com/workflows/reference/limits/).

## Windmill

- **Price:** [1,000 executions free, then $10 a seat with 10,000](https://www.windmill.dev/compare/pipedream), [one per job-second](https://www.windmill.dev/pricing). [Free jobs stop at 15 minutes, paid at 90](https://www.windmill.dev/docs/compared_to/azure_automation).
- **State:** [TypeScript workflows with checkpoints, sleeps and approvals](https://www.windmill.dev/docs/core_concepts/workflows_as_code).
- **Concurrency:** custom keys, [Cloud or self-hosted Enterprise only](https://www.windmill.dev/docs/core_concepts/concurrency_limits).
- **Triggers:** [webhooks](https://www.windmill.dev/docs/core_concepts/webhooks) and [schedules](https://www.windmill.dev/docs/core_concepts/scheduling).
- **Hosting:** theirs, on [1 vCPU and 2 GB](https://www.windmill.dev/pricing).
- **Self-hosting:** server, workers and Postgres; Enterprise [from $120](https://www.windmill.dev/pricing). [AGPLv3 and proprietary parts](https://github.com/windmill-labs/windmill/blob/main/LICENSE).
- **Local:** [CLI](https://www.windmill.dev/docs/advanced/local_development); [Windows workers need Enterprise](https://www.windmill.dev/docs/misc/windows_workers).
- **History:** [60 days; 30 self-hosted](https://www.windmill.dev/docs/core_concepts/jobs).

**Also checked:** Vercel Workflows has a [self-hosted Postgres backend](https://workflow-sdk.dev/docs/configuration/worlds), but [functions stop at 5 minutes on Hobby](https://vercel.com/docs/functions/limitations).

## Trade-offs

- **One vendor or two.** Trigger.dev can hold workflow and agent for $10 if 2 GB is enough. Splitting them keeps agent compute swappable.
- **Isolation.** Design A in one worker repeats today's weakness: the agent beside the GitHub token.
- **Locking.** Skipping a duplicate is safe only where a later survey picks the work up.
- **History.** One-day plans need a separate home for logs.

## Not verified

- Memory one agent run needs. It decides the Trigger.dev cost.
- Whether waiting Hatchet or Windmill runs keep their concurrency slot.
- Whether Hatchet's HMAC option accepts Linear's signature.
- Windows support for `trigger dev` and Hatchet's embedded mode.
- Whether Trigger.dev machines can run the agent CLI and a browser.
- Windmill's overage price.
- The step counts above, which are estimates.
