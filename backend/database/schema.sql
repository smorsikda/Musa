-- Musa learning app database. Passwords are scrypt hashes; sessions store token hashes only.
create extension if not exists pgcrypto;

create table if not exists profiles (
  id uuid primary key default gen_random_uuid(),
  username text unique not null,
  display_name text not null,
  email text unique,
  password_hash text,
  email_verified boolean not null default true,
  theme_mode text not null default 'dark' check (theme_mode in ('light','dark')),
  avatar_url text,
  bio text,
  created_at timestamptz not null default now()
);
alter table profiles add column if not exists email text;
alter table profiles add column if not exists password_hash text;
alter table profiles add column if not exists email_verified boolean not null default true;
alter table profiles add column if not exists theme_mode text not null default 'light';
alter table profiles alter column theme_mode set default 'dark';

create table if not exists sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  token_hash text unique not null,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index if not exists sessions_token_hash_idx on sessions(token_hash);

create table if not exists songs (
  id text primary key,
  title text not null,
  artist text not null,
  album text,
  artwork_url text,
  preview_url text,
  stream_url text,
  track_url text,
  provider text,
  provider_song_id text
);
alter table songs add column if not exists preview_url text;
alter table songs add column if not exists stream_url text;
alter table songs add column if not exists track_url text;
create table if not exists favorites (
  user_id uuid not null references profiles(id) on delete cascade,
  song_id text not null references songs(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, song_id)
);
create table if not exists playlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 80),
  description text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists playlists_user_updated_idx on playlists(user_id, updated_at desc);
create table if not exists playlist_tracks (
  playlist_id uuid not null references playlists(id) on delete cascade,
  song_id text not null references songs(id) on delete cascade,
  position integer not null check (position >= 0),
  added_at timestamptz not null default now(),
  primary key (playlist_id, song_id),
  unique (playlist_id, position)
);
create index if not exists playlist_tracks_order_idx on playlist_tracks(playlist_id, position);
create table if not exists friendships (
  requester_id uuid not null references profiles(id) on delete cascade,
  addressee_id uuid not null references profiles(id) on delete cascade,
  status text not null check (status in ('pending','accepted','blocked')),
  created_at timestamptz not null default now(),
  primary key (requester_id, addressee_id),
  check (requester_id <> addressee_id)
);
create table if not exists friend_invites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  token text unique not null,
  expires_at timestamptz,
  created_at timestamptz not null default now()
);
create table if not exists listening_status (
  user_id uuid primary key references profiles(id) on delete cascade,
  song_id text references songs(id) on delete set null,
  is_listening boolean not null default false,
  updated_at timestamptz not null default now()
);

create unique index if not exists profiles_username_normalized_uidx on profiles (lower(username));
create unique index if not exists profiles_email_normalized_uidx on profiles (lower(email)) where email is not null;
create table if not exists email_verification_codes (
  user_id uuid primary key references profiles(id) on delete cascade,
  code_hash text not null,
  attempts integer not null default 0,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create table if not exists social_accounts (
  provider text not null check (provider in ('google','facebook')),
  provider_user_id text not null,
  user_id uuid not null references profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (provider, provider_user_id)
);
create index if not exists social_accounts_user_idx on social_accounts(user_id);