output "bucket_name" {
  description = "Nombre del bucket S3 de uploads del entorno."
  value       = aws_s3_bucket.uploads.bucket
}

output "bucket_arn" {
  description = "ARN del bucket S3 de uploads del entorno."
  value       = aws_s3_bucket.uploads.arn
}

output "bucket_url" {
  description = "URL HTTPS base del bucket S3 de uploads."
  value       = "https://${aws_s3_bucket.uploads.bucket_regional_domain_name}"
}
