#!/usr/bin/env bash
set -euo pipefail

echo "Drift Development Bootstrap - AWS EKS path"

# Check prerequisites
for cmd in aws kubectl eksctl kind; do
  if ! command -v "$cmd" >/dev/null 2>&1; then
    echo "Warning: $cmd not found. Some steps will be manual."
  fi
done

REGION="${AWS_REGION:-us-east-1}"
CLUSTER_NAME="${DRIFT_DEV_CLUSTER:-drift-dev-eks}"
NAMESPACE="drift-prod"

echo "Region: $REGION"
echo "Cluster: $CLUSTER_NAME"
echo "Namespace: $NAMESPACE"

echo "Suggested steps (one-liner for ease):"

if command -v eksctl >/dev/null 2>&1; then
  echo "1) Create cluster (eksctl):"
  echo "   eksctl create cluster --name $CLUSTER_NAME --region $REGION --nodegroup-name drift-nodes --nodes 3 --managed"
else
  echo "1) Create cluster: Use the AWS Console or your preferred IaC/tooling to create an EKS cluster named $CLUSTER_NAME in region $REGION."
fi

echo "2) Update kubeconfig:"
echo "   aws eks --region $REGION update-kubeconfig --name $CLUSTER_NAME"

echo "3) Install cert-manager (TLS):"
echo "   kubectl apply -f https://github.com/cert-manager/cert-manager/releases/latest/kubernetes.yaml"

echo "4) Install Argo CD (GitOps):"
echo "   kubectl create namespace argocd"
echo "   kubectl apply -n argocd -f https://raw.githubusercontent.com/argoproj/argo-cd/stable/manifests/install.yaml"

echo "5) Bootstrap drift-prod namespace and apply production namespace manifest:"
echo "   kubectl create namespace drift-prod || true"
echo "   kubectl apply -f drift/kubernetes/production/namespace.yaml"

echo "6) Prepare secrets (DB/Redis) in cluster as Kubernetes Secrets or Vault."

echo "7) Apply production manifests (initial):"
echo "   kubectl apply -f drift/kubernetes/production/secrets.yaml"
echo "   kubectl apply -f drift/kubernetes/production/model-api-deployment.yaml"
echo "   kubectl apply -f drift/kubernetes/production/frontend-deployment.yaml"
echo "   kubectl apply -f drift/kubernetes/production/ingress.yaml"

echo "8) Set up Argo CD applications (manually or via argocd cli)."

echo
echo "Optional: Start a local development environment (Docker Compose) to iterate quickly. If you have Docker installed, you can run:"
echo "  drift/development/dev_run.sh"
echo "This will bring up a local stack including model API, frontend, PostgreSQL, Redis, and Prometheus/Grafana for dev testing."
