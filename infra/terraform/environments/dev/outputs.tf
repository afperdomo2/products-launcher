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

output "lambda_function_arn" {
  description = "ARN de la Lambda de procesamiento de imágenes de dev."
  value       = module.image_processing.lambda_function_arn
}

output "lambda_function_name" {
  description = "Nombre de la Lambda de procesamiento de imágenes de dev."
  value       = module.image_processing.lambda_function_name
}

output "sqs_queue_url" {
  description = "URL de la cola SQS principal de procesamiento de imágenes de dev."
  value       = module.image_processing.sqs_queue_url
}

output "sqs_dlq_url" {
  description = "URL de la cola muerta (DLQ) de procesamiento de imágenes de dev."
  value       = module.image_processing.sqs_dlq_url
}

output "cloudwatch_log_group" {
  description = "Nombre del log group de CloudWatch de la Lambda de dev."
  value       = module.image_processing.cloudwatch_log_group
}

output "alarm_topic_arn" {
  description = "ARN del topic SNS de alarmas de dev (vacío si alarm_emails está vacío)."
  value       = module.image_processing.alarm_topic_arn
}
