#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

fail() { echo "$*" >&2; exit 1; }
mode=${1:---check}
expected_policy=solver-list.json
case "$mode" in
  --temporary-policy)
    # Generate just before pasting into IAM. Expiration is independent of CLI session length.
    jq --arg end "$(jq -nr 'now + 3600 | todateiso8601')" \
      '.Statement[].Condition.DateLessThan["aws:CurrentTime"] = $end' provisioner.json
    exit ;;
  --check-release) expected_policy=solver-release.json ;;
  --check|--apply) ;;
  *) fail 'Use --check (default), --check-release, --temporary-policy or --apply.' ;;
esac

account=462115143920
iam="arn:aws:iam::$account"
role=GitHubActions-SquaredleSolver-Deploy
policy="$iam:policy/SquaredleSolverDeployment"
issuer=token.actions.githubusercontent.com
provider="$iam:oidc-provider/$issuer"
cli() { aws --profile squaredle --region us-east-1 --no-cli-pager --output json "$@"; }

caller=$(cli sts get-caller-identity | jq -er .Arn)
[[ "$caller" == "$iam:user/chad-console" ]] || fail "Unexpected caller: $caller"
echo "Verified $caller"

# Treat only an explicit IAM NoSuchEntity response as absence.
lookup() {
  local result
  if result=$(cli iam "$@" 2>&1); then
    printf '%s\n' "$result"
  elif [[ "$result" != *"(NoSuchEntity)"* ]]; then
    fail "$result"
  fi
}

ready=true
managed=$(lookup get-policy --policy-arn "$policy")
if [[ -n "$managed" ]]; then
  version=$(jq -er .Policy.DefaultVersionId <<< "$managed")
  cli iam get-policy-version --policy-arn "$policy" --version-id "$version" |
    jq -e --slurpfile expected "$expected_policy" '.PolicyVersion.Document == $expected[0]' >/dev/null ||
    fail 'Unexpected policy document. Review the managed policy before continuing.'
else
  echo "Administrator must create $policy"
  ready=false
  [[ "$mode" == --check ]] || exit 1
fi

get_provider() { lookup get-open-id-connect-provider --open-id-connect-provider-arn "$provider"; }
oidc=$(get_provider)
if [[ -z "$oidc" ]]; then
  echo "Missing $provider"
  if [[ "$mode" == --apply ]]; then
    cli iam create-open-id-connect-provider --url "https://$issuer" --client-id-list sts.amazonaws.com
    oidc=$(get_provider)
    [[ -n "$oidc" ]] || fail "Provider not visible yet. Retry after IAM propagation."
  else
    ready=false
  fi
fi
if [[ -n "$oidc" ]]; then
  jq -e '.ClientIDList | index("sts.amazonaws.com") != null' <<< "$oidc" >/dev/null ||
    fail 'Provider does not include the STS audience.'
fi

current=$(lookup get-role --role-name "$role")
if [[ -z "$current" ]]; then
  echo "Missing $iam:role/$role"
  if [[ "$mode" == --apply ]]; then
    cli iam create-role --role-name "$role" --permissions-boundary "$policy" \
      --assume-role-policy-document file://trust.json --query Role.Arn
    cli iam wait role-exists --role-name "$role"
    current=$(cli iam get-role --role-name "$role")
  else
    exit 1
  fi
fi
jq -e --arg arn "$iam:role/$role" --arg policy "$policy" --slurpfile trust trust.json '
    .Role.Arn == $arn and .Role.PermissionsBoundary.PermissionsBoundaryArn == $policy
    and .Role.AssumeRolePolicyDocument == $trust[0]' <<< "$current" >/dev/null ||
  fail 'Unexpected role ARN, boundary or trust policy.'
cli iam list-role-policies --role-name "$role" | jq -e '.PolicyNames == []' >/dev/null ||
  fail 'Unexpected inline role policies.'
attachments() {
  cli iam list-attached-role-policies --role-name "$role" | jq -c '[.AttachedPolicies[].PolicyArn]'
}
attached=$(attachments)
if [[ "$attached" == '[]' && "$mode" == --apply ]]; then
  cli iam attach-role-policy --role-name "$role" --policy-arn "$policy"
  attached=$(attachments)
fi
[[ "$attached" == "[\"$policy\"]" ]] || fail 'Missing or unexpected role policy attachment.'
[[ "$ready" == true ]] || exit 1
echo "Verified IAM configuration for $iam:role/$role"
