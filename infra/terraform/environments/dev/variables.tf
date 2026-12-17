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

variable "backend_api_url" {
  description = "URL base pública del gateway local a la que la Lambda envía el callback (sin /api). En dev es la URL del túnel."
  type        = string

  validation {
    condition     = startswith(var.backend_api_url, "http://") || startswith(var.backend_api_url, "https://")
    error_message = "backend_api_url debe iniciar con http:// o https://."
  }
}

variable "internal_api_key" {
  description = "Clave secreta para que la Lambda se autentique con el gateway mediante X-Internal-Api-Key."
  type        = string
  sensitive   = true

  validation {
    condition     = length(var.internal_api_key) > 0
    error_message = "internal_api_key no puede estar vacía."
  }
}

variable "webp_quality" {
  description = "Calidad de compresión WebP de los avatares (1-100)."
  type        = number
  default     = 80

  validation {
    condition     = var.webp_quality >= 1 && var.webp_quality <= 100
    error_message = "webp_quality debe estar entre 1 y 100."
  }
}

variable "alarm_emails" {
  description = "Emails que reciben las alarmas de dev. Lista vacía = no se crea topic SNS."
  type        = list(string)
  default     = []

  validation {
    condition = alltrue([
      for email in var.alarm_emails : can(regex("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$", email))
    ])
    error_message = "Cada elemento de alarm_emails debe ser una dirección de email válida."
  }
}

variable "log_retention_days" {
  description = "Días de retención de los logs de CloudWatch de la Lambda."
  type        = number
  default     = 14

  validation {
    condition     = var.log_retention_days >= 1 && var.log_retention_days <= 3653
    error_message = "log_retention_days debe estar entre 1 y 3653."
  }
}
