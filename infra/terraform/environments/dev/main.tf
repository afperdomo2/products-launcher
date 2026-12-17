# Entorno dev de Products Launcher.
#
# Fase 2: bucket S3 de uploads (avatares en users/*). SQS + Lambda se agregan
# en las fases siguientes dentro del mismo módulo compartido.

module "image_processing" {
  source = "../../modules/image-processing"

  org_name        = var.org_name
  project_name    = var.project_name
  environment     = var.environment
  allowed_origins = var.allowed_origins
  force_destroy   = true
}
