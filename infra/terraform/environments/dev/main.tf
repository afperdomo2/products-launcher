# Entorno dev de Products Launcher.
#
# Fase 3: bucket S3 de uploads + SQS/DLQ + Lambda que convierte originales de
# users/* en WebP liviano y notifica al backend por callback.

module "image_processing" {
  source = "../../modules/image-processing"

  org_name           = var.org_name
  project_name       = var.project_name
  environment        = var.environment
  allowed_origins    = var.allowed_origins
  force_destroy      = true
  backend_api_url    = var.backend_api_url
  internal_api_key   = var.internal_api_key
  webp_quality       = var.webp_quality
  alarm_emails       = var.alarm_emails
  log_retention_days = var.log_retention_days

  # En dev conviene reintentar rápido cuando el túnel se restaura; en prod
  # se mantiene el default 360 s (6x timeout de 60 s de la Lambda).
  sqs_visibility_timeout_seconds = 90
}
