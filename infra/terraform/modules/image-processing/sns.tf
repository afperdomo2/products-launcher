# Topic SNS de alarmas. Se crea solo si hay destinatarios configurados.
resource "aws_sns_topic" "alarms" {
  count = length(var.alarm_emails) > 0 ? 1 : 0

  name = "${var.project_name}-${var.environment}-alarms"
}

# Una suscripción por email; quedan PendingConfirmation hasta que cada
# destinatario confirme el correo enviado por AWS.
resource "aws_sns_topic_subscription" "alarms_email" {
  for_each = toset(var.alarm_emails)

  topic_arn = aws_sns_topic.alarms[0].arn
  protocol  = "email"
  endpoint  = each.value
}
