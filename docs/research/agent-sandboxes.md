# Which sandboxes can run a CLI agent within budget?

Research for [issue 31](https://github.com/neero0x01/cohort-005-project/issues/31),
from sources read on 2026-12-25. It gives facts and trade-offs, not a choice.

## Summary

- **Usage price does not separate the options.** The reference month (60 runs
  of 30 minutes on 2 vCPU and 4 GB) lists at about $1 to $10 everywhere. Plan
  fees break the $10 ceiling: Vercel Pro ($20) and E2B Pro ($150).
- **Run length does.** Vercel's free plan stops at 45 minutes and E2B's at 60,
  which leaves no margin for our 60-minute job. Modal and Daytona v2 allow 24
  hours on plans with no monthly fee.
- **E2B is the only managed candidate here with a maintained open-source
  backend** (Apache-2.0). Daytona moved its core to a private codebase in June 2026.
- **A Sandcastle provider does not mean it works today.** The Daytona provider
  targets the older v0 platform. The Sprites provider reads files in a way Fly
  says fails on Sprites 2, the default for new organizations.
- **GitHub's cloud sandboxes run Copilot only,** so they do not fit a swappable
  agent.
- **Both baselines fit the budget,** but neither isolates runs unless we build it.

## Comparison

List cost is the reference month at full use, before credits.
[Arithmetic](#cost-arithmetic) and sources are below.

| Option                       | List cost                     | Likely bill                          | Longest run, cheapest plan | Concurrent   | Isolation                | Self-host the core | Sandcastle provider |
| ---------------------------- | ----------------------------- | ------------------------------------ | -------------------------- | ------------ | ------------------------ | ------------------ | ------------------- |
| E2B Hobby                    | $4.97                         | $0 until a one-time $100 credit ends | 60 min                     | 10           | microVM                  | Yes, Apache-2.0    | Yes                 |
| Modal Starter                | $7.14                         | $0 inside $30 monthly credit         | 24 h                       | 250          | gVisor or microVM        | None found         | Yes                 |
| Daytona v2 Starter           | $3.47                         | $0 until a one-time $200 credit ends | 24 h                       | 100          | microVM                  | No                 | v0 only             |
| Fly Sprites                  | $5.14                         | $0 if usage stays within $5          | No cap found               | 3 on Free    | microVM                  | None found         | Yes, mismatched     |
| Fly Machines                 | $1.06 shared, $2.75 dedicated | $0 shared, $2.75 dedicated           | No cap found               | 3 on Free    | microVM                  | None found         | No                  |
| Vercel Hobby                 | $0                            | $0, pauses at its quota              | **45 min**                 | 10           | microVM                  | None found         | Yes                 |
| Vercel Pro                   | $10.22                        | **$20 plan fee**                     | 24 h                       | 10,000       | microVM                  | None found         | Yes                 |
| Cloudflare Containers        | $9.73                         | $6.50 at 25% CPU                     | Not guaranteed             | Thousands    | microVM                  | None found         | No                  |
| Railway Hobby                | $6.67                         | $5 minimum                           | No cap found               | 50           | VM                       | None found         | No                  |
| Baseline: small server       | $4.54                         | $4.54, always on                     | None                       | About 1      | Shared kernel, or gVisor | Yes                | Yes                 |
| Baseline: self-hosted runner | Server only                   | $4.54 on that server                 | 5 days                     | 1 per runner | None by default          | Runner only        | Not needed          |

"None found" means the vendor docs I read offered none, not proof of absence.

## What this repository needs

Jobs run for up to 60 minutes ([workflows](../../.github/workflows/)) and need
Node.js 22, git, SQLite (`better-sqlite3`), the Devin CLI and Chrome through
[agent-browser](https://github.com/vercel-labs/agent-browser#readme), which
supports Linux on x64 and ARM64.

Every candidate accepts a custom image or template, so these should install and
`npm ci` need not repeat. **I did not test them anywhere.** Chrome under gVisor
is the least certain part. Modal shows
[Firefox in a sandbox](https://modal.com/docs/examples/computer_use_linux_desktop),
which is evidence but not a test of Chrome.

## Cost arithmetic

60 runs x 0.5 h = **30 h** = 60 vCPU-hours (216,000 vCPU-s) and 120 GB-hours
(432,000 GB-s), treating GB and GiB as equal.

| Service                                                                                 | CPU                                       | Memory                                  | Other                  | Total      |
| --------------------------------------------------------------------------------------- | ----------------------------------------- | --------------------------------------- | ---------------------- | ---------- |
| [E2B](https://e2b.dev/pricing)                                                          | 216,000 x $0.000014 = $3.02               | 432,000 x $0.0000045 = $1.94            |                        | **$4.97**  |
| [Modal](https://modal.com/pricing), 1 core = 2 vCPU                                     | 108,000 x $0.00003942 = $4.26             | 432,000 x $0.00000667 = $2.88           |                        | **$7.14**  |
| [Daytona v2](https://www.daytona.com/pricing), 1 core = 2 vCPU                          | 30 x $0.0706 = $2.12                      | 120 x $0.0113 = $1.36                   |                        | **$3.47**  |
| [Fly Sprites](https://fly.io/pricing.md)                                                | 60 x $0.0385 = $2.31                      | 120 x $0.021875 = $2.63                 | 10 GiB hot disk, $0.20 | **$5.14**  |
| [Fly Machine](https://fly.io/pricing.md), shared 2x                                     | ($4.39 + 3.5 GB x $6) / 720 h x 30 h      | included                                |                        | **$1.06**  |
| Fly Machine, performance 2x                                                             | 30 x $0.0917                              | included                                |                        | **$2.75**  |
| [Vercel](https://vercel.com/docs/sandbox/pricing)                                       | 60 x $0.128 = $7.68                       | 120 x $0.0212 = $2.54                   |                        | **$10.22** |
| [Cloudflare](https://developers.cloudflare.com/containers/platform/pricing/), 8 GB disk | (3,600 - 375 min) x 60 x $0.00002 = $3.87 | (120 - 25) x 3,600 x $0.0000025 = $0.86 | $5 plan, $0.01 disk    | **$9.73**  |
| [Railway](https://railway.com/pricing.md)                                               | 3,600 min x $0.000926 = $3.33             | 7,200 GB-min x $0.000463 = $3.33        |                        | **$6.67**  |

An agent mostly waits for its model, so services that bill used CPU should cost
less. At an assumed 25% CPU: Modal $3.95, Sprites $3.41, Vercel $4.46,
Cloudflare $6.50. Modal bills the higher of requested and used
([docs](https://modal.com/docs/guide/sandbox-resources)), so it needs a low
request. E2B bills provisioned CPU and gains nothing from idle time.

**GitHub-hosted runners, for reference:** 1,800 min x $0.006 = $10.80
([rates](https://docs.github.com/en/billing/reference/actions-runner-pricing)).
GitHub Free includes $12 of compute a month for private repositories and Pro
$18 ([allowance](https://docs.github.com/en/billing/reference/product-usage-included)),
so this load alone would fit. Standard runners are free for public repositories
([billing](https://docs.github.com/en/billing/concepts/product-billing/github-actions)).

## Managed candidates

### E2B

- **Price.** No fee on Hobby. $100 / $4.97 is about 20 months. Some accounts
  must pay $5, which becomes credit ([pricing](https://e2b.dev/pricing)).
- **Limits.** One hour of continuous runtime, including setup and copying
  results. Pausing resets it ([billing](https://docs.e2b.dev/billing)).
- **Outbound.** On/off, or allow and deny lists by CIDR or domain
  ([docs](https://docs.e2b.dev/network/internet-access)). It can inject secrets
  outside the sandbox ([docs](https://docs.e2b.dev/secrets)).
- **Images.** [Custom templates](https://docs.e2b.dev/template/base-image), and
  a [`devin` template](https://docs.e2b.dev/agents/devin) with the CLI installed.
- **Self-hosting.** The [Firecracker backend](https://github.com/e2b-dev/runtime)
  has a single-machine package with the same API. It needs KVM and recommends 12 GiB of RAM
  ([requirements](https://github.com/e2b-dev/runtime/blob/main/embed/compose/README.md)),
  more than the baseline server has.
- **Sandcastle.** `e2b()` defaults to a 30-minute timeout, so raise `timeoutMs`.

### Modal

- **Price.** $30 of compute every month, about four times this load, with a
  payment method required ([billing](https://modal.com/docs/guide/billing)).
- **Limits.** 5 minutes by default, 24 hours at most
  ([lifecycle](https://modal.com/docs/guide/sandbox-lifecycle)).
- **Isolation.** gVisor or a KVM microVM, chosen per sandbox
  ([docs](https://modal.com/docs/guide/sandbox-security-and-isolation)).
- **Outbound.** Rules by domain and CIDR, with secret injection
  ([docs](https://modal.com/docs/guide/outbound-policies)).
- **Images.** Dockerfiles, registry images and
  [snapshots](https://modal.com/docs/guide/sandbox-snapshots).
- **Self-hosting.** None found. Leaving means switching provider.
- **Sandcastle.** `modal()` defaults to one hour and runs commands as root.

### Daytona

- **v2** has 24-hour sessions and 100 sandboxes on Starter
  ([limits](https://www.daytona.com/docs/limits)), Firecracker microVMs
  ([docs](https://www.daytona.com/docs/linux-sandboxes/virtualization)),
  outbound lists by domain and CIDR
  ([docs](https://www.daytona.com/docs/network-limits)) and reusable
  [images](https://www.daytona.com/docs/images). The $200 credit is for personal
  organizations; $200 / $3.47 is about 57 months.
- **v0** lists at $4.97 ([pricing](https://www.daytona.io/pricing)). Its two
  cheapest tiers have a restricted network that a sandbox cannot override
  ([docs](https://www.daytona.io/docs/en/network-limits)). Lifting that takes a
  $500 top-up ([tiers](https://www.daytona.io/docs/en/limits)).
- **Self-hosting.** The [public repository](https://github.com/daytonaio/daytona)
  is archived and gets no more fixes. The last version stays available under
  AGPL-3.0. v2 can use your own machines, but only on Enterprise.
- **Sandcastle.** `daytona()` accepts `@daytona/sdk` below 1.0.0, even in
  [current source](https://github.com/mattpocock/sandcastle/blob/main/package.json).
  v2 needs [SDK 2.x](https://www.daytona.com/docs/typescript-sdk), so it needs a
  new provider.

### Fly.io

The [Free plan](https://docs.fly.io/about/free-plan) covers $5 of usage a month
once a card is added, for one personal organization. Above $5, the whole month
is billed. A company would use Developer, which has no fee and no allowance.

- **Sprites** bill the CPU and memory used, and default to 8 CPUs and 8 GB, so
  a busy run can cost more than shown. The HTTP and SSH exec APIs stop a command
  after 10 minutes ([limits](https://docs.fly.io/sprites/sprites-2/overview)).
  Outbound domain rules are enforced on the host
  ([docs](https://docs.fly.io/sprites/sprites-2/egress-policies)), and a prepared
  Sprite can be [forked](https://docs.fly.io/sprites/concepts/checkpoints).
- **Sprites with Sandcastle.** On Sprites 2, SDK calls that read files fail
  ([docs](https://docs.fly.io/sprites/sprites-2/sdks)).
  [`sprites()`](https://github.com/mattpocock/sandcastle/blob/main/src/sandboxes/sprites.ts)
  copies results out that way, so I infer a run could not return its commits.
  An organization can choose Sprites 1 instead. The provider also starts a fresh
  Sprite each time, so setup would repeat.
- **Machines** boot any container image in a Firecracker microVM
  ([docs](https://docs.fly.io/reference/architecture)). Outbound rules cover
  ports and protocols
  ([docs](https://docs.fly.io/machines/guides-examples/network-policies)); I
  found no domain rules. Shared CPUs are throttled to 6.25% of a core each after
  a short burst ([docs](https://docs.fly.io/machines/cpu-performance)), which
  would slow installs and tests. Dedicated CPUs are not on the Free plan.

### Vercel Sandbox

- **Hobby** includes 5 CPU-hours and 420 GB-hours a month
  ([quotas](https://vercel.com/docs/sandbox/pricing)). Memory fits (120). CPU
  allows only 8.3% average use (5 / 60). It is for "personal or non-commercial
  use" ([terms](https://vercel.com/legal/terms)), so a company cannot use it.
- **Pro** costs $20 a month and includes $20 of usage
  ([plan](https://vercel.com/docs/plans/pro-plan)).
- **Isolation and outbound.** Firecracker
  ([docs](https://vercel.com/docs/sandbox/concepts)), with domain and CIDR lists
  and credentials added outside the sandbox
  ([docs](https://vercel.com/docs/sandbox/concepts/firewall)).
- **Images.** Custom images and a Node.js 22 image
  ([docs](https://vercel.com/docs/sandbox/concepts/images)).
- **Sandcastle.** `vercel()` in 0.14.0 has no `image` option and relies on
  `runtime`, which `@vercel/sandbox` 5 removed. Version 0.19.0 fixed this
  ([changelog](https://github.com/mattpocock/sandcastle/blob/main/CHANGELOG.md)).

### Cloudflare Containers

- Cloudflare "does not guarantee that an instance runs for a set time". Work
  inside the container does not count as activity, so an alarm must keep it alive
  ([docs](https://developers.cloudflare.com/sandbox/concepts/lifetime/)).
- A Worker can block or rewrite HTTP(S) traffic
  ([docs](https://developers.cloudflare.com/containers/configuration/outbound-traffic/)).
  Custom images work, and
  [snapshots](https://developers.cloudflare.com/containers/guides/snapshots/)
  are a free beta.
- It is controlled from a Worker, which ties orchestration to Cloudflare. A
  Sandcastle provider would also need a Worker exposing exec and file transfer.

### Checked less closely

- **Railway** has [VM sandboxes](https://docs.railway.com/sandboxes) with
  templates and registry images. The Free plan caps them at 2 GB, below our
  target. I found no outbound allowlist.
- **Blaxel** lists at 432,000 GB-s x $0.0000115 = $4.97, with up to $200 of
  credit ([pricing](https://blaxel.ai/pricing)). The rest is unchecked.

### Ruled out: GitHub cloud sandboxes

This load would list at $7.78 on the smallest size, 2 vCPU and 8 GB
([rates](https://docs.github.com/en/billing/concepts/product-billing/cloud-and-local-sandboxes)).
But GitHub creates them for Copilot sessions, and `copilot --cloud` is
interactive only
([docs](https://docs.github.com/en/copilot/concepts/security-governance-and-network-settings/about-cloud-sandboxes)).
I found no way to run another agent in one.

## Baselines

### Containers on one small server

- **Price.** OVHcloud lists 2 vCores and 4 GB from $4.54 a month, and 4 vCores
  and 8 GB from $8.50 ([prices](https://us.ovhcloud.com/vps/)). Hetzner's similar
  CX23 is EUR 5.99 before VAT but was marked unavailable
  ([page](https://www.hetzner.com/cloud/cost-optimized/)).
- **Isolation.** Docker warns that its defaults may isolate incompletely
  ([docs](https://docs.docker.com/engine/security/)). gVisor adds a user-space
  kernel, and its default mode does not need KVM
  ([docs](https://gvisor.dev/docs/user_guide/platforms/)). Both are Apache-2.0.
- **Outbound.** We would build domain rules with our own proxy or firewall.
- **Sandcastle.** `docker()` and `podman()` ship today, and the repository has a
  [Dockerfile](../../.sandcastle/Dockerfile) with the Devin CLI.
- **Upkeep is ours:** patches, disk space, monitoring and secrets.

### GitHub Actions on self-hosted runners

- **Price.** Free, apart from the machine
  ([billing](https://docs.github.com/en/billing/concepts/product-billing/github-actions)).
  GitHub announced a $0.002 per minute charge for 2026, then postponed it
  ([changelog](https://github.blog/changelog/2025-12-16-coming-soon-simpler-pricing-and-a-better-experience-for-github-actions/)).
  If it returned: 1,800 x $0.002 = $3.60.
- **Limits.** 5 days per job
  ([docs](https://docs.github.com/en/actions/reference/limits)).
- **Isolation.** GitHub says untrusted code can persistently compromise the
  machine, and that these runners should almost never serve public repositories
  ([docs](https://docs.github.com/en/actions/reference/security/secure-use)).
  **This repository is public.** One-job runners help only if the machine is
  cleaned between jobs.
- **Self-hosting.** The [runner](https://github.com/actions/runner) is MIT; the
  control plane is GitHub's.

## Sandcastle

Version 0.14.0 is installed. The `^0.14.0` range excludes the current 0.20.0.

- **Writing a provider.** `createIsolatedSandboxProvider` needs a `create`
  function returning `worktreePath`, `exec`, `copyIn`, `copyFileOut` and `close`.
  `exec` must accept stdin and stream output line by line, or live logs and idle
  timeouts break. The shipped cloud ones have main files of 129 to 290 lines
  ([source](https://github.com/mattpocock/sandcastle/tree/main/src/sandboxes)).
- **Something must stay awake.** With these providers, `run()` executes outside
  the sandbox and holds the connection for the whole run.
- **The alternative** is to start the whole job inside the sandbox and keep
  `noSandbox()`, as the workflows do now. That needs no provider and suits Fly
  Machines, but any GitHub token the job holds is then in there with the agent.

## Trade-offs

- **One-time or renewing credit.** E2B and Daytona are free until a credit runs
  out. Modal's renews monthly. Vendors can change either.
- **Exit route or run length.** E2B has the clearest self-hosting path and the
  tightest limit. Modal is the reverse.
- **The Devin key.** The CLI reads it from a file
  ([notes](../agents/devin-cli.md)), so the agent can read it too. An outbound
  allowlist limits where a leaked key can go.

## Not verified

- No account was created and no provider was run. Compatibility statements come
  from docs and source.
- Real CPU and memory use of a run, and Chrome on any candidate.
- Expiry of the E2B and Daytona credits, and image storage charges on Modal.
- Whether new accounts can still use Daytona v0.
- Whether the Sprites SDK can hold one command open for 60 minutes.
- Which hosts the Devin CLI needs. Devin publishes a list for
  [Devin Desktop](https://docs.devin.ai/desktop/devin-desktop-faq); I found none
  for the CLI.

## Questions this raises

1. Where does the process that calls Sandcastle run for up to 60 minutes?
2. Can the 60-minute implement-spec job be split or paused? That decides
   whether E2B Hobby is safe.
3. Can the Devin CLI take its key from a proxy that injects secrets?
4. Should Sandcastle move to 0.20 before a provider is chosen?
