# Cola de mensajes fallidos para auditoría de imágenes que no se pudieron procesar.
resource "aws_sqs_queue" "image_processing_dlq" {
  name                      = local.image_dlq_name
  message_retention_seconds = 1209600 # 14 días
}

# Cola principal: recibe los eventos ObjectCreated de originales subidos a users/*.
resource "aws_sqs_queue" "image_processing" {
  name                       = local.image_queue_name
  message_retention_seconds  = 86400 # 1 día
  receive_wait_time_seconds  = 10    # long polling para reducir costos
  visibility_timeout_seconds = 360   # 6x timeout de la Lambda (60 s)

  redrive_policy = jsonencode({
    deadLetterTargetArn = aws_sqs_queue.image_processing_dlq.arn
    maxReceiveCount     = 3 # reintentos antes de ir a la DLQ
  })
}

# Permite que solo el bucket de uploads de este entorno publique eventos en la cola.
resource "aws_sqs_queue_policy" "allow_s3_events" {
  queue_url = aws_sqs_queue.image_processing.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Sid       = "AllowS3UploadEvents"
      Effect    = "Allow"
      Principal = { Service = "s3.amazonaws.com" }
      Action    = "sqs:SendMessage"
      Resource  = aws_sqs_queue.image_processing.arn
      Condition = {
        ArnLike = { "aws:SourceArn" = aws_s3_bucket.uploads.arn }
      }
    }]
  })
}
