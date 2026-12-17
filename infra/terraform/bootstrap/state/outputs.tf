output "state_bucket_name" {
  description = "Nombre del bucket S3 usado para el state remoto de Terraform."
  value       = aws_s3_bucket.state.bucket
}

output "state_bucket_arn" {
  description = "ARN del bucket S3 usado para el state remoto de Terraform."
  value       = aws_s3_bucket.state.arn
}

output "aws_region" {
  description = "Región AWS del bucket de state."
  value       = var.aws_region
}
