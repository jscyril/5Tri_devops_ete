#!/bin/sh
# Print the alert notifications the ops-team webhook receiver has received from Alertmanager
kubectl logs -n monitoring deploy/ops-alert-receiver --tail=${1:-2000} \
  | grep '"body": "{\\"receiver' \
  | sed 's/^ *"body": //; s/,$//' \
  | jq -r 'fromjson | .alerts[] | "\(.startsAt[0:19])  \(.status | ascii_upcase)  \(.labels.alertname)  \(.annotations.summary)"' \
  | grep CatsDogs | uniq
