# Infrastructure as Code Implementation Plan - Terraform for Cloud Provisioning

## Overview

This plan outlines the implementation of Infrastructure as Code using Terraform to provision cloud resources for the AI/ML Model Monitoring application across AWS, Azure, and GCP.

## Current Infrastructure Analysis

### Existing Components (from docker-compose and Kubernetes configs)
| Component | Current Setup | Cloud Equivalent |
|----------|---------------|------------------|
| PostgreSQL | Docker/PostgreSQL 15 | AWS RDS / Azure Database / GCP Cloud SQL |
| Redis | Docker/Redis 7 | AWS ElastiCache / Azure Cache for Redis / GCP Memorystore |
| Model API | FastAPI on port 8000 | Containerized service on K8s |
| Monitoring | Prometheus | Amazon Managed Prometheus / Azure Monitor / GCP Cloud Monitoring |
| Frontend | Next.js on port 3000 | Static hosting + container |
| Nginx | Reverse proxy | Application Load Balancer / Azure Application Gateway / GCP Load Balancing |
| TLS/SSL | Self-managed | AWS ACM / Azure Certificate / GCP Certificate Manager |

## Terraform Project Structure

```
terraform/
├── backend/                    # Remote state configuration
│   ├── aws/
│   ├── azure/
│   └── gcp/
├── modules/                    # Reusable modules
│   ├── networking/            # VPC, subnets, security groups
│   ├── database/             # PostgreSQL configuration
│   ├── cache/               # Redis configuration
│   ├── container/           # Kubernetes cluster
│   ├── registry/            # Container registry
│   ├── monitoring/          # Prometheus/Grafana cloud services
│   ├── secrets/             # Secret management
│   └── loadbalancer/        # Load balancing
├── environments/
│   ├── dev/                 # Development environment
│   ├── staging/             # Staging environment
│   └── prod/                # Production environment
└── providers.tf             # Provider configurations
```

## Detailed Implementation Steps

### Step 1: Create Terraform Project Structure
- Set up directory structure for modules and environments
- Configure Terraform version and required providers
- Create `.terraform-version` file

### Step 2: AWS Infrastructure Module

#### Components to Create:
- **EKS Cluster**: Managed Kubernetes for container orchestration
- **RDS PostgreSQL**: Managed PostgreSQL database with Multi-AZ
- **ElastiCache Redis**: Managed Redis for caching
- **ECR**: Container registry for Docker images
- **VPC Networking**: Public/private subnets across 3 AZs
- **Application Load Balancer**: HTTP/HTTPS traffic routing
- **ACM**: TLS certificate management
- **Secrets Manager**: Secret storage
- **S3**: Object storage for model data and logs
- **CloudWatch**: Logging and monitoring

#### AWS Provider Configuration:
```hcl
provider "aws" {
  region = var.aws_region
}
```

### Step 3: Azure Infrastructure Module

#### Components to Create:
- **AKS Cluster**: Azure Kubernetes Service
- **Azure Database for PostgreSQL**: Flexible server
- **Azure Cache for Redis**: Managed Redis
- **Azure Container Registry**: Container registry
- **Virtual Network**: Network isolation
- **Application Gateway**: Layer 7 load balancing
- **Key Vault**: Secret management
- **Azure Storage**: Blob storage for data
- **Azure Monitor**: Monitoring and alerting

#### Azure Provider Configuration:
```hcl
provider "azurerm" {
  features {}
  skip_provider_registration = true
}
```

### Step 4: GCP Infrastructure Module

#### Components to Create:
- **GKE Cluster**: Google Kubernetes Engine (Standard or Autopilot)
- **Cloud SQL**: PostgreSQL instance
- **Memorystore**: Redis instance
- **Artifact Registry**: Container registry
- **VPC Network**: Custom mode VPC
- **Cloud Load Balancing**: Global HTTP/S load balancer
- **Cloud Certificate Manager**: TLS certificates
- **Secret Manager**: Secret storage
- **Cloud Storage**: Object storage

#### GCP Provider Configuration:
```hcl
provider "google" {
  project = var.gcp_project
  region  = var.gcp_region
}
```

### Step 5: Networking Module (Cloud-Agnostic)

```hcl
# modules/networking/main.tf
resource "aws_vpc" "main" {
  cidr_block           = var.vpc_cidr
  enable_dns_hostnames = true
  enable_dns_support   = true
}

resource "aws_subnet" "private" {
  count             = var.az_count
  vpc_id            = aws_vpc.main.id
  cidr_block        = cidrsubnet(var.vpc_cidr, 4, count.index)
  availability_zone = data.aws_availability_zones.available.names[count.index]
}

resource "aws_subnet" "public" {
  count                   = var.az_count
  vpc_id                  = aws_vpc.main.id
  cidr_block              = cidrsubnet(var.vpc_cidr, 4, count.index + var.az_count)
  availability_zone       = data.aws_availability_zones.available.names[count.index]
  map_public_ip_on_launch = true
}
```

### Step 6: Secret Management Integration

#### AWS Secrets Manager:
```hcl
resource "aws_secretsmanager_secret" "db_credentials" {
  name = "ml-monitoring/db-credentials"
}

resource "aws_secretsmanager_secret_version" "db_credentials" {
  secret_id = aws_secretsmanager_secret.db_credentials.id
  secret_string = jsonencode({
    username = var.db_username
    password = var.db_password
  })
}
```

#### Azure Key Vault:
```hcl
resource "azurerm_key_vault" "main" {
  name                = "ml-monitoring-kv"
  location            = azurerm_resource_group.main.location
  resource_group_name = azurerm_resource_group.main.name
  tenant_id           = data.azurerm_client_config.current.tenant_id
}
```

#### GCP Secret Manager:
```hcl
resource "google_secret_manager_secret" "db_password" {
  secret_id = "db-password"
}
```

### Step 7: Remote State Backend Configuration

#### AWS S3 Backend:
```hcl
terraform {
  backend "s3" {
    bucket         = "ml-monitoring-terraform-state"
    key            = "prod/terraform.tfstate"
    region         = "us-east-1"
    encrypt        = true
    dynamodb_table = "terraform-state-lock"
  }
}
```

#### Azure Blob Storage Backend:
```hcl
terraform {
  backend "azurerm" {
    resource_group_name = "terraform-state"
    storage_account_name = "tfstate123"
    container_name       = "tfstate"
    key                  = "prod.terraform.tfstate"
  }
}
```

#### GCP Cloud Storage Backend:
```hcl
terraform {
  backend "gcs" {
    bucket = "ml-monitoring-terraform-state"
    prefix = "prod/terraform.tfstate"
  }
}
```

### Step 8: CI/CD Integration for Terraform

#### GitHub Actions Workflow:
```yaml
name: Terraform

on:
  push:
    branches: [main]
    paths: ['terraform/**']
  pull_request:
    paths: ['terraform/**']

jobs:
  terraform:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      
      - name: Setup Terraform
        uses: hashicorp/setup-terraform@v2
        with:
          terraform_version: 1.6.0
      
      - name: Terraform Init
        run: terraform init
      
      - name: Terraform Plan
        run: terraform plan -out=tfplan
      
      - name: Terraform Apply
        if: github.ref == 'refs/heads/main'
        run: terraform apply tfplan
```

### Step 9: Environment-Specific Configurations

#### Development (dev):
- Single AZ deployment
- Smaller instance sizes
- No Multi-AZ
- Basic monitoring

#### Staging (staging):
- Multi-AZ deployment
- Medium instance sizes
- Production-like configuration

#### Production (prod):
- Full Multi-AZ deployment
- Large instance sizes
- Advanced monitoring
- Backup configuration
- DR setup

## Mermaid Architecture Diagram

```mermaid
graph TB
    subgraph "Cloud Provider"
        subgraph "VPC"
            subgraph "Public Subnet"
                LB[Load Balancer]
            end
            
            subgraph "Private Subnet"
                subgraph "EKS/AKS/GKE"
                    FE[Frontend Pod]
                    API[Model API Pod]
                    MON[Monitoring Pod]
                end
                
                DB[(PostgreSQL)]
                REDIS[(Redis)]
            end
        end
        
        S3[S3/Blob Storage]
        SM[Secret Manager]
        MON[Cloud Monitoring]
    end
    
    FE -.->|HTTPS| LB
    API -.->|HTTPS| LB
    LB -.-> FE
    LB -.-> API
    API --> DB
    API --> REDIS
    API --> S3
    API --> SM
    MON -.-> FE
    MON -.-> API
```

## Implementation Priority

| Priority | Component | Description |
|----------|-----------|-------------|
| 1 | Provider Setup | Configure AWS, Azure, GCP providers |
| 2 | Networking | Create VPC, subnets, security groups |
| 3 | Database | Set up PostgreSQL in each cloud |
| 4 | Cache | Configure Redis in each cloud |
| 5 | Kubernetes | Deploy EKS/AKS/GKE clusters |
| 6 | Container Registry | Set up image storage |
| 7 | Secrets | Integrate secret management |
| 8 | Load Balancer | Configure traffic routing |
| 9 | Monitoring | Set up cloud monitoring |
| 10 | CI/CD | Add Terraform workflows |

## Next Steps

1. **Review and approve this plan**
2. **Select primary cloud provider** (AWS recommended for initial implementation)
3. **Provide cloud credentials** for authentication
4. **Define environment requirements** (dev/staging/prod)
5. **Begin implementation** in Code mode

## Notes

- Terraform version: 1.6.0 or later
- All secrets managed via cloud-native secret managers
- State files stored remotely with encryption
- IaC validation in CI/CD pipeline
- Drift detection enabled
