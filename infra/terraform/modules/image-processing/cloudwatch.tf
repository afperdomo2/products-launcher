resource "aws_cloudwatch_log_group" "lambda_logs" {
  name              = "/aws/lambda/${local.lambda_function_name}"
  retention_in_days = var.log_retention_days
}

# Métrica de imágenes procesadas exitosamente.
resource "aws_cloudwatch_log_metric_filter" "image_processing_success" {
  name           = "${var.project_name}-${var.environment}-image-processing-success"
  log_group_name = aws_cloudwatch_log_group.lambda_logs.name
  pattern        = "IMAGE_PROCESSED"

  metric_transformation {
    name      = "ImageProcessingSuccess"
    namespace = "ProductsLauncher/ImageProcessing"
    value     = "1"
  }
}

# Métrica de errores de procesamiento (incluye fallos de callback a backend).
resource "aws_cloudwatch_log_metric_filter" "image_processing_error" {
  name           = "${var.project_name}-${var.environment}-image-processing-error"
  log_group_name = aws_cloudwatch_log_group.lambda_logs.name
  pattern        = "ERROR"

  metric_transformation {
    name      = "ImageProcessingError"
    namespace = "ProductsLauncher/ImageProcessing"
    value     = "1"
  }
}
