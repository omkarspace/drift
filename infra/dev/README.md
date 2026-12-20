Development bootstrap for production-like deployment on AWS (EKS)

This directory contains a pragmatic guide and scripts to bootstrap a production-like environment for Drift on AWS EKS. It’s intended for developers to validate end-to-end flow before committing to production runbooks.

What’s included:
- bootstrap.sh: a guided script that prints recommended commands to provision an EKS cluster, install cert-manager and Argo CD, and bootstrap k8s manifests under drift/kubernetes/production.
- validate.sh: quick health checks against the deployed resources (kubectl, API health, and ingress TLS).
- Quick-start notes on security, secret handling, and GitOps setup.

Usage:
- Ensure your AWS credentials are configured and the AWS CLI is installed
- Run drift/development/bootstrap.sh to display a step-by-step plan
- After cluster provisioning, run drift/development/validate.sh to verify cluster health and service readiness.
