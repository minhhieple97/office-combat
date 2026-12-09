import type { IStorageService } from '@/domain/ports/storage.service.port';

export class R2StorageService implements IStorageService {
  constructor(private readonly bucket: R2Bucket, private readonly publicBaseUrl?: string) {}

  async read(key: string): Promise<{ bytes: ArrayBuffer; contentType: string } | null> {
    const object = await this.bucket.get(key);
    if (!object) return null;
    return { bytes: await object.arrayBuffer(), contentType: object.httpMetadata?.contentType ?? 'application/octet-stream' };
  }

  async exists(key: string): Promise<boolean> {
    return (await this.bucket.head(key)) !== null;
  }

  async put(key: string, bytes: ArrayBuffer, contentType: string): Promise<void> {
    await this.bucket.put(key, bytes, { httpMetadata: { contentType } });
  }

  url(key: string): string {
    if (!this.publicBaseUrl) return `/media/voice?key=${encodeURIComponent(key)}`;
    const encoded = key.split('/').map((part) => encodeURIComponent(part)).join('/');
    return `${this.publicBaseUrl.replace(/\/+$/, '')}/${encoded}`;
  }
}
