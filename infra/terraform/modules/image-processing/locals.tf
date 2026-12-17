locals {
  # Bucket único de uploads del entorno. Los avatares viven en users/* y las
  # fotos de productos se agregarán en products/* sin recrear el bucket.
  bucket_name = "${var.org_name}-${var.project_name}-${var.environment}-uploads"
}
