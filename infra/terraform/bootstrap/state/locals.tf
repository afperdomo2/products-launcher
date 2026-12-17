locals {
  common_tags = {
    Project    = var.project_name
    ManagedBy  = "terraform"
    Owner      = var.owner
    Repository = var.repository
  }
}
