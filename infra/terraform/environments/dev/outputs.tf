output "bucket_name" {
  description = "Nombre del bucket S3 de uploads de dev."
  value       = module.image_processing.bucket_name
}

output "bucket_arn" {
  description = "ARN del bucket S3 de uploads de dev."
  value       = module.image_processing.bucket_arn
}

output "bucket_url" {
  description = "URL HTTPS base del bucket S3 de uploads de dev."
  value       = module.image_processing.bucket_url
}
