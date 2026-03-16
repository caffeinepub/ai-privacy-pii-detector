import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export class ExternalBlob {
    getBytes(): Promise<Uint8Array<ArrayBuffer>>;
    getDirectURL(): string;
    static fromURL(url: string): ExternalBlob;
    static fromBytes(blob: Uint8Array<ArrayBuffer>): ExternalBlob;
    withUploadProgress(onProgress: (percentage: number) => void): ExternalBlob;
}
export type UserId = Principal;
export interface Playlist {
    id: bigint;
    title: string;
    createdBy: UserId;
    description: string;
    mediaItems: Array<bigint>;
    timestamp: bigint;
    isPublic: boolean;
}
export type MediaType = string;
export interface MediaItem {
    id: bigint;
    url: ExternalBlob;
    title: string;
    views: bigint;
    tags: Array<string>;
    description: string;
    timestamp: bigint;
    mediaType: MediaType;
    uploadedBy: UserId;
}
export interface backendInterface {
    addMediaToPlaylist(playlistId: bigint, mediaId: bigint): Promise<boolean>;
    createPlaylist(title: string, description: string, isPublic: boolean): Promise<bigint>;
    getAllMedia(): Promise<Array<MediaItem>>;
    getAllPublicPlaylists(): Promise<Array<Playlist>>;
    getMedia(id: bigint): Promise<MediaItem | null>;
    getPlaylist(playlistId: bigint): Promise<Playlist | null>;
    incrementViewCount(mediaId: bigint): Promise<void>;
    searchMediaByTag(tag: string): Promise<Array<MediaItem>>;
    uploadMedia(title: string, description: string, url: ExternalBlob, mediaType: MediaType, tags: Array<string>): Promise<bigint>;
}
