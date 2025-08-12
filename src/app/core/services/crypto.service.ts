import { Injectable } from "@angular/core";
import { openDB, DBSchema, IDBPDatabase } from "idb";

interface CryptoDB extends DBSchema {
  keys: { key: string; value: any };
}

@Injectable({ providedIn: "root" })
export class CryptoService {
  private dbPromise: Promise<IDBPDatabase<CryptoDB>>;
  constructor() {
    this.dbPromise = openDB<CryptoDB>("crypto-store", 1, {
      upgrade(db) {
        db.createObjectStore("keys");
      },
    });
  }

  private arrayBufferToBase64(buf: ArrayBuffer): string {
    const bytes = new Uint8Array(buf);
    let binary = "";
    for (let i = 0; i < bytes.byteLength; i++)
      binary += String.fromCharCode(bytes[i]);
    return btoa(binary);
  }
  private base64ToArrayBuffer(b64: string): ArrayBuffer {
    const binary = atob(b64);
    const len = binary.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) bytes[i] = binary.charCodeAt(i);
    return bytes.buffer;
  }
  private base64UrlEncode(buf: ArrayBuffer) {
    const b64 = this.arrayBufferToBase64(buf);
    return b64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  async generateEcdsaKeyPair() {
    return crypto.subtle.generateKey(
      { name: "ECDSA", namedCurve: "P-256" },
      true,
      ["sign", "verify"]
    );
  }
  async exportPublicJwk(key: CryptoKey) {
    return crypto.subtle.exportKey("jwk", key);
  }
  async exportPrivateJwk(key: CryptoKey) {
    return crypto.subtle.exportKey("jwk", key);
  }
  async importPrivateJwk(jwk: JsonWebKey) {
    return crypto.subtle.importKey(
      "jwk",
      jwk,
      { name: "ECDSA", namedCurve: "P-256" },
      true,
      ["sign"]
    );
  }
  async importPublicJwk(jwk: JsonWebKey) {
    return crypto.subtle.importKey(
      "jwk",
      jwk,
      { name: "ECDSA", namedCurve: "P-256" },
      true,
      ["verify"]
    );
  }
  async signWithEcdsa(privateKey: CryptoKey, data: Uint8Array) {
    return crypto.subtle.sign(
      { name: "ECDSA", hash: "SHA-256" },
      privateKey,
      data
    );
  }

  derToJose(signature: ArrayBuffer, keyLen = 32) {
    const sig = new Uint8Array(signature);
    let offset = 0;
    if (sig[offset++] !== 0x30) throw new Error("Expected ASN.1 sequence");
    let seqLen = sig[offset++];
    if (seqLen & 0x80) {
      const n = seqLen & 0x7f;
      seqLen = 0;
      for (let i = 0; i < n; i++) seqLen = (seqLen << 8) + sig[offset++];
    }
    if (sig[offset++] !== 0x02) throw new Error("Expected integer for r");
    let rLen = sig[offset++];
    while (sig[offset] === 0x00 && rLen > 0) {
      offset++;
      rLen--;
    }
    const r = sig.slice(offset, offset + rLen);
    offset += rLen;
    if (sig[offset++] !== 0x02) throw new Error("Expected integer for s");
    let sLen = sig[offset++];
    while (sig[offset] === 0x00 && sLen > 0) {
      offset++;
      sLen--;
    }
    const s = sig.slice(offset, offset + sLen);
    const rPadded = new Uint8Array(keyLen);
    rPadded.set(r, keyLen - r.length);
    const sPadded = new Uint8Array(keyLen);
    sPadded.set(s, keyLen - s.length);
    const out = new Uint8Array(keyLen * 2);
    out.set(rPadded, 0);
    out.set(sPadded, keyLen);
    return out.buffer;
  }

  async storeKey(name: string, jwk: JsonWebKey) {
    const db = await this.dbPromise;
    await db.put("keys", jwk, name);
  }
  async getStoredKey(name: string) {
    const db = await this.dbPromise;
    return db.get("keys", name);
  }

  async ensureEcdsaKeyPairStored() {
    const existing = await this.getStoredKey("dpop-private");
    if (existing) {
      const privateJwk = existing;
      const publicJwk = await this.getStoredKey("dpop-public");
      const privateKey = await this.importPrivateJwk(privateJwk);
      const publicKey = await this.importPublicJwk(publicJwk);
      return { privateKey, publicKey, publicJwk };
    }
    const kp = await this.generateEcdsaKeyPair();
    const publicJwk = await this.exportPublicJwk(kp.publicKey);
    const privateJwk = await this.exportPrivateJwk(kp.privateKey);
    await this.storeKey("dpop-private", privateJwk);
    await this.storeKey("dpop-public", publicJwk);
    const privateKey = await this.importPrivateJwk(privateJwk);
    const publicKey = await this.importPublicJwk(publicJwk);
    return { privateKey, publicKey, publicJwk };
  }

  async generatePkceVerifier() {
    const array = new Uint8Array(48);
    crypto.getRandomValues(array);
    return this.base64UrlEncode(array.buffer).slice(0, 128).replace(/=/g, "");
  }
  async pkceChallengeFromVerifier(verifier: string) {
    const data = new TextEncoder().encode(verifier);
    const digest = await crypto.subtle.digest("SHA-256", data);
    return this.base64UrlEncode(digest);
  }

  async generateAesKey() {
    return crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, true, [
      "encrypt",
      "decrypt",
    ]);
  }
  async exportAesKeyRaw(key: CryptoKey) {
    const raw = await crypto.subtle.exportKey("raw", key);
    return this.arrayBufferToBase64(raw);
  }
  async importAesKeyRaw(base64: string) {
    const raw = this.base64ToArrayBuffer(base64);
    return crypto.subtle.importKey(
      "raw",
      raw,
      { name: "AES-GCM", length: 256 },
      true,
      ["encrypt", "decrypt"]
    );
  }
  async encryptAesGcm(data: ArrayBuffer, key: CryptoKey) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const cipher = await crypto.subtle.encrypt(
      { name: "AES-GCM", iv },
      key,
      data
    );
    return {
      cipher: this.arrayBufferToBase64(cipher),
      iv: this.arrayBufferToBase64(iv.buffer),
    };
  }
  async decryptAesGcm(cipherBase64: string, ivBase64: string, key: CryptoKey) {
    const cipher = this.base64ToArrayBuffer(cipherBase64);
    const iv = new Uint8Array(this.base64ToArrayBuffer(ivBase64));
    const plain = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv },
      key,
      cipher
    );
    return plain;
  }
}
