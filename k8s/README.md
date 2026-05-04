# Kubernetes deployment plan (Drift SaaS)

- This directory contains minimal Kubernetes manifests and Helm chart scaffolding to enable a Kubernetes-based deployment in Phase 3.
- Start with the drift-model-api Deployment/Service, then add manifest for frontend, database, cache, and monitoring stack as needed.
- TLS termination and Ingress are out of scope for the initial patch; plan to wire in an Ingress controller or an external load balancer later.
