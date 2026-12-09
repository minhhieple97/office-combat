export interface IStorageService {
  read(key: string): Promise<{ bytes: ArrayBuffer; contentType: string } | null>;
  exists(key: string): Promise<boolean>;
  put(key: string, bytes: ArrayBuffer, contentType: string): Promise<void>;
  url(key: string): string;
}
