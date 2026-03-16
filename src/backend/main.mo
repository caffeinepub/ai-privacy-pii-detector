import Time "mo:core/Time";
import Iter "mo:core/Iter";
import List "mo:core/List";
import Array "mo:core/Array";
import Text "mo:core/Text";
import Order "mo:core/Order";
import Map "mo:core/Map";

import Principal "mo:core/Principal";

import Storage "blob-storage/Storage";
import MixinStorage "blob-storage/Mixin";

actor {
  include MixinStorage();

  // Type Definitions
  type UserId = Principal;
  type MediaType = Text; // e.g., "image", "video", "audio", etc.

  type MediaItem = {
    id : Nat;
    title : Text;
    description : Text;
    url : Storage.ExternalBlob;
    mediaType : MediaType;
    uploadedBy : UserId;
    timestamp : Int;
    tags : [Text];
    views : Nat;
  };

  type Playlist = {
    id : Nat;
    title : Text;
    description : Text;
    createdBy : UserId;
    mediaItems : [Nat]; // List of MediaItem IDs
    timestamp : Int;
    isPublic : Bool;
  };

  module MediaItem {
    public func compareByTimestamp(a : MediaItem, b : MediaItem) : Order.Order {
      Int.compare(b.timestamp, a.timestamp);
    };

    public func compareByViews(a : MediaItem, b : MediaItem) : Order.Order {
      Nat.compare(b.views, a.views);
    };
  };

  module Playlist {
    public func compareByTimestamp(a : Playlist, b : Playlist) : Order.Order {
      Int.compare(b.timestamp, a.timestamp);
    };
  };

  // Storage
  let mediaItems = Map.empty<Nat, MediaItem>();
  let playlists = Map.empty<Nat, Playlist>();

  var nextMediaId = 0;
  var nextPlaylistId = 0;

  // Media Management
  public shared ({ caller }) func uploadMedia(title : Text, description : Text, url : Storage.ExternalBlob, mediaType : MediaType, tags : [Text]) : async Nat {
    let mediaItem : MediaItem = {
      id = nextMediaId;
      title;
      description;
      url;
      mediaType;
      uploadedBy = caller;
      timestamp = Time.now();
      tags;
      views = 0;
    };

    mediaItems.add(nextMediaId, mediaItem);
    nextMediaId += 1;
    nextMediaId - 1;
  };

  public query ({ caller }) func getMedia(id : Nat) : async ?MediaItem {
    mediaItems.get(id);
  };

  public query ({ caller }) func getAllMedia() : async [MediaItem] {
    mediaItems.values().toArray().sort(MediaItem.compareByTimestamp);
  };

  public query ({ caller }) func searchMediaByTag(tag : Text) : async [MediaItem] {
    let filteredIter = mediaItems.values().filter(
      func(item) {
        item.tags.find(func(t) { t == tag }) != null;
      }
    );
    filteredIter.toArray();
  };

  public shared ({ caller }) func incrementViewCount(mediaId : Nat) : async () {
    switch (mediaItems.get(mediaId)) {
      case (null) { () };
      case (?media) {
        let updatedMedia = {
          media with
          views = media.views + 1;
        };
        mediaItems.add(mediaId, updatedMedia);
      };
    };
  };

  // Playlist Management
  public shared ({ caller }) func createPlaylist(title : Text, description : Text, isPublic : Bool) : async Nat {
    let playlist : Playlist = {
      id = nextPlaylistId;
      title;
      description;
      createdBy = caller;
      mediaItems = [];
      timestamp = Time.now();
      isPublic;
    };

    playlists.add(nextPlaylistId, playlist);
    nextPlaylistId += 1;
    nextPlaylistId - 1;
  };

  public shared ({ caller }) func addMediaToPlaylist(playlistId : Nat, mediaId : Nat) : async Bool {
    switch (playlists.get(playlistId)) {
      case (null) { false };
      case (?playlist) {
        if (playlist.createdBy != caller) {
          return false;
        };

        let updatedMediaItems = playlist.mediaItems.concat([mediaId]);
        let updatedPlaylist = {
          playlist with
          mediaItems = updatedMediaItems;
        };
        playlists.add(playlistId, updatedPlaylist);
        true;
      };
    };
  };

  public query ({ caller }) func getPlaylist(playlistId : Nat) : async ?Playlist {
    playlists.get(playlistId);
  };

  public query ({ caller }) func getAllPublicPlaylists() : async [Playlist] {
    let filteredIter = playlists.values().filter(
      func(pl) { pl.isPublic }
    );
    filteredIter.toArray();
  };
};
