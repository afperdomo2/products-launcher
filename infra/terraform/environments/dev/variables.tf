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

variable "org_name" {
  description = "Nombre de la organización usado como prefijo de nombres de recursos."
  type        = string
  default     = "afperdomocorp"

  validation {
    condition     = can(regex("^[a-z0-9-]+$", var.org_name))
    error_message = "org_name solo puede contener minúsculas, números y guiones."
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

variable "allowed_origins" {
  description = "Orígenes del navegador permitidos por CORS para subir imágenes directamente a S3."
  type        = list(string)
  default     = ["http://localhost:3010"]

  validation {
    condition     = length(var.allowed_origins) > 0
    error_message = "allowed_origins debe contener al menos un origen."
  }
}
