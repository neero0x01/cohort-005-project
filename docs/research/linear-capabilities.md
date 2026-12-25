# Linear capabilities for the software factory

Research for [issue 33](https://github.com/neero0x01/cohort-005-project/issues/33), checked 2026-12-25. It records facts and trade-offs, not decisions.

## Summary

- **Free covers the core:** API, webhooks, agent platform and integrations. Its limits are 250 issues, 2 teams and 10 MB per file ([pricing]).
- **Linear can trigger work and hold state, but it does not run our code.** We need a public HTTPS receiver that answers within 5 seconds, plus our own deduplication and catch-up check.
- **Blocking relations, sub-issues and a numeric sub-issue order can replace `Position:` and `Depends on:`** without parsing text.
- **The trusted-comment rule can be rebuilt, not copied.** Comments identify their author, but have no author-association field. The agent platform's ready-made prompt includes comment threads, so using it as is bypasses our filter.
- **Archived issues do not count towards the 250**, according to Linear's own web client. Closed issues count until archived. Server-side enforcement is unverified.
- **A new workspace can be a configuration change** if it gets its own app credentials and the factory looks up IDs there. One constraint: Linear's GitHub integration connects a GitHub organization to only one workspace.

## Today's behaviour and its Linear equivalent

Every equivalent below is on Free. Sources are in the later sections.

| GitHub Issues today                 | Linear equivalent                       | Gap or trade-off                                |
| ----------------------------------- | --------------------------------------- | ----------------------------------------------- |
| `issues: labeled` starts a run      | `Issue` webhook, action `update`        | No label filter: the receiver compares labels   |
| Labelling needs repository access   | Webhook `actor` says who acted          | On Free every member is an admin                |
| `GITHUB_TOKEN` labels start nothing | An OAuth app can be the `actor`         | No documented loop protection: we must add it   |
| `agent:*` labels as state           | Labels, or one team status per issue    | Status IDs differ per team and workspace        |
| Swap one label for another          | Add and remove in one `issueUpdate`     | Not a lock: no conditional update in the schema |
| `spec:<n>` label groups a queue     | Parent issue with sub-issues            | Each ticket counts to the cap until archived    |
| `Position: n`                       | `subIssueSortOrder`                     | A float that Linear may adjust on conflict      |
| `Depends on: 1, 2`                  | `blocks` relations                      | No webhook type of their own                    |
| Survey finds the next ticket        | Query children, order and relations     | Archived records are omitted by default         |
| Closing a ticket advances the queue | Move it to a completed status           | GitHub integration waits for merge by default   |
| Close as duplicate                  | `duplicate` relation                    | Can also close linked open PRs                  |
| `authorAssociation` filter          | `user`, `botActor`, `externalUser`      | We must define "trusted"                        |
| Hidden `factory:status` marker      | Agent activities, or filter by app user | HTML comments surviving is unverified           |
| Run link in a comment               | Attachment, or session `externalUrls`   | Linear stores the link, not the logs            |
| `--attach` screenshots              | `fileUpload`, then the asset URL        | Private by default, so not visible on GitHub    |
| Cron, concurrency, dispatch         | None for our own code                   | Belongs to the orchestrator                     |
| `agent:review` label on a PR        | None in issue webhooks                  | Stays a GitHub event                            |

Current behaviour is in the `agent-*.yml` files in [`.github/workflows/`](../../.github/workflows/).

## Webhooks

**Plan:** Free and above ([pricing]).

- **Events.** Issues, comments, labels, attachments, reactions, projects, documents, cycles and users, among others. Data events have action `create`, `update` or `remove` ([webhooks]).
- **Label, status and assignment changes** are properties of an `Issue`. The payload has `labelIds`, `stateId`, `assigneeId`, `delegateId`, `parentId` and `subIssueSortOrder` ([payload][s1]), and `updatedFrom` holds the previous values of changed properties ([webhooks]). An `IssueLabel` event describes the label itself, not its use on an issue ([payload][s2]).
- **Relations.** There is no relation event type to subscribe to ([types][s3]). Whether adding a blocker sends an `Issue` update is unverified.
- **Signature.** `Linear-Signature` is a hex HMAC-SHA256 of the raw body. Linear recommends rejecting a `webhookTimestamp` more than a minute old ([webhooks]).
- **Retries.** A non-200 reply, or one slower than 5 seconds, is retried up to 3 times: after 1 minute, 1 hour and 6 hours. Linear may disable an endpoint that stays unresponsive, and someone must re-enable it ([webhooks]).
- **Guarantees.** The docs promise neither exactly-once delivery nor ordering. After the last retry, only a query finds the change. The API lists up to 50 recent failures per webhook ([schema][s4]).
- **Deduplication.** `Linear-Delivery` identifies the payload ([webhooks]), but whether a retry reuses it is unverified. The failure log's `executionId` does stay the same across retries ([schema][s5]).
- **Setup.** Creating one needs a workspace admin or the `admin` scope, and covers one team or all public teams ([webhooks]). Quotas are 30 per team and 50 per workspace ([changelog]).

## Agent platform

**Plan:** Free and above ([pricing]). Agents are not billable users ([agents]).

- **Identity.** An OAuth app installed with `actor=app` becomes a workspace user. A workspace admin must install it. The scopes `app:assignable` and `app:mentionable` allow delegation and mentions. Delegating sets `delegate`, so a person can stay the assignee ([agents]).
- **Sessions.** A mention or delegation creates an `AgentSession` and sends a `created` event. Follow-up messages send `prompted` ([interaction]). An app can also start a session itself ([schema][s6]).
- **Activities.** `thought`, `action`, `elicitation`, `response` and `error`. The last one sets the session state ([interaction]).
- **Deadlines.** Answer the webhook within 5 seconds, and send an activity or external URL within 10 seconds of `created` ([interaction]). A session goes stale after 30 minutes without activity, and recovers on the next one ([best practices]). Implement runs may last 45 to 60 minutes today, so they would need progress updates. `externalUrls` can link the run log and pull request ([interaction]).

**Fit for a self-built factory.** Linear allows agents built for internal use, at no charge ([agents]). It supplies the interface and events; our service does the work. Trade-offs:

- Delegation says "this agent", not "this stage". Separating explore, implement and implement-spec needs another signal, such as a label, or separate apps.
- A session belongs to one issue or comment thread, while explore handles a batch.
- Plain `Issue` webhooks avoid the session deadlines but lose the progress display. One app can subscribe to both ([manifests]).

Linear's Automations are a different product. They run Linear Agent, not our CLI agent, and typically cost $0.07 to $0.20 per run in AI credits ([credits]).

## Authentication and a second workspace

**Plan:** API access is on Free ([pricing]). The docs state no plan limit for keys or OAuth apps.

|           | Personal API key             | App, client credentials                | App, authorization code               |
| --------- | ---------------------------- | -------------------------------------- | ------------------------------------- |
| Acts as   | The person                   | The app                                | The app or the person                 |
| Expiry    | None documented              | 30 days                                | Access 24 hours, refresh 30 days      |
| Renewal   | Replace by hand              | Request a new token with ID and secret | Save a new token pair at each refresh |
| Main cost | No separate factory identity | Holding a long-lived secret            | Durable, coordinated token storage    |

Sources: [OAuth], [API docs][api-docs].

- **Reach.** Keys can be limited by permission and team ([API docs][api-docs]). OAuth scopes include `read`, `write`, `issues:create` and `comments:create`. Despite its name, `issues:create` also updates issues and uploads files ([OAuth]).
- **Webhook management.** The `admin` scope is not available to an app actor ([OAuth]). Instead, the webhook configured on the app is created when a workspace authorizes it ([webhooks]).
- **Token conflicts.** Changing scopes, or switching to client credentials, replaces the app's existing tokens in that workspace. Rotating the client secret revokes client-credentials tokens ([OAuth]).

**Two ways to add a workspace:**

1. **Register a new app there from a stored manifest.** It covers name, redirect URLs, grant types, webhook URL and event types; scopes are requested separately ([manifests]). Only the ID, client secret and signing secret change.
2. **Share one app.** `public` distribution makes it installable by other workspaces ([manifests]). It has a different user ID in each, which Linear advises storing with the token ([agents]). This needs an OAuth callback and token storage per workspace.

Linear's docs differ on sharing: one page says to submit the app to the directory ([agents]), while another offers `public` distribution ([manifests]). Installing an unlisted public app without review is unverified. So is using client credentials outside the app's own workspace: the request has no workspace parameter ([OAuth]).

Workspace, team, label, status and user IDs must be configured or looked up by name. On paid plans, admins can require approval for third-party apps ([approvals]).

## Relations, order and duplicates

**Plan:** issues are on every plan ([pricing]). The docs state no plan limit for relations.

- **Blocking.** A `blocks` relation runs from blocker to blocked issue ([schema][s7]). An issue's `inverseRelations` include its blockers ([schema][s8]). The `hasBlockedByRelations` filter matches only while both issues are open ([schema][s9]), much like today's dependency test.
- **Order.** Lower `subIssueSortOrder` values come first. It can be set at creation ([schema][s10]).
- **Creation.** `issueBatchCreate` writes 1 to 50 issues, all or none, including a parent and its children ([schema][s11]). Today's loop can stop halfway. Relations are separate calls, so a queue can briefly exist without its blockers.
- **Reading a queue.** Pages default to 50 items, with a maximum of 250. Archived children are left out unless `includeArchived` is set ([schema][s12]), so an archived queue could look like one never created.
- **Duplicates.** A `duplicate` relation closes the source issue ([schema][s13]) and moves it to a reserved Duplicate status ([properties]).
- **Parents.** A team can opt in to closing a parent when its last sub-issue closes, and the reverse ([sub-issues]).

## Can only trusted text reach the agent?

Yes, with our own rule. Linear supplies identity, not a verdict.

- **API.** A comment has `user` (a Linear account), `botActor` and `externalUser` (someone writing through an integration) ([schema][s14]). A user has `active`, `admin`, `guest` and `app` flags ([schema][s15]).
- **Webhook.** The comment payload has the user's ID, name and email, or the external user ([payload][s16]), but not those flags ([payload][s17]). Checking them takes an API call.
- **Free plan.** Every member is an admin ([roles]) and can invite others ([invites]). Guests need Business ([pricing]). Workspace membership is the nearest match to today's rule; a configured list of user IDs is stricter.
- **External text.** GitHub Issues Sync copies comments into Linear ([GitHub]). Unless the filter rejects comments without a Linear user, outsiders on a public repository could reach the agent.
- **Agent prompt.** `promptContext` includes the issue, comment threads and guidance, and shows authors by display name ([interaction]). Keeping today's rule means building the prompt from filtered comments.
- **Descriptions.** History lists who edited a description, but not the text ([schema][s18]). Today's workflows do not filter issue bodies either.
- **Edits.** Comments can be edited. Linear recommends agent activities as fixed snapshots of user input ([best practices]).

## GitHub integration

**Plan:** Free and above for GitHub.com ([pricing]). GitHub Enterprise needs Linear Enterprise ([GitHub]).

- **Linking.** Put the issue ID in the branch name or PR title, or write `Fixes ENG-123` in the description. PR comments do not link ([GitHub]). The API can also link a PR, falling back to a plain URL ([schema][s19]).
- **Status.** Each team can map draft, open, review, ready-to-merge and merged. Defaults are In Progress on open and Done on merge. With several linked PRs, the last one decides ([GitHub]).
- **Conflict with today's queue.** The chain closes a ticket when its draft PR opens. The merge default would hold dependent tickets until someone merges. The factory could set the status itself.
- **Closing PRs.** Directly cancelling an issue, or marking it as a duplicate, closes its linked open PRs, unless another open issue is linked. Automated cancellations do not ([GitHub]).
- **Public repositories.** Linkback comments can publish the issue title and description on the PR ([GitHub]). Public repositories have their own setting for this ([schema][s20]).
- **Portability.** A GitHub organization can connect to only one Linear workspace ([GitHub]). A factory that uses only its own Linear and GitHub credentials avoids this limit.

## Files, rate limits and the 250-issue cap

**Files.** Free allows 10 MB per file; paid plans are unlimited ([pricing]). Request an upload URL with `fileUpload`, start the `PUT` within a minute, then use the asset URL in Markdown. `makePublic` lets anyone with the URL view an image ([schema][s21]). Otherwise, reading needs a token or an expiring signed URL ([file access][files]).

**Rate limits.** Standard hourly limits, on Free and Basic, are 2,500 requests and 3,000,000 complexity points for an API key, and 5,000 and 2,000,000 for an OAuth app. Business gets 2x and Enterprise 5x. One query may cost at most 10,000 points. Exceeding a limit returns HTTP 429 with `Retry-After` ([rate limits]). Linear discourages polling.

**The 250-issue cap (Free only).**

- The pricing page says only "250 issues" ([pricing]). Linear's web client names the limit "Issues (excluding archive)" and says it "Applies to all non-archived issues" ([client code][bundle]; the file name changes between releases).
- Closed issues therefore count until archived, and so does each sub-issue.
- A workspace over 250 after cancelling a paid plan cannot create issues ([billing]). Whether creation stops at exactly 250 is unverified.
- **Auto-archive** runs after 1, 3, 6, 9 or 12 months ([schema][s22]). A closed sub-issue waits until its parent and siblings are closed ([archiving]).
- **On demand,** the interface has no archive action ([archiving]), but the API's `issueArchive` archives an issue and its sub-issues ([schema][s23]). Its effect on the cap is untested.
- **Basic** removes the cap for $10 per user per month, billed yearly ([pricing]).

## Not verified

These need a test workspace or an answer from Linear:

1. Server-side enforcement of the cap, and whether `issueArchive` frees space at once.
2. The exact `updatedFrom` key for labels (expected: `labelIds`), and whether relation changes send an event.
3. Whether retries keep `Linear-Delivery` and refresh `webhookTimestamp`. If the timestamp is not refreshed, a one-minute check rejects retries.
4. Whether client credentials can request `app:assignable`, and whether that flow alone creates the app's webhook.
5. Whether an unlisted public app installs elsewhere without review.
6. Whether hidden HTML comments survive in Linear Markdown.

## Questions for later tickets

- Is a ticket done when its PR opens or when it merges?
- What starts a stage: label, status, delegation or a mix?
- Who is trusted: every member or a configured list?
- Who archives finished specs, and does run history need them afterwards?

[pricing]: https://linear.app/pricing
[webhooks]: https://linear.app/developers/webhooks
[agents]: https://linear.app/developers/agents
[interaction]: https://linear.app/developers/agent-interaction
[best practices]: https://linear.app/developers/agent-best-practices
[OAuth]: https://linear.app/developers/oauth-2-0-authentication
[manifests]: https://linear.app/developers/oauth-app-manifests
[rate limits]: https://linear.app/developers/rate-limiting
[files]: https://linear.app/developers/file-storage-authentication
[api-docs]: https://linear.app/docs/api-and-webhooks
[approvals]: https://linear.app/docs/third-party-application-approvals
[credits]: https://linear.app/docs/ai-credits
[properties]: https://linear.app/docs/issue-property
[sub-issues]: https://linear.app/docs/parent-and-sub-issues
[roles]: https://linear.app/docs/members-roles
[invites]: https://linear.app/docs/invite-members
[GitHub]: https://linear.app/docs/github
[billing]: https://linear.app/docs/billing-and-plans
[archiving]: https://linear.app/docs/delete-archive-issues
[changelog]: https://linear.app/changelog/2026-10-08-stacked-pull-requests
[bundle]: https://static.linear.app/client/assets/startup-entry.Ct62LBA0.js
[s1]: https://github.com/linear/linear/blob/aacef31/packages/sdk/src/schema.graphql#L18354
[s2]: https://github.com/linear/linear/blob/aacef31/packages/sdk/src/schema.graphql#L16397
[s3]: https://github.com/linear/linear/blob/aacef31/packages/sdk/src/schema.graphql#L46331
[s4]: https://github.com/linear/linear/blob/aacef31/packages/sdk/src/schema.graphql#L46279
[s5]: https://github.com/linear/linear/blob/aacef31/packages/sdk/src/schema.graphql#L46391
[s6]: https://github.com/linear/linear/blob/aacef31/packages/sdk/src/schema.graphql#L19335
[s7]: https://github.com/linear/linear/blob/aacef31/packages/sdk/src/schema.graphql#L16773
[s8]: https://github.com/linear/linear/blob/aacef31/packages/sdk/src/schema.graphql#L14010
[s9]: https://github.com/linear/linear/blob/aacef31/packages/sdk/src/schema.graphql#L15287
[s10]: https://github.com/linear/linear/blob/aacef31/packages/sdk/src/schema.graphql#L15076
[s11]: https://github.com/linear/linear/blob/aacef31/packages/sdk/src/schema.graphql#L21494
[s12]: https://github.com/linear/linear/blob/aacef31/packages/sdk/src/schema.graphql#L13752
[s13]: https://github.com/linear/linear/blob/aacef31/packages/sdk/src/schema.graphql#L21812
[s14]: https://github.com/linear/linear/blob/aacef31/packages/sdk/src/schema.graphql#L2627
[s15]: https://github.com/linear/linear/blob/aacef31/packages/sdk/src/schema.graphql#L43731
[s16]: https://github.com/linear/linear/blob/aacef31/packages/sdk/src/schema.graphql#L3159
[s17]: https://github.com/linear/linear/blob/aacef31/packages/sdk/src/schema.graphql#L44108
[s18]: https://github.com/linear/linear/blob/aacef31/packages/sdk/src/schema.graphql#L15551
[s19]: https://github.com/linear/linear/blob/aacef31/packages/sdk/src/schema.graphql#L19523
[s20]: https://github.com/linear/linear/blob/aacef31/packages/sdk/src/schema.graphql#L26640
[s21]: https://github.com/linear/linear/blob/aacef31/packages/sdk/src/schema.graphql#L20468
[s22]: https://github.com/linear/linear/blob/aacef31/packages/sdk/src/schema.graphql#L40437
[s23]: https://github.com/linear/linear/blob/aacef31/packages/sdk/src/schema.graphql#L21481
