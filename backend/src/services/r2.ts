import { AwsClient } from "aws4fetch";

function encodeObjectKey(key: string): string {
  return key.split("/").map(encodeURIComponent).join("/");
}

export async function putPrivateObject(
  bucket: R2Bucket,
  key: string,
  body: ArrayBuffer | ReadableStream,
  contentType: string
): Promise<R2Object | null> {
  return bucket.put(key, body, {
    httpMetadata: { contentType },
  });
}

export async function getPrivateObject(
  bucket: R2Bucket,
  key: string
): Promise<R2ObjectBody | null> {
  return bucket.get(key);
}

interface PresignParams {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucketName: string;
  key: string;
  expiresInSeconds?: number;
}

export async function createSignedGetUrl(
  params: PresignParams
): Promise<string> {
  const client = new AwsClient({
    accessKeyId: params.accessKeyId,
    secretAccessKey: params.secretAccessKey,
    service: "s3",
    region: "auto",
  });

  const expires = params.expiresInSeconds ?? 300;
  const endpoint = `https://${params.accountId}.r2.cloudflarestorage.com/${params.bucketName}/${encodeObjectKey(params.key)}?X-Amz-Expires=${expires}`;
  const signed = await client.sign(new Request(endpoint, { method: "GET" }), {
    aws: { signQuery: true },
  });
  return signed.url.toString();
}

export async function createSignedPutUrl(
  params: PresignParams & { contentType: string }
): Promise<string> {
  const client = new AwsClient({
    accessKeyId: params.accessKeyId,
    secretAccessKey: params.secretAccessKey,
    service: "s3",
    region: "auto",
  });

  const expires = params.expiresInSeconds ?? 300;
  const endpoint = `https://${params.accountId}.r2.cloudflarestorage.com/${params.bucketName}/${encodeObjectKey(params.key)}?X-Amz-Expires=${expires}`;
  // Client must send the exact same Content-Type header when uploading
  const signed = await client.sign(
    new Request(endpoint, {
      method: "PUT",
      headers: { "Content-Type": params.contentType },
    }),
    { aws: { signQuery: true, allHeaders: true } }
  );
  return signed.url.toString();
}