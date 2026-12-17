import {
  S3Client,
  GetObjectCommand,
  PutObjectCommand,
} from "@aws-sdk/client-s3";
import sharp from "sharp";

const s3 = new S3Client();
const { API_URL, API_KEY, WEBP_QUALITY = "80" } = process.env;
const WEBP_QUALITY_INT = Number.parseInt(WEBP_QUALITY, 10) || 80;
const AVATAR_SIZE = 256;

// Originales de avatar: users/{userId}/img-{imageId}-original.{ext}
const AVATAR_ORIGINAL_KEY_REGEX =
  /^users\/([^/]+)\/img-([^/]+)-original\.(png|jpe?g|webp)$/i;

export const handler = async (event) => {
  let successCount = 0;
  let errorCount = 0;

  for (const record of event.Records) {
    try {
      const s3Event = parseAndValidateSqsMessage(record.body);
      if (!s3Event) {
        console.warn("⚠️ Mensaje SQS inválido, omitiendo");
        continue;
      }

      const rawKey = s3Event.Records[0].s3.object.key;
      const originalKey = decodeURIComponent(rawKey.replace(/\+/g, " "));
      const bucket = s3Event.Records[0].s3.bucket.name;

      const match = originalKey.match(AVATAR_ORIGINAL_KEY_REGEX);
      if (!match) {
        console.warn(`⚠️ Archivo no coincide con el patrón de avatar: ${originalKey}`);
        continue;
      }

      const [, userId, imageId] = match;
      console.log(`🖼️ Procesando avatar: imageId=${imageId}, originalKey=${originalKey}`);

      // 1. Descargar la imagen original desde S3
      let inputBuffer;
      try {
        const response = await s3.send(
          new GetObjectCommand({ Bucket: bucket, Key: originalKey }),
        );
        const chunks = [];
        for await (const chunk of response.Body) chunks.push(chunk);
        inputBuffer = Buffer.concat(chunks);
      } catch (s3Error) {
        throw {
          type: "S3FetchError",
          message: `❌ Error descargando de S3: ${s3Error.message}`,
          originalKey,
        };
      }

      // 2. Generar avatar WebP liviano 256x256 (respeta orientación EXIF)
      let avatarBuffer;
      try {
        avatarBuffer = await sharp(inputBuffer)
          .rotate()
          .resize({ width: AVATAR_SIZE, height: AVATAR_SIZE, fit: "cover" })
          .webp({ quality: WEBP_QUALITY_INT })
          .toBuffer();
      } catch (sharpError) {
        throw {
          type: "SharpProcessingError",
          message: `❌ Error procesando con Sharp: ${sharpError.message}`,
          originalKey,
        };
      }

      // 3. Subir la versión liviana al mismo bucket
      const avatarKey = `users/${userId}/img-${imageId}-avatar.webp`;
      try {
        await s3.send(
          new PutObjectCommand({
            Bucket: bucket,
            Key: avatarKey,
            Body: avatarBuffer,
            ContentType: "image/webp",
            CacheControl: "public, max-age=31536000, immutable",
          }),
        );
      } catch (s3UploadError) {
        throw {
          type: "S3PutError",
          message: `❌ Error subiendo avatar a S3: ${s3UploadError.message}`,
          avatarKey,
        };
      }

      // 4. Notificar al backend para que marque el avatar como READY
      try {
        await notifyBackend(imageId, avatarKey);
      } catch (backendError) {
        throw {
          type: "BackendNotificationError",
          message: `❌ ${backendError.message}`,
          imageId,
        };
      }

      console.log(`✅ [IMAGE_PROCESSED] imageId=${imageId} key=${avatarKey}`);
      successCount++;
    } catch (error) {
      errorCount++;
      const errorType = error.type || "UnknownError";
      const errorMsg = error.message || JSON.stringify(error);
      console.error(`❌ [ERROR] [${errorType}] ${errorMsg}`);

      // Re-lanzar para que SQS reintente y eventualmente mueva el mensaje a la DLQ
      throw error;
    }
  }

  return { statusCode: 200, processed: successCount, failed: errorCount };
};

/**
 * Valida y parsea el body del mensaje SQS que contiene un evento S3.
 * @param {string} body
 * @returns {Object|null}
 */
function parseAndValidateSqsMessage(body) {
  try {
    const s3Event = JSON.parse(body);
    if (!s3Event.Records || !Array.isArray(s3Event.Records) || s3Event.Records.length === 0) {
      console.warn("⚠️ SQS Records es vacío o no existe");
      return null;
    }

    const record = s3Event.Records[0];
    if (!record.s3 || !record.s3.bucket || !record.s3.object) {
      console.warn("⚠️ SQS estructura S3 inválida");
      return null;
    }

    return s3Event;
  } catch (parseError) {
    console.error(`❌ [ERROR] Error parseando SQS message: ${parseError.message}`);
    return null;
  }
}

/**
 * Notifica al backend que el avatar terminó de procesarse.
 * @param {string} imageId - UUID del avatar (generado por el backend)
 * @param {string} avatarKey - Key del WebP generado en S3
 */
async function notifyBackend(imageId, avatarKey) {
  if (!API_URL) {
    throw new Error("API_URL no está configurada");
  }

  const url = `${API_URL.replace(/\/$/, "")}/api/internal/avatars/${encodeURIComponent(imageId)}/processed`;
  const response = await fetch(url, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      "X-Internal-Api-Key": API_KEY ?? "",
    },
    body: JSON.stringify({ avatarKey }),
  });

  if (!response.ok) {
    const responseText = await response.text();
    throw new Error(
      `Backend respondió con status ${response.status}: ${responseText}`,
    );
  }
}
