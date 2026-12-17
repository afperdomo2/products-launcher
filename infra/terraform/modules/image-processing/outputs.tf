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

output "lambda_function_arn" {
  description = "ARN de la Lambda de procesamiento de imágenes."
  value       = aws_lambda_function.image_processor.arn
}

output "lambda_function_name" {
  description = "Nombre de la Lambda de procesamiento de imágenes."
  value       = aws_lambda_function.image_processor.function_name
}

output "sqs_queue_url" {
  description = "URL de la cola SQS principal de procesamiento de imágenes."
  value       = aws_sqs_queue.image_processing.url
}

output "sqs_dlq_url" {
  description = "URL de la cola muerta (DLQ) para imágenes que fallaron el procesamiento."
  value       = aws_sqs_queue.image_processing_dlq.url
}

output "cloudwatch_log_group" {
  description = "Nombre del log group de CloudWatch de la Lambda."
  value       = aws_cloudwatch_log_group.lambda_logs.name
}

output "alarm_topic_arn" {
  description = "ARN del topic SNS de alarmas. Vacío si alarm_emails está vacío."
  value       = local.alarm_topic_arn
}
