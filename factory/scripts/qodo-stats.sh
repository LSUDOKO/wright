#!/usr/bin/env bash
# Count Qodo review findings across this repository's pull requests, by status and action level.
# Needs: gh (authenticated), qodo CLI 2.x (logged in), jq.
# Usage: factory/scripts/qodo-stats.sh [--exclude 49,...]   (PR numbers left out of the totals)
set -euo pipefail

repo="${REPO:-LSUDOKO/wright}"
exclude=","
if [[ "${1:-}" == "--exclude" ]]; then exclude=",${2:-},"; fi

rows=$(mktemp)
trap 'rm -f "$rows"' EXIT

for n in $(gh pr list -R "$repo" --state all -L 500 --json number,author \
  -q '.[] | select(.author.login != "app/dependabot") | .number'); do
  [[ "$exclude" == *",$n,"* ]] && continue
  qodo read pr-review-session findings --pr-url "https://github.com/$repo/pull/$n" --json 2>/dev/null |
    jq -r --arg n "$n" '.findings[]? | [$n, .attribution_status, .action_level] | @tsv' >>"$rows" || true
done

echo "PRs with findings: $(cut -f1 "$rows" | sort -u | wc -l)"
echo "Findings:          $(wc -l <"$rows")"
echo "By status:"
cut -f2 "$rows" | sort | uniq -c
echo "By action level:"
cut -f3 "$rows" | sort | uniq -c
echo "action_required by status:"
awk -F'\t' '$3 == "action_required" { print $2 }' "$rows" | sort | uniq -c
