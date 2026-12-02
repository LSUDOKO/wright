#!/usr/bin/env bash
# Deploy the Go API to AWS Lambda (arm64, provided.al2023) behind a public function URL.
#
# main.go stays a plain net/http server: the AWS Lambda Web Adapter layer runs as a Lambda
# extension, takes each invocation and forwards it to the server on :8080.
#
# Every run converges to the same state, so a run that failed halfway is fixed by running it
# again: IAM role, function code, settings, concurrency cap, function URL, invoke permissions and
# log retention are each created if missing. Secrets are read from the caller's environment and go
# straight into the function's configuration; nothing secret is written to the repository.
#
# Settings are merged onto what the function already has: a variable you export replaces that one
# value, one exported empty (SENTRY_DSN=) is removed, and every variable you leave unset keeps its
# current value. Exporting only one Clerk key replaces the other. Configuration is only updated when the
# merged result differs from the deployed one.
#
#   export DATABASE_URL=...  CLERK_JWT_KEY=...   # or CLERK_SECRET_KEY; all three needed on a first deploy
#   export ALLOWED_ORIGINS=https://invoicewright.vercel.app
#   export SENTRY_DSN=...                        # optional
#   backend/deploy/aws-lambda.sh                 # first deploy, new code, or change any of these
set -euo pipefail

REGION="${AWS_REGION:-us-east-1}"   # same region as the Neon database
FN="${FUNCTION_NAME:-invoicewright-api}"
ROLE="${FN}-lambda"
# Each execution environment opens its own pgx pool (max 4 connections). 10 environments keep the
# API under 40 connections to Neon's pooler and also cap what a traffic spike can cost.
CONCURRENCY="${RESERVED_CONCURRENCY:-10}"
# AWS Lambda Web Adapter, published by AWS in account 753240598075 (awslabs/aws-lambda-web-adapter)
LAYER="arn:aws:lambda:${REGION}:753240598075:layer:LambdaAdapterLayerArm64:30"

cd "$(dirname "$0")/.."
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
umask 077
aws_fn() { aws lambda "$@" --region "$REGION" --function-name "$FN"; }
exists() { aws_fn get-function >/dev/null 2>&1; }

# --- settings: the deployed environment, with any exported value laid over it ---
# merge_settings reads the function's live environment and revision, writes the merged result to
# env.json and prints "<state> <revision>". It runs once before the build (to fail early when a
# first deploy lacks a setting) and again right before the settings update. Both the code upload
# and the settings update pass --revision-id, so Lambda refuses either write if another run changed
# the function in between.
env_file="$work/env.json"
merge_settings() {
  echo '{}' >"$work/current.json"
  if exists; then
    aws_fn get-function-configuration \
      --query '{v: Environment.Variables, r: RevisionId}' --output json >"$work/current.json"
  fi
  python3 - "$work/current.json" "$env_file" <<'EOF'
import json, os, sys
cur = json.load(open(sys.argv[1]))
before = cur.get("v") or {}
env = dict(before)
keys = ["DATABASE_URL", "CLERK_JWT_KEY", "CLERK_SECRET_KEY", "ALLOWED_ORIGINS", "SENTRY_DSN"]
for k in keys:
    if k not in os.environ:
        continue
    if os.environ[k]:
        env[k] = os.environ[k]
    else:
        env.pop(k, None)  # exported but empty: remove the setting
# The API prefers CLERK_JWT_KEY when both are set, so exporting only one Clerk key replaces the other.
for a, b in (("CLERK_JWT_KEY", "CLERK_SECRET_KEY"), ("CLERK_SECRET_KEY", "CLERK_JWT_KEY")):
    if os.environ.get(a) and not os.environ.get(b):
        env.pop(b, None)
env.update(SENTRY_ENVIRONMENT="production", AWS_LWA_PORT="8080", AWS_LWA_READINESS_CHECK_PATH="/healthz")
missing = [k for k in ("DATABASE_URL", "ALLOWED_ORIGINS") if not env.get(k)]
if not (env.get("CLERK_JWT_KEY") or env.get("CLERK_SECRET_KEY")):
    missing.append("CLERK_JWT_KEY or CLERK_SECRET_KEY")
json.dump({"Variables": env}, open(sys.argv[2], "w"))
if missing:
    print("missing:" + ",".join(missing))
else:
    print(("changed" if env != before else "same") + " " + (cur.get("r") or "-"))
EOF
}
check_settings() {
  case "$1" in missing:*)
    echo "set ${1#missing:} (the function does not have it yet)" >&2
    exit 1 ;;
  esac
}
merged="$(merge_settings)"
check_settings "$merged"
read -r _ revision <<<"$merged"

CGO_ENABLED=0 GOOS=linux GOARCH=arm64 go build -trimpath -ldflags="-s -w" -o "$work/bootstrap" .
(cd "$work" && zip -q fn.zip bootstrap)

# --- role ---
if ! aws iam get-role --role-name "$ROLE" >/dev/null 2>&1; then
  aws iam create-role --role-name "$ROLE" --assume-role-policy-document \
    '{"Version":"2012-10-17","Statement":[{"Effect":"Allow","Principal":{"Service":"lambda.amazonaws.com"},"Action":"sts:AssumeRole"}]}' >/dev/null
fi
aws iam attach-role-policy --role-name "$ROLE" \
  --policy-arn arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole
role_arn="$(aws iam get-role --role-name "$ROLE" --query Role.Arn --output text)"

# --- function: create, or update code and (when an exported value changed) settings ---
if exists; then
  aws_fn update-function-code --zip-file "fileb://$work/fn.zip" --revision-id "$revision" >/dev/null
  aws_fn wait function-updated-v2
  merged="$(merge_settings)"
  check_settings "$merged"
  read -r state revision <<<"$merged"
  if [ "$state" = changed ]; then
    aws_fn update-function-configuration --role "$role_arn" --layers "$LAYER" \
      --memory-size 256 --timeout 15 --environment "file://$env_file" \
      --revision-id "$revision" >/dev/null
    aws_fn wait function-updated-v2
    echo "settings updated"
  fi
else
  # A new role takes a few seconds before Lambda can assume it.
  for i in 1 2 3 4 5 6 7; do
    if aws_fn create-function --runtime provided.al2023 --architectures arm64 --handler bootstrap \
      --memory-size 256 --timeout 15 --role "$role_arn" --layers "$LAYER" \
      --zip-file "fileb://$work/fn.zip" --environment "file://$env_file" >/dev/null; then break; fi
    [ "$i" = 7 ] && exit 1
    sleep 8
  done
  aws_fn wait function-active-v2
fi
aws_fn put-function-concurrency --reserved-concurrent-executions "$CONCURRENCY" >/dev/null

# --- public URL: the API checks the Clerk session token itself and answers CORS for ALLOWED_ORIGINS ---
aws_fn get-function-url-config >/dev/null 2>&1 || aws_fn create-function-url-config --auth-type NONE >/dev/null
policy="$(aws_fn get-policy --query Policy --output text 2>/dev/null || true)"
case "$policy" in *'"Sid":"url-public"'*) ;; *)
  aws_fn add-permission --statement-id url-public --action lambda:InvokeFunctionUrl \
    --principal '*' --function-url-auth-type NONE >/dev/null ;;
esac
case "$policy" in *'"Sid":"url-invoke"'*) ;; *)
  aws_fn add-permission --statement-id url-invoke --action lambda:InvokeFunction \
    --principal '*' --invoked-via-function-url >/dev/null ;;
esac
aws logs create-log-group --region "$REGION" --log-group-name "/aws/lambda/$FN" 2>/dev/null || true
aws logs put-retention-policy --region "$REGION" --log-group-name "/aws/lambda/$FN" --retention-in-days 14

url="$(aws_fn get-function-url-config --query FunctionUrl --output text)"
status="$(curl -s -o /dev/null -w '%{http_code}' --max-time 30 "${url}healthz" || true)"
echo "deployed $FN: ${url}healthz -> $status"
[ "$status" = 200 ]
