# Instala dependencias de Node.js para el runtime de Lambda (Linux ARM64) antes
# de empaquetar. Se repite solo si cambian package.json o package-lock.json.
resource "null_resource" "install_lambda_deps" {
  triggers = {
    package_json = filemd5("${path.module}/lambda/package.json")
    package_lock = filemd5("${path.module}/lambda/package-lock.json")
  }

  provisioner "local-exec" {
    command     = "npm install --os=linux --cpu=arm64 --libc=glibc --omit=dev"
    working_dir = "${path.module}/lambda"
  }
}

# Empaquetado automático del código y sus dependencias.
data "archive_file" "lambda_zip" {
  type        = "zip"
  source_dir  = "${path.module}/lambda"
  output_path = "${path.module}/lambda_function_payload.zip"

  depends_on = [null_resource.install_lambda_deps]
}

resource "aws_lambda_function" "image_processor" {
  filename         = data.archive_file.lambda_zip.output_path
  function_name    = local.lambda_function_name
  role             = aws_iam_role.image_lambda_role.arn
  handler          = "index.handler"
  runtime          = "nodejs22.x"
  architectures    = ["arm64"]
  timeout          = 60
  memory_size      = 1024
  source_code_hash = data.archive_file.lambda_zip.output_base64sha256

  environment {
    variables = {
      API_URL      = trimsuffix(var.backend_api_url, "/")
      API_KEY      = var.internal_api_key
      S3_BUCKET    = aws_s3_bucket.uploads.id
      NODE_ENV     = var.environment
      WEBP_QUALITY = tostring(var.webp_quality)
    }
  }

  depends_on = [
    aws_cloudwatch_log_group.lambda_logs,
    aws_iam_role_policy.lambda_permissions,
  ]
}

# Cada mensaje de SQS invoca la Lambda de a uno; si falla, SQS reintenta y
# después de 3 recepciones lo mueve a la DLQ.
resource "aws_lambda_event_source_mapping" "sqs_trigger" {
  event_source_arn = aws_sqs_queue.image_processing.arn
  function_name    = aws_lambda_function.image_processor.arn
  batch_size       = 1

  depends_on = [aws_iam_role_policy.lambda_permissions]
}
