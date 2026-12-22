import { createClient } from "@supabase/supabase-js";

const BUCKET_NAME = "certificates";

function getSupabaseAdmin() {
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    return null;
  }
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function uploadCertificateAsset({
  key,
  bytes,
  contentType,
}: {
  key: string;
  bytes: Buffer;
  contentType: "application/pdf" | "image/png";
}): Promise<string | null> {
  const client = getSupabaseAdmin();
  if (!client) return null;

  const { error } = await client.storage.from(BUCKET_NAME).upload(key, bytes, {
    contentType,
    upsert: true,
    cacheControl: "31536000",
  });

  if (error) {
    console.error("[SUPABASE STORAGE UPLOAD ERROR]", key, error.message);
    return null;
  }

  return key;
}

export async function createCertificateSignedUrl(
  key: string,
  expiresInSeconds = 120,
  downloadFilename?: string
): Promise<string | null> {
  const client = getSupabaseAdmin();
  if (!client) return null;

  const { data, error } = await client.storage
    .from(BUCKET_NAME)
    .createSignedUrl(key, expiresInSeconds, {
      download: downloadFilename,
    });

  if (error || !data?.signedUrl) {
    console.error("[SUPABASE SIGNED URL ERROR]", key, error?.message);
    return null;
  }

  return data.signedUrl;
}

export async function downloadCertificateAsset(key: string): Promise<Buffer | null> {
  const client = getSupabaseAdmin();
  if (!client) return null;

  const { data, error } = await client.storage.from(BUCKET_NAME).download(key);
  if (error || !data) {
    return null;
  }
  const ab = await data.arrayBuffer();
  return Buffer.from(ab);
}
