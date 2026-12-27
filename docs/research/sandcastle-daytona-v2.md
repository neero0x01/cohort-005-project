# Does Sandcastle work with Daytona v2?

**No.** The newest Sandcastle, `@ai-hero/sandcastle` 0.20.0, works only with
Daytona v0. So do the newest prerelease and the current `main` and `release/v1`
source. Installing Daytona's SDK 2.x under it fails at the first call.

A custom provider for v2 is possible with Sandcastle's public API, including the
0.14.0 this repo has installed. Four of the five handle operations need new
code; none is blocked by a missing v2 feature.

Checked on 2026-12-25 by the task's calendar. The machine clock read 2026-12-27,
and the npm data includes releases up to 2026-12-26. No sandbox was created, so
statements about live behavior come from docs and source unless marked
**tested**.

Pinned sources used throughout:

- Sandcastle `main` at [`5c27fb1`][sc-main] and `release/v1` at
  [`9bd3989`][sc-v1]
- Daytona SDK [2.20.0][sdk2] and [0.244.0][sdk0]
- Daytona's [call-by-call migration reference][mig] at `7ba0f68`

## 1. Published Sandcastle versions

From the [npm registry][npm-sc]:

| Tag       | Version                      | Published  | `@daytona/sdk` peer range     |
| --------- | ---------------------------- | ---------- | ----------------------------- |
| `latest`  | 0.20.0                       | 2026-12-17 | [`>=0.164.0 <1.0.0`][pkg-020] |
| `v1-next` | 1.0.0-v1-next.20261226075350 | 2026-12-26 | [`>=0.199.0 <1.0.0`][pkg-v1]  |
| (ours)    | 0.14.0                       | 2026-11-02 | [`>=0.164.0 <1.0.0`][pkg-014] |

The three tarballs were fetched with `npm pack` and read, not installed. The
earlier note's claims (0.20.0 is current, SDK below 1.0.0 only) hold.

## 2. What the Daytona provider does

Source: [`daytona.ts`][p-main], [`daytonaSession.ts`][p-session] and
[`daytonaFiles.ts`][p-files]. The published 0.20.0 bundle has the same
`await import("@daytona/sdk")`.

- **Client.** `new Daytona({ apiKey?, apiUrl?, target? })`, then `create`,
  `delete`.
- **Sandbox.** `getWorkDir`, `getUserHomeDir`, `fs.createFolder`,
  `fs.uploadFile`, `fs.uploadFiles`, `fs.downloadFile`.
- **Process.** `executeCommand`, `createSession`, `executeSessionCommand`,
  `getSessionCommandLogs`, `getSessionCommand`, `deleteSession`.
- **URL.** Sandcastle sets none. SDK 0.x defaults to
  [`https://app.daytona.io/api`][sdk0-client], the v0 API.
- **Variables.** Sandcastle documents `DAYTONA_API_KEY`, `DAYTONA_API_URL` and
  `DAYTONA_TARGET`. The [SDK][sdk0-client] reads them, and also accepts
  `DAYTONA_JWT_TOKEN` with `DAYTONA_ORGANIZATION_ID`.

## 3. Unreleased Sandcastle work

Nothing found points to v2 support.

- `main` has no change to `src/sandboxes/` or `package.json` since the 0.20.0
  release commit ([compare][sc-compare]).
- None of the pending [changesets][sc-changesets] mentions Daytona.
- `release/v1` has a rewritten [Daytona provider][p-v1], but it still calls
  `new Daytona(...).create(...)` from SDK 0.x.
- Searches of issues and PRs for `daytona v2`, `daytona.com` and
  `@daytona/sdk 2` found no request or PR for v2.
- The Daytona work that did land targets v0: default snapshot fixes
  ([#1067][i1067]), stdin ([#1090][i1090]), streamed exit hangs
  ([#1098][i1098]), SDK option types ([#1822][i1822]) and detach for v1
  ([#1558][i1558]).
- The open items that mention Daytona, such as [#1928][i1928] and
  [#1958][i1958], are about other providers or features.
- Sandcastle's [community provider list][community] has no sandbox providers.

## 4. Daytona's side

### Versions

From the [npm registry][npm-day]:

| Tag         | Version | Published  |
| ----------- | ------- | ---------- |
| `latest`    | 2.20.0  | 2026-12-25 |
| `v0-latest` | 0.244.0 | 2026-12-23 |

2.0.0 was published on 2026-11-13. Both lines are still released. A plain
`npm install @daytona/sdk` now gives 2.x, which is outside Sandcastle's range,
so a v0 setup must ask for `@daytona/sdk@v0-latest` or a 0.x range.

### Which SDK reaches which platform

| SDK | v0 (`app.daytona.io/api`)     | v2 (`api.daytona.com`)   |
| --- | ----------------------------- | ------------------------ |
| 0.x | Yes                           | No                       |
| 2.x | Yes, through `client.v0` only | Yes, through `client.v2` |

- SDK 2.x [bundles the 0.x SDK][readme2] behind `client.v0`. The root client has
  no `create` or `delete` of its own.
- A sandbox is reachable [only through the platform that created it][up-v2].
- Pointing 0.x at the v2 URL does not work: the paths differ. **Tested** without
  credentials: `GET /sandbox`, the path the 0.x [API client][api0] uses, returns
  401 on v0 and 404 on v2. v2 answers on `/sandboxes`.
- [One API key serves both platforms][up-v2] if it belongs to the default
  project. Keys from other v2 projects do not work on v0.

### Migration and v0 shutdown

- There are official guides for [code][up-v2] and [resources][mig-res], the
  [call-by-call reference][mig], and a rewrite tool, `npx @daytona/upgrade`. The
  tool moves calls to `.v0`; it only suggests v2 equivalents.
- **No v0 shutdown date was found** in either documentation set, the
  [changelog][changelog] or the migration guides. The [v0 docs][up-v2] still
  call v0 "the current platform". This is absence of evidence, not a promise.
- Whether a new account can still use v0 is unverified.

## 5. What v2 support would take

### Overriding the peer range does not work

**Tested** with the 0.20.0 provider, SDK 2.20.0 and a dummy key:

| Provider options     | Result                                                         |
| -------------------- | -------------------------------------------------------------- |
| `{ apiKey }`         | `TypeError: SDK 2.x moved Daytona.create to Daytona.v0.create` |
| `{ apiKey, apiUrl }` | `BadRequestError: DaytonaConfig does not take 'apiUrl'`        |

Both fail inside `create`, before a sandbox exists. The cause is in the SDK's
[root client][sdk2-root] and [config check][sdk2-config]. Patching the provider
to call `client.v0` could plausibly work, but it would still use v0. Changing
only the namespace to `client.v2` is not enough, because the sandbox methods
below also changed.

### Method map

The contract is [`IsolatedSandboxHandle`][handle]. v2 signatures are from the
SDK's [client][v2-client], [process][v2-process], [handle][v2-handle] and
[file system][v2-fs] types.

| Sandcastle needs    | Provider's 0.x call                      | SDK 2.x equivalent                                             | Work             |
| ------------------- | ---------------------------------------- | -------------------------------------------------------------- | ---------------- |
| `create`            | `client.create({ envVars, ... })`        | `client.v2.create(image, { env, lifecyclePolicy })`            | Rewrite          |
| `worktreePath`      | `getWorkDir()`, `getUserHomeDir()`       | **None.** Run `printf %s "$HOME"`, or fix the path             | Workaround       |
| Create folder       | `fs.createFolder(path, "755")`           | `fs.mkdir(path, { mode })`                                     | Rename           |
| `exec`, plain       | `process.executeCommand(cmd, cwd)`       | `sandbox.exec(cmd, { cwd })`, with separate stdout and stderr  | Rewrite          |
| `exec`, streaming   | A session plus log callbacks             | `process.start()` then `handle.streamLogs()`                   | Rewrite          |
| `exec`, `stdin`     | None: uploads a file and redirects it    | `start({ stdin: "open" })`, `writeStdin()`, `closeStdin()`     | Rewrite, simpler |
| `exec`, `sudo`      | `sudo sh -c`                             | `start({ user: "root" })`                                      | Small            |
| `exec`, `signal`    | Shell script that kills marked processes | `start({ tag })` and `process.killAll({ tag })`                | Rewrite          |
| `copyIn`, file      | `fs.uploadFile(host, path)`              | Same call                                                      | None             |
| `copyIn`, directory | `fs.uploadFiles([{ source, ... }])`      | **No batch call from disk.** Loop `uploadFile`, or `writeMany` | Rewrite          |
| `copyFileOut`       | `fs.downloadFile(path, host)`            | Same call                                                      | None             |
| `close`             | `client.delete(sandbox)`                 | `client.v2.delete(sandbox)`, then `client.close()`             | Small            |

So `create`, `exec`, `copyIn` and `close` need changes, and `copyFileOut` does
not. `signal` arrived in Sandcastle 0.20.0, so a provider for 0.14 can leave it
out. `interactiveExec` is optional, and the current provider lacks it too.

**Tested, types only:** a rough provider covering all five operations, without
`signal` or failure cleanup, compiled in strict mode against SDK 2.20.0 with
both Sandcastle 0.14.0 and 0.20.0. It was never run against a sandbox.

### Traps

- **Five-minute default lifetime.** A v2 sandbox is deleted after
  [300 seconds][lifecycle], even while busy, unless the project or the create
  call says otherwise. A provider must set `timeoutSeconds`. The documented
  maximum is 86,400 seconds unless the organization or plan changes it.
- **`create` can return early.** It returns a handle even if the wait ended
  [before the sandbox started][readme2]. Check `state`, wait, and delete the
  sandbox if setup fails, or it stays until its timeout.
- **Default image.** It has git but [no Node.js][default-image]. Sandcastle's
  sync needs git; `.sandcastle/devin.ts` also needs Node.js. The image must have
  both, plus the Devin CLI.
- **Snapshots changed meaning.** A v0 snapshot is a v2 [image][up-v2], so the
  provider's `create: { snapshot }` option becomes an image name.
- **Line splitting is ours.** `streamLogs()` yields frames, not lines. The
  provider must buffer partial lines and separate stdout from stderr.
- **Dropped streams.** A cut stream throws `ConnectionError` and can
  [resume from a cursor][v2-handle]. [Log retention][logs] can remove old
  frames, so a long run needs both cases handled.
- **Large stdin.** `writeStdin()` sends the whole value [in one
  request][v2-handle-js]. No size limit was found; test it with a full prompt.
- **Upload parents.** The docs do not say whether `uploadFile` creates missing
  sandbox directories. Unverified; create them first to be safe.
- **No custom URL.** SDK 2.x rejects `apiUrl` and ignores `DAYTONA_API_URL`.
- **Node.js.** SDK 2.x [requires 22.15 or later][pkg-day2]. Our workflows ask
  for 22.

## 6. Upgrading this repo from 0.14.0 to 0.20.0

An upgrade is not needed for a v2 provider: 0.14.0 already exports
`createIsolatedSandboxProvider`. The caret range `^0.14.0` stops at 0.14.x, so
moving to 0.20.0 takes an explicit change.

**Tested, types only:** a copy of `.sandcastle/` compiled in strict mode against
0.20.0 with no errors and no edits. No agent run was made.

| What we use              | Change up to 0.20.0                                                                                    | Effect here                                   |
| ------------------------ | ------------------------------------------------------------------------------------------------------ | --------------------------------------------- |
| `AgentProvider`          | Members unchanged; only comments differ                                                                | `devin.ts` needs no edit                      |
| `run`                    | New optional `timeouts`; errors are no longer wrapped (0.16.0)                                         | None required                                 |
| `Output`                 | Reads a tagged reply split over several messages (0.14.1)                                              | Fix; no edit                                  |
| `noSandbox`              | UTF-8, line-ending and closed-stdin fixes (0.14.1, 0.14.2, 0.20.0)                                     | Fix; no edit                                  |
| `docker`                 | Env values mostly leave the command line (0.19.0); a host watcher removes orphaned containers (0.20.0) | Behavior only; not run here                   |
| Prompt shell expressions | Substituted values are shell-quoted (0.20.0)                                                           | See below                                     |
| `interactive`            | Deprecated in 0.15.0, to be removed in a future minor                                                  | `.sandcastle/interactive.ts` will break later |

The one behavior change to check is in `.sandcastle/prompt.md`, which runs
`cat` on `PRD_LOCATION` and `PLAN_LOCATION`. Plain paths work as before. A value
holding two paths or a wildcard becomes one literal argument and fails.

Other breaking changes do not touch our code: `vercel()` options and its peer
range, and `create.env` on `modal()` and `create.envVars` on `daytona()`, all in
0.19.0. The last two matter only if we adopt those providers: use the `env`
option instead.

0.20.0 also has several security fixes. One covers every sandbox provider:
an agent could make Sandcastle run a program named in the repository's config.
All of this is in the [changelog][sc-changelog].

Pending [changesets][sc-changesets] add a per-branch worktree lock and capture
the session of a failed run. Neither changes our calls.

## Facts for the pending decision

- "Daytona v2 lacks a working Sandcastle provider" is correct today, for
  published and unreleased code.
- The gap is in Sandcastle, not in Daytona's API: v2 covers what the handle
  needs, including the stdin that the v0 provider has to work around.
- Choosing v2 means owning a provider and its tests. E2B and Modal have
  [built-in providers][sc-sandboxes], and their current SDKs
  ([2.68.0][npm-e2b], [0.12.1][npm-modal]) are inside the peer ranges.
- Choosing v0 keeps the built-in provider, on a platform whose vendor offers a
  successor but has published no end date that we found.

## Unverified

- Any live run: Sandcastle on v0, or the v2 mapping on a real sandbox.
- v0 access for new accounts, and v0's end date.
- v2 stdin size limit, and parent directory creation on upload.
- Whether Sandcastle's maintainers plan v2 support; no public statement found.

[sc-main]: https://github.com/mattpocock/sandcastle/tree/5c27fb12bd275d5b9d7a9adfecd557674e2eec0c
[sc-v1]: https://github.com/mattpocock/sandcastle/tree/9bd3989ea0d616bf2c864038c285e4581fabe03a
[sc-compare]: https://github.com/mattpocock/sandcastle/compare/671afe88...5c27fb12
[sc-changesets]: https://github.com/mattpocock/sandcastle/tree/5c27fb12bd275d5b9d7a9adfecd557674e2eec0c/.changeset
[sc-changelog]: https://github.com/mattpocock/sandcastle/blob/5c27fb12bd275d5b9d7a9adfecd557674e2eec0c/CHANGELOG.md
[sc-sandboxes]: https://github.com/mattpocock/sandcastle/tree/5c27fb12bd275d5b9d7a9adfecd557674e2eec0c/src/sandboxes
[community]: https://github.com/mattpocock/sandcastle/blob/5c27fb12bd275d5b9d7a9adfecd557674e2eec0c/docs/guide/community-providers.md
[p-main]: https://github.com/mattpocock/sandcastle/blob/5c27fb12bd275d5b9d7a9adfecd557674e2eec0c/src/sandboxes/daytona.ts
[p-session]: https://github.com/mattpocock/sandcastle/blob/5c27fb12bd275d5b9d7a9adfecd557674e2eec0c/src/sandboxes/daytonaSession.ts
[p-files]: https://github.com/mattpocock/sandcastle/blob/5c27fb12bd275d5b9d7a9adfecd557674e2eec0c/src/sandboxes/daytonaFiles.ts
[p-v1]: https://github.com/mattpocock/sandcastle/blob/9bd3989ea0d616bf2c864038c285e4581fabe03a/src/v1/sandboxes/daytonaProvider.ts
[handle]: https://github.com/mattpocock/sandcastle/blob/5c27fb12bd275d5b9d7a9adfecd557674e2eec0c/src/SandboxProvider.ts#L124-L152
[npm-sc]: https://registry.npmjs.org/@ai-hero/sandcastle
[npm-day]: https://registry.npmjs.org/@daytona/sdk
[npm-e2b]: https://registry.npmjs.org/e2b/2.68.0
[npm-modal]: https://registry.npmjs.org/modal/0.12.1
[pkg-020]: https://unpkg.com/@ai-hero/sandcastle@0.20.0/package.json
[pkg-014]: https://unpkg.com/@ai-hero/sandcastle@0.14.0/package.json
[pkg-v1]: https://unpkg.com/@ai-hero/sandcastle@1.0.0-v1-next.20261226075350/package.json
[pkg-day2]: https://unpkg.com/@daytona/sdk@2.20.0/package.json
[sdk2]: https://unpkg.com/@daytona/sdk@2.20.0/package.json
[sdk0]: https://unpkg.com/@daytona/sdk@0.244.0/package.json
[sdk0-client]: https://unpkg.com/@daytona/sdk@0.244.0/esm/Daytona.js
[api0]: https://unpkg.com/@daytona/api-client@0.244.0/src/api/sandbox-api.js
[readme2]: https://unpkg.com/@daytona/sdk@2.20.0/README.md
[sdk2-root]: https://unpkg.com/@daytona/sdk@2.20.0/dist/esm/Daytona.js
[sdk2-config]: https://unpkg.com/@daytona/sdk@2.20.0/dist/esm/root-config.js
[v2-client]: https://unpkg.com/@daytona/sdk@2.20.0/dist/esm/v2/Daytona.d.ts
[v2-process]: https://unpkg.com/@daytona/sdk@2.20.0/dist/esm/v2/Process.d.ts
[v2-handle]: https://unpkg.com/@daytona/sdk@2.20.0/dist/esm/v2/ProcessHandle.d.ts
[v2-handle-js]: https://unpkg.com/@daytona/sdk@2.20.0/dist/esm/v2/ProcessHandle.js
[v2-fs]: https://unpkg.com/@daytona/sdk@2.20.0/dist/esm/v2/FileSystem.d.ts
[mig]: https://github.com/daytona/clients/blob/7ba0f6857cdb795e1e3d1d7cc42fa1119f681ae1/upgrade/MIGRATION.md
[up-v2]: https://www.daytona.io/docs/en/upgrade-to-v2.md
[mig-res]: https://www.daytona.com/docs/migrate-from-v0.md
[changelog]: https://www.daytona.com/changelog
[lifecycle]: https://www.daytona.com/docs/lifecycle.md#lifetime-timeout
[logs]: https://www.daytona.com/docs/log-streaming.md#log-retention
[default-image]: https://www.daytona.io/docs/llms-full.txt
[i1067]: https://github.com/mattpocock/sandcastle/issues/1067
[i1090]: https://github.com/mattpocock/sandcastle/pull/1090
[i1098]: https://github.com/mattpocock/sandcastle/pull/1098
[i1558]: https://github.com/mattpocock/sandcastle/pull/1558
[i1822]: https://github.com/mattpocock/sandcastle/pull/1822
[i1928]: https://github.com/mattpocock/sandcastle/issues/1928
[i1958]: https://github.com/mattpocock/sandcastle/pull/1958
