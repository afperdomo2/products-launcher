variable "aws_region" {
  description = "Región AWS del proyecto. La cuenta solo permite recursos en us-east-2."
  type        = string
  default     = "us-east-2"

  validation {
    condition     = var.aws_region == "us-east-2"
    error_message = "aws_region debe ser us-east-2: la cuenta solo permite recursos en esa región."
  }
}

variable "aws_account_id" {
  description = "Cuenta AWS del proyecto."
  type        = string

  validation {
    condition     = can(regex("^[0-9]{12}$", var.aws_account_id))
    error_message = "aws_account_id debe ser un ID de cuenta de 12 dígitos."
  }
}

variable "state_bucket_name" {
  description = "Nombre global del bucket S3 dedicado al state remoto de Terraform."
  type        = string

  validation {
    condition     = can(regex("^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$", var.state_bucket_name))
    error_message = "state_bucket_name debe cumplir las reglas de nombres de bucket S3."
  }
}

variable "project_name" {
  description = "Nombre corto del proyecto para tags."
  type        = string
  default     = "products-launcher"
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
