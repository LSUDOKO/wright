#!/usr/bin/env bash
# Deploy the Go API to AWS Lambda (arm64, provided.al2023) behind a public function URL.
#
# main.go stays a plain net/http server: the AWS Lambda Web Adapter layer runs as a Lambda
# extension, takes each invocation and forwards it to the server on :8080.
#
# First run creates the IAM role, the function and its function URL; later runs only upload new
# code. Secrets are read from the environment of the shell that runs this script and go straight
# into the function's configuration. Nothing secret is written to the repository.
#
#   export DATABASE_URL=...  CLERK_JWT_KEY=...   # or CLERK_SECRET_KEY
#   export ALLOWED_ORIGINS=https://invoicewright.vercel.app
#   backend/deploy/aws-lambda.sh
set -euo pipefail

REGION="${AWS_REGION:-us-east-1}"   # same region as the Neon database
FN="${FUNCTION_NAME:-invoicewright-api}"
ROLE="${FN}-lambda"
# AWS Lambda Web Adapter, published by AWS in account 753240598075 (awslabs/aws-lambda-web-adapter)
LAYER="arn:aws:lambda:${REGION}:753240598075:layer:LambdaAdapterLayerArm64:30"

cd "$(dirname "$0")/.."
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
umask 077

CGO_ENABLED=0 GOOS=linux GOARCH=arm64 go build -trimpath -ldflags="-s -w" -o "$work/bootstrap" .
(cd "$work" && zip -q fn.zip bootstrap)

if aws lambda get-function --region "$REGION" --function-name "$FN" >/dev/null 2>&1; then
  aws lambda update-function-code --region "$REGION" --function-name "$FN" \
    --zip-file "fileb://$work/fn.zip" --query LastUpdateStatus --output text
  aws lambda wait function-updated-v2 --region "$REGION" --function-name "$FN"
  echo "updated $FN"
  exit 0
fi

: "${DATABASE_URL:?DATABASE_URL is required for the first deploy}"
: "${ALLOWED_ORIGINS:?ALLOWED_ORIGINS is required for the first deploy}"
if [ -z "${CLERK_JWT_KEY:-}" ] && [ -z "${CLERK_SECRET_KEY:-}" ]; then
  echo "CLERK_JWT_KEY or CLERK_SECRET_KEY is required for the first deploy" >&2
  exit 1
fi

if ! aws iam get-role --role-name "$ROLE" >/dev/null 2>&1; then
  aws iam create-role --role-name "$ROLE" --assume-role-policy-document \
    '{"Version":"2012-10-17","Statement":[{"Effect":"Allow","Principal":{"Service":"lambda.amazonaws.com"},"Action":"sts:AssumeRole"}]}' >/dev/null
  aws iam attach-role-policy --role-name "$ROLE" \
    --policy-arn arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole
fi
role_arn="$(aws iam get-role --role-name "$ROLE" --query Role.Arn --output text)"

python3 - "$work/env.json" <<'EOF'
import json, os, sys
keys = ["DATABASE_URL", "CLERK_JWT_KEY", "CLERK_SECRET_KEY", "ALLOWED_ORIGINS", "SENTRY_DSN"]
env = {k: os.environ[k] for k in keys if os.environ.get(k)}
env.update(SENTRY_ENVIRONMENT="production", AWS_LWA_PORT="8080", AWS_LWA_READINESS_CHECK_PATH="/healthz")
json.dump({"Variables": env}, open(sys.argv[1], "w"))
EOF

# A new role takes a few seconds before Lambda can assume it.
for _ in 1 2 3 4 5 6; do
  aws lambda create-function --region "$REGION" --function-name "$FN" \
    --runtime provided.al2023 --architectures arm64 --handler bootstrap \
    --memory-size 256 --timeout 15 --role "$role_arn" --layers "$LAYER" \
    --zip-file "fileb://$work/fn.zip" --environment "file://$work/env.json" >/dev/null && break
  sleep 8
done
aws lambda wait function-active-v2 --region "$REGION" --function-name "$FN"

# Public URL: the API checks the Clerk session token itself and answers CORS for ALLOWED_ORIGINS.
aws lambda create-function-url-config --region "$REGION" --function-name "$FN" --auth-type NONE >/dev/null
aws lambda add-permission --region "$REGION" --function-name "$FN" --statement-id url-public \
  --action lambda:InvokeFunctionUrl --principal '*' --function-url-auth-type NONE >/dev/null
aws lambda add-permission --region "$REGION" --function-name "$FN" --statement-id url-invoke \
  --action lambda:InvokeFunction --principal '*' --invoked-via-function-url >/dev/null
aws logs create-log-group --region "$REGION" --log-group-name "/aws/lambda/$FN" 2>/dev/null || true
aws logs put-retention-policy --region "$REGION" --log-group-name "/aws/lambda/$FN" --retention-in-days 14

url="$(aws lambda get-function-url-config --region "$REGION" --function-name "$FN" --query FunctionUrl --output text)"
echo "created $FN: ${url}healthz"
