locals {
  # Bucket único de uploads del entorno. Los avatares viven en users/* y las
  # fotos de productos se agregarán en products/* sin recrear el bucket.
  bucket_name = "${var.org_name}-${var.project_name}-${var.environment}-uploads"

  # Nombres de recursos del procesamiento de imágenes.
  queue_name_prefix    = "${var.org_name}-${var.project_name}-${var.environment}"
  image_queue_name     = "${local.queue_name_prefix}-image-processing-queue"
  image_dlq_name       = "${local.queue_name_prefix}-image-processing-dlq"
  lambda_function_name = "${var.project_name}-${var.environment}-image-processor"

  # Topic de alarmas del entorno. Sin destinatarios las alarmas existen pero no notifican.
  alarm_topic_arn = try(aws_sns_topic.alarms[0].arn, "")
  alarm_actions   = local.alarm_topic_arn != "" ? [local.alarm_topic_arn] : []
}
