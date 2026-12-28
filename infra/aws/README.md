# GitHub OIDC for the solver

Step 4a creates the GitHub identity provider and a role in AWS account `462115143920`. It leaves GitHub Actions and the old access keys unchanged. Keep `AWS_DEPLOY_ENABLED` unset.

[trust.json](trust.json) requires the STS audience, repository ID `580551531`, the exact subject `repo:iamthechad/ng-squaredle-solver:environment:production` and `refs/heads/main`. Any workflow meeting those conditions can assume the role. Protect the GitHub environment before testing it or adding writes. Recheck the subject if GitHub's subject format changes.

## 1. Create the list-only policy once

Using an administrator in the [IAM console](https://console.aws.amazon.com/iam/home#/policies), choose **Policies → Create policy → JSON**. Paste [solver-list.json](solver-list.json) and name it **SquaredleSolverDeployment** with the default path. From the repository root on macOS, copy it with

```sh
pbcopy < infra/aws/solver-list.json
```

The script uses this policy as both the role's permissions boundary and its attached grant. It permits listing keys under `s3://iamthechad.com/squaredle-solver/`. It grants no object reads, uploads, deletions or CloudFront access. The bucket's existing public reads are independent of this role. Reserve the policy for this role. Changing it later changes both the grant and boundary.

For an administrator already using the CLI, the equivalent one-time command is

```sh
aws iam create-policy --profile "$ADMIN_PROFILE" --policy-name SquaredleSolverDeployment \
  --policy-document file://infra/aws/solver-list.json
```

## 2. Temporarily authorize chad-console

Use Bash, AWS CLI v2 and jq from the repository root. Generate the inline policy just before applying it. The checked-in [template](provisioner.json) has an expired date. The command sets a UTC expiration one hour from generation on every statement.

```sh
bash infra/aws/setup.sh --temporary-policy | pbcopy
```

As administrator, open **IAM → Users → chad-console → Permissions → Add permissions → Create inline policy → JSON**. Paste the generated policy and name it **SquaredleOidcBootstrap**. Keep the existing read permissions.

This permits creation of the GitHub provider, creation of the named role with the required boundary, and attachment of the single approved policy to that bounded role. The user controls the initial trust document during role creation. Review it before applying. No policy editing, role passing or user administration is required.

## 3. Provision and verify

The script pins the `squaredle` profile, checks the exact caller and defaults to read-only. A missing resource makes the check exit nonzero. If the session expired, run `aws login --profile squaredle`.

```sh
bash infra/aws/setup.sh --check
# Only after reviewing the plan and granting temporary access
bash infra/aws/setup.sh --apply
bash infra/aws/setup.sh --check
```

[setup.sh](setup.sh) creates missing resources and verifies the configuration. It reuses a provider with the STS audience and refuses to rewrite existing trust or policy documents. If IAM changes take time to propagate, wait and retry. A failed run can leave resources in place. Review unexpected differences before retrying.

Remove **SquaredleOidcBootstrap** from **chad-console** immediately after verification or if you stop early. Expiration stops the grant but leaves the inline policy in IAM. Keep **SquaredleSolverDeployment**.

## 4. Verify GitHub OIDC

In GitHub, restrict the `production` environment to the branch `main` and require approval by `iamthechad`. Allow self-review for this single-maintainer repository and disable admin bypass. Set the environment variable `AWS_ROLE_ARN` to `arn:aws:iam::462115143920:role/GitHubActions-SquaredleSolver-Deploy`. Keep the repository variable `AWS_DEPLOY_ENABLED` unset.

After merging to main, open **Actions → Verify AWS OIDC (read-only) → Run workflow**, select main and start the run. Open **Review deployments**, select **production** and approve. GitHub uses deployment terminology for environment approval even though this workflow only verifies access.

Confirm the job ran and printed both the expected assumed role and the successful prefix check. A skipped job does not verify OIDC. The workflow requests an STS session restricted to listing the exact solver prefix even if the role gains upload permissions later. It does not download an artifact or run the publish workflow.

## 5. Prepare for publishing

Keep `AWS_DEPLOY_ENABLED` unset. After the release workflow changes reach main, use an IAM administrator to edit **Policies → SquaredleSolverDeployment → Edit → JSON**. Replace the document with [solver-release.json](solver-release.json), saving it as the default version. On macOS copy it from the repository root with

```sh
pbcopy < infra/aws/solver-release.json
```

The policy serves as both the grant and permissions boundary. It adds uploads only under `squaredle-solver/` and invalidations on the shared distribution. IAM scopes invalidations to the distribution. The publish script restricts the path to `/squaredle-solver/*`. There is no delete grant. Keep the previous list-only policy version to revert permissions. No new permissions are needed for the local user.

Use `bash infra/aws/setup.sh --check-release` to verify the new version. The original `--check` and `--apply` expect the list-only version.

Run **Actions → Verify AWS staging write** on main and approve the production review. The session can only write the public text marker `squaredle-solver/_staging/oidc-check.txt`. Each run replaces the same marker. It cannot upload site files or invalidate CloudFront. Compare its contents with the run ID using the local read-only profile.

```sh
aws --profile squaredle --region us-east-1 s3 cp s3://iamthechad.com/squaredle-solver/_staging/oidc-check.txt -
```

## 6. Release behavior

CI previews the commands offline with `node infra/aws/publish.mjs dist/apps/solver --plan`. Review this output before approving a release. A backup is optional for this personal site. Follow the [manual release instructions](../../README.md#production-deployment) only when ready to publish.

The publish job validates the downloaded artifact and replaces files in order, retaining previous bundles for cached clients. Hashed JS and CSS are immutable for a year. Other files require revalidation. The worker, index and Angular service worker manifest go last. Upload failures stop the run but do not undo earlier writes. A successful upload requests an invalidation. Check that it completes and test fresh and returning clients.

See [AWS GitHub claim keys](https://docs.aws.amazon.com/IAM/latest/UserGuide/reference_policies_iam-condition-keys.html#condition-keys-wif) and [IAM permissions boundaries](https://docs.aws.amazon.com/IAM/latest/UserGuide/access_policies_boundaries.html).
