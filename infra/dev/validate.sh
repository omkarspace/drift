#!/usr/bin/env bash
set -euo pipefail

NAMESPACE=${NAMESPACE:-drift-prod}
echo "Validating Drift production deployment in Kubernetes namespace: $NAMESPACE"

echo "- Checking namespace exists..."
kubectl get ns ${NAMESPACE} >/dev/null 2>&1 || { echo "Namespace ${NAMESPACE} not found. Create it before validation."; exit 1; }

echo "- Checking model API pods..."
kubectl get pods -n ${NAMESPACE} -l app=drift-model-api

echo "- Checking frontend pods..."
kubectl get pods -n ${NAMESPACE} -l app=drift-frontend

echo "- Checking service endpoints..."
MODEL_API_IP=$(kubectl get svc drift-model-api -n ${NAMESPACE} -o jsonpath='{.spec.clusterIP}')
FRONTEND_IP=$(kubectl get svc drift-frontend -n ${NAMESPACE} -o jsonpath='{.spec.clusterIP}')
echo "Model API service IP: ${MODEL_API_IP}"
echo "Frontend service IP: ${FRONTEND_IP}"

echo "- Basic API health checks (in-cluster)..."
kubectl run --rm -i --restart=Never tmp-shell --image=appropriate/curl -- sh -lc "curl -s http://${MODEL_API_IP}:80/health || true" || true

echo "- Ingress status (TLS)..."
kubectl get ingress -n ${NAMESPACE}

echo "Validation script complete. For deeper checks, curl the services from within a pod or expose via Ingress."
