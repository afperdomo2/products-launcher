variable "org_name" {
  description = "Nombre de la organización usado como prefijo del bucket."
  type        = string

  validation {
    condition     = can(regex("^[a-z0-9-]+$", var.org_name))
    error_message = "org_name solo puede contener minúsculas, números y guiones."
  }
}

variable "project_name" {
  description = "Nombre del proyecto usado como prefijo del bucket."
  type        = string

  validation {
    condition     = can(regex("^[a-z0-9-]+$", var.project_name))
    error_message = "project_name solo puede contener minúsculas, números y guiones."
  }
}

variable "environment" {
  description = "Entorno de despliegue (dev o prod)."
  type        = string

  validation {
    condition     = contains(["dev", "prod"], var.environment)
    error_message = "environment debe ser dev o prod."
  }
}

variable "allowed_origins" {
  description = "Orígenes del navegador permitidos por CORS para subir directamente a S3."
  type        = list(string)

  validation {
    condition     = length(var.allowed_origins) > 0
    error_message = "allowed_origins debe contener al menos un origen."
  }
}

variable "force_destroy" {
  description = "Permite destruir el bucket aunque contenga objetos. Usar solo en entornos no productivos."
  type        = bool
  default     = false
}
