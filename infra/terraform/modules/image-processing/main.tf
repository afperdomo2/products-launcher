# Módulo image-processing.
#
# Recursos agrupados por dominio:
#   s3.tf          bucket, CORS, policy, ownership, cifrado y notificación a SQS
#   sqs.tf         cola principal, DLQ y policy que permite a S3 publicar
#   iam.tf         rol de ejecución de la Lambda y su policy
#   lambda.tf      instalación de dependencias, empaquetado, función y trigger SQS
#   cloudwatch.tf  log group y metric filters de éxito/error
#   sns.tf         topic de alarmas y suscripciones por email
#   alarms.tf      alarmas de DLQ, errores, duración y backlog
