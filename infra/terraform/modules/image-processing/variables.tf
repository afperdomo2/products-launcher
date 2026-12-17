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

variable "backend_api_url" {
  description = "URL base pública del backend/gateway a la que la Lambda envía el callback (sin /api). En dev es la URL del túnel."
  type        = string

  validation {
    condition     = startswith(var.backend_api_url, "http://") || startswith(var.backend_api_url, "https://")
    error_message = "backend_api_url debe iniciar con http:// o https://."
  }
}

variable "internal_api_key" {
  description = "Clave secreta para que la Lambda se autentique con el backend mediante X-Internal-Api-Key."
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

variable "sqs_visibility_timeout_seconds" {
  description = "Timeout de visibilidad de la cola SQS principal en segundos. Conviene que sea mayor al timeout de la Lambda (60 s); en dev un valor corto acelera reintentos y DLQ."
  type        = number
  default     = 360

  validation {
    condition     = var.sqs_visibility_timeout_seconds >= 0 && var.sqs_visibility_timeout_seconds <= 43200
    error_message = "sqs_visibility_timeout_seconds debe estar entre 0 y 43200."
  }
}

variable "force_destroy" {
  description = "Permite destruir el bucket aunque contenga objetos. Usar solo en entornos no productivos."
  type        = bool
  default     = false
}

variable "alarm_emails" {
  description = "Emails que reciben las alarmas. Lista vacía = no se crea el topic SNS ni suscriptores."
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

variable "alarm_dlq_threshold" {
  description = "Mensajes visibles en la DLQ que disparan la alarma (>=)."
  type        = number
  default     = 1

  validation {
    condition     = var.alarm_dlq_threshold >= 0
    error_message = "alarm_dlq_threshold no puede ser negativo."
  }
}

variable "alarm_errors_threshold" {
  description = "Errores de la Lambda en 5 minutos que disparan la alarma (>=)."
  type        = number
  default     = 1

  validation {
    condition     = var.alarm_errors_threshold >= 0
    error_message = "alarm_errors_threshold no puede ser negativo."
  }
}

variable "alarm_duration_threshold_ms" {
  description = "p95 de duración de la Lambda (ms) que dispara la alarma. Con timeout de 60 s, 45 s deja 15 s de margen."
  type        = number
  default     = 45000

  validation {
    condition     = var.alarm_duration_threshold_ms > 0 && var.alarm_duration_threshold_ms <= 900000
    error_message = "alarm_duration_threshold_ms debe estar entre 1 y 900000."
  }
}

variable "alarm_backlog_threshold" {
  description = "Mensajes visibles en la cola principal que disparan la alarma de backlog (>=)."
  type        = number
  default     = 1

  validation {
    condition     = var.alarm_backlog_threshold >= 0
    error_message = "alarm_backlog_threshold no puede ser negativo."
  }
}
