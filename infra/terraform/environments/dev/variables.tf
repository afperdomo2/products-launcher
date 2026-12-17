variable "aws_region" {
  description = "Región AWS del entorno. La cuenta solo permite recursos en us-east-2."
  type        = string
  default     = "us-east-2"

  validation {
    condition     = var.aws_region == "us-east-2"
    error_message = "aws_region debe ser us-east-2: la cuenta solo permite recursos en esa región."
  }
}

variable "aws_account_id" {
  description = "Cuenta AWS donde se aplica el entorno."
  type        = string

  validation {
    condition     = can(regex("^[0-9]{12}$", var.aws_account_id))
    error_message = "aws_account_id debe ser un ID de cuenta de 12 dígitos."
  }
}

variable "project_name" {
  description = "Nombre corto del proyecto para tags y nombres de recursos."
  type        = string
  default     = "products-launcher"
}

variable "environment" {
  description = "Entorno desplegado (dev o prod)."
  type        = string
  default     = "dev"

  validation {
    condition     = contains(["dev", "prod"], var.environment)
    error_message = "environment debe ser dev o prod."
  }
}

variable "owner" {
  description = "Owner del proyecto para tags."
  type        = string
  default     = "afperdomo2"
}

variable "repository" {
  description = "Repositorio de origen para tags."
  type        = string
  default     = "afperdomo2/products-launcher"
}
